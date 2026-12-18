import Link from "next/link";
import {
  BORDER, CITIES, DAMIETTA, DELTA, DUNES, LAKE_NASSER, LAKE_QARUN, NILE, PEAKS, ROSETTA, SUEZ_CANAL, type LatLng,
} from "@/lib/egypt";
import { cluster } from "@/lib/cluster";
import { num } from "@/lib/labels";

interface Point {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  governorate: string;
}

// إسقاط داخل مربع 460×460 مع تصحيح تقريبي لخطوط الطول
const x = (lng: number) => Math.round((230 + (lng - 30.8) * 35.6) * 10) / 10;
const y = (lat: number) => Math.round((232 - (lat - 26.85) * 40) * 10) / 10;
const line = (points: LatLng[]) => points.map(([lat, lng], i) => `${i ? "L" : "M"}${x(lng)} ${y(lat)}`).join(" ");
const EGYPT = `${line(BORDER)}Z`;

const LABELS: [string, number, number, number][] = [
  ["البحر المتوسط", 32.05, 28.6, 13],
  // سطران أفقيان: النص العربي المائل يتقطع
  ["البحر", 27.3, 35.7, 13],
  ["الأحمر", 26.9, 35.7, 13],
  ["الصحراء الغربية", 23.5, 28, 14],
  ["الصحراء الشرقية", 28.1, 32.0, 10],
  ["سيناء", 29.55, 33.6, 13],
  ["بحيرة ناصر", 22.45, 30.9, 8],
];

// أطلس مرسوم: الحدود والنيل والتضاريس والمدن ومعالم السجل
export function SiteMap({ points }: { points: Point[] }) {
  const groups = cluster(points, (p) => [x(p.longitude), y(p.latitude)], 30).map((g) => ({
    ...g,
    r: g.items.length === 1 ? 6 : Math.min(9 + Math.sqrt(g.items.length), 14.5),
  }));
  // اسم مدينة تغطيه دائرة معالم لا يُقرأ، فنكتفي بموضعها
  const cities = CITIES.map((city) => {
    const [lat, lng] = city.at;
    const at = x(lng) + (city.side === "start" ? -5 : 5);
    const width = city.name.length * 5;
    const left = city.side === "start" ? at - width : at;
    const top = y(lat) + 2;
    const hidden = groups.some((g) => Math.hypot(g.x - Math.max(left, Math.min(g.x, left + width)), g.y - Math.max(top, Math.min(g.y, top + 11))) < g.r);
    return { ...city, textX: at, hidden };
  });

  return (
    <svg viewBox="0 0 460 460" className="w-full" role="group" aria-label="خريطة مصر ومواقع معالم آثاريا">
      <g aria-hidden="true">
        <defs>
          <clipPath id="egypt-clip"><path d={EGYPT} /></clipPath>
          <pattern id="sea" width="24" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 5q6-4 12 0t12 0" fill="none" stroke="#7fb2d9" strokeOpacity=".16" />
          </pattern>
        </defs>
        <rect width="460" height="460" fill="url(#sea)" />

        {/* ظل ثم أرض ثم خط الساحل */}
        <path d={EGYPT} transform="translate(5 6)" fill="#061f27" />
        <path d={EGYPT} fill="#ecdcb4" />
        <g clipPath="url(#egypt-clip)">
          {[25, 27, 29, 31, 33, 35].map((lng) => <path key={lng} d={`M${x(lng)} 0V460`} stroke="#9a6b14" strokeOpacity=".22" />)}
          {[23, 25, 27, 29, 31].map((lat) => <path key={lat} d={`M0 ${y(lat)}H460`} stroke="#9a6b14" strokeOpacity=".22" />)}
          {/* وادي النيل والدلتا باللون الأخضر */}
          <path d={line(NILE)} fill="none" stroke="#8da56a" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`${line(DELTA)}Z`} fill="#8da56a" />
          {DUNES.map(([lat, lng]) => (
            <path key={`${lat}-${lng}`} d={`M${x(lng) - 11} ${y(lat)}q6-6 11 0t11 0m-16 5q4-4 8 0`} fill="none" stroke="#b48a22" strokeWidth="1.200" />
          ))}
          {PEAKS.map(([lat, lng]) => (
            <g key={`${lat}-${lng}`} transform={`translate(${x(lng)} ${y(lat)})`}>
              <path d="M-7 4L0-7l7 11z" fill="#b08a52" />
              <path d="M0-7l7 11H2z" fill="#845a0e" />
            </g>
          ))}
        </g>
        <path d={EGYPT} fill="none" stroke="#9a6b14" strokeWidth="2" strokeLinejoin="round" />

        <g fill="none" stroke="#1c7c8c" strokeLinecap="round" strokeLinejoin="round">
          <path d={line(LAKE_NASSER)} strokeWidth="6" />
          <path d={line(LAKE_QARUN)} strokeWidth="4" />
          <path d={line(SUEZ_CANAL)} strokeWidth="2" strokeDasharray="4 2" />
          <path className="draw" pathLength={1} d={line(NILE)} strokeWidth="3" />
          <path className="draw draw-late" pathLength={1} d={line(ROSETTA)} strokeWidth="2" />
          <path className="draw draw-late" pathLength={1} d={line(DAMIETTA)} strokeWidth="2" />
        </g>

        <g fontSize="9.500" fill="#15272c" style={{ paintOrder: "stroke" }} stroke="#ecdcb4" strokeWidth="2.500">
          {cities.map(({ name, at: [lat, lng], side, textX, hidden }) => (
            <g key={name}>
              <rect x={x(lng) - 2.2} y={y(lat) - 2.2} width="4.400" height="4.400" fill="#15272c" stroke="none" />
              {/* النص عربي: start يعني أن يمتد يسارًا */}
              {!hidden && <text x={textX} y={y(lat) + 11} direction="rtl" textAnchor={side}>{name}</text>}
            </g>
          ))}
        </g>

        {LABELS.map(([name, lat, lng, size]) => (
          <text
            key={name}
            transform={`translate(${x(lng)} ${y(lat)})`}
            textAnchor="middle"
            direction="rtl"
            fontSize={size}
            fontWeight="700"
            className="font-display"
            // هالة بلون الرمل حتى لا تخترق الكثبان والدوائر حروف الأسماء
            stroke={name.startsWith("الصحراء") ? "#ecdcb4" : undefined}
            strokeWidth="4"
            style={{ paintOrder: "stroke" }}
            fill={/البحر|الأحمر$/.test(name) && !name.startsWith("الصحراء") ? "#9fc6e4" : "#845a0e"}
          >
            {name}
          </text>
        ))}

        {/* وردة الاتجاهات ومقياس الرسم */}
        <g transform="translate(428 42)">
          <circle r="21" fill="none" stroke="#e0a63a" />
          <path d="M0-19l5 19H-5z" fill="#e0a63a" />
          <path d="M0 19L-5 0H5z" fill="#ffffff" />
          <path d="M-19 0L0-4v8zM19 0L0 4v-8z" fill="#e0a63a" fillOpacity=".6" />
          <text y="-24" textAnchor="middle" fontSize="11" fill="#ffffff">ش</text>
        </g>
        <g transform="translate(20 444)" fill="#ffffff" fontSize="9">
          <path d="M0 0h36v5H0z" />
          <path d="M36 0h36v5H36z" fill="none" stroke="#ffffff" />
          <text x="36" y="-4" textAnchor="middle" direction="rtl">200 كم تقريبًا</text>
        </g>
      </g>

      {groups.map(({ x: cx, y: cy, r, items }) => {
        const [first] = items;
        const many = items.length > 1;
        const label = many ? `${num(items.length)} معالم متقاربة` : first.title;
        // مجموعة من محافظة واحدة تفتح فلترها
        const href = !many
          ? `/landmarks/${first.id}`
          : items.every((p) => p.governorate === first.governorate) ? `/explore?governorate=${first.governorate}` : "/explore";
        return (
          <Link key={first.id} href={href} prefetch={false} aria-label={label} className="group">
            <circle cx={cx} cy={cy} r={r} fill={many ? "#0f4c5c" : "#b04a2a"} stroke={many ? "#e0a63a" : "#fffdf8"} strokeWidth={many ? 2 : 1.5} className="group-hover:fill-nile-deep group-focus-visible:fill-nile-deep" />
            {many && (
              <text x={cx} y={cy + 3} textAnchor="middle" fontSize="8.500" fontWeight="700" fill="#ffffff" direction="ltr">
                {items.length}
              </text>
            )}
            <title>{label}</title>
          </Link>
        );
      })}
    </svg>
  );
}
