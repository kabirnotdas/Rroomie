// The matching engine. It knows nothing about screens, so it can be tested and
// tuned on its own. The weights are our starting guesses, not proven facts.
import { anyArea } from './areas.ts';
import { questionIds, questions, rentAmount } from './questionnaire.ts';
import type { Profile, QuestionId } from './questionnaire.ts';

type Category = 'sleep' | 'cleanliness' | 'noise' | 'budget' | 'guests' | 'food' | 'work';

export const weights: Record<Category, number> = {
  sleep: 20,
  cleanliness: 15,
  noise: 15,
  budget: 20,
  guests: 10,
  food: 10,
  work: 10,
};
export const minimumCoverage = 0.7;

const comparedQuestions: Record<Exclude<Category, 'budget'>, QuestionId[]> = {
  sleep: ['bedtime', 'wakeTime'],
  cleanliness: ['roomTidiness', 'sharedCleaning', 'dishes', 'houseHelp'],
  noise: ['parties', 'nightNoise'],
  guests: ['friendsOver', 'overnightGuests', 'interaction', 'privacy', 'alcohol'],
  food: ['kitchenFood', 'cooking', 'groceries', 'sharedCook'],
  work: ['workMode', 'workHours', 'callsAtHome'],
};
// Shown as something in common or a difference, but not part of the score.
const unscoredQuestions: QuestionId[] = ['moveIn', 'stay', 'roomType', 'bills'];
// What one person does, and what the other says they are okay with.
const clashes: [QuestionId, QuestionId][] = [
  ['pets', 'petComfort'],
  ['smokes', 'smokingComfort'],
];

export type Result =
  | { kind: 'ruledOut'; reasons: string[] }
  | { kind: 'notEnoughInfo' }
  | { kind: 'scored'; score: number; similar: QuestionId[]; different: QuestionId[] };

// How alike two answers are: 1 is identical, 0 is opposite ends of the scale.
// Returns null when either person hasn't answered.
function similarity(id: QuestionId, a: Profile, b: Profile): number | null {
  if (id === 'nightNoise') return noiseFit(a, b);
  const x = a.answers[id];
  const y = b.answers[id];
  if (x === undefined || y === undefined) return null;
  return 1 - Math.abs(x - y) / (questions[id].options.length - 1);
}

// Noise only matters when it is more than the other person can live with.
function noiseFit(a: Profile, b: Profile): number | null {
  const { nightNoise: noiseA, noiseTolerance: okA } = a.answers;
  const { nightNoise: noiseB, noiseTolerance: okB } = b.answers;
  if (noiseA === undefined || noiseB === undefined || okA === undefined || okB === undefined) {
    return null;
  }
  return 1 - Math.max(0, noiseA - okB, noiseB - okA) / 2;
}

function rentOverlap(a: Profile, b: Profile) {
  const { rentMin: minA, rentMax: maxA } = a.answers;
  const { rentMin: minB, rentMax: maxB } = b.answers;
  if (minA === undefined || maxA === undefined || minB === undefined || maxB === undefined) {
    return null;
  }
  const [lowA, highA, lowB, highB] = [minA, maxA, minB, maxB].map(rentAmount);
  return {
    overlap: Math.min(highA, highB) - Math.max(lowA, lowB), // negative means a gap
    narrowest: Math.min(highA - lowA, highB - lowB),
  };
}

// Rent ranges that only just touch score 0.5; a full overlap scores 1.
function rentFit(a: Profile, b: Profile): number | null {
  const rent = rentOverlap(a, b);
  if (!rent) return null;
  if (rent.overlap < 0) return 0;
  return rent.narrowest === 0 ? 1 : 0.5 + (0.5 * rent.overlap) / rent.narrowest;
}

function brokenDealBreakers(mine: Profile, theirs: Profile): string[] {
  return questionIds.flatMap((id) => {
    const rule = questions[id].dealBreaker;
    const limit = mine.answers[id];
    if (!rule || !mine.dealBreakers[id] || limit === undefined) return [];
    const actual = theirs.answers[rule.against];
    // Unknown counts as ruled out: we never guess about a deal-breaker.
    return actual === undefined || actual > limit ? [`Deal-breaker: ${questions[rule.against].topic.toLowerCase()}`] : [];
  });
}

// Areas both people chose. "Any area" fits whatever the other person chose.
export function sharedAreas(a: Profile, b: Profile): string[] {
  const x = a.picks.areas ?? [];
  const y = b.picks.areas ?? [];
  if (x.includes(anyArea)) return y;
  if (y.includes(anyArea)) return x;
  return x.filter((area) => y.includes(area));
}

export function compare(a: Profile, b: Profile): Result {
  const reasons = new Set([...brokenDealBreakers(a, b), ...brokenDealBreakers(b, a)]);
  const rent = rentOverlap(a, b);
  if (rent && rent.overlap < 0) reasons.add('Rent budgets don’t overlap');
  const bothChoseAreas = Boolean(a.picks.areas?.length && b.picks.areas?.length);
  if (bothChoseAreas && sharedAreas(a, b).length === 0) {
    reasons.add('You haven’t chosen any of the same areas');
  }
  if (a.answers.situation === 0 && b.answers.situation === 0) {
    reasons.add('You both already have a flat to fill');
  }
  if (reasons.size > 0) return { kind: 'ruledOut', reasons: [...reasons] };
  if (!bothChoseAreas) return { kind: 'notEnoughInfo' };

  let points = 0;
  let availableWeight = 0;
  const similar: QuestionId[] = [];
  const different: QuestionId[] = [];

  const add = (id: QuestionId, value: number | null, weight: number) => {
    if (value === null) return; // skipped answers never count as a match
    points += value * weight;
    availableWeight += weight;
    if (value >= 0.75) similar.push(id);
    if (value <= 0.5) different.push(id);
  };

  for (const [category, ids] of Object.entries(comparedQuestions)) {
    const weight = weights[category as Category] / ids.length;
    for (const id of ids) add(id, similarity(id, a, b), weight);
  }
  add('rentMax', rentFit(a, b), weights.budget);

  for (const id of unscoredQuestions) add(id, similarity(id, a, b), 0);

  // Smoking and pets have no weight, but a mismatch must always be pointed out.
  for (const [does, okayWith] of clashes) {
    const bothers = (one: Profile, other: Profile) =>
      (one.answers[does] ?? 0) > (other.answers[okayWith] ?? Infinity);
    if (bothers(a, b) || bothers(b, a)) different.unshift(does);
  }

  const totalWeight = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  if (availableWeight / totalWeight < minimumCoverage) return { kind: 'notEnoughInfo' };
  return { kind: 'scored', score: Math.round((100 * points) / availableWeight), similar, different };
}

// Account-level rules, checked before two people are ever shown to each other.
// Not used by the app yet: it needs accounts. The database must enforce it too.
export type Gender = 'woman' | 'man' | 'nonBinary';
export type Account = {
  id: string;
  isActive: boolean;
  blockedIds: string[];
  gender?: Gender; // optional and private
  openTo: Gender[] | 'everyone';
};

export function canBeShown(a: Account, b: Account): boolean {
  const accepts = (one: Account, other: Account) =>
    one.openTo === 'everyone' || (other.gender !== undefined && one.openTo.includes(other.gender));
  return (
    a.id !== b.id &&
    a.isActive &&
    b.isActive &&
    !a.blockedIds.includes(b.id) &&
    !b.blockedIds.includes(a.id) &&
    accepts(a, b) &&
    accepts(b, a)
  );
}
