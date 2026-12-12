import { useEffect, useRef, useState } from "react";

import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export function AnimatedNumber({
  value,
}: Readonly<{ value: number }>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const previousValue = useRef(value);
  const [hasChanged, setHasChanged] = useState(false);

  useEffect(() => {
    if (previousValue.current === value) return;
    previousValue.current = value;
    setHasChanged(true);
  }, [value]);

  return (
    <span
      key={value}
      className={
        hasChanged && !prefersReducedMotion ? "number-enter" : undefined
      }
    >
      {value.toLocaleString()}
    </span>
  );
}
