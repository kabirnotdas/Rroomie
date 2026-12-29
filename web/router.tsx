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
};
export const useRouter = () => router;

export function useLocalSearchParams() {
  const [, person, step] = useRoute().split('-');
  return { person, step };
}

export function Redirect({ href }: { href: string }) {
  useEffect(() => router.replace(href), [href]);
  return null;
}

// Lets a screen set the text in the bar at the top.
export const TitleContext = createContext<(title: string) => void>(() => {});
function Screen({ options }: { options: { title?: string } }) {
  const setTitle = useContext(TitleContext);
  const title = options.title ?? '';
  useEffect(() => {
    setTitle(title);
    return () => setTitle('');
  }, [title, setTitle]);
  return null;
}
export function Stack({ children }: { children?: ReactNode }) {
  return children;
}
Stack.Screen = Screen;
