"use client";

import { useEffect, useRef } from "react";

export function RiverArtwork() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let generation = 0;
    let town: ReturnType<typeof import("./river-town").createTown> | undefined;

    async function update() {
      const token = ++generation;
      if (motion.matches) {
        town?.dispose();
        town = undefined;
        return;
      }
      if (!visible || document.hidden) return town?.pause();
      if (town) return town.resume();
      try {
        const { createTown } = await import("./river-town");
        if (token !== generation) return;
        town = createTown(host);
        town?.resume();
      } catch (error) {
        console.warn("River illustration unavailable; keeping the static map.", error);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      void update();
    });
    observer.observe(host);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      generation++;
      observer.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      town?.dispose();
    };
  }, []);
  return <div ref={ref} aria-hidden="true" data-river-artwork="" className="pointer-events-none absolute inset-0 opacity-0 data-[ready]:opacity-100 bg-[radial-gradient(ellipse_at_48%_35%,#f7ffed,#bce9ee_70%,#98d3e0)] dark:bg-[radial-gradient(ellipse_at_48%_35%,#245471,#102c46_70%,#091e32)]" />;
}
