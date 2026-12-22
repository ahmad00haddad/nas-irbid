import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** false على السيرفر وأثناء أول تركيب للصفحة، ثم true. لكل ما لا يعرفه السيرفر. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
