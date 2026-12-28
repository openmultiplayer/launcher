import { useLayoutEffect, useState } from "react";

export const MODAL_EXIT_MS = 120;

export function useModalPresence(visible: boolean, duration = MODAL_EXIT_MS) {
  const [mounted, setMounted] = useState(visible);

  useLayoutEffect(() => {
    if (visible) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    const timeout = window.setTimeout(() => setMounted(false), duration);
    return () => window.clearTimeout(timeout);
  }, [visible, mounted, duration]);

  return { mounted, closing: mounted && !visible };
}
