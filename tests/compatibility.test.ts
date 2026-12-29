import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canBeShown, compare, sharedAreas, weights } from '../src/matching/compatibility.ts';
import type { Account } from '../src/matching/compatibility.ts';
import { anyArea, areaGroups } from '../src/matching/areas.ts';
import { homeType } from '../src/home/homeType.ts';
import { emptyProfile, firstUnanswered, questionIds, steps, withAnswer } from '../src/matching/questionnaire.ts';
import type { Profile } from '../src/matching/questionnaire.ts';

const base: Profile['answers'] = {
  bedtime: 1, wakeTime: 1, roomTidiness: 2, sharedCleaning: 2, dishes: 3,
  parties: 0, nightNoise: 0, noiseTolerance: 0, friendsOver: 0, overnightGuests: 0,
  workMode: 1, callsAtHome: 1, cooking: 1, groceries: 1, kitchenFood: 0,
  smokes: 0, smokingComfort: 0, rentMin: 3, rentMax: 5,
  situation: 1, moveIn: 1, stay: 1, roomType: 0, bills: 0, houseHelp: 1, alcohol: 0,
  interaction: 1, privacy: 0, workHours: 0, sharedCook: 1, pets: 0, petComfort: 0,
};
const person = (
  answers: Profile['answers'] = {},
  dealBreakers: Profile['dealBreakers'] = {},
  areas: string[] = ['HSR Layout', 'Koramangala'],
): Profile => ({
  answers: { ...base, ...answers },
  dealBreakers,
  picks: { areas },
});
const scoreOf = (a: Profile, b: Profile) => {
  const result = compare(a, b);
  assert.equal(result.kind, 'scored');
  return result.kind === 'scored' ? result : assert.fail();
};

test('weights add up to 100', () => {
  assert.equal(Object.values(weights).reduce((x, y) => x + y), 100);
});

test('identical answers score 100 with no differences', () => {
  const result = scoreOf(person(), person());
  assert.equal(result.score, 100);
  assert.deepEqual(result.different, []);
});

test('one step apart on bedtime costs a quarter of its 10 points', () => {
  assert.equal(scoreOf(person(), person({ bedtime: 2 })).score, 98); // 97.5 rounded
});

test('an early sleeper and a loud night owl score low, in either order', () => {
  const owl = person({
    bedtime: 4, wakeTime: 4, roomTidiness: 0, sharedCleaning: 0, dishes: 0, parties: 2,
    nightNoise: 2, noiseTolerance: 2, friendsOver: 3, overnightGuests: 2,
    alcohol: 2, interaction: 2, privacy: 2,
  });
  const result = scoreOf(person(), owl);
  // Rent, food and work match exactly here (40 points). The other 60 should mostly be lost.
  const earnedElsewhere = result.score - 40;
  assert.ok(earnedElsewhere < 60 / 4, `got ${result.score}`);
  assert.ok(result.different.includes('nightNoise'));
  assert.equal(scoreOf(owl, person()).score, result.score);
});

test('noise is fine when the other person tolerates it', () => {
  const loud = person({ nightNoise: 2, noiseTolerance: 2 });
  assert.equal(scoreOf(loud, person({ noiseTolerance: 2 })).score, 100);
});

test('rent budgets with a gap are ruled out; touching budgets are not', () => {
  assert.equal(compare(person(), person({ rentMin: 6, rentMax: 7 })).kind, 'ruledOut');
  assert.equal(scoreOf(person(), person({ rentMin: 5, rentMax: 6 })).score, 90);
});

test('a deal-breaker rules people out from either side', () => {
  const strict = person({}, { smokingComfort: true });
  const smoker = person({ smokes: 2, smokingComfort: 2 });
  assert.equal(compare(strict, smoker).kind, 'ruledOut');
  assert.equal(compare(smoker, strict).kind, 'ruledOut');
  assert.equal(compare(strict, person()).kind, 'scored');
});

test('a smoking mismatch without a deal-breaker is still pointed out', () => {
  assert.ok(scoreOf(person(), person({ smokes: 1 })).different.includes('smokes'));
});

test('an unknown answer to a deal-breaker is ruled out', () => {
  const strict = person({}, { parties: true });
  assert.equal(compare(strict, person({ parties: undefined })).kind, 'ruledOut');
});

test('skipped answers are left out, not counted as a match', () => {
  const different = { bedtime: 4 };
  const full = scoreOf(person(), person(different)).score;
  const skipped = scoreOf(person(), person({ ...different, cooking: undefined, groceries: undefined })).score;
  assert.ok(skipped < full);
});

test('too few answers gives no score', () => {
  const sparse = person({ bedtime: undefined, wakeTime: undefined, rentMin: undefined });
  assert.equal(compare(person(), sparse).kind, 'notEnoughInfo');
});

test('gender preferences must work both ways, and unstated gender is respected', () => {
  const account = (id: string, extra: Partial<Account> = {}): Account => ({
    id, isActive: true, blockedIds: [], openTo: 'everyone', ...extra,
  });
  const womenOnly = account('a', { gender: 'woman', openTo: ['woman'] });
  assert.ok(canBeShown(womenOnly, account('b', { gender: 'woman' })));
  assert.ok(!canBeShown(womenOnly, account('b', { gender: 'man' })));
  assert.ok(!canBeShown(account('b', { gender: 'man' }), womenOnly));
  assert.ok(!canBeShown(womenOnly, account('b')));
  assert.ok(canBeShown(account('a'), account('b')));
  assert.ok(!canBeShown(account('a'), account('b', { blockedIds: ['a'] })));
  assert.ok(!canBeShown(account('a'), account('b', { isActive: false })));
});

test('sharing an area is not needed for a score', () => {
  const inAreas = (...areas: string[]) => person({}, {}, areas);
  assert.equal(compare(inAreas('HSR Layout'), inAreas('Whitefield')).kind, 'scored');
  assert.equal(compare(inAreas('HSR Layout'), inAreas('Whitefield', 'HSR Layout')).kind, 'scored');
  assert.equal(compare(inAreas('HSR Layout'), inAreas(anyArea)).kind, 'scored');
  assert.deepEqual(sharedAreas(inAreas(anyArea), inAreas('Hebbal')), ['Hebbal']);
  assert.equal(compare(inAreas(), inAreas('Hebbal')).kind, 'notEnoughInfo');
});

test('two people who both have a flat are ruled out', () => {
  const host = person({ situation: 0 });
  assert.equal(compare(host, host).kind, 'ruledOut');
  assert.equal(compare(host, person({ situation: 2 })).kind, 'scored');
});

test('moving dates and pets are pointed out but do not change the score', () => {
  const result = scoreOf(person(), person({ moveIn: 3, pets: 1 }));
  assert.equal(result.score, 100);
  assert.deepEqual(result.different, ['pets', 'moveIn']);
});

test('raising the lowest rent clears a highest rent that is now too low', () => {
  assert.equal(withAnswer(person(), 'rentMin', 6).answers.rentMax, undefined);
  assert.equal(withAnswer(person(), 'rentMin', 4).answers.rentMax, 5);
});

test('changing an answer switches its deal-breaker off', () => {
  assert.equal(withAnswer(person({}, { parties: true }), 'parties', 1).dealBreakers.parties, false);
});

test('unanswered required questions are found', () => {
  assert.equal(firstUnanswered(emptyProfile), 0);
  assert.equal(firstUnanswered(person()), -1);
});

test('every question has one screen, and no area is listed twice', () => {
  assert.deepEqual(steps.map((s) => s.id).sort(), [...questionIds, 'areas', 'languages'].sort());
  const areas = areaGroups.flatMap((group) => group.options);
  assert.equal(new Set(areas).size, areas.length);
});

test('home names follow sleep and social habits', () => {
  assert.equal(homeType(person()).name, 'The Peaceful Nester');
  assert.equal(homeType(person({ bedtime: 4 })).name, 'The Calm Night Owl');
  assert.equal(homeType(person({ bedtime: 4, friendsOver: 3, parties: 2 })).name, 'The Midnight Host');
});
