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

// Rooms of the house that fills up while someone answers.
export type RoomId = 'hall' | 'bedroom' | 'kitchen' | 'living' | 'veranda' | 'study';
export const roomNames: Record<RoomId, string> = {
  hall: 'Front door',
  bedroom: 'Bedroom',
  kitchen: 'Kitchen',
  living: 'Living room',
  veranda: 'Veranda',
  study: 'Study',
};

type Shared = { room: RoomId; prompt: string; hint?: string; optional?: boolean };

// Choose one option, either on a slider or by tapping a tile.
export type Question = Shared & {
  id: QuestionId;
  style: 'slider' | 'tiles';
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
    room: 'hall',
    id: 'situation',
    style: 'tiles',
    topic: 'Looking for',
    prompt: 'First things first. Who has the keys?',
    options: ['I have a flat, I need a flatmate', 'Either works for me', 'Nobody yet, let’s find a flat together'],
  },
  {
    room: 'hall',
    id: 'areas',
    prompt: 'Which part of Bengaluru feels like home?',
    hint: 'New here? Open the card nearest your office. You only match with people who share an area, so pick a few.',
    groups: areaGroups,
  },
  {
    room: 'hall',
    id: 'moveIn',
    style: 'slider',
    topic: 'Moving',
    prompt: 'How soon are the boxes coming?',
    options: ['Within 2 weeks', 'Within a month', 'In 1 to 2 months', 'Later than that'],
  },
  {
    room: 'hall',
    id: 'stay',
    style: 'tiles',
    topic: 'Length of stay',
    prompt: 'How long will you stay?',
    options: ['Less than 6 months', '6 to 12 months', 'More than a year'],
    optional: true,
  },
  {
    room: 'hall',
    id: 'rentMin',
    style: 'slider',
    topic: 'Lowest rent',
    prompt: 'What’s the least rent you expect to pay?',
    hint: 'Your own share, each month.',
    options: rentLabels,
  },
  {
    room: 'hall',
    id: 'rentMax',
    style: 'slider',
    topic: 'Highest rent',
    prompt: 'And the most you’d pay?',
    hint: 'Your own share, each month.',
    options: rentLabels,
  },
  {
    room: 'hall',
    id: 'bills',
    style: 'tiles',
    topic: 'Sharing bills',
    prompt: 'The electricity bill lands. Who pays what?',
    options: ['Split it equally', 'Either is fine', 'Each pays for what they use'],
  },
  {
    room: 'bedroom',
    id: 'bedtime',
    style: 'slider',
    topic: 'Bedtime',
    prompt: 'When do your lights go out?',
    options: ['Before 10 PM', '10 to 11 PM', '11 PM to 12 AM', '12 to 1 AM', 'After 1 AM'],
  },
  {
    room: 'bedroom',
    id: 'wakeTime',
    style: 'slider',
    topic: 'Wake-up time',
    prompt: 'And when does your alarm ring?',
    options: ['Before 6 AM', '6 to 7 AM', '7 to 8 AM', '8 to 9 AM', 'After 9 AM'],
  },
  {
    room: 'bedroom',
    id: 'roomType',
    style: 'tiles',
    topic: 'Room',
    prompt: 'Your own room, or shared to save money?',
    options: ['My own room', 'Either is fine', 'A shared room'],
    optional: true,
  },
  {
    room: 'bedroom',
    id: 'roomTidiness',
    style: 'slider',
    topic: 'Tidiness',
    prompt: 'Be honest. How tidy do you keep things?',
    options: ['Relaxed', 'Fairly tidy', 'Very organised'],
  },
  {
    room: 'bedroom',
    id: 'privacy',
    style: 'tiles',
    topic: 'Privacy',
    prompt: 'A flatmate is at your bedroom door. They should…',
    options: ['Always ask before entering', 'Knock first', 'Come in anytime'],
  },
  {
    room: 'kitchen',
    id: 'kitchenFood',
    style: 'tiles',
    topic: 'Food in the kitchen',
    prompt: 'What’s allowed on the stove?',
    options: ['Vegetarian only', 'Vegetarian and eggs', 'Anything'],
    dealBreaker: { label: 'Must match, or it’s a deal-breaker', against: 'kitchenFood' },
  },
  {
    room: 'kitchen',
    id: 'cooking',
    style: 'slider',
    topic: 'Cooking',
    prompt: 'How often are you the chef?',
    options: ['Rarely', 'A few times a week', 'Every day'],
    optional: true,
  },
  {
    room: 'kitchen',
    id: 'dishes',
    style: 'slider',
    topic: 'Dishes',
    prompt: 'Dinner’s over. When do the dishes get washed?',
    options: ['Whenever', 'By the next day', 'Same day', 'Right after eating'],
  },
  {
    room: 'kitchen',
    id: 'groceries',
    style: 'tiles',
    topic: 'Groceries',
    prompt: 'What does your fridge look like?',
    options: ['Separate shelves', 'Share the basics', 'Share everything'],
    optional: true,
  },
  {
    room: 'kitchen',
    id: 'sharedCook',
    style: 'tiles',
    topic: 'Paying for a cook',
    prompt: 'Would you split the cost of a cook?',
    options: ['No', 'Maybe', 'Yes'],
    optional: true,
  },
  {
    room: 'kitchen',
    id: 'sharedCleaning',
    style: 'slider',
    topic: 'Cleaning shared spaces',
    prompt: 'How often should shared spaces be cleaned?',
    options: ['When needed', 'Once a week', 'A few times a week', 'Every day'],
  },
  {
    room: 'kitchen',
    id: 'houseHelp',
    style: 'tiles',
    topic: 'Paying for house help',
    prompt: 'Would you split the cost of house help?',
    options: ['No', 'Maybe', 'Yes'],
    optional: true,
  },
  {
    room: 'living',
    id: 'parties',
    style: 'tiles',
    topic: 'Parties at home',
    prompt: 'Party at our place?',
    options: ['Never', 'Occasionally', 'Often'],
    dealBreaker: { label: 'More parties than this is a deal-breaker', against: 'parties' },
  },
  {
    room: 'living',
    id: 'nightNoise',
    style: 'slider',
    topic: 'Noise after 10 PM',
    prompt: 'It’s past 10 PM. How loud are you?',
    options: ['Quiet', 'Some music or TV', 'Often loud'],
  },
  {
    room: 'living',
    id: 'noiseTolerance',
    style: 'tiles',
    topic: 'Okay with late noise',
    prompt: 'Now your flatmate is making noise after 10 PM.',
    options: ['I need quiet', 'A little is fine', 'Doesn’t bother me'],
  },
  {
    room: 'living',
    id: 'alcohol',
    style: 'tiles',
    topic: 'Alcohol at home',
    prompt: 'Drinks at home?',
    options: ['Not okay', 'Occasionally is fine', 'Always fine'],
    dealBreaker: { label: 'Must match, or it’s a deal-breaker', against: 'alcohol' },
  },
  {
    room: 'living',
    id: 'friendsOver',
    style: 'slider',
    topic: 'Friends visiting',
    prompt: 'How often do your friends drop by?',
    options: ['Rarely', 'A few times a month', 'Every week', 'Most days'],
  },
  {
    room: 'living',
    id: 'overnightGuests',
    style: 'tiles',
    topic: 'Overnight guests',
    prompt: 'Someone wants to stay the night. How often is that okay?',
    hint: 'A friend, a partner or family.',
    options: ['Never', 'Occasionally', 'Often'],
    dealBreaker: { label: 'More overnight guests than this is a deal-breaker', against: 'overnightGuests' },
  },
  {
    room: 'living',
    id: 'interaction',
    style: 'tiles',
    topic: 'Time together',
    prompt: 'You and your flatmate are…',
    options: ['Mostly on our own', 'Friendly, we chat', 'Hanging out often'],
  },
  {
    room: 'veranda',
    id: 'smokes',
    style: 'tiles',
    topic: 'Smoking',
    prompt: 'Do you smoke?',
    options: ['No', 'Only outside', 'Yes, indoors too'],
  },
  {
    room: 'veranda',
    id: 'smokingComfort',
    style: 'tiles',
    topic: 'Okay with smoking',
    prompt: 'And if your flatmate smokes?',
    options: ['No smoking at all', 'Fine, but outside', 'Indoors is fine too'],
    dealBreaker: { label: 'Must match, or it’s a deal-breaker', against: 'smokes' },
  },
  {
    room: 'veranda',
    id: 'pets',
    style: 'tiles',
    topic: 'Pets',
    prompt: 'Is a pet moving in with you?',
    options: ['No', 'Yes'],
  },
  {
    room: 'veranda',
    id: 'petComfort',
    style: 'tiles',
    topic: 'Okay with pets',
    prompt: 'What if your flatmate has a pet?',
    options: ['No pets, please', 'Pets are welcome'],
    dealBreaker: { label: 'Must match, or it’s a deal-breaker', against: 'pets' },
  },
  {
    room: 'study',
    id: 'workMode',
    style: 'tiles',
    topic: 'Where you work',
    prompt: 'Where do you usually work?',
    options: ['Office', 'Hybrid', 'Home'],
  },
  {
    room: 'study',
    id: 'workHours',
    style: 'tiles',
    topic: 'Work hours',
    prompt: 'What hours do you work?',
    options: ['Daytime', 'They change', 'Evening or night shift'],
  },
  {
    room: 'study',
    id: 'callsAtHome',
    style: 'slider',
    topic: 'Work calls at home',
    prompt: 'How often are you on calls at home?',
    options: ['Rarely', 'Sometimes', 'Most days'],
    optional: true,
  },
  {
    room: 'study',
    id: 'languages',
    prompt: 'Last one! Which languages do you speak?',
    hint: 'Each one adds a book to your shelf. This doesn’t change your score.',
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
