// Everything the app asks the database for, in one place.
import { createClient } from '@supabase/supabase-js';

import type { Profile as Home, QuestionId } from '../matching/questionnaire.ts';
import { isLive, supabaseKey, supabaseUrl } from './config';

export const supabase = isLive ? createClient(supabaseUrl, supabaseKey) : null;

export type Gender = 'woman' | 'man' | 'nonBinary';
export type Details = {
  name: string;
  occupation: string;
  bio: string;
  gender: Gender | null;
  open_to: (Gender | 'unstated')[];
};
export type MyProfile = Details & { id: string; birth_date: string; home: Home; is_active: boolean };

// What we may know about someone else. The database decides what is in here.
export type Person = {
  id: string;
  name: string;
  age: number;
  occupation: string;
  bio: string;
  areas: string[];
  languages: string[];
  answers: Partial<Record<QuestionId, number>>;
  // Missing if one of you changed your answers after matching.
  score?: number;
  similar?: QuestionId[];
  different?: QuestionId[];
};
export type Match = Person & { matchId: string; lastMessage: string | null; unread: number };
export type Message = { id: number; mine: boolean; body: string; at: string };
export type ReportReason = 'fake' | 'harassment' | 'scam' | 'unsafe' | 'other';

// Turns technical errors into something a person can act on.
function explain(error: { message: string; code?: string }): Error {
  const { message, code } = error;
  if (/fetch|network|load failed/i.test(message)) {
    return new Error('We can’t reach Roomie. Check your internet and try again.');
  }
  if (/invalid login/i.test(message)) return new Error('That email and password don’t match.');
  if (/already registered/i.test(message)) return new Error('This email already has an account. Log in instead.');
  // P0001 marks messages we wrote ourselves in the database.
  if (code === 'P0001' || /password|email|rate limit/i.test(message)) return new Error(message);
  return new Error('Something went wrong. Please try again.');
}

function db() {
  if (!supabase) throw new Error('Roomie isn’t connected yet.');
  return supabase;
}

async function call<Result>(name: string, args?: object): Promise<Result> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw explain(error);
  return data as Result;
}

export async function signUp(email: string, password: string) {
  const { data, error } = await db().auth.signUp({ email, password });
  if (error) throw explain(error);
  if (!data.session) throw new Error('Check your email to confirm your account, then log in.');
}
export async function logIn(email: string, password: string) {
  const { error } = await db().auth.signInWithPassword({ email, password });
  if (error) throw explain(error);
}
export async function logOut() {
  await db().auth.signOut({ scope: 'local' });
}
export async function deleteAccount() {
  await call('delete_account');
  await logOut();
}

export async function getMyProfile(): Promise<MyProfile | null> {
  const { data, error } = await db()
    .from('profiles')
    .select('id, name, birth_date, occupation, bio, gender, open_to, home, is_active')
    .maybeSingle();
  if (error) throw explain(error);
  return data;
}
export async function createProfile(profile: Details & { birth_date: string; home: Home }) {
  const { error } = await db().from('profiles').insert(profile);
  if (error) throw explain(error);
}
export async function updateProfile(id: string, changes: Partial<Details & { home: Home; is_active: boolean }>) {
  const { error } = await db().from('profiles').update(changes).eq('id', id);
  if (error) throw explain(error);
}

export const discover = () => call<Person[]>('discover');
export const swipe = (target: string, liked: boolean) => call<string | null>('swipe', { target, liked });
export const resetPasses = () => call<void>('reset_passes');
export const getMatches = () => call<Match[]>('my_matches');
export const getMessages = (match_id: string) => call<Message[]>('get_messages', { match_id });
export const sendMessage = (match_id: string, body: string) => call<void>('send_message', { match_id, body });
export const unmatch = (match_id: string) => call<void>('unmatch', { match_id });
export const block = (target: string) => call<void>('block_person', { target });
export const getBlocked = () => call<{ id: string; name: string }[]>('my_blocks');
export const unblock = (target: string) => call<void>('unblock_person', { target });
export const report = (target: string, reason: ReportReason, details: string) =>
  call<void>('report_person', { target, reason, details });

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
