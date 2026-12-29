"use client";

import Image from "next/image";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Flex, Layout, Menu } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";
import {
  ArrowLeftStartOnRectangleIcon as LogOut,
  ArrowRightEndOnRectangleIcon as LogIn,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon as FileText,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  MapIcon as Home,
  LifebuoyIcon as HeartHandshake,
  RadioIcon as RadioTower,
  UserCircleIcon as UserRound,
  UserGroupIcon as UsersRound,
} from "@heroicons/react/24/solid";

import { useGlobalAlert } from "@/components/feedback/global-alert-provider";
import { LoadingBar } from "@/components/feedback/loading-bar";
import { prefersReducedMotion } from "@/components/motion/gsap-motion";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { getTabsForRole, isTabActive } from "@/features/app-shell/lib/tabs";
import { logoutSession } from "@/features/auth/lib/api-client";
import { getAuthSessionRevision } from "@/features/auth/lib/auth-storage";
import { useAuthIdentity } from "@/features/auth/lib/use-auth-identity";
import { getUserRoleLabel, normalizeRole, type UserRole } from "@/features/auth/lib/roles";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type HeroIcon = ComponentType<SVGProps<SVGSVGElement>>;

const TAB_ICONS: Record<string, HeroIcon> = {
  "/trang-chu": Home,
  "/cuu-tro": HeartHandshake,
  "/bao-cao": FileText,
  "/theo-doi": RadioTower,
  "/nguoi-dung": UsersRound,
  "/ho-so": UserRound,
  "/chat": ChatBubbleLeftRightIcon,
};

export function StaffNavigation({ role }: { role: Exclude<UserRole, "citizen"> }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const tabs = getTabsForRole(role);
  const activeTab = tabs.find((tab) => isTabActive(tab, pathname));
  const toggleLabel = collapsed ? "Mở rộng điều hướng" : "Thu gọn điều hướng";
  const ToggleIcon = collapsed ? ChevronDoubleRightIcon : ChevronDoubleLeftIcon;

  return (
    <Layout.Sider
      theme="light"
      width={216}
      collapsedWidth={72}
      collapsible
      collapsed={collapsed}
      trigger={null}
      className="atlas-navigation hidden h-full pt-[var(--navbar-height)] lg:block!"
    >
      <nav aria-label="Điều hướng chính" className="flex h-full flex-col overflow-y-auto px-2 py-3">
        <div className={cn("mb-2 flex items-center", collapsed ? "justify-center" : "justify-between pl-3")}>
          {!collapsed && <span className="text-sm font-semibold text-muted-foreground">{getUserRoleLabel(role)}</span>}
          <Button
            variant="ghost"
            size="icon"
            aria-controls="staff-navigation"
            aria-expanded={!collapsed}
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={() => setCollapsed((value) => !value)}
          >
            <ToggleIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>
        <Menu
          id="staff-navigation"
          className="min-w-0 [&_.ant-menu-item]:flex [&_.ant-menu-item]:h-auto! [&_.ant-menu-item]:min-h-10 [&_.ant-menu-item]:items-center [&_.ant-menu-item]:leading-normal [&_.ant-menu-title-content]:whitespace-normal"
          theme="light"
          mode="inline"
          inlineCollapsed={false}


          selectedKeys={activeTab ? [activeTab.href] : []}
          onClick={({ key, domEvent }) => {
            // Keyboard activation of the menu item itself bypasses its link.
            if (!(domEvent.target instanceof Element && domEvent.target.closest("a"))) router.push(key);
          }}
          items={tabs.map((tab) => {
            const Icon = TAB_ICONS[tab.href] ?? Home;
            return {
              key: tab.href,
              title: tab.label,

              label: (
                <Link
                  href={tab.href} prefetch={false}
                  aria-label={tab.label}
                  aria-current={tab === activeTab ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 min-w-0 items-center gap-2 whitespace-normal [overflow-wrap:anywhere]",
                    collapsed ? "justify-center" : "px-3",

                  )}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  {!collapsed && tab.label}
                </Link>
              ),
            };
          })}
        />
      </nav>
    </Layout.Sider>
  );
}

export function SiteHeader({ hasSidebar = false }: { hasSidebar?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { showAlert } = useGlobalAlert();
  const identity = useAuthIdentity();
  const role = normalizeRole(identity?.role);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const bottomRef = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (!headerRef.current || prefersReducedMotion()) return;
    gsap.fromTo(headerRef.current, { y: -8 }, {
      y: 0, duration: 0.24, ease: "power2.out", clearProps: "all",
    });
  }, { scope: headerRef });

  function handleLogout() {
    setIsLoggingOut(true);
    const revocation = logoutSession();
    const revision = getAuthSessionRevision();
    void revocation.catch(() => {
      if (getAuthSessionRevision() !== revision) return;
      showAlert({
        title: "Đã đăng xuất trên thiết bị này",
        description: "Không thể xác nhận đăng xuất trên máy chủ.",
        variant: "error",
      });
    });
    showAlert({
      title: "Đã đăng xuất",
      description: "Đã xóa phiên đăng nhập trên thiết bị này.",
      variant: "info",
    });
    router.replace("/dang-nhap");
    window.setTimeout(() => setIsLoggingOut(false), 700);
  }

  const tabs = role ? getTabsForRole(role) : [];
  useEffect(() => {
    const root = document.documentElement;
    const previous = ['--navbar-height', '--mobile-tab-height'].map(name => [name, root.style.getPropertyValue(name)] as const);
    const update = () => {
      root.style.setProperty('--navbar-height', `${headerRef.current?.offsetHeight ?? 64}px`);
      root.style.setProperty('--mobile-tab-height', `${bottomRef.current?.offsetHeight ?? 0}px`);
    };
    const observer = new ResizeObserver(update);
    if (headerRef.current) observer.observe(headerRef.current);
    if (bottomRef.current) observer.observe(bottomRef.current);
    update();
    return () => { observer.disconnect(); for (const [name, value] of previous) { if (value) root.style.setProperty(name,value); else root.style.removeProperty(name); } };
  }, [tabs.length]);

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-20 border-b border-border bg-card"
        data-motion="site-header"
        data-motion-policy="prefers-reduced-motion"
      >
        <div className="mx-auto grid min-h-16 max-w-[1600px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 sm:gap-4 sm:px-6">
          <Link
            href="/" prefetch={false}
            className="inline-flex min-h-11 min-w-11 max-w-[calc(100vw-9rem)] items-center gap-2 font-bold sm:max-w-none"
            aria-label="Trang chủ VietFlood"
          >
            <Image src="/icons/vietflood.svg" alt="" width={40} height={40} unoptimized className="shrink-0" />
            <span className="grid min-w-0"><span className="truncate">{siteConfig.name}</span><span className="mt-0.5 hidden sm:block text-[9px] font-bold uppercase tracking-[0.15em] text-muted-foreground">Ứng phó ngập lụt</span></span>
          </Link>

          {tabs.length > 0 && !hasSidebar ? (
            <nav
              className="hidden min-w-0 items-center gap-1 overflow-x-auto overscroll-x-contain whitespace-nowrap px-1 [-ms-overflow-style:none] [scrollbar-width:none] lg:flex [&::-webkit-scrollbar]:hidden"
              aria-label="Điều hướng chính"
            >
              {tabs.map((tab) => {
                const active = isTabActive(tab, pathname);
                const Icon = TAB_ICONS[tab.href] ?? Home;
                return (
                  <Link
                    key={tab.href}
                    href={tab.href} prefetch={false}
                    className={cn(
                      "inline-flex min-h-11 shrink-0 items-center rounded-lg px-2.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 sm:px-3",
                      active
                        ? "bg-[var(--atlas-shore)] text-[var(--atlas-teal)]! shadow-[inset_0_-3px_currentColor]"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    <span className="ml-1.5">{tab.label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : null}

          <Flex align="center" justify="end" gap={8} className="col-start-3 min-w-0">
            <ThemeToggle />
            {identity ? (
              <span className="hidden max-w-28 truncate rounded-lg border bg-background px-2.5 py-2 text-xs font-semibold text-muted-foreground xl:inline-block" title={identity.displayName}>
                {identity.displayName}
              </span>
            ) : null}
            {identity ? (
              <Button
                type="button"
                variant="outline"
                size="sm"

                onClick={handleLogout}
                disabled={isLoggingOut}
                aria-label="Đăng xuất"
              >
                <LogOut data-icon="inline-start" className="sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {isLoggingOut ? "Đang xuất..." : "Đăng xuất"}
                </span>
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link href="/dang-nhap">
                  <LogIn data-icon="inline-start" aria-hidden="true" />
                  Đăng nhập
                </Link>
              </Button>
            )}
          </Flex>
        </div>
      </header>

      {isLoggingOut ? (
        <LoadingBar
          title="Đang đăng xuất..."
          description="Đang kết thúc phiên và đưa bạn về trang đăng nhập."
          className="fixed inset-x-0 top-[var(--navbar-height)] z-50 rounded-none border-x-0 border-t-0"
        />
      ) : null}

      {tabs.length > 0 ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
          ref={bottomRef}
          aria-label="Thanh tab di động"
        >
          <div
            className="mx-auto grid max-w-xl px-1 py-1"
            style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
          >
            {tabs.map((tab) => {
              const active = isTabActive(tab, pathname);
              const Icon = TAB_ICONS[tab.href] ?? Home;

              return (
                <Link
                  key={tab.href}
                  href={tab.href} prefetch={false}
                  className={cn(
                    "flex min-h-14 min-w-0 flex-col items-center justify-start gap-0.5 rounded-lg px-0.5 py-1 text-[11px] leading-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
                    active
                      ? "bg-[var(--atlas-shore)] text-[var(--atlas-teal)]! shadow-[inset_0_3px_currentColor]"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  <span className="min-h-7 max-w-full text-center text-balance [overflow-wrap:anywhere]">{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}
    </>
  );
}