// The lifestyle questionnaire. To reword a question, edit it here.
//
// Single-choice answers are saved as the position of the option (0, 1, 2...).
// Options run from one end of a scale to the other, so the matching engine can
// measure how far apart two people are. Don't reorder options once real
// answers are saved: old answers would change meaning.
import { areaGroups } from './areas.ts';
import type { Group } from './areas.ts';

const rent = [6000, 8000, 10000, 12000, 15000, 20000, 25000, 30000, 40000];
const rentLabels = rent.map((amount) => `₹${amount.toLocaleString('en-IN')}`);
export const rentAmount = (answer: number) => rent[answer];

export const questionIds = [
  'situation', 'moveIn', 'stay', 'roomType', 'rentMin', 'rentMax', 'bills',
  'bedtime', 'wakeTime',
  'roomTidiness', 'sharedCleaning', 'dishes', 'houseHelp',
  'parties', 'nightNoise', 'noiseTolerance', 'alcohol',
  'friendsOver', 'overnightGuests', 'interaction', 'privacy',
  'workMode', 'workHours', 'callsAtHome',
  'kitchenFood', 'cooking', 'groceries', 'sharedCook',
  'smokes', 'smokingComfort', 'pets', 'petComfort',
] as const;
export type QuestionId = (typeof questionIds)[number];
export type PickId = 'areas' | 'languages';

type Shared = { section: string; prompt: string; hint?: string; optional?: boolean };

// Choose one option.
export type Question = Shared & {
  id: QuestionId;
  topic: string; // short name used on the results screen
  options: string[];
  // When switched on, a flatmate is ruled out if their answer to `against`
  // is further along the scale than this person's own answer.
  dealBreaker?: { label: string; against: QuestionId };
};
// Choose as many options as you like. Saved by name.
export type PickQuestion = Shared & { id: PickId; groups: Group[] };
export type Step = Question | PickQuestion;
export const isPick = (step: Step): step is PickQuestion => 'groups' in step;

// One entry is one screen, in this order.
export const steps: Step[] = [
  {
    section: 'Your plan',
    id: 'situation',
    topic: 'Looking for',
    prompt: 'What are you looking for?',
    options: ['I have a flat and need a flatmate', 'Either works for me', 'Someone to find a flat with'],
  },
  {
    section: 'Your plan',
    id: 'areas',
    prompt: 'Where in Bengaluru do you want to live?',
    hint: 'New to the city? Start with the group nearest your office. You only match with people who share an area, so choose a few.',
    groups: areaGroups,
  },
  {
    section: 'Your plan',
    id: 'moveIn',
    topic: 'Moving',
    prompt: 'When do you want to move?',
    options: ['Within 2 weeks', 'Within a month', 'In 1 to 2 months', 'Later than that'],
  },
  {
    section: 'Your plan',
    id: 'stay',
    topic: 'Length of stay',
    prompt: 'How long do you plan to stay?',
    options: ['Less than 6 months', '6 to 12 months', 'More than a year'],
    optional: true,
  },
  {
    section: 'Your plan',
    id: 'roomType',
    topic: 'Room',
    prompt: 'What kind of room do you want?',
    options: ['My own room', 'Either is fine', 'A shared room, to save money'],
    optional: true,
  },
  {
    section: 'Money',
    id: 'rentMin',
    topic: 'Lowest rent',
    prompt: 'What’s the least you expect to pay each month?',
    hint: 'Your share of the rent, not the whole flat.',
    options: rentLabels,
  },
  {
    section: 'Money',
    id: 'rentMax',
    topic: 'Highest rent',
    prompt: 'What’s the most you can pay each month?',
    hint: 'Your share of the rent, not the whole flat.',
    options: rentLabels,
  },
  {
    section: 'Money',
    id: 'bills',
    topic: 'Sharing bills',
    prompt: 'How should electricity, water and Wi-Fi bills be shared?',
    options: ['Split equally', 'Either is fine', 'Each pays for what they use'],
  },
  {
    section: 'Sleep',
    id: 'bedtime',
    topic: 'Bedtime',
    prompt: 'When do you usually go to sleep?',
    options: ['Before 10 PM', '10 to 11 PM', '11 PM to 12 AM', '12 to 1 AM', 'After 1 AM'],
  },
  {
    section: 'Sleep',
    id: 'wakeTime',
    topic: 'Wake-up time',
    prompt: 'When do you usually wake up?',
    options: ['Before 6 AM', '6 to 7 AM', '7 to 8 AM', '8 to 9 AM', 'After 9 AM'],
  },
  {
    section: 'Cleanliness',
    id: 'roomTidiness',
    topic: 'Tidiness',
    prompt: 'How tidy do you like your home?',
    options: ['Relaxed', 'Fairly tidy', 'Very organised'],
  },
  {
    section: 'Cleanliness',
    id: 'sharedCleaning',
    topic: 'Cleaning shared spaces',
    prompt: 'How often should shared spaces be cleaned?',
    options: ['When needed', 'Once a week', 'A few times a week', 'Every day'],
  },
  {
    section: 'Cleanliness',
    id: 'dishes',
    topic: 'Dishes',
    prompt: 'When should dishes be washed?',
    options: ['Whenever', 'By the next day', 'Same day', 'Right after eating'],
  },
  {
    section: 'Cleanliness',
    id: 'houseHelp',
    topic: 'Paying for house help',
    prompt: 'Would you share the cost of house help?',
    options: ['No', 'Maybe', 'Yes'],
    optional: true,
  },
  {
    section: 'Noise and parties',
    id: 'parties',
    topic: 'Parties at home',
    prompt: 'How often are parties at home okay?',
    options: ['Never', 'Occasionally', 'Often'],
    dealBreaker: { label: 'I can’t live with more parties than this', against: 'parties' },
  },
  {
    section: 'Noise and parties',
    id: 'nightNoise',
    topic: 'Noise after 10 PM',
    prompt: 'How noisy are you after 10 PM?',
    options: ['Quiet', 'Some music or TV', 'Often loud'],
  },
  {
    section: 'Noise and parties',
    id: 'noiseTolerance',
    topic: 'Okay with late noise',
    prompt: 'How much noise after 10 PM is okay with you?',
    options: ['I need quiet', 'A little is fine', 'Noise doesn’t bother me'],
  },
  {
    section: 'Noise and parties',
    id: 'alcohol',
    topic: 'Alcohol at home',
    prompt: 'Is drinking alcohol at home okay?',
    options: ['Not okay', 'Occasionally is fine', 'Always fine'],
    dealBreaker: { label: 'This is a must for me', against: 'alcohol' },
  },
  {
    section: 'Guests and company',
    id: 'friendsOver',
    topic: 'Friends visiting',
    prompt: 'How often do you have friends over?',
    options: ['Rarely', 'A few times a month', 'Every week', 'Most days'],
  },
  {
    section: 'Guests and company',
    id: 'overnightGuests',
    topic: 'Overnight guests',
    prompt: 'How often are overnight guests okay?',
    hint: 'This includes a partner or family staying over.',
    options: ['Never', 'Occasionally', 'Often'],
    dealBreaker: { label: 'I can’t live with more overnight guests than this', against: 'overnightGuests' },
  },
  {
    section: 'Guests and company',
    id: 'interaction',
    topic: 'Time together',
    prompt: 'How close do you want to be with a flatmate?',
    options: ['Mostly keep to ourselves', 'Friendly chats', 'Spend time together often'],
  },
  {
    section: 'Guests and company',
    id: 'privacy',
    topic: 'Privacy',
    prompt: 'How private is your room?',
    options: ['Always ask before entering', 'Knock first', 'Come in anytime'],
  },
  {
    section: 'Work',
    id: 'workMode',
    topic: 'Where you work',
    prompt: 'Where do you usually work?',
    options: ['Office', 'Hybrid', 'Home'],
  },
  {
    section: 'Work',
    id: 'workHours',
    topic: 'Work hours',
    prompt: 'What hours do you work?',
    options: ['Daytime', 'They change', 'Evening or night shift'],
  },
  {
    section: 'Work',
    id: 'callsAtHome',
    topic: 'Work calls at home',
    prompt: 'How often do you take work calls at home?',
    options: ['Rarely', 'Sometimes', 'Most days'],
    optional: true,
  },
  {
    section: 'Food and kitchen',
    id: 'kitchenFood',
    topic: 'Food in the kitchen',
    prompt: 'What food is okay in a shared kitchen?',
    options: ['Vegetarian only', 'Vegetarian and eggs', 'Anything'],
    dealBreaker: { label: 'This is a must for me', against: 'kitchenFood' },
  },
  {
    section: 'Food and kitchen',
    id: 'cooking',
    topic: 'Cooking',
    prompt: 'How often do you cook?',
    options: ['Rarely', 'A few times a week', 'Every day'],
    optional: true,
  },
  {
    section: 'Food and kitchen',
    id: 'groceries',
    topic: 'Groceries',
    prompt: 'How should groceries work?',
    options: ['Keep them separate', 'Share the basics', 'Share everything'],
    optional: true,
  },
  {
    section: 'Food and kitchen',
    id: 'sharedCook',
    topic: 'Paying for a cook',
    prompt: 'Would you share the cost of a cook?',
    options: ['No', 'Maybe', 'Yes'],
    optional: true,
  },
  {
    section: 'Smoking',
    id: 'smokes',
    topic: 'Smoking',
    prompt: 'Do you smoke?',
    options: ['No', 'Only outside', 'Yes, indoors too'],
  },
  {
    section: 'Smoking',
    id: 'smokingComfort',
    topic: 'Okay with smoking',
    prompt: 'What are you okay with from a flatmate?',
    options: ['No smoking at all', 'Smoking outside only', 'Smoking indoors is fine'],
    dealBreaker: { label: 'This is a must for me', against: 'smokes' },
  },
  {
    section: 'Pets',
    id: 'pets',
    topic: 'Pets',
    prompt: 'Will you have a pet living with you?',
    options: ['No', 'Yes'],
  },
  {
    section: 'Pets',
    id: 'petComfort',
    topic: 'Okay with pets',
    prompt: 'Can a flatmate have a pet?',
    options: ['No pets, please', 'Pets are fine'],
    dealBreaker: { label: 'This is a must for me', against: 'pets' },
  },
  {
    section: 'Last one',
    id: 'languages',
    prompt: 'Which languages are you comfortable speaking?',
    hint: 'This doesn’t change your score. It shows what you have in common.',
    optional: true,
    groups: [
      {
        options: [
          'English', 'Kannada', 'Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Marathi', 'Bengali',
          'Gujarati', 'Odia', 'Punjabi', 'Urdu', 'Assamese', 'Konkani', 'Tulu',
        ],
      },
    ],
  },
];

export const questions = Object.fromEntries(
  steps.filter((step) => !isPick(step)).map((step) => [step.id, step]),
) as Record<QuestionId, Question>;

export type Profile = {
  answers: Partial<Record<QuestionId, number>>;
  dealBreakers: Partial<Record<QuestionId, boolean>>;
  picks: Partial<Record<PickId, string[]>>;
};
export const emptyProfile: Profile = { answers: {}, dealBreakers: {}, picks: {} };

export function isAnswered(step: Step, { answers, picks }: Profile): boolean {
  return isPick(step) ? (picks[step.id]?.length ?? 0) > 0 : answers[step.id] !== undefined;
}

// Position of the first screen that still needs an answer, or -1 if none does.
export function firstUnanswered(profile: Profile): number {
  return steps.findIndex((step) => !step.optional && !isAnswered(step, profile));
}

// Changing an answer switches its deal-breaker off, because the limit has moved.
// A highest rent below the new lowest rent is cleared so it gets asked again.
export function withAnswer(profile: Profile, id: QuestionId, answer: number): Profile {
  const answers = { ...profile.answers, [id]: answer };
  if (id === 'rentMin' && (answers.rentMax ?? answer) < answer) delete answers.rentMax;
  return { ...profile, answers, dealBreakers: { ...profile.dealBreakers, [id]: false } };
}
