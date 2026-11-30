import { useEffect, useState } from "react";
import { POCKET_OFFER_START, POCKET_OFFER_END } from "@shared/pocket-offer";

// Refresh even if a customer leaves the calculator open over New Year.
export function usePricingClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const boundary = [POCKET_OFFER_START, POCKET_OFFER_END].find(t => t > now);
    const timer =
      boundary === undefined
        ? undefined
        : window.setTimeout(
            refresh,
            Math.min(boundary - Date.now() + 20, 2147483647)
          );
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [now]);
  return now;
}
