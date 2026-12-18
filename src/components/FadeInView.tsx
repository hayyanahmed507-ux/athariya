"use client";

import { motion } from "motion/react";

// يظهر المحتوى مرة واحدة حين يصل إلى الشاشة
export function FadeInView({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: "spring", stiffness: 170, damping: 24, delay }}
    >
      {children}
    </motion.div>
  );
}
