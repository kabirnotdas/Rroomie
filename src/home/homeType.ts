// A light-hearted name for someone's finished home. It never affects matching.
import type { Profile } from '../matching/questionnaire.ts';

export function homeType({ answers }: Profile): { name: string; line: string } {
  const late = (answers.bedtime ?? 0) >= 3;
  const lively = (answers.friendsOver ?? 0) + (answers.parties ?? 0) + (answers.interaction ?? 0) >= 4;
  if (late && lively) return { name: 'The Midnight Host', line: 'Late nights, open door, good company.' };
  if (late) return { name: 'The Calm Night Owl', line: 'Up late, but you’d never wake the house.' };
  if (lively) return { name: 'The Sunny Host', line: 'Up with the day, and there’s always room for one more.' };
  return { name: 'The Peaceful Nester', line: 'A settled routine and a quiet, comfortable home.' };
}
