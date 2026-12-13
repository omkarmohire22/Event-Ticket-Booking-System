import { useEffect, useReducer } from "react";

const MAX_TIMEOUT_DELAY = 2_147_000_000;

export function useEventStartRefresh(
  dateTimes: readonly (string | null | undefined)[],
): void {
  const [, refresh] = useReducer((revision: number) => revision + 1, 0);
  const dateTimesKey = dateTimes.map((dateTime) => dateTime ?? "").join("|");

  useEffect(() => {
    let timeoutId: number | undefined;

    function scheduleNextStart() {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);

      const now = Date.now();
      const nextStart = dateTimesKey
        .split("|")
        .map((dateTime) => Date.parse(dateTime))
        .filter((timestamp) => Number.isFinite(timestamp) && timestamp > now)
        .sort((left, right) => left - right)[0];

      if (nextStart === undefined) return;

      // Re-arm long waits because browsers clamp very large timeout delays.
      timeoutId = window.setTimeout(
        () => {
          refresh();
          scheduleNextStart();
        },
        Math.min(nextStart - now, MAX_TIMEOUT_DELAY),
      );
    }

    function refreshWhenResumed() {
      refresh();
      scheduleNextStart();
    }

    scheduleNextStart();
    window.addEventListener("focus", refreshWhenResumed);
    document.addEventListener("visibilitychange", refreshWhenResumed);

    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      window.removeEventListener("focus", refreshWhenResumed);
      document.removeEventListener("visibilitychange", refreshWhenResumed);
    };
  }, [dateTimesKey]);
}
