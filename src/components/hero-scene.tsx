// موجة متكررة أعرض من اللوحة لتتحرك دون انقطاع
const wave = (y: number, h: number) => `M-200 ${y}q40-${h} 80 0${"t80 0".repeat(14)}V600H-200Z`;

/* لوحة النيل بأسلوب الطباعة: ألوان مسطحة وخطوط محفورة.
   الحركة كلها بـ CSS. */
export function HeroScene() {
  return (
    <figure className="hero plate relative">
      <svg viewBox="0 0 800 600" className="block w-full" role="img" aria-label="لوحة مرسومة: فلوكة تعبر النيل أمام الأهرامات والنخيل عند الشروق">
        <rect width="800" height="600" fill="#ecdcb4" />
        {/* خطوط السماء المحفورة */}
        <path d={Array.from({ length: 17 }, (_, i) => `M0 ${24 + i * 18}H800`).join("")} stroke="#dcc791" strokeWidth="2" />
        <g className="sunrise">
          <circle cx="200" cy="230" r="86" fill="#c4683a" />
          <path d="M112 214H288M112 240H288M112 262H288M126 282H274" stroke="#ecdcb4" strokeWidth="5" />
        </g>
        {/* الأهرامات: وجه مضيء ووجه في الظل */}
        <path d="M230 402L400 190l170 212z" fill="#e0a63a" />
        <path d="M400 190l170 212H430z" fill="#9a6b14" />
        <path d="M470 402l110-138 110 138z" fill="#b48a22" />
        <path d="M580 264l110 138h-86z" fill="#845a0e" />
        <path d="M284 366h110M318 326h78M352 286h46M255 388h144" stroke="#9a6b14" strokeWidth="2.500" />
        <path d="M0 402H800v60H0z" fill="#8a6a3c" />
        <path d="M0 402H800" stroke="#0f4c5c" strokeWidth="3" />
        {[60, 118, 708, 760].map((x, i) => (
          <g key={x} transform={`translate(${x} ${412 - (i % 2) * 14})`} fill="none" stroke="#1f4a3a" strokeLinecap="round">
            <path d="M0 0q9-60 2-108" strokeWidth="9" />
            <path className="sway" strokeWidth="8" d="M2-108q-38-20-64 10M2-108q-24-40-60-30M2-108q6-44 46-46M2-108q38-22 62 10M2-108q20-2 38 30" />
          </g>
        ))}
        <path className="wave wave-slow" d={wave(446, 16)} fill="#1c7c8c" />
        <g className="felucca">
          <g className="bob">
            <path d="M0 470h160l-24 30H28z" fill="#15272c" />
            <path d="M80 470V304" stroke="#15272c" strokeWidth="6" />
            <path d="M78 306C34 366 10 424 4 462h74z" fill="#fffdf8" stroke="#15272c" strokeWidth="3" />
            <path d="M86 336c36 42 54 86 58 126H86z" fill="#f3e9d6" stroke="#15272c" strokeWidth="3" />
          </g>
        </g>
        <path className="wave" d={wave(500, 18)} fill="#12606e" />
        <path className="wave wave-fast" d={wave(548, 14)} fill="#0f4c5c" />
        <path d="M80 530h120M300 578h170M560 532h110M660 584h80M40 576h90" stroke="#e0a63a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </figure>
  );
}
