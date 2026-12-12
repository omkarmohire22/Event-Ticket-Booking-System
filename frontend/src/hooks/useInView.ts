import { useEffect, useRef, useState, type RefObject } from "react";

export function useInView<T extends Element>(
  observationKey: string,
  disabled = false,
): Readonly<{ ref: RefObject<T | null>; isInView: boolean }> {
  const ref = useRef<T | null>(null);
  const [visibleKey, setVisibleKey] = useState<string | null>(null);

  useEffect(() => {
    if (disabled) {
      setVisibleKey(observationKey);
      return;
    }

    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setVisibleKey(observationKey);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleKey(observationKey);
          observer.disconnect();
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [disabled, observationKey]);

  return { ref, isInView: visibleKey === observationKey };
}
