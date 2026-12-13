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
  LandingPulseMarker, LandingReveal, LandingStagger,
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
        <div className="mx-auto flex min-h-[72px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-11 shrink-0 items-center gap-2.5 font-bold" aria-label="Trang chủ VietFlood">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground"><ShieldCheckIcon className="size-6" aria-hidden="true" /></span>
            <span className="text-lg">VietFlood<span className="mt-0.5 hidden text-[9px] uppercase tracking-[0.18em] text-muted-foreground sm:block">Cùng cộng đồng ứng phó</span></span>
          </Link>
          <nav className="hidden items-center gap-2 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center text-sm font-semibold text-muted-foreground lg:flex" aria-label="Điều hướng trang giới thiệu">
            <Button asChild variant="ghost" className="px-2"><a href="#features">Năng lực</a></Button><Button asChild variant="ghost" className="px-2"><a href="#roles">Cộng đồng</a></Button><Button asChild variant="ghost" className="px-2"><a href="#workflow">Cách hoạt động</a></Button>
          </nav>
          <div className="flex min-w-0 items-center gap-2"><ThemeToggle /><LandingAuthActions placement="header" /></div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="relative isolate overflow-hidden border-b border-border">
          <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-12">
            <LandingHeroMotion className="min-w-0 max-w-xl">
              <p className="mb-3 text-sm font-semibold text-primary">Ứng phó ngập lụt cùng VietFlood</p>
              <h1 className="text-balance text-[clamp(1.75rem,9vw,2.25rem)] leading-[1.2] font-bold tracking-tight sm:text-5xl lg:text-[clamp(2.5rem,3.6vw,3rem)]">Theo dõi ngập lụt.<br /><span className="text-primary">Cùng nhau an toàn.</span></h1>
              <p className="mt-4 max-w-md text-base leading-7 text-pretty text-muted-foreground">Xem mưa và gió trên bản đồ. Khi ở nơi an toàn, bạn có thể gửi vị trí và hình ảnh để đội ứng cứu nắm tình hình.</p>
              <div className="mt-6 flex flex-wrap items-center gap-3 [&_a]:max-w-full [&_a]:whitespace-normal"><Button asChild size="lg"><Link href="/trang-chu"><MapPinIcon aria-hidden="true" />Mở bản đồ hiện trường<ArrowRightIcon aria-hidden="true" /></Link></Button><div className="[&_a]:bg-transparent [&_a]:text-primary [&_a]:shadow-none [&_a:hover]:bg-accent"><LandingAuthActions placement="hero" /></div></div>
              <p className="mt-4 text-xs leading-5 text-muted-foreground">Đăng nhập để gửi báo cáo và sử dụng các công cụ theo vai trò.</p>
            </LandingHeroMotion>
            <LandingHeroMotion className="min-w-0" direction="left" delay={0.12}>
              <div className="overflow-hidden rounded-2xl border border-[#24465b] bg-[var(--operations-navy)] text-white" data-testid="landing-operations-preview">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 p-4 sm:p-5">
                  <h2 className="text-base font-semibold">Hiện trường và điểm hỗ trợ</h2>
                  <span className="text-xs font-semibold text-[var(--operations-teal)]">GIAO DIỆN MINH HỌA</span>
                </div>
                <div className="operations-grid relative aspect-[5/3] overflow-hidden" aria-label="Sơ đồ minh họa vị trí báo cáo, không phải dữ liệu trực tiếp" role="img">
                  <svg viewBox="0 0 600 360" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <path d="M-30 230L110 160 240 185 330 50 630 90" fill="none" stroke="#173e53" strokeWidth="100" />
                    <path d="M-30 230L110 160 240 185 330 50 630 90" fill="none" stroke="#25647a" strokeWidth="2" />
                    <path d="M340 -30C270 100 390 130 320 240S340 340 300 400" fill="none" stroke="#12546a" strokeWidth="55" />
                    <g fill="none" stroke="#598496" strokeWidth="2" opacity=".45"><path d="M0 85L600 280M-40 320L630 150M160 0L40 360M470 0L400 360M0 40L600 100M30 220L550 360" /></g>
                    <g fill="none" stroke="#57e0cf" strokeWidth="2" strokeDasharray="6 6"><path d="M170 110L240 185 400 240" /></g>
                    <g fill="#b0ceda" fontSize="11" fontFamily="sans-serif"><text x="45" y="250">KHU DÂN CƯ</text><text x="420" y="65">ĐIỂM HỖ TRỢ</text><text x="350" y="180" transform="rotate(70 350 180)">SÔNG</text></g>
                  </svg>
                  <LandingPulseMarker className="left-[28%] top-[29%] bg-[#ff876f] shadow-[0_0_0_8px_#ff876f22]" />
                  <LandingPulseMarker className="left-[65%] top-[64%] bg-[#57e0cf] shadow-[0_0_0_8px_#57e0cf22]" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-x-4 gap-y-1 bg-[var(--operations-navy)] px-4 py-2 text-xs"><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#ff876f]" />Cần xác minh</span><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#57e0cf]" />Điểm hỗ trợ</span></div>
                </div>
                <div className="grid gap-3 border-t border-white/10 p-4 sm:grid-cols-2 sm:p-5"><div><p className="text-xs font-semibold text-white/60">Luồng phối hợp</p><p className="mt-2 text-sm font-bold">Ghi nhận → Xác minh → Hỗ trợ</p><div className="mt-3 h-1 rounded-full bg-white/10"><LandingProgressBar width="68%" /></div></div><p className="text-xs leading-5 text-white/80">Sơ đồ mô tả cách phối hợp. Không hiển thị số liệu sự cố hoặc vị trí thực tế.</p></div>
              </div>
            </LandingHeroMotion>
          </div>
        </section>
        <section id="features" className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:py-20">
          <LandingReveal><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Một không gian · Bốn kết nối</p><h2 className="mt-3 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">Từ quan sát hiện trường<br className="hidden sm:block" /> đến phối hợp ứng cứu.</h2></LandingReveal>
          <LandingStagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map(({ title, icon: Icon, href, description }, index) => <LandingMotionItem key={href} className="h-full"><Card className="h-full"><CardContent className="flex h-full flex-col p-5"><div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-6" aria-hidden="true" /></span><span className="text-xs font-bold tabular-nums text-muted-foreground">0{index + 1}</span></div><h3 className="mt-5 text-base font-bold">{title}</h3><p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{description}</p><Button asChild variant="ghost" className="mt-5 justify-start px-0 text-primary"><Link href={href}>Khám phá<ArrowRightIcon className="size-4" aria-hidden="true" /><span className="sr-only">: {title}</span></Link></Button></CardContent></Card></LandingMotionItem>)}</LandingStagger>
        </section>
        <section id="roles" className="border-y border-border bg-card">
          <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[.75fr_1.25fr] lg:gap-16 lg:py-20">
            <LandingReveal><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Cùng một mục tiêu</p><h2 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">Mỗi vai trò.<br />Một phần của ứng cứu.</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">Công cụ phù hợp với nhiệm vụ, quyền truy cập phù hợp với trách nhiệm. Người dân, đội ứng cứu và quản trị viên cùng phối hợp trên VietFlood.</p></LandingReveal>
            <LandingStagger className="space-y-3">{roles.map(({ title, icon: Icon, number, description }) => <LandingMotionItem key={title}><div className="flex gap-4 rounded-xl border border-border bg-background/60 p-5"><span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-6" aria-hidden="true" /></span><div className="min-w-0"><h3 className="font-bold"><span className="mr-2 text-xs text-primary">{number}</span>{title}</h3><p className="mt-1.5 text-sm leading-6 text-muted-foreground">{description}</p></div></div></LandingMotionItem>)}</LandingStagger>
          </div>
        </section>
        <section id="workflow" className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:py-20">
          <LandingReveal><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Quy trình ứng phó</p><h2 className="mt-3 text-3xl font-bold sm:text-4xl">Thông tin đi cùng hành động.</h2></LandingReveal>
          <LandingStagger className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([title, description], index) => <LandingMotionItem key={title}><div className="border-t-2 border-primary/25 pt-5"><span className="text-xs font-bold text-primary">BƯỚC 0{index + 1}</span><h3 className="mt-3 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p></div></LandingMotionItem>)}</LandingStagger>
          <LandingReveal className="mt-12 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[var(--operations-navy)] p-6 text-white sm:p-8"><div><h2 className="text-2xl font-bold">Sẵn sàng khi cộng đồng cần.</h2><p className="mt-2 text-sm leading-6 text-white/70">Bắt đầu bằng một thông tin chính xác, từ một vị trí an toàn.</p></div><div className="flex flex-wrap gap-3"><LandingAuthActions placement="workflow" /></div></LandingReveal>
        </section>
      </main>
      <footer className="border-t border-border bg-card"><div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-6 px-4 py-7 text-xs text-muted-foreground sm:px-6"><div><p className="text-sm font-bold text-foreground">VietFlood</p><p className="mt-1.5">Kết nối thông tin. Phối hợp ứng cứu. Vì cộng đồng.</p></div><nav className="flex flex-wrap gap-4 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:min-w-11 [&_a]:items-center" aria-label="Liên kết cuối trang"><Link href="/trang-chu" className="hover:text-primary">Bản đồ</Link><Link href="/bao-cao" className="hover:text-primary">Báo cáo</Link><Link href="/huong-dan" className="hover:text-primary">Hướng dẫn</Link></nav></div></footer>
    </div>
  );
}