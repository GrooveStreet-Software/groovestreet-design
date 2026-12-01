"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { HeroMoonStatic } from "./HeroMoonStatic";

export function HeroMoon() {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (reduceMotion || failed) return;
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    import("./moonScene")
      .then(({ mountMoon }) => {
        if (cancelled) return;
        try {
          cleanup = mountMoon(container);
          setReady(true);
        } catch {
          setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      cleanup?.();
      cleanup = undefined;
    };
  }, [reduceMotion, failed]);

  if (reduceMotion || failed) {
    return <HeroMoonStatic />;
  }

  return (
    <div className="relative h-full w-full">
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
      >
        <HeroMoonStatic />
      </div>
      <div ref={containerRef} className="absolute inset-0" />
    </div>
  );
}
