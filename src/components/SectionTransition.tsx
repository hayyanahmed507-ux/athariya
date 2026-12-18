"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";

// انتقال بين أقسام الصفحة: القسم القادم يصعد ويتضح مع التمرير، ويعود إذا رجعت للأعلى
export function SectionTransition({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  // من ظهور أعلى القسم أسفل الشاشة إلى بلوغه ثلثيها
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.62"] });
  const progress = useSpring(scrollYProgress, { stiffness: 180, damping: 32 });
  const opacity = useTransform(progress, [0, 1], [0.35, 1]);
  const y = useTransform(progress, [0, 1], [56, 0]);
  const scale = useTransform(progress, [0, 1], [0.97, 1]);

  return (
    // الغلاف الخارجي ثابت: نقيس منه حتى لا تغير الحركة القياس نفسه
    <div ref={ref}>
      <motion.div style={reduced ? undefined : { opacity, y, scale }}>{children}</motion.div>
    </div>
  );
}
