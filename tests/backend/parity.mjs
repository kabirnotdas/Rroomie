// Checks that the database scores people exactly like src/matching/compatibility.ts.
// Needs a local copy of the database: PGDATABASE=... node tests/backend/parity.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

import { compare, sharedAreas } from '../../src/matching/compatibility.ts';
import { isPick, steps } from '../../src/matching/questionnaire.ts';

const below = (n) => Math.floor(Math.random() * n);
const chance = (p) => Math.random() < p;
const names = (step) => step.groups.flatMap((group) => group.options);

function randomHome(like) {
  const home = { answers: {}, dealBreakers: {}, picks: {} };
  const skip = chance(0.15) ? 0.35 : 0.05;
  for (const step of steps) {
    if (isPick(step)) {
      const all = names(step);
      home.picks[step.id] = [...new Set(Array.from({ length: below(6) }, () => all[below(chance(0.5) ? 5 : all.length)]))];
      continue;
    }
    if (chance(skip)) continue;
    const near = like?.answers[step.id];
    home.answers[step.id] = near !== undefined && chance(0.6) ? near : below(step.options.length);
    if (step.dealBreaker && chance(0.12)) home.dealBreakers[step.id] = true;
  }
  return home;
}

const pairs = Array.from({ length: 6000 }, () => {
  const a = randomHome();
  return [a, randomHome(a)];
});
const literal = JSON.stringify(pairs).replaceAll("'", "''");
const output = execFileSync('psql', ['-qAt', '-v', 'ON_ERROR_STOP=1'], {
  input: `select jsonb_build_array(private.compare(p.value -> 0, p.value -> 1),
            case when jsonb_array_length(p.value -> 0 -> 'picks' -> 'areas') > 0
                  and jsonb_array_length(p.value -> 1 -> 'picks' -> 'areas') > 0
              then private.shared_areas(p.value -> 0, p.value -> 1) end)
          from jsonb_array_elements('${literal}'::jsonb) with ordinality p order by p.ordinality;`,
  maxBuffer: 1 << 28,
});
const rows = output.toString().trim().split('\n').map((line) => JSON.parse(line));

const kinds = {};
pairs.forEach(([a, b], index) => {
  const { reasons, ...expected } = compare(a, b);
  const [actual, areas] = rows[index];
  assert.deepEqual(actual, expected, JSON.stringify([a, b]));
  if (areas) assert.deepEqual(areas, sharedAreas(a, b));
  kinds[expected.kind] = (kinds[expected.kind] ?? 0) + 1;
});
console.log(`${pairs.length} random pairs agree`, kinds);
