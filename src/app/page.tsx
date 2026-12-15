import Image from "next/image";
import { PhoneArtwork } from "@/components/motion/phone-artwork";
import Link from "next/link";
import {
  ArrowRightIcon, BellAlertIcon, ClipboardDocumentListIcon,
  MapPinIcon, ShieldCheckIcon, SignalIcon, UsersIcon,
} from "@heroicons/react/24/solid";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { LandingAuthActions } from "@/features/auth/components/landing-auth-actions";
import {
  LandingHeroMotion, LandingMotionItem, LandingProgressBar,
  LandingReveal, LandingStagger,
} from "@/components/motion/landing-motion";

const roles = [
  { title: "Người dân", icon: UsersIcon, number: "01", description: "Ghi nhận ngập lụt, gửi vị trí và minh chứng. Theo dõi phản hồi cho báo cáo của bạn." },
  { title: "Đội ứng cứu", icon: SignalIcon, number: "02", description: "Xác minh sự cố, ưu tiên hàng chờ và theo dõi vị trí để phối hợp tại hiện trường." },
  { title: "Quản trị viên", icon: ShieldCheckIcon, number: "03", description: "Quản lý người dùng, phân quyền và giám sát quy trình báo cáo, cứu trợ." },
];
const features = [
  { title: "Bản đồ làm điểm xuất phát", icon: MapPinIcon, href: "/trang-chu", description: "Quan sát các lớp mưa, gió và thời tiết trên Windy trước khi di chuyển." },
  { title: "Báo cáo có ngữ cảnh", icon: ClipboardDocumentListIcon, href: "/bao-cao", description: "Gắn vị trí, danh mục và minh chứng để đội ứng cứu nắm rõ tình hình." },
  { title: "Điều phối có ưu tiên", icon: BellAlertIcon, href: "/cuu-tro", description: "Phân loại hàng chờ, xác minh thông tin và cập nhật trạng thái xử lý." },
  { title: "Kết nối vị trí trực tiếp", icon: SignalIcon, href: "/theo-doi", description: "Chủ động bật hoặc dừng chia sẻ vị trí với lực lượng đang hỗ trợ." },
];
const steps = [
  ["Ghi nhận", "Gửi vị trí, mô tả và minh chứng khi bạn ở nơi an toàn."],
  ["Xác minh", "Đội ứng cứu kiểm tra thông tin và ưu tiên ca cần hỗ trợ."],
  ["Phối hợp", "Theo dõi vị trí và điều phối lực lượng đến hiện trường."],
  ["Cập nhật", "Trạng thái xử lý được phản hồi trong từng báo cáo."],
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <a href="#main-content" className="skip-link">Chuyển đến nội dung chính</a>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-1 px-2 sm:gap-3 sm:px-6">
          <Link href="/" className="inline-flex min-h-11 shrink-0 items-center gap-2.5 font-bold" aria-label="Trang chủ VietFlood">
            <Image src="/icons/vietflood.svg" alt="" width={32} height={32} unoptimized className="shrink-0" />
            <span className="text-sm sm:text-lg">VietFlood<span className="mt-0.5 hidden text-[9px] uppercase tracking-[0.18em] text-muted-foreground sm:block">Cùng cộng đồng ứng phó</span></span>
          </Link>
          <nav className="hidden items-center gap-2 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center text-sm font-semibold text-muted-foreground lg:flex" aria-label="Điều hướng trang giới thiệu">
            <Button asChild variant="ghost" className="px-2"><a href="#features">Năng lực</a></Button><Button asChild variant="ghost" className="px-2"><a href="#roles">Cộng đồng</a></Button><Button asChild variant="ghost" className="px-2"><a href="#workflow">Cách hoạt động</a></Button>
          </nav>
          <div className="flex min-w-0 items-center gap-2"><ThemeToggle /><LandingAuthActions placement="header" /></div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="relative isolate bg-[#f1f8ff] text-foreground dark:bg-[#08192c]">
          <div data-phone-hero="" className="grid min-h-[calc(100dvh-65px)] grid-rows-[auto_1fr] lg:grid-cols-[45%_55%] lg:grid-rows-1 min-[640px]:landscape:grid-cols-2 min-[640px]:landscape:grid-rows-1 lg:landscape:grid-cols-[45%_55%]">
          <LandingHeroMotion className="relative z-10 mx-auto w-full max-w-xl px-4 pt-4 [@media(max-height:620px)]:pt-2 sm:px-6 sm:pt-6 min-[640px]:landscape:my-auto min-[640px]:landscape:py-2 lg:my-auto lg:mr-0 lg:py-10 [@media(max-height:520px)]:px-3!">
            <p className="mb-3 max-[401px]:sr-only [@media(max-height:520px)]:sr-only flex items-center gap-2 text-sm font-semibold text-[var(--atlas-teal)]">
              <SignalIcon className="size-5" aria-hidden="true" />VietFlood trên điện thoại
            </p>
            <h1 className="text-[clamp(1.7rem,8.5vw,3.25rem)] leading-[1.2] font-bold tracking-tight min-[640px]:landscape:text-[clamp(1.55rem,3.45vw,3.25rem)] lg:text-[clamp(2rem,3.45vw,3.25rem)]">
              Theo dõi ngập lụt.<br /><span className="text-[var(--atlas-teal)]">Cùng nhau an toàn.</span>
            </h1>
            <p className="mt-3 [@media(max-height:620px)]:mt-1 max-w-md text-pretty text-sm leading-5 sm:text-base sm:leading-7 [@media(max-height:520px)]:text-sm! [@media(max-height:520px)]:leading-5! text-muted-foreground">Xem bản đồ mưa gió trước khi đi. Khi đã ở nơi an toàn, gửi ảnh và vị trí ngập để đội ứng cứu biết nơi cần hỗ trợ.</p>
            <div className="mt-5 [@media(max-height:620px)]:mt-2 flex flex-wrap items-center gap-2 [&_a]:max-w-full [&_a]:whitespace-normal [@media(max-height:520px)]:[&_a]:px-2! [@media(max-height:520px)]:[&_a]:text-sm! [@media(max-height:520px)]:[&_svg]:hidden">
              <Button asChild size="lg">
                <Link href="/trang-chu"><MapPinIcon aria-hidden="true" />Mở bản đồ hiện trường<ArrowRightIcon aria-hidden="true" /></Link>
              </Button>
              <LandingAuthActions placement="hero" />
            </div>
            <p className="mt-2 text-xs leading-4 text-muted-foreground">Xem bản đồ không cần tài khoản. Đăng nhập để gửi báo cáo.</p>
          </LandingHeroMotion>
          <LandingHeroMotion className="relative my-3 [@media(max-height:620px)]:my-1 mx-3 min-w-0 sm:mx-6 min-[640px]:landscape:mx-3 lg:my-6 lg:ml-3 lg:mr-10" direction="left" delay={0.12}>
            <div className="relative h-full min-h-48" data-testid="landing-operations-preview">
              <svg viewBox="0 0 700 700" className="absolute inset-0 size-full text-[#0976cb] dark:text-[#39cbe3]" aria-hidden="true">
                <circle cx="350" cy="350" r="266" fill="currentColor" fillOpacity=".09" />
                {[282,303,326].map(r => <circle key={r} cx="350" cy="350" r={r} fill="none" stroke="currentColor" strokeOpacity=".24" strokeDasharray={r === 303 ? "3 8" : undefined} />)}
                <path d="M6 436Q124 326 250 420T514 445T694 336" stroke="currentColor" strokeOpacity=".22" fill="none" strokeWidth="3" />
                <path d="M6 468Q124 358 250 452T514 477T694 368" stroke="#11b9af" strokeOpacity=".4" fill="none" strokeWidth="5" />
                <circle cx="100" cy="220" r="10" fill="#00897b" stroke="white" strokeWidth="4" />
                <circle cx="596" cy="536" r="8" fill="#1677ff" stroke="white" strokeWidth="4" />
              </svg>
              <Link href="/trang-chu" aria-label="Xem bản đồ hiện trường" className="absolute inset-0 rounded-3xl focus-visible:outline-2 focus-visible:outline-ring">
                <PhoneArtwork />
              </Link>
            </div>
          </LandingHeroMotion>
          </div>
          <div className="col-span-full border-t border-white/15 bg-[#0B304F] text-white">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 text-xs sm:px-8">
              <span className="font-semibold text-[#91caff]">Luồng phối hợp</span>
              <strong>Ghi nhận → Xác minh → Hỗ trợ</strong>
              <div className="hidden min-w-20 flex-1 rounded-full bg-white/15 lg:block"><LandingProgressBar width="100%" className="bg-[#5CE1D3]" /></div>
              <p className="leading-5 text-blue-100">Ảnh chụp ứng dụng VietFlood trên iOS, không phải dữ liệu trực tiếp.</p>
            </div>
          </div>
        </section>
        <section id="features" className="mx-auto max-w-7xl px-4 scroll-mt-16 py-10 sm:px-6 lg:py-14">
          <LandingReveal><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Một không gian · Bốn kết nối</p><h2 className="mt-3 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">Từ quan sát hiện trường<br className="hidden sm:block" /> đến phối hợp ứng cứu.</h2></LandingReveal>
          <LandingStagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map(({ title, icon: Icon, href, description }, index) => <LandingMotionItem key={href} className="h-full"><Card className="h-full [&_.ant-card-body]:h-full"><CardContent className="flex h-full flex-col p-5 sm:pt-6"><div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-6" aria-hidden="true" /></span><span className="text-xs font-bold tabular-nums text-muted-foreground">0{index + 1}</span></div><h3 className="mt-5 text-base font-bold">{title}</h3><p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{description}</p><Button asChild variant="ghost" className="mt-5 justify-start px-0 text-primary"><Link href={href}>Khám phá<ArrowRightIcon className="size-4" aria-hidden="true" /><span className="sr-only">: {title}</span></Link></Button></CardContent></Card></LandingMotionItem>)}</LandingStagger>
        </section>
        <section id="roles" className="scroll-mt-16 border-y border-border bg-card">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[.75fr_1.25fr] lg:gap-16 lg:py-20">
            <LandingReveal><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Cùng một mục tiêu</p><h2 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">Mỗi vai trò.<br />Một phần của ứng cứu.</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">Công cụ phù hợp với nhiệm vụ, quyền truy cập phù hợp với trách nhiệm. Người dân, đội ứng cứu và quản trị viên cùng phối hợp trên VietFlood.</p></LandingReveal>
            <LandingStagger className="space-y-3">{roles.map(({ title, icon: Icon, number, description }) => <LandingMotionItem key={title}><div className="flex gap-4 rounded-xl border border-border bg-background/60 p-5"><span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-6" aria-hidden="true" /></span><div className="min-w-0"><h3 className="font-bold"><span className="mr-2 text-xs text-primary">{number}</span>{title}</h3><p className="mt-1.5 text-sm leading-6 text-muted-foreground">{description}</p></div></div></LandingMotionItem>)}</LandingStagger>
          </div>
        </section>
        <section id="workflow" className="mx-auto max-w-7xl px-4 scroll-mt-16 py-10 sm:px-6 lg:py-14">
          <LandingReveal><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Quy trình ứng phó</p><h2 className="mt-3 text-3xl font-bold sm:text-4xl">Thông tin đi cùng hành động.</h2></LandingReveal>
          <LandingStagger className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([title, description], index) => <LandingMotionItem key={title}><div className="border-t-2 border-primary/25 pt-5"><span className="text-xs font-bold text-primary">BƯỚC 0{index + 1}</span><h3 className="mt-3 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p></div></LandingMotionItem>)}</LandingStagger>
          <LandingReveal className="mt-12 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[var(--operations-navy)] p-6 text-white sm:p-8"><div><h2 className="text-2xl font-bold">Sẵn sàng khi cộng đồng cần.</h2><p className="mt-2 text-sm leading-6 text-white/70">Bắt đầu bằng một thông tin chính xác, từ một vị trí an toàn.</p></div><div className="flex min-w-0 flex-wrap gap-3 [&_a]:h-auto! [&_a]:whitespace-normal!"><LandingAuthActions placement="workflow" /></div></LandingReveal>
        </section>
      </main>
      <footer className="border-t border-border bg-card"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-7 text-xs text-muted-foreground sm:px-6"><div><p className="text-sm font-bold text-foreground">VietFlood</p><p className="mt-1.5">Kết nối thông tin. Phối hợp ứng cứu. Vì cộng đồng.</p></div><nav className="flex flex-wrap gap-4 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:min-w-11 [&_a]:items-center" aria-label="Liên kết cuối trang"><Link href="/trang-chu" className="hover:text-primary">Bản đồ</Link><Link href="/bao-cao" className="hover:text-primary">Báo cáo</Link><Link href="/huong-dan" className="hover:text-primary">Hướng dẫn</Link></nav></div></footer>
    </div>
  );
}