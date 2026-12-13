import { Card, Flex } from "antd";
import {
  ClipboardDocumentListIcon as ClipboardList,
  Cog6ToothIcon as UserCog,
  LifebuoyIcon as LifeBuoy,
  ListBulletIcon as ListChecks,
  MapIcon as Map,
  PaperAirplaneIcon as Navigation,
  ShieldCheckIcon as ShieldCheck,
  UserGroupIcon as UsersRound,
  UserIcon as UserRound,
} from "@heroicons/react/24/solid";

import { Badge } from "@/components/ui/badge";
import { MotionReveal } from "@/components/motion/gsap-motion";
import { getUserRoleLabel } from "@/features/auth/lib/roles";
import { GUIDE_SECTIONS, ROLE_GUIDES } from "../lib/guide-content";

const SECTION_ICONS = [
  Map,
  ClipboardList,
  ListChecks,
  Navigation,
  UserCog,
  LifeBuoy,
] as const;

const ROLE_ICONS = {
  citizen: UserRound,
  relief: UsersRound,
  admin: ShieldCheck,
} as const;

export function UserGuide() {
  return (
    <div className="workspace-stack">
      <MotionReveal><section className="workspace-section">
        <Flex wrap align="start" justify="space-between" gap={16}>
          <div className="flex max-w-3xl flex-col gap-2">
            <Badge className="w-fit gap-1.5" variant="secondary">
              <LifeBuoy className="size-3.5" aria-hidden="true" />
              Hướng dẫn đồng bộ với ứng dụng di động
            </Badge>
            <h2 className="workspace-title">
              Hướng dẫn sử dụng VietFlood
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Hướng dẫn web này phản ánh luồng trợ giúp trên ứng dụng di động và giữ mô hình
              vai trò trong phạm vi người dân, đội cứu trợ và quản trị viên.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm font-semibold text-foreground">
            <ListChecks className="size-4" aria-hidden="true" />
            {GUIDE_SECTIONS.length} khu vực hướng dẫn
          </div>
        </Flex>
      </section></MotionReveal>

      <MotionReveal><section className="grid gap-4 xl:grid-cols-3">
        {ROLE_GUIDES.map((guide) => {
          const Icon = ROLE_ICONS[guide.role];

          return (
            <Card
              key={guide.role}
              size="small"
              className="min-w-0"
              styles={{ title: { whiteSpace: "normal" } }}
              title={
                <Flex align="center" gap={8} wrap>
                  <Icon className="size-5 text-primary" aria-hidden="true" />
                  <h3>{guide.label}</h3>
                  <Badge variant="secondary">{getUserRoleLabel(guide.role)}</Badge>
                </Flex>
              }
            >
                <p className="text-sm leading-6 text-muted-foreground">{guide.summary}</p>
                <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-primary">
                  {guide.responsibilities.map((item) => <li key={item}>{item}</li>)}
                </ul>
            </Card>
          );
        })}
      </section></MotionReveal>

      <MotionReveal><section className="grid gap-4 lg:grid-cols-2">
        {GUIDE_SECTIONS.map((section, index) => {
          const Icon = SECTION_ICONS[index] ?? ListChecks;

          return (
            <Card
              key={section.title}
              className="min-w-0"
              size="small"
              styles={{ title: { whiteSpace: "normal" } }}
              title={
                <Flex align="center" gap={8}>
                  <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  <h3>{section.title}</h3>
                </Flex>
              }
            >
              <p className="leading-6 text-muted-foreground">{section.description}</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-primary">
                {section.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </Card>
          );
        })}
      </section></MotionReveal>
    </div>
  );
}