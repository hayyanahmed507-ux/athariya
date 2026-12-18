// أفق النيل: شريط مرسوم ومتحرك أعلى الصفحات الداخلية. للزينة فقط.
export function Horizon() {
  return (
    <div aria-hidden="true" className="wrap mt-1">
      <svg viewBox="0 30 800 90" preserveAspectRatio="xMidYMax slice" className="horizon block h-20 w-full sm:h-32">
        <rect width="800" height="120" fill="#f8dfb0" />
        <rect y="30" width="800" height="28" fill="#f3c98a" />
        <g className="sunrise">
          <g className="spin-slow" stroke="#e0a63a" strokeWidth="2.5" strokeLinecap="round">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d="M540 36v7" transform={`rotate(${i * 30} 540 62)`} />
            ))}
          </g>
          <circle cx="540" cy="62" r="15" fill="#e0a63a" />
        </g>
        {/* أهرامات بوجهين مضيء ومظلل */}
        <path d="M70 94l72-62 72 62z" fill="#d9a066" />
        <path d="M142 32l72 62h-44z" fill="#b97a45" />
        <path d="M188 94l46-40 46 40z" fill="#c98d55" />
        <path d="M234 54l46 40h-28z" fill="#a96d3c" />
        {/* طيور */}
        <g transform="translate(0 22)"><g className="birds" fill="none" stroke="#082f3a" strokeWidth="1.6" strokeLinecap="round">
          <path d="M0 30q5-6 10 0q5-6 10 0M28 20q4-5 8 0q4-5 8 0M24 40q4-5 8 0q4-5 8 0" />
        </g></g>
        {/* نخيل */}
        {[{ x: 420, s: 1 }, { x: 452, s: 0.75 }, { x: 742, s: 0.9 }].map(({ x, s }) => (
          <g key={x} transform={`translate(${x} 96) scale(${s})`}>
            <g className="sway">
              <path d="M-2 0q4-28 2-52h4q4 26 2 52z" fill="#845a0e" />
              <path d="M2-52q-18-14-34-2q18-4 34 2q-12-20-30-20q22 4 30 20q0-22 16-28q-10 12-16 28q14-18 32-12q-18 2-32 12q20-6 30 8q-14-8-30-8z" fill="#1d6b4f" />
            </g>
          </g>
        ))}
        {/* النيل */}
        <rect y="94" width="800" height="26" fill="#1c7c8c" />
        <g transform="translate(0 92)">
          <g className="felucca">
            <g className="bob">
              <path d="M30-55q6 26 30 48H30z" fill="#fcf7ee" />
              <path d="M28-56v52" stroke="#082f3a" strokeWidth="2" />
              <path d="M0-2h62q-8 12-30 12t-32-12z" fill="#b04a2a" />
            </g>
          </g>
        </g>
        <g className="wave" fill="none" stroke="#fcf7ee" strokeOpacity="0.55" strokeWidth="2">
          <path d="M-160 104q20-7 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0" />
        </g>
        <g className="wave wave-slow" fill="none" stroke="#082f3a" strokeOpacity="0.45" strokeWidth="2">
          <path d="M-160 113q20-7 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0" />
        </g>
      </svg>
    </div>
  );
}
