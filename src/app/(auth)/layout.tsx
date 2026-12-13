import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRightIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { AuthPageMotion } from "@/components/motion/auth-motion";
import styles from "@/features/auth/components/auth-experience.module.css";

type AuthLayoutProps = {
  children: ReactNode;
};

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <AuthPageMotion className={styles.page}>
      <header className="border-b border-border bg-card" data-auth-motion="header">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link href="/" className="flex min-h-11 items-center gap-2 font-bold sm:text-lg" aria-label="VietFlood — về trang chủ">
            <span className="grid size-8 place-items-center rounded-xl bg-primary text-primary-foreground"><ShieldCheckIcon className="size-6" aria-hidden="true" /></span>
            VietFlood
          </Link>
          <div className="flex items-center gap-2 sm:gap-5">
            <Link href="/" className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary sm:text-sm">Về trang chủ <ArrowUpRightIcon className="size-4" aria-hidden="true" /></Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
      <footer className="mx-auto flex w-full max-w-7xl flex-wrap justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:px-6">
        <span>VietFlood · Cùng chủ động trước mùa nước</span>
        <span>Thông tin rõ ràng cho mỗi quyết định.</span>
      </footer>
    </AuthPageMotion>
  );
}