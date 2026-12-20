"use client";

import { Alert, Flex, Typography } from "antd";
import type { ReactNode } from "react";

type OperationsBannerProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  className?: string;
};

/** Operational context using Ant's native information surface. */
export function OperationsBanner({ eyebrow, title, description, children, className }: OperationsBannerProps) {
  return <section className={className} aria-label={eyebrow}>
    <Alert type="info" showIcon title={<h2 style={{ margin: 0, fontSize: "inherit", fontWeight: "inherit" }}>{title}</h2>} description={<Flex vertical gap={8}>
      <Typography.Text type="secondary">{eyebrow}</Typography.Text>
      <div>{description}</div>
      {children && <Flex wrap gap={8}>{children}</Flex>}
    </Flex>} />
  </section>;
}