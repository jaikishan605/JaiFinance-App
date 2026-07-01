// Extremely small pub/sub so screens re-fetch when data mutates without
// hauling in a global store library.
type Listener = () => void;
const listeners = new Set<Listener>();

export const dataBus = {
  emit() {
    listeners.forEach((l) => {
      try {
        l();
      } catch {}
    });
  },
  subscribe(fn: Listener) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

import { useEffect, useRef, useState } from "react";

export function useDataRefresh() {
  const [tick, setTick] = useState(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    const unsub = dataBus.subscribe(() => {
      if (mounted.current) setTick((t) => t + 1);
    });
    return () => {
      mounted.current = false;
      unsub();
    };
  }, []);
  return tick;
}
