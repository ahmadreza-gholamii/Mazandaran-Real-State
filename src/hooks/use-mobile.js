import { useSyncExternalStore } from "react";

const MOBILE_BREAKPOINT = 768;
const mediaQuery = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

export function useIsMobile() {
  return useSyncExternalStore(
    (callback) => {
      const media = window.matchMedia(mediaQuery);
      media.addEventListener("change", callback);
      return () => media.removeEventListener("change", callback);
    },
    () => window.matchMedia(mediaQuery).matches,
    () => false,
  );
}
