"use client";

import { motion, useScroll, useSpring } from "motion/react";

// خط رفيع أعلى الصفحة يبين تقدم القراءة
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  return <motion.div aria-hidden="true" className="fixed inset-x-0 top-0 z-[1500] h-1.5 origin-right bg-gold" style={{ scaleX }} />;
}
