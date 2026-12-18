"use client";

import { motion } from "motion/react";

// أبناء يظهرون تباعًا. للمجموعات الصغيرة فقط: القوائم الطويلة تكشف كل عنصر وحده
const container = { hidden: {}, shown: { transition: { staggerChildren: 0.05 } } };
const item = {
  hidden: { opacity: 0, y: 20 },
  shown: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 210, damping: 24 } },
} as const;

type Props = { as?: "div" | "ul" | "ol" | "dl" | "li"; children: React.ReactNode; className?: string };

export function StaggerContainer({ as = "div", children, className }: Props) {
  const Tag = motion[as] as typeof motion.div;
  return (
    <Tag className={className} variants={container} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.15 }}>
      {children}
    </Tag>
  );
}

export function StaggerItem({ as = "div", children, className }: Props) {
  const Tag = motion[as] as typeof motion.div;
  return (
    <Tag className={className} variants={item}>
      {children}
    </Tag>
  );
}
