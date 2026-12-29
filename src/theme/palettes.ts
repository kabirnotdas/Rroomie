// Every colour Roomie uses outside the drawings: black, white and marigold.
// Change one here and it changes everywhere, on the website and in the app.
const light = {
  background: '#FFFFFF',
  card: '#FFFFFF', // surfaces that sit on the background
  scene: '#F1F1F0', // behind the house
  soft: '#F1F1F0', // unselected answers and other people's messages
  outline: '#CFCFCD',
  primary: '#151515', // main buttons and selected answers
  primaryPressed: '#3A3A3A',
  onPrimary: '#FFFFFF',
  accent: '#FFB31F', // marigold: likes, matches and the welcome page
  accentPressed: '#EFA20A',
  onAccent: '#151515',
  text: '#151515',
  textMuted: '#636361',
  danger: '#B3261E',
  dangerSoft: '#FBEEEC',
};
export type ColorName = keyof typeof light;
const dark: Record<ColorName, string> = {
  background: '#131313',
  card: '#1E1E1E',
  scene: '#1E1E1E',
  soft: '#292929',
  outline: '#4A4A4A',
  primary: '#F4F4F2',
  primaryPressed: '#D2D2D0',
  onPrimary: '#151515',
  accent: '#FFB31F',
  accentPressed: '#FFC655',
  onAccent: '#151515',
  text: '#F4F4F2',
  textMuted: '#AEAEAB',
  danger: '#FFB4AB',
  dangerSoft: '#352220',
};
export const palettes = { light, dark };
