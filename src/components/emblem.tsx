// شعار آثاريا: ختم دائري فيه هرمان وشمس وموج النيل
export function Emblem({ size = 36 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#0f4c5c" />
      <circle cx="32" cy="32" r="27.500" fill="none" stroke="#e0a63a" strokeWidth="1.600" />
      {/* الشمس وهالتها */}
      <circle cx="47" cy="18" r="8.500" fill="#e0a63a" opacity=".22" />
      <circle cx="47" cy="18" r="5.200" fill="#e0a63a" />
      {/* الهرم الصغير خلف الكبير */}
      <path d="M34 43l12-17v17z" fill="#ecdfc4" />
      <path d="M46 26l10 17H46z" fill="#bfae88" />
      {/* الهرم الكبير: وجه مضيء وآخر مظلل */}
      <path d="M11 43l17-26v26z" fill="#fcf7ee" />
      <path d="M28 17l17 26H28z" fill="#d9c7a2" />
      {/* موج النيل */}
      <path d="M14 48.500q4.500-3.500 9 0t9 0t9 0t9 0" fill="none" stroke="#e0a63a" strokeWidth="2.200" strokeLinecap="round" />
      <path d="M20 54q3.800-3 7.600 0t7.600 0t7.600 0" fill="none" stroke="#e0a63a" strokeWidth="2.200" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}
