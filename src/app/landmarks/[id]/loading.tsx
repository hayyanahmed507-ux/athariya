import { Block, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <Skeleton label="جارٍ فتح الحكاية…">
      <Block className="aspect-video max-h-[28rem] w-full" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div>
          <Block className="h-14 w-2/3" />
          <Block className="mt-6 h-5" />
          <Block className="mt-3 h-5" />
          <Block className="mt-3 h-5 w-4/5" />
        </div>
        <Block className="h-72" />
      </div>
    </Skeleton>
  );
}
