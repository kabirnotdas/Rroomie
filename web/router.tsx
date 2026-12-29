// A small stand-in for Expo Router, used only by the published web page.
// That page can only use plain #names in its address, so "/quiz/you/1"
// becomes "#quiz-you-1". The phone app keeps using the real Expo Router.
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

const toHash = (path: string) => path.split('/').filter(Boolean).join('-');
export const currentRoute = () => location.hash.slice(1);

export function useRoute() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const update = () => setRoute(currentRoute());
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return route;
}

const go = (path: string) => {
  location.hash = toHash(path);
};
const router = {
  push: go,
  dismissTo: go,
  replace: (path: string) => location.replace(`#${toHash(path)}`),
  back: () => history.back(),
  // Moves within the questions. Going back replaces the address, so the
  // browser's history doesn't fill up with repeats.
  setParams: ({ person, step }: { person: string; step: string }) => {
    const current = Number(currentRoute().split('-')[2]);
    if (Number(step) < current) router.replace(`/quiz/${person}/${step}`);
    else go(`/quiz/${person}/${step}`);
  },
};
export const useRouter = () => router;

// The route this screen was opened with. Reading the address directly could
// give an old screen the new address just before it closes.
export const RouteContext = createContext('');

export function useLocalSearchParams() {
  const [, ...rest] = useContext(RouteContext).split('-');
  return { person: rest[0], step: rest[1], id: rest.join('-') };
}

export function Redirect({ href }: { href: string }) {
  useEffect(() => router.replace(href), [href]);
  return null;
}

// The web page has no built-in top bar, so screen options are ignored.
export function Stack({ children }: { children?: ReactNode }) {
  return children;
}
Stack.Screen = (_: { options?: object }) => null;
