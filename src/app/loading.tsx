// يظهر فورًا عند الانتقال حتى لا يبدو النقر بلا أثر
export default function Loading() {
  return (
    <div role="status" className="wrap mt-24 grid justify-items-center gap-4 pb-40">
      <span aria-hidden="true" className="size-12 animate-spin rounded-full border-4 border-line border-t-nile motion-reduce:animate-none" />
      <p className="font-bold text-nile">جارٍ فتح الصفحة…</p>
    </div>
  );
}
