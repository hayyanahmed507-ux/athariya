"use client";

import { motion } from "motion/react";
import { useEffect } from "react";

// أول تحميل يظهر فورًا حتى لا تنتظر الصفحة تشغيل JavaScript، والانتقال بعده فقط
let hasNavigated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    hasNavigated = true;
  }, []);

  return (
    <motion.div
      initial={hasNavigated ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
