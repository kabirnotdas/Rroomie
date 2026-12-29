// Every colour Roomie uses outside the drawings: quiet neutrals and one green accent.
// Change one here and it changes everywhere, on the website and in the app.
const light = {
  background: '#FAFBFA', // page background
  card: '#FFFFFF', // surfaces that sit on the background
  scene: '#E8EEEA', // behind the house
  soft: '#EDF2EF', // answer tiles, tags and messages
  outline: '#C3CCC7',
  primary: '#1F5A47', // main buttons and selected answers
  primaryPressed: '#174536',
  onPrimary: '#FFFFFF', // text on top of the accent
  text: '#17201C',
  textMuted: '#58635D', // supporting text
  danger: '#B3261E', // problems
  dangerSoft: '#FBEEEC', // behind blocking and reporting
};
export type ColorName = keyof typeof light;
const dark: Record<ColorName, string> = {
  background: '#101412',
  card: '#1A201D',
  scene: '#1B2420',
  soft: '#242C28',
  outline: '#46524C',
  primary: '#8CCBB2',
  primaryPressed: '#A9DCC7',
  onPrimary: '#0C2A20',
  text: '#EDF1EF',
  textMuted: '#A9B4AE',
  danger: '#FFB4AB',
  dangerSoft: '#352220',
};
export const palettes = { light, dark };
