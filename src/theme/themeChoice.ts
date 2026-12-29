// Light, dark, or whatever the phone or computer uses. Remembered on this device.
export type ThemeChoice = 'auto' | 'light' | 'dark';
const key = 'roomie-theme'; // web/index.html reads it too, before the page appears

export function getTheme(): ThemeChoice {
  try {
    const saved = localStorage.getItem(key);
    return saved === 'light' || saved === 'dark' ? saved : 'auto';
  } catch {
    return 'auto';
  }
}
export function setTheme(choice: ThemeChoice) {
  document.documentElement.dataset.theme = choice;
  try {
    localStorage.setItem(key, choice);
  } catch {
    // Storage can be switched off. The choice then lasts until the page closes.
  }
}
