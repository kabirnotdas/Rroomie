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
  interests: string[];
  hometown: string;
  gender: Gender | null;
  open_to: (Gender | 'unstated')[];
};
export type MyProfile = Details & {
  photos: string[];
  near_lat: number | null; // rounded to about 2 km
  near_lng: number | null;
  email_alerts: boolean;
  id: string;
  birth_date: string;
  home: Home;
  is_active: boolean;
};

// What we may know about someone else. The database decides what is in here.
export type Person = {
  id: string;
  name: string;
  age: number;
  occupation: string;
  bio: string;
  interests: string[];
  hometown: string;
  distance: number | null; // whole km, only if you both share a rough location
  photos: string[]; // file names: photoUrls turns them into links
  photosChecked: boolean;
  areas: string[]; // the ones you both chose
  otherAreas: string[]; // where they want to live, if you share none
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
  if (/token.*(expired|invalid)/i.test(message)) {
    return new Error('That code isn’t right, or it’s too old. Check it, or ask for a new one.');
  }
  if (/security purposes|rate limit/i.test(message)) return new Error('Please wait a minute before asking for another code.');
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
// Emails a code. It works for new and existing people.
export async function sendCode(email: string) {
  const { error } = await db().auth.signInWithOtp({ email });
  if (error) throw explain(error);
}
export async function checkCode(email: string, token: string) {
  const { error } = await db().auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw explain(error);
}
export async function logOut() {
  await db().auth.signOut({ scope: 'local' });
}
export async function deleteAccount() {
  const { data } = await db().auth.getSession();
  const id = data.session?.user.id;
  await call('delete_account');
  // Files can only be deleted once no profile uses them. The login still works for this.
  if (id) {
    await tidyFiles('photos', id);
    await tidyFiles('selfies', id);
  }
  await logOut();
}

type Bucket = 'photos' | 'selfies';
// Saves a picture under a random name and returns that name.
export async function uploadFile(bucket: Bucket, picture: Blob): Promise<string> {
  const { data } = await db().auth.getSession();
  const name = `${data.session?.user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await db().storage.from(bucket).upload(name, picture, { contentType: 'image/jpeg' });
  if (error) throw new Error('That photo didn’t upload. Check your internet and try again.');
  return name;
}
// Links that stop working after an hour. A photo you may not see has no link.
export async function fileUrls(bucket: Bucket, names: string[]): Promise<Record<string, string>> {
  if (names.length === 0) return {};
  const { data, error } = await db().storage.from(bucket).createSignedUrls(names, 3600);
  if (error) throw new Error('We couldn’t load the photos. Please try again.');
  return Object.fromEntries(data.flatMap(({ path, signedUrl }) => (path && signedUrl ? [[path, signedUrl]] : [])));
}
export async function deleteFiles(bucket: Bucket, names: string[]) {
  if (names.length === 0) return;
  const { error } = await db().storage.from(bucket).remove(names);
  if (error) throw new Error('We couldn’t delete the old photo. Please try again.');
}
// Deletes someone's own files, except the ones to keep. A leftover file is only
// clutter that nobody else can open, so a problem here doesn't stop them.
export async function tidyFiles(bucket: Bucket, id: string, keep: string[] = []) {
  const { data } = await db().storage.from(bucket).list(id);
  const unused = (data ?? []).map(({ name }) => `${id}/${name}`).filter((file) => !keep.includes(file));
  await deleteFiles(bucket, unused).catch(() => {});
}

export async function getMyProfile(): Promise<MyProfile | null> {
  const { data, error } = await db()
    .from('profiles')
    .select('id, name, birth_date, occupation, bio, gender, open_to, home, is_active, photos, interests, hometown, near_lat, near_lng, email_alerts')
    .maybeSingle();
  if (error) throw explain(error);
  return data;
}
export async function createProfile(profile: Details & { birth_date: string; home: Home; photos: string[] }) {
  const { error } = await db().from('profiles').insert(profile);
  if (error) throw explain(error);
}
export async function updateProfile(id: string, changes: Partial<Omit<MyProfile, 'id' | 'birth_date'>>) {
  const { error } = await db().from('profiles').update(changes).eq('id', id);
  if (error) throw explain(error);
}

export const discover = () => call<Person[]>('discover');
export const swipe = (target: string, liked: boolean) => call<string | null>('swipe', { target, liked });
export const resetPasses = () => call<void>('reset_passes');
export const getMatches = () => call<Match[]>('my_matches');
export const getLikes = () => call<Person[]>('my_likes');
export const getMessages = (match_id: string) => call<Message[]>('get_messages', { match_id });
export const sendMessage = (match_id: string, body: string) => call<void>('send_message', { match_id, body });
export const unmatch = (match_id: string) => call<void>('unmatch', { match_id });
export const block = (target: string) => call<void>('block_person', { target });
export const getBlocked = () => call<{ id: string; name: string }[]>('my_blocks');
export const unblock = (target: string) => call<void>('unblock_person', { target });
export const report = (target: string, reason: ReportReason, details: string) =>
  call<void>('report_person', { target, reason, details });

export type CheckStatus = { status: 'none' | 'waiting' | 'declined' | 'checked'; toReview: number; reports: number; isTeam: boolean };
export type PhotoCheck = { person: string; name: string; pose: number; photos: string[]; selfie: string };
export const getCheckStatus = () => call<CheckStatus>('photo_check_status');
export const startPhotoCheck = () => call<number>('start_photo_check');
export async function sendPhotoCheck(id: string, picture: Blob) {
  await tidyFiles('selfies', id);
  const selfie = await uploadFile('selfies', picture);
  await call<void>('send_photo_check', { selfie });
}
export const nextPhotoCheck = () => call<PhotoCheck | null>('next_photo_check');
export async function decidePhotoCheck({ person, photos, selfie }: PhotoCheck, approved: boolean) {
  await call<void>('decide_photo_check', { target: person, seen_photos: photos, seen_selfie: selfie, approved });
  await deleteFiles('selfies', [selfie]);
}

export type Report = {
  id: number;
  reason: ReportReason;
  details: string;
  at: string;
  name: string;
  by: string;
  person: string | null; // empty if they deleted their account
  photos: string[];
  occupation: string | null;
  bio: string | null;
  total: number; // how many different people reported them
  messages: { mine: boolean; body: string }[]; // "mine" means the reported person wrote it
};
export const nextReport = () => call<Report | null>('next_report');
export const decideReport = (report: number, suspend: boolean) => call<void>('decide_report', { report, suspend });
export const getSuspended = () => call<{ id: string; name: string }[]>('suspended_people');
export const restorePerson = (target: string) => call<void>('restore_person', { target });

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
