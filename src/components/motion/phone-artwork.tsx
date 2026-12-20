"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./phone-artwork.module.css";

// The PSD frame, highlights and screen homography are baked into each slide.
const slides = ["welcome", "profile", "map", "reports"].map(
  name => `/screenshots/phone-${name}.webp`,
);

export function PhoneArtwork() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const phone = host.current!;
    const viewer = phone.parentElement!;
    // Measure the stationary column, not the tilting surface.
    const column = viewer.parentElement!;
    const hover = matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)");
    function reset() {
      viewer.removeAttribute("data-tilted");
      for (const key of ["--pitch", "--yaw", "--light-x", "--light-y"]) {
        viewer.style.removeProperty(key);
      }
    }
    function follow(event: PointerEvent) {
      if (!hover.matches || event.pointerType !== "mouse") return;
      const rect = column.getBoundingClientRect();
      // Use the centered phone footprint so the empty margins don't trigger tilt.
      const x = .5 + (event.clientX - rect.left - rect.width / 2) / phone.offsetWidth;
      const y = .5 + (event.clientY - rect.top - rect.height / 2) / phone.offsetHeight;
      if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) {
        if (viewer.hasAttribute("data-tilted")) reset();
        return;
      }
      viewer.style.setProperty("--pitch", `${(0.5 - y) * 10}deg`);
      viewer.style.setProperty("--yaw", `${(x - 0.5) * 18}deg`);
      viewer.style.setProperty("--light-x", `${x * 100}%`);
      viewer.style.setProperty("--light-y", `${y * 100}%`);
      viewer.dataset.tilted = "";
    }
    const controller = new AbortController();
    const { signal } = controller;
    column.addEventListener("pointermove", follow, { signal, passive: true });
    column.addEventListener("pointerleave", reset, { signal });
    column.addEventListener("pointercancel", reset, { signal });
    window.addEventListener("blur", reset, { signal });
    hover.addEventListener("change", reset, { signal });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const target = host.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let pending = false;
    let disposed = false;
    let player: ReturnType<typeof import("./phone-model").createPlayer>;

    async function sync() {
      if (disposed) return;
      if (motion.matches) {
        player?.dispose();
        player = undefined;
        return;
      }
      if (!visible || document.hidden) return player?.pause();
      if (player) return player.play();
      if (pending) return;
      pending = true;
      try {
        const [{ createPlayer }, ...images] = await Promise.all([
          import("./phone-model"),
          ...slides.map(async src => {
            const image = new window.Image();
            image.src = src;
            await image.decode();
            return image;
          }),
        ] as const);
        if (disposed || motion.matches || !visible || document.hidden) return;
        player = createPlayer(target, images);
        player?.play();
      } catch (error) {
        console.warn("Using static VietFlood preview", error);
      } finally {
        pending = false;
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      void sync();
    });
    observer.observe(target);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      player?.dispose();
    };
  }, []);

  return (
    <div className={styles.viewer}>
      <div ref={host} data-phone-artwork="" className={styles.phone}>
        <Image src={slides[0]} alt="Màn hình chào mừng, hồ sơ, bản đồ và báo cáo của VietFlood trên iPhone"
          width={900} height={1861} unoptimized loading="eager" draggable={false} />
      </div>
    </div>
  );
}
