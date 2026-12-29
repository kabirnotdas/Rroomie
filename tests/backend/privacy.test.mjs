// Acts as several real users, including nosy ones, against a LOCAL copy of the backend.
// It creates accounts, so it refuses to run against the real one.
// SUPABASE_URL=http://localhost:8000 node --test tests/backend/privacy.test.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { before, test } from 'node:test';

import { createClient } from '@supabase/supabase-js';

import { steps, isPick } from '../../src/matching/questionnaire.ts';

const url = process.env.SUPABASE_URL ?? 'http://localhost:8000';
assert.match(url, /^http:\/\/(localhost|127\.0\.0\.1)[:/]/, 'Only run this against a local backend');
const client = () =>
  createClient(url, process.env.SUPABASE_ANON_KEY ?? 'local', { auth: { persistSession: false, autoRefreshToken: false } });

const answers = Object.fromEntries(steps.filter((s) => !isPick(s)).map((s) => [s.id, s.id === 'situation' ? 1 : 0]));
const home = (changes = {}, areas = ['HSR Layout'], dealBreakers = {}) => ({
  answers: { ...answers, ...changes }, dealBreakers, picks: { areas, languages: ['English', 'Hindi'] },
});

const picture = new Blob([new Uint8Array([255, 216, 255, 217])], { type: 'image/jpeg' });
async function addFile(db, bucket, folder) {
  const path = `${folder}/${randomUUID()}.jpg`;
  const { error } = await db.storage.from(bucket).upload(path, picture, { contentType: 'image/jpeg' });
  return { path, error };
}
const canOpen = async (who, bucket, path) =>
  Boolean((await who.db.storage.from(bucket).createSignedUrls([path], 60)).data?.[0]?.signedUrl);

async function join(name, details = {}) {
  const db = client();
  const { data, error } = await db.auth.signUp({ email: `${randomUUID()}@example.com`, password: 'long-enough-1' });
  assert.equal(error, null);
  const photos = [];
  for (let i = 0; i < 2; i++) photos.push((await addFile(db, 'photos', data.user.id)).path);
  const saved = await db.from('profiles').insert({
    name, birth_date: '1998-04-02', occupation: 'Designer', bio: '', home: home(), photos, ...details,
  });
  return { db, id: data.user.id, photos, error: saved.error };
}
const call = async (who, fn, args) => {
  const { data, error } = await who.db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data;
};
const sees = async (who, whom) => (await call(who, 'discover')).find((card) => card.id === whom.id);
const like = (who, whom, liked = true) => call(who, 'swipe', { target: whom.id, liked });

let asha, ravi, mia;
before(async () => {
  // Each run uses its own area, so people left from earlier runs don't get in the way.
  [asha, ravi, mia] = await Promise.all(['Asha', 'Ravi', 'Mia'].map((name) => join(name)));
  for (const person of [asha, ravi, mia]) assert.equal(person.error, null);
});

test('someone who is not signed in gets nothing', async () => {
  const db = client();
  for (const table of ['profiles', 'swipes', 'matches', 'messages', 'blocks', 'reports', 'photo_checks']) {
    const { data } = await db.from(table).select();
    assert.ok(!data?.length, table);
  }
  for (const fn of ['discover', 'my_matches', 'delete_account', 'my_blocks', 'reset_passes']) {
    assert.ok((await db.rpc(fn)).error, fn);
  }
});

test('people can only read their own profile, and no other table', async () => {
  const { data } = await asha.db.from('profiles').select();
  assert.deepEqual(data.map((row) => row.id), [asha.id]);
  for (const table of ['swipes', 'matches', 'messages', 'blocks', 'reports', 'photo_checks']) {
    assert.ok((await asha.db.from(table).select()).error, table);
  }
});

test('people cannot edit someone else, un-suspend themselves or change their age', async () => {
  await asha.db.from('profiles').update({ name: 'Hacked' }).eq('id', ravi.id);
  assert.equal((await ravi.db.from('profiles').select('name').single()).data.name, 'Ravi');
  assert.ok((await asha.db.from('profiles').update({ is_suspended: false }).eq('id', asha.id)).error);
  assert.ok((await asha.db.from('profiles').update({ birth_date: '1990-01-01' }).eq('id', asha.id)).error);
  assert.ok((await asha.db.from('profiles').insert({ id: randomUUID(), name: 'Fake', birth_date: '1990-01-01', occupation: 'None', home: home() })).error);
  assert.ok((await asha.db.from('profiles').delete().eq('id', ravi.id)).error);
});

test('the internal functions cannot be called', async () => {
  for (const fn of ['compare', 'card', 'me', 'can_meet', 'my_match']) assert.ok((await asha.db.rpc(fn)).error, fn);
});

test('under-18s and broken answers are refused by the database', async () => {
  const year = new Date().getFullYear() - 17;
  assert.match((await join('Teen', { birth_date: `${year}-01-01` })).error.message, /18/);
  assert.ok((await join('Odd', { home: home({ bedtime: 99 }) })).error);
  assert.ok((await join('Odd', { home: home({}, ['Call me on 98765']) })).error);
  assert.ok((await join('Odd', { home: { ...home(), phone: '98765' } })).error);
  assert.ok((await join('Odd', { home: home({}, []) })).error);
});

test('a card shows a chosen few details and nothing private', async () => {
  const card = await sees(asha, ravi);
  assert.equal(card.score, 100);
  assert.deepEqual(Object.keys(card).sort(), [
    'age', 'answers', 'areas', 'bio', 'different', 'distance', 'hometown', 'id', 'interests', 'kind', 'languages',
    'name', 'occupation', 'otherAreas', 'photos', 'photosChecked', 'score', 'similar',
  ]);
  for (const hidden of ['smokes', 'alcohol', 'kitchenFood', 'overnightGuests', 'friendsOver']) {
    assert.ok(!(hidden in card.answers), hidden);
  }
});

test('people from the same area come first, and deal-breakers still rule people out', async () => {
  const me = await join('Meera', { home: home({}, ['Kengeri']) });
  const near = await join('Near', { home: home({ bedtime: 3, wakeTime: 3 }, ['Kengeri', 'Hebbal']) });
  const far = await join('Far', { home: home({}, ['Yelahanka']) });
  const cards = await call(me, 'discover');
  assert.equal(cards[0].id, near.id); // a lower score, but the same area
  const other = cards.find((card) => card.id === far.id) ?? (await sees(far, me));
  assert.deepEqual(other.areas, []);
  assert.equal(other.otherAreas.length, 1);
  assert.deepEqual(cards[0].otherAreas, []); // Hebbal stays private

  const smoker = await join('Smoker', { home: home({ smokes: 2 }) });
  const strict = await join('Strict', { home: home({}, ['HSR Layout'], { smokingComfort: true }) });
  assert.equal(await sees(strict, smoker), undefined);
  assert.equal(await sees(smoker, strict), undefined);
  await assert.rejects(like(strict, smoker), /available/);
});

test('gender choices work both ways and stay private', async () => {
  const woman = await join('Wai', { gender: 'woman', open_to: ['woman'] });
  const man = await join('Max', { gender: 'man' });
  const other = await join('Win', { gender: 'woman' });
  assert.equal(await sees(man, woman), undefined);
  assert.equal(await sees(woman, man), undefined);
  assert.equal(await sees(woman, asha), undefined); // Asha hasn't said
  assert.ok(await sees(woman, other));
  assert.ok(!JSON.stringify(await sees(woman, other)).includes('woman'));
});

test('a like stays secret until it is mutual, then both can chat', async () => {
  assert.equal(await like(asha, ravi), null);
  assert.equal((await call(ravi, 'my_matches')).length, 0);
  assert.ok(!JSON.stringify(await sees(ravi, asha)).includes('liked'));
  assert.equal(await sees(asha, ravi), undefined); // already answered
  assert.deepEqual((await call(asha, 'my_likes')).map((card) => card.id), [ravi.id]);
  assert.deepEqual(await call(ravi, 'my_likes'), []);

  const match = await like(ravi, asha);
  assert.ok(match);
  await call(asha, 'send_message', { match_id: match, body: ' Hi Ravi! ' });
  assert.equal((await call(ravi, 'my_matches'))[0].unread, 1);
  const chat = await call(ravi, 'get_messages', { match_id: match });
  assert.deepEqual([chat[0].body, chat[0].mine], ['Hi Ravi!', false]);
  assert.equal((await call(ravi, 'my_matches'))[0].unread, 0);

  await assert.rejects(call(mia, 'get_messages', { match_id: match }), /ended/);
  await assert.rejects(call(mia, 'send_message', { match_id: match, body: 'x' }), /ended/);
  await assert.rejects(call(mia, 'unmatch', { match_id: match }), /ended/);
  await assert.rejects(call(asha, 'send_message', { match_id: match, body: '   ' }));

  await call(asha, 'block_person', { target: ravi.id });
  await assert.rejects(call(ravi, 'send_message', { match_id: match, body: 'hello?' }), /ended/);
  assert.equal((await call(ravi, 'my_matches')).length, 0);
  await call(asha, 'unblock_person', { target: ravi.id });
  assert.equal(await sees(ravi, asha), undefined);
});

test('two people liking each other at the same moment make exactly one match', async () => {
  const pairs = await Promise.all(Array.from({ length: 12 }, () => Promise.all([join('Ann'), join('Bob')])));
  for (const [a, b] of pairs) {
    const ids = (await Promise.all([like(a, b), like(b, a)])).filter(Boolean);
    assert.equal(ids.length, 1);
    assert.equal((await call(a, 'my_matches')).length, 1);
  }
});

test('passing hides someone until passes are reset', async () => {
  const [a, b] = await Promise.all([join('Ann'), join('Bob')]);
  await like(a, b, false);
  await like(b, a);
  assert.equal((await call(b, 'my_matches')).length, 0);
  await call(a, 'reset_passes');
  assert.ok(await like(a, b));
});

test('paused and deleted people disappear', async () => {
  const gone = await join('Gone');
  await gone.db.from('profiles').update({ is_active: false }).eq('id', gone.id);
  await assert.rejects(like(mia, gone), /available/);
  await gone.db.from('profiles').update({ is_active: true }).eq('id', gone.id);
  assert.equal(await like(mia, gone), null);
  await like(gone, mia);
  assert.ok((await call(mia, 'my_matches')).some((m) => m.id === gone.id));
  await call(gone, 'delete_account');
  assert.ok(!(await call(mia, 'my_matches')).some((m) => m.id === gone.id));
  assert.ok((await gone.db.auth.getUser()).error);
});

test('reports are saved, checked and invisible to users', async () => {
  await call(mia, 'report_person', { target: asha.id, reason: 'scam', details: 'Asked for a deposit' });
  await assert.rejects(call(mia, 'report_person', { target: asha.id, reason: 'nonsense', details: '' }));
  for (const [fn, args] of [['next_report'], ['suspended_people'], ['decide_report', { report: 1, suspend: true }], ['restore_person', { target: asha.id }]]) {
    await assert.rejects(call(mia, fn, args), /team/);
  }
  await assert.rejects(call(mia, 'report_person', { target: randomUUID(), reason: 'scam', details: '' }), /available/);
});

test('sending messages too fast is stopped', async () => {
  const [a, b] = await Promise.all([join('Ann'), join('Bob')]);
  await like(a, b);
  const match = await like(b, a);
  for (let i = 0; i < 20; i++) await call(a, 'send_message', { match_id: match, body: `${i}` });
  await assert.rejects(call(a, 'send_message', { match_id: match, body: 'more' }), /fast/);
});

test('a profile needs at least 2 photos that the person uploaded', async () => {
  assert.match((await join('None', { photos: [] })).error.message, /photos/);
  assert.match((await join('Thief', { photos: asha.photos })).error.message, /upload/);
  const one = await join('Once');
  assert.ok((await one.db.from('profiles').update({ photos: [one.photos[0], one.photos[0]] }).eq('id', one.id)).error);
  assert.ok((await one.db.from('profiles').update({ photos: [one.photos[0]] }).eq('id', one.id)).error);
  await one.db.storage.from('photos').remove(one.photos);
  assert.ok(await canOpen(one, 'photos', one.photos[0])); // still in use, so it stayed
  assert.ok((await addFile(one.db, 'photos', mia.id)).error); // someone else's folder
});

test('photos open only for people who could meet, and stop after a block', async () => {
  const [a, b, far] = await Promise.all([join('Ann'), join('Bob'), join('Far', { home: home({ rentMin: 8, rentMax: 8 }) })]);
  assert.ok(await canOpen(a, 'photos', b.photos[0]));
  assert.ok(!(await canOpen(far, 'photos', b.photos[0])));
  assert.ok(!(await canOpen({ db: client() }, 'photos', b.photos[0])));
  const unused = (await addFile(b.db, 'photos', b.id)).path;
  assert.ok(!(await canOpen(a, 'photos', unused)));
  await call(b, 'block_person', { target: a.id });
  assert.ok(!(await canOpen(a, 'photos', b.photos[0])));
});

test('only the team can approve a selfie, and new photos cancel the check', async () => {
  const [a, b] = await Promise.all([join('Ann'), join('Bob')]);
  assert.ok((await addFile(a.db, 'selfies', a.id)).error); // no pose asked for yet
  const pose = await call(a, 'start_photo_check');
  assert.ok(pose >= 0 && pose < 5);
  const { path: selfie, error } = await addFile(a.db, 'selfies', a.id);
  assert.equal(error, null);
  await call(a, 'send_photo_check', { selfie });
  assert.equal((await call(a, 'photo_check_status')).status, 'waiting');
  assert.ok((await addFile(a.db, 'selfies', a.id)).error); // already sent

  assert.ok(!(await canOpen(b, 'selfies', selfie)));
  const decision = { target: a.id, seen_photos: a.photos, seen_selfie: selfie, approved: true };
  for (const who of [a, b]) {
    await assert.rejects(call(who, 'next_photo_check'), /team/);
    await assert.rejects(call(who, 'decide_photo_check', decision), /team/);
  }
  assert.ok((await a.db.from('profiles').update({ photos_checked_at: new Date().toISOString() }).eq('id', a.id)).error);

  const extra = (await addFile(a.db, 'photos', a.id)).path;
  assert.equal((await a.db.from('profiles').update({ photos: [...a.photos, extra] }).eq('id', a.id)).error, null);
  assert.equal((await call(a, 'photo_check_status')).status, 'none');
  assert.equal((await sees(b, a)).photosChecked, false);
});

test('distance is rounded, needs both people, and never reveals the place', async () => {
  const [a, b] = await Promise.all([join('Ann'), join('Bob')]);
  const place = (who, near_lat, near_lng) => who.db.from('profiles').update({ near_lat, near_lng }).eq('id', who.id);
  assert.equal((await place(a, 12.911634, 77.638871)).error, null); // HSR Layout
  const { data } = await a.db.from('profiles').select('near_lat, near_lng').single();
  assert.deepEqual([data.near_lat, data.near_lng], [12.92, 77.64]); // the exact place wasn't kept
  assert.equal((await sees(a, b)).distance, null);
  assert.equal((await sees(b, a)).distance, null);
  await place(b, 12.9698, 77.7499); // Whitefield
  const card = await sees(a, b);
  assert.equal(card.distance, 12);
  assert.ok(!/near_|12\.9|77\./.test(JSON.stringify(card)));
  assert.ok((await place(a, 12.9, null)).error);
  assert.equal((await place(a, null, null)).error, null);
  assert.equal((await sees(b, a)).distance, null);
});

test('interests come from the list, up to 8', async () => {
  const [a, b] = await Promise.all([join('Ann'), join('Bob')]);
  const set = async (interests) => (await b.db.from('profiles').update({ interests, hometown: ' Pune ' }).eq('id', b.id)).error;
  assert.equal(await set(['Music', 'Cricket']), null);
  assert.deepEqual([(await sees(a, b)).interests, (await sees(a, b)).hometown], [['Music', 'Cricket'], 'Pune']);
  assert.ok(await set(['Call me on 98765']));
  assert.ok(await set(Array(9).fill('Music')));
});

test('people using the app cannot read or start email alerts', async () => {
  assert.ok((await asha.db.rpc('take_alerts', { key: 'guess' })).error);
  assert.ok((await client().rpc('take_alerts', { key: 'guess' })).error);
  assert.ok((await asha.db.from('profiles').update({ fits_alert_at: new Date(0).toISOString() }).eq('id', asha.id)).error);
});
