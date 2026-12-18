"use client";

import { MotionConfig } from "motion/react";

// يحترم إعداد "تقليل الحركة" في نظام المستخدم لكل الحركات
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 260, damping: 26 }}>
      {children}
    </MotionConfig>
  );
}
