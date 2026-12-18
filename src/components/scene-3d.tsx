"use client";

import { useEffect, useRef } from "react";

/* خلفية ثلاثية الأبعاد مرسومة على canvas دون مكتبات:
   موج النيل يمتد إلى الأفق، وأهرامات تسبح فوقه.
   التمرير يقدّم الكاميرا، وحركة المؤشر تغيّر زاوية النظر. */

const DEPTH = 26;
type Vec = [number, number, number];

// موضع كل هرم: يمين ويسار، وارتفاعات وأحجام مختلفة
const PYRAMIDS = [
  { x: -8, y: -1.2, z: 5, s: 1.9 },
  { x: 9, y: 0.6, z: 9, s: 1.4 },
  { x: -6, y: 2.6, z: 13, s: 0.9 },
  { x: 7, y: -1.6, z: 17, s: 2.2 },
  { x: -11, y: 0.8, z: 21, s: 1.6 },
  { x: 4, y: 3.2, z: 24, s: 0.8 },
];
// نقاط صغيرة متناثرة (توزيع ثابت دون عشوائية)
const MOTES = Array.from({ length: 70 }, (_, i) => ({
  x: ((i * 37) % 41) - 20,
  y: ((i * 23) % 13) - 3,
  z: (i * 17) % DEPTH,
}));

const wrap = (z: number) => (((z % DEPTH) + DEPTH) % DEPTH) + 1;

export function Scene3D() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = { x: 0, y: 0 };
    const eye = { x: 0, y: 0, scroll: window.scrollY };
    let w = 0;
    let h = 0;
    let frame = 0;

    const draw = (time: number) => {
      const t = still.matches ? 0 : time / 1000;
      // انتقال ناعم نحو موضع المؤشر والتمرير
      eye.x += (mouse.x * 2.4 - eye.x) * 0.06;
      eye.y += (-mouse.y * 1.4 - eye.y) * 0.06;
      eye.scroll += ((still.matches ? 0 : window.scrollY) - eye.scroll) * 0.08;
      const travel = t * 0.35 + eye.scroll * 0.008;

      const f = Math.max(w, h) * 0.55;
      const project = ([x, y, z]: Vec): [number, number] => [
        w / 2 + ((x - eye.x) * f) / z,
        h * 0.44 - ((y - eye.y) * f) / z,
      ];
      const fade = (z: number) => Math.max(0, Math.min(1, (DEPTH - z) / 14)) * Math.min(1, z / 3);
      const path = (points: Vec[], close = false) => {
        ctx.beginPath();
        points.forEach((p, i) => {
          const [sx, sy] = project(p);
          if (i) ctx.lineTo(sx, sy);
          else ctx.moveTo(sx, sy);
        });
        if (close) ctx.closePath();
      };

      ctx.clearRect(0, 0, w, h);
      ctx.lineJoin = "round";

      // موج النيل: خطوط عرضية تقترب مع التقدم
      for (let row = 0; row < DEPTH; row++) {
        const z = wrap(row - travel);
        const points: Vec[] = [];
        for (let x = -28; x <= 28; x += 1) {
          points.push([x, -3.4 + Math.sin(x * 0.55 + row + t) * 0.28 + Math.sin(x * 0.21 - t * 0.6) * 0.22, z]);
        }
        path(points);
        ctx.strokeStyle = `rgba(15, 76, 92, ${0.11 * fade(z)})`;
        ctx.lineWidth = Math.min(2.2, 9 / z);
        ctx.stroke();
      }

      // ذرات ذهبية
      for (const m of MOTES) {
        const z = wrap(m.z - travel);
        const [sx, sy] = project([m.x, m.y + Math.sin(t * 0.8 + m.x) * 0.3, z]);
        const r = Math.min(4, 14 / z);
        ctx.fillStyle = `rgba(176, 74, 42, ${0.2 * fade(z)})`;
        ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
      }

      // الأهرامات من الأبعد إلى الأقرب
      PYRAMIDS.map((p, i) => ({ ...p, i, d: wrap(p.z - travel) }))
        .sort((a, b) => b.d - a.d)
        .forEach((p) => {
          const turn = t * 0.25 + eye.scroll * 0.0025 + p.i;
          const y = p.y + Math.sin(t * 0.7 + p.i) * 0.25;
          const base: Vec[] = [0, 1, 2, 3].map((k) => {
            const a = turn + (k * Math.PI) / 2;
            return [p.x + Math.cos(a) * p.s, y, p.d + Math.sin(a) * p.s];
          });
          const apex: Vec = [p.x, y + p.s * 1.25, p.d];
          const faces = base.map((v, k) => [v, base[(k + 1) % 4], apex] as Vec[]);
          faces
            .map((face, k) => ({ face, k, z: (face[0][2] + face[1][2] + p.d) / 3 }))
            .sort((a, b) => b.z - a.z)
            .forEach(({ face, k }) => {
              path(face, true);
              ctx.fillStyle = `rgba(224, 166, 58, ${(0.04 + (k % 2) * 0.05) * fade(p.d)})`;
              ctx.fill();
              ctx.strokeStyle = `rgba(132, 90, 14, ${0.24 * fade(p.d)})`;
              ctx.lineWidth = 1.2;
              ctx.stroke();
            });
        });
    };

    const loop = (time: number) => {
      draw(time);
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      // عند تقليل الحركة: لقطة ثابتة واحدة
      if (still.matches) draw(0);
      else frame = requestAnimationFrame(loop);
    };
    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * scale;
      canvas.height = h * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(performance.now());
    };
    const move = (e: PointerEvent) => {
      if (still.matches) return;
      mouse.x = (e.clientX / w) * 2 - 1;
      mouse.y = (e.clientY / h) * 2 - 1;
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    still.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      still.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="scene-3d pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
