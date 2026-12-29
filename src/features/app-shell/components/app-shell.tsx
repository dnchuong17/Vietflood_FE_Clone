"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, type ComponentType, type SVGProps } from "react";
import {
  BookOpenIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentCheckIcon,
  DocumentTextIcon,
  MapIcon,
  LifebuoyIcon,
  RadioIcon,
  UserCircleIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";

import { LoadingBar } from "@/components/feedback/loading-bar";
import { MotionEnter } from "@/components/motion/gsap-motion";
import { Button } from "@/components/ui/button";
import type { UserRole } from "@/features/auth/lib/roles";
import { getUserRoleLabel, normalizeRole } from "@/features/auth/lib/roles";
import { useAuthIdentityState } from "@/features/auth/lib/use-auth-identity";
import { getDefaultRouteForRole } from "@/features/app-shell/lib/tabs";
import { getWorkspaceContext } from "@/features/app-shell/lib/workspace-context";

type AppShellProps = {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  title?: string;
};

type HeroIcon = ComponentType<SVGProps<SVGSVGElement>>;

const ROUTE_TITLE_ICONS: Record<string, HeroIcon> = {
  "/trang-chu": MapIcon,
  "/bao-cao": DocumentTextIcon,
  "/theo-doi": RadioIcon,
  "/cuu-tro": LifebuoyIcon,
  "/su-co": LifebuoyIcon,
  "/phan-cong": ClipboardDocumentCheckIcon,
  "/nguoi-dung": UserGroupIcon,
  "/ho-so": UserCircleIcon,
  "/chat": ChatBubbleLeftRightIcon,
  "/huong-dan": BookOpenIcon,
};

export function AppShell({ children, allowedRoles, title }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { identity, hasRestoredIdentity } = useAuthIdentityState();
  const role = normalizeRole(identity?.role);
  const isAllowed = role && (!allowedRoles || allowedRoles.includes(role));
  const isMap = pathname === "/trang-chu";
  const context = getWorkspaceContext(pathname);
  const TitleIcon = title
    ? ROUTE_TITLE_ICONS[
        Object.keys(ROUTE_TITLE_ICONS).find((route) => pathname.startsWith(route)) ??
          ""
      ]
    : null;

  useEffect(() => {
    if (!hasRestoredIdentity) {
      return;
    }

    if (!identity || !role) {
      router.replace("/dang-nhap");
      return;
    }

    if (allowedRoles && !allowedRoles.includes(role)) {
      router.replace(getDefaultRouteForRole(role));
    }
  }, [allowedRoles, hasRestoredIdentity, identity, role, router]);

  if (!hasRestoredIdentity || !identity || !role || !isAllowed) {
    return (
      <main id="main-content" tabIndex={-1} className="min-h-[calc(100vh-var(--navbar-height))] bg-background px-4 pt-[var(--navbar-height)]">
        <div className="mx-auto grid min-h-[calc(100vh-var(--navbar-height))] max-w-xl place-items-center">
          <LoadingBar
            title="Đang kiểm tra quyền truy cập..."
            description="Đang khôi phục phiên và xác minh quyền vào khu vực này."
          />
        </div>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="operations-surface min-h-dvh bg-background pb-[calc(max(6rem,var(--mobile-tab-height,0px))+env(safe-area-inset-bottom))] pt-[var(--navbar-height)] text-foreground lg:pb-8">
      <MotionEnter
        distance={0}
        className="mx-auto w-full max-w-[1440px] px-3 py-3 sm:px-5 lg:py-4 [&>.workspace-header]:mb-4 [&>.workspace-header]:gap-2 [&>.workspace-header]:pb-3"
      >
        {title ? (
          <div className="workspace-header">
            <div className="flex min-w-0 items-center gap-3 sm:flex-1 sm:basis-72">
              {TitleIcon ? (
                <span className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--atlas-shore)] text-[var(--atlas-teal)] sm:flex">
                  <TitleIcon className="size-5" aria-hidden="true" />
                </span>
              ) : null}
              <div className="min-w-0">
                <p className="hidden text-xs font-semibold tracking-wide text-[var(--atlas-teal)] sm:block">
                  {context.label} · {getUserRoleLabel(role)}
                </p>
                <h1 className="workspace-title sm:mt-1">{title}</h1>
                {!isMap && <p className={`workspace-description mt-1! ${pathname === "/theo-doi" ? "" : "hidden lg:block"}`}>{context.description}</p>}
              </div>
            </div>
            <nav className="flex max-w-full flex-wrap items-center gap-2 max-sm:w-full max-sm:[&_a]:flex-auto max-sm:[&_a]:px-2!" aria-label="Thao tác nhanh">
              {!isMap ? <Button asChild variant="outline" size="sm"><Link href="/trang-chu" prefetch={false}><MapIcon aria-hidden="true" /><span>Bản đồ<span className="max-sm:sr-only"> hiện trường</span></span></Link></Button> : null}
              {pathname !== "/huong-dan" ? (
                <Button asChild variant="outline" size="sm"><Link href="/huong-dan" prefetch={false}><BookOpenIcon aria-hidden="true" />Hướng dẫn</Link></Button>
              ) : null}
              {role === "citizen" && !isMap && !pathname.startsWith("/bao-cao") ? (
                <Button asChild size="sm"><Link href="/bao-cao" prefetch={false}><DocumentTextIcon aria-hidden="true" />Báo cáo sự cố</Link></Button>
              ) : null}
            </nav>
          </div>
        ) : null}
        {children}
      </MotionEnter>
    </main>
  );
}