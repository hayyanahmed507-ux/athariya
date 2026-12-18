// هياكل تحميل بشكل الصفحة القادمة، فيبدو الانتقال فوريًا
export const Block = ({ className }: { className: string }) => (
  <span className={`block animate-pulse bg-sand motion-reduce:animate-none ${className}`} />
);

export function Skeleton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" className="wrap mt-8 pb-24">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export const CardRow = () => (
  <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {[0, 1, 2].map((i) => (
      <div key={i} className="panel p-2">
        <Block className="aspect-[8/5]" />
        <Block className="mt-3 h-7 w-2/3" />
        <Block className="mt-2 h-4" />
      </div>
    ))}
  </div>
);
