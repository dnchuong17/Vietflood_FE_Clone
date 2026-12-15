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
          width={1120} height={1314} unoptimized loading="eager" draggable={false} />
      </div>
    </div>
  );
}
