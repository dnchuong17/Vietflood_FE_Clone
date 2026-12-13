import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRightIcon, MapPinIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

type AuthFormCardProps = {
  title: string;
  description: string;
  mode: "login" | "register";
  note?: string;
  children: ReactNode;
};

export function AuthFormCard({ title, description, mode, note, children }: AuthFormCardProps) {
  const isRegister = mode === "register";

  return (
    <div className={`w-full min-w-0 ${isRegister ? "max-w-3xl" : "max-w-lg"}`} data-auth-motion="frame">
      <Card className="shadow-lg shadow-primary/5">
        <CardHeader className="border-b border-border sm:px-8">
          <span className="flex items-center gap-2 text-xs font-semibold tracking-wide text-primary">
            <ShieldCheckIcon className="size-5" aria-hidden="true" />
            {isRegister ? "BẮT ĐẦU VỚI VIETFLOOD" : "CHÀO MỪNG TRỞ LẠI"}
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="min-w-0 pt-5 sm:px-8 sm:pt-6">
          {children}
          {note ? <p className="mt-4 text-xs leading-5 text-muted-foreground">{note}</p> : null}
        </CardContent>
      </Card>
      <aside aria-label="Giới thiệu VietFlood" className="relative mt-4 overflow-hidden rounded-xl bg-[#0B304F] p-5 text-white sm:p-7">
        <svg aria-hidden="true" viewBox="0 0 360 200" className="pointer-events-none absolute right-0 top-0 h-full opacity-30" fill="none">
          {[12, 30, 48, 66, 84].map(width => <path key={width} d="M250 -40 C480 65 115 120 350 225" stroke="#65ded7" strokeWidth={width === 12 ? 10 : 1.5} />)}
        </svg>
        <div data-auth-motion="story" className="relative">
          <p className="text-xs font-semibold tracking-wide text-[#82EADA]">CHỦ ĐỘNG TRƯỚC MÙA NƯỚC</p>
          <h2 className="mt-2 text-lg font-semibold">{isRegister ? "Một tài khoản. Thêm sự an tâm." : "Hiểu tình hình. Hành động kịp thời."}</h2>
          <p className="mt-2 text-sm leading-6 text-blue-100">{isRegister
            ? "Tham gia cộng đồng để gửi báo cáo, theo dõi diễn biến và chia sẻ vị trí khi cần hỗ trợ."
            : "Từ bản đồ ngập đến báo cáo của bạn, mọi thông tin cần thiết nằm trong một không gian rõ ràng."}</p>
          <Link href="/trang-chu" className="mt-4 flex min-h-11 items-center gap-3 border-t border-white/20 pt-3 text-white! hover:text-blue-100! hover:underline">
            <MapPinIcon className="size-6 shrink-0 text-[#82EADA]" aria-hidden="true" />
            <span><strong className="block text-sm">Bản đồ & báo cáo</strong><small className="text-xs text-blue-100">Nắm bắt tình hình quanh bạn</small></span>
            <ArrowUpRightIcon className="ml-auto size-5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </aside>
      <p className="mt-4 flex items-start justify-center gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheckIcon className="size-5 shrink-0" aria-hidden="true" /> Dữ liệu của bạn được dùng để hỗ trợ cộng đồng.</p>
    </div>
  );
}