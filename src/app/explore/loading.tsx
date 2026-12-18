import { Block, CardRow, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <Skeleton label="جارٍ تحميل الخريطة…">
      <Block className="h-10 w-64" />
      <Block className="mt-6 h-44" />
      <Block className="mx-auto mt-6 aspect-square w-full max-w-[46rem]" />
      <CardRow />
    </Skeleton>
  );
}
