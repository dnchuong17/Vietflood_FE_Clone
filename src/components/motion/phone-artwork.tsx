"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

export function PhoneArtwork() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current!;
    const image = host.parentElement!.querySelector("img")!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let generation = 0;
    let phone: ReturnType<typeof import("./phone-model").createPhone> | undefined;

    async function update() {
      const token = ++generation;
      if (motion.matches) {
        phone?.dispose();
        phone = undefined;
        return;
      }
      if (!visible || document.hidden) return phone?.pause();
      if (phone) return phone.resume();
      try {
        const [{ createPhone }] = await Promise.all([import("./phone-model"), image.decode()]);
        if (token !== generation) return;
        phone = createPhone(host,image);
        phone?.resume();
      } catch (error) {
        console.warn("3D unavailable; keeping the native screenshot.", error);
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
      phone?.dispose();
    };
  }, []);
  return (
    <div className="absolute inset-0 grid place-items-center [container-type:size]">
      <div className="relative aspect-[78/163.4] h-[min(89cqh,147cqw)] rotate-6 rounded-[18%/8.6%] bg-black ring-2 ring-slate-400 shadow-xl [&:has(+div[data-ready])]:invisible">
        <Image src="/screenshots/vietflood-welcome.png" alt="Màn hình chào mừng của ứng dụng VietFlood" width={1320} height={2868} unoptimized loading="eager"
          className="absolute inset-x-[3.3%] inset-y-[1.55%] w-[93.4%] rounded-[16%/7.4%]" />
      </div>
      <div ref={ref} aria-hidden="true" data-phone-artwork="" className="pointer-events-none absolute inset-0 opacity-0 data-[ready]:opacity-100 drop-shadow-[0_16px_18px_rgba(9,43,80,0.2)]" />
    </div>
  );
}