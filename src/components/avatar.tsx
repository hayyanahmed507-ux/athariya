import Image from "next/image";

// صورة الحساب، أو أول حرف من الاسم
export function Avatar({ name, url, size = 36 }: { name: string; url: string | null; size?: number }) {
  return url ? (
    <Image src={url} alt="" width={size} height={size} unoptimized className="shrink-0 rounded-full border border-nile object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-full border border-nile bg-sand font-display font-bold text-nile" style={{ width: size, height: size, fontSize: size * 0.5 }}>
      {name.trim().charAt(0)}
    </span>
  );
}
