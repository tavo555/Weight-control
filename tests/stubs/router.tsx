import { useSyncExternalStore } from 'react';

type Params = Record<string, string | undefined>;

export const routerCalls: [string, unknown][] = [];

let params: Params = {};
const listeners = new Set<() => void>();

/** Like a navigation that changes the screen's params: subscribed screens re-render. */
export function setSearchParams(next: Params) {
  params = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLocalSearchParams() {
  return useSyncExternalStore(subscribe, () => params);
}

export const router = {
  push: (to: unknown) => routerCalls.push(['push', to]),
  navigate: (to: unknown) => routerCalls.push(['navigate', to]),
  back: () => routerCalls.push(['back', null]),
  dismissTo: (to: unknown) => routerCalls.push(['dismissTo', to]),
  replace: (to: unknown) => routerCalls.push(['replace', to]),
  setParams: (changes: Params) => {
    routerCalls.push(['setParams', changes]);
    setSearchParams({ ...params, ...changes });
  },
};

export function useRouter() {
  return router;
}
