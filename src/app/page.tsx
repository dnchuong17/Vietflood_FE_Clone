import Image from "next/image";
import { RiverArtwork } from "@/components/motion/river-artwork";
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
        <section className="atlas-hero relative isolate text-foreground">
          <div data-river-hero="" className="grid min-h-[calc(100dvh-65px)] grid-rows-[auto_1fr] lg:grid-cols-[45%_55%] lg:grid-rows-1 min-[640px]:landscape:grid-cols-2 min-[640px]:landscape:grid-rows-1 lg:landscape:grid-cols-[45%_55%]">
          <LandingHeroMotion className="relative z-10 mx-auto w-full max-w-xl px-4 pt-4 [@media(max-height:620px)]:pt-2 sm:px-6 sm:pt-6 min-[640px]:landscape:my-auto min-[640px]:landscape:py-2 lg:my-auto lg:mr-0 lg:py-10 [@media(max-height:520px)]:px-3!">
            <p className="mb-3 max-[401px]:sr-only [@media(max-height:520px)]:sr-only flex items-center gap-2 text-sm font-semibold text-[var(--atlas-teal)]">
              <SignalIcon className="size-5" aria-hidden="true" />Ứng phó ngập lụt cùng VietFlood
            </p>
            <h1 className="text-[clamp(1.7rem,8.5vw,3.25rem)] leading-[1.2] font-bold tracking-tight min-[640px]:landscape:text-[clamp(1.55rem,3.45vw,3.25rem)] lg:text-[clamp(2rem,3.45vw,3.25rem)]">
              Theo dõi ngập lụt.<br /><span className="text-[var(--atlas-teal)]">Cùng nhau an toàn.</span>
            </h1>
            <p className="mt-3 [@media(max-height:620px)]:mt-1 max-w-md text-pretty text-sm leading-5 sm:text-base sm:leading-7 [@media(max-height:520px)]:text-sm! [@media(max-height:520px)]:leading-5! text-muted-foreground">Xem mưa và gió trên bản đồ. Khi ở nơi an toàn, bạn có thể gửi vị trí và hình ảnh để đội ứng cứu nắm tình hình.</p>
            <div className="mt-4 [@media(max-height:620px)]:mt-2 flex flex-wrap items-center gap-2 [&_a]:max-w-full [&_a]:whitespace-normal [@media(max-height:520px)]:[&_a]:px-2! [@media(max-height:520px)]:[&_a]:text-sm! [@media(max-height:520px)]:[&_svg]:hidden">
              <Button asChild size="lg">
                <Link href="/trang-chu"><MapPinIcon aria-hidden="true" />Mở bản đồ hiện trường<ArrowRightIcon aria-hidden="true" /></Link>
              </Button>
              <LandingAuthActions placement="hero" />
            </div>
            <p className="mt-2 text-xs leading-4 text-muted-foreground">Đăng nhập để gửi báo cáo và sử dụng các công cụ theo vai trò.</p>
          </LandingHeroMotion>
          <LandingHeroMotion className="relative my-3 [@media(max-height:620px)]:my-1 mx-3 min-w-0 sm:mx-6 min-[640px]:landscape:mx-3 lg:my-8 lg:ml-3 lg:mr-10" direction="left" delay={0.12}>
            <div className="relative flex h-full min-h-48 flex-col justify-between gap-4 p-2 lg:p-6 text-white" data-testid="landing-operations-preview">
              <Link href="/trang-chu" aria-label="Xem bản đồ hiện trường" className="atlas-map group absolute inset-0 overflow-hidden rounded-3xl">
                <div role="img" aria-label="Sơ đồ minh họa vị trí báo cáo, không phải dữ liệu trực tiếp" className="absolute inset-0 [&:has([data-ready])>div[data-motion]]:hidden">
                  <svg viewBox="0 0 800 500" className="size-full" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                      <pattern id="river-district" width="108" height="86" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
                        <rect width="108" height="86" fill="#fffef8" />
                        <rect x="3" y="3" width="58" height="36" rx="4" fill="#dce7e4" />
                        <rect x="66" y="3" width="39" height="36" rx="4" fill="#e9e8d8" />
                        <rect x="3" y="44" width="102" height="39" rx="4" fill="#e4ebe9" />
                        <path d="M24 4V38 M42 44V82 M67 44V82" stroke="#fff" strokeWidth="3" />
                      </pattern>
                      <path id="river-channel" d="M-60 450 C150 420 246 210 380 257 S585 290 594 161 S740 49 872 10" />
                      <path id="crossings" d="M-20 110 L265 180 425 93 820 344 M110 530 L265 180 190 -40 M420 520 L564 290 655 70 612 -30" />
                    </defs>
                    <rect width="800" height="500" fill="url(#river-district)" />
                    <path fill="#aedcbd" d="M0 203L117 167 198 216 168 292 0 334ZM370 0H506L459 97 382 68ZM659 316L800 362V500H740Z" />
                    <g fill="none">
                      <path d="M425 284 Q368 422 238 550 M528 219 Q460 218 353 -42" stroke="#7ecde0" strokeWidth="22" />
                      <use href="#river-channel" stroke="#fff" strokeWidth="104" />
                      <use href="#river-channel" stroke="#63c5dd" strokeWidth="94" />
                      <use href="#river-channel" stroke="#1688b0" strokeWidth="64" />
                      <use href="#river-channel" stroke="#8ce3ee" strokeWidth="2" strokeDasharray="14 12" />
                      <use href="#crossings" stroke="#a7bdbf" strokeWidth="19" />
                      <use href="#crossings" stroke="#fffdf8" strokeWidth="14" />
                      <path d="M268 180L425 93 611 211 564 290" stroke="#064a76" strokeWidth="5" strokeDasharray="10 7" />
                    </g>
                  </svg>
                  <LandingPulseMarker className="top-[36%] left-[33.5%] -mt-1.5 -ml-1.5 bg-[#cc5216] ring-2 ring-white shadow-[0_0_0_18px_#ff986633]" />
                  <LandingPulseMarker className="top-[58%] left-[70.5%] -mt-1.5 -ml-1.5 bg-[#007870] ring-2 ring-white shadow-[0_0_0_18px_#36e7ce33]" />
                  <RiverArtwork />
                </div>
                <ArrowRightIcon className="absolute top-4 right-4 size-11 rounded-full border border-white/50 bg-[#0B304F] text-white p-3 group-hover:bg-[#0958d9] lg:top-8 lg:right-8" aria-hidden="true" />
              </Link>
              <div className="pointer-events-none relative mr-12 w-fit rounded-lg bg-[#0B304F] px-3 py-2 max-sm:leading-tight">
                <p className="text-xs font-semibold tracking-wider text-[#91caff] max-lg:sr-only">GIAO DIỆN MINH HỌA</p>
                <p className="text-xs">Không phải dữ liệu trực tiếp</p>
                <h2 className="mt-1 text-sm font-semibold max-lg:sr-only">Hiện trường và điểm hỗ trợ</h2>
              </div>
              <div className="pointer-events-none relative flex w-fit flex-wrap gap-x-4 gap-y-1 rounded-lg bg-card text-foreground px-3 py-2 text-xs">
                <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#cc5216]" />Cần xác minh</span>
                <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#007870]" />Điểm hỗ trợ</span>
              </div>
            </div>
          </LandingHeroMotion>
          </div>
          <div className="col-span-full border-t border-white/15 bg-[#0B304F] text-white">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 text-xs sm:px-8">
              <span className="font-semibold text-[#91caff]">Luồng phối hợp</span>
              <strong>Ghi nhận → Xác minh → Hỗ trợ</strong>
              <div className="hidden min-w-20 flex-1 rounded-full bg-white/15 lg:block"><LandingProgressBar width="100%" className="bg-[#5CE1D3]" /></div>
              <p className="leading-5 text-blue-100">Sơ đồ mô tả cách phối hợp. Không hiển thị số liệu sự cố hoặc vị trí thực tế.</p>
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