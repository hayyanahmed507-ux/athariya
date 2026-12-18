import { Block, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <Skeleton label="جارٍ فتح لوحة التحكم…">
      <Block className="h-12 w-56" />
      {[0, 1, 2, 3, 4].map((i) => <Block key={i} className="mt-4 h-20" />)}
    </Skeleton>
  );
}
