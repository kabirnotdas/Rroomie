// Checks which emails are due, on a LOCAL copy of the database.
// PGHOST=... PGDATABASE=... node --test tests/backend/alerts.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';

import { steps, isPick } from '../../src/matching/questionnaire.ts';

const sql = (query) => execFileSync('psql', ['-qAt', '-v', 'ON_ERROR_STOP=1', '-c', query]).toString().trim();
assert.match(process.env.PGHOST ?? '', /^(localhost|127\.0\.0\.1)$/, 'Only run this against a local database');
sql("update private.alert_days set sent = 0; delete from auth.users where email like '%@alerts.test'; delete from private.outbox; delete from public.reports");

const home = JSON.stringify({
  answers: Object.fromEntries(steps.filter((s) => !isPick(s)).map((s) => [s.id, s.id === 'situation' ? 1 : 0])),
  dealBreakers: {}, picks: { areas: ['Kengeri'], languages: [] },
});
function person(name) {
  const id = randomUUID();
  const photos = [1, 2].map(() => `${id}/${randomUUID()}.jpg`);
  sql(`insert into auth.users (id, email) values ('${id}', '${name}@alerts.test');
    insert into storage.objects (bucket_id, name) values ('photos', '${photos[0]}'), ('photos', '${photos[1]}');
    insert into public.profiles (id, name, birth_date, occupation, home, photos)
      values ('${id}', '${name}', '1998-01-01', 'Tester', '${home}', '{${photos}}')`);
  return id;
}
const as = (id, query) => sql(`begin; select set_config('request.jwt.claims', '{"sub":"${id}"}', true),
  set_config('request.jwt.claim.sub', '${id}', true); ${query}; commit`).split('\n').at(-1);
// Also checks that alerts_due agrees: nothing may be handed over when it says there's nothing to do.
const due = () => {
  const expected = sql('select private.alerts_due()') === 't';
  const found = take();
  if (found.length > 0) assert.ok(expected, 'alerts_due missed something');
  return found;
};
const take = () =>
  sql('select take_alerts(key) from private.alert_key').split('\n').filter(Boolean).map((line) => JSON.parse(line))
    .filter(({ email }) => email.endsWith('@alerts.test'))
    .map(({ email, kind, name, count }) => [email.split('@')[0], kind, name ?? count]);

test('each email is sent once, to the right person', () => {
  const [ann, bob] = [person('ann'), person('bob')];
  as(ann, `select swipe('${bob}', true)`);
  assert.deepEqual(due(), []); // a like stays secret
  const match = as(bob, `select swipe('${ann}', true)`);
  assert.deepEqual(due(), [['ann', 'match', 'bob']]);
  assert.deepEqual(due(), []);

  as(ann, `select send_message('${match}', 'hi')`);
  assert.deepEqual(due(), []); // Bob may be reading it right now
  const later = () => sql(`update public.messages set created_at = now() - interval '6 minutes';
    update public.matches set read_a = now() - interval '1 hour', read_b = now() - interval '1 hour'`);
  later();
  assert.deepEqual(due(), [['bob', 'message', 'ann']]);
  as(ann, `select send_message('${match}', 'still there?')`);
  sql("update public.messages set created_at = now() - interval '6 minutes'");
  assert.deepEqual(due(), []); // one email until Bob opens the chat

  sql(`update public.profiles set email_alerts = false where id = '${bob}'; update public.matches set alerted_a = null, alerted_b = null`);
  assert.deepEqual(due(), []); // Bob turned emails off
});

test('new people who fit are counted, at most once a day', () => {
  const cat = person('cat');
  // The hours during which these emails may go out, changed so the test works at any time of day.
  const allow = (from, to) => sql(`do $do$ begin execute regexp_replace(pg_get_functiondef('public.take_alerts'::regproc),
    'between \\d+ and \\d+', 'between ${from} and ${to}'); end $do$`);
  sql(`update public.profiles set fits_alert_at = now() - interval '25 hours', is_active = true where id = '${cat}';
    update public.profiles set visible_at = now() - interval '2 days' where id <> '${cat}'`);
  person('dan');
  allow(25, 25);
  assert.deepEqual(due(), []); // not at night
  allow(0, 23);
  sql(`do $do$ begin execute replace(pg_get_functiondef('private.alerts_due'::regproc), 'between 9 and 20', 'between 0 and 23'); end $do$`);
  assert.deepEqual(due(), [['cat', 'fits', 1]]);
  assert.deepEqual(due(), []);
  allow(9, 20);
  sql(`do $do$ begin execute replace(pg_get_functiondef('private.alerts_due'::regproc), 'between 0 and 23', 'between 9 and 20'); end $do$`);
});

test('the wrong key is refused, and the daily limit holds', () => {
  assert.throws(() => sql("select take_alerts('wrong')"), /Wrong key/);
  sql(`update private.alert_days set sent = 300; insert into private.outbox (person, kind, name) select id, 'match', 'x' from auth.users where email = 'cat@alerts.test'`);
  assert.deepEqual(due(), []);
  sql('update private.alert_days set sent = 299');
  assert.deepEqual(due(), [['cat', 'match', 'x']]);
});

test('the team can suspend a reported person and restore them', () => {
  const [eve, fay, boss] = [person('eve'), person('fay'), person('boss')];
  sql(`insert into private.admins values ('${boss}')`);
  as(eve, `select swipe('${fay}', true)`);
  const match = as(fay, `select swipe('${eve}', true)`);
  as(fay, `select send_message('${match}', 'send me a deposit')`);
  as(eve, `select report_person('${fay}', 'scam', 'asked for money')`);
  as(eve, `select block_person('${fay}')`);
  const report = JSON.parse(as(boss, 'select next_report()'));
  assert.deepEqual([report.name, report.by, report.reason, report.total], ['fay', 'eve', 'scam', 1]);
  assert.deepEqual(report.messages, [{ mine: true, body: 'send me a deposit' }]);
  assert.throws(() => as(eve, `select decide_report(${report.id}, true)`), /team/);
  as(boss, `select decide_report(${report.id}, true)`);
  assert.throws(() => as(fay, 'select discover()'), /paused by the Roomie team/);
  assert.ok(!as(boss, 'select coalesce(jsonb_agg(d), $$[]$$) from discover() d').includes(fay));
  assert.equal(JSON.parse(as(boss, 'select suspended_people()')).id, fay);
  as(boss, `select restore_person('${fay}')`);
  as(fay, 'select count(*) from discover()');
  assert.throws(() => as(boss, `select decide_report(${report.id}, false)`), /already closed/);
});
