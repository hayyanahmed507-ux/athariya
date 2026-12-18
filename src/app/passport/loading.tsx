import { Block, CardRow, Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <Skeleton label="جارٍ فتح جوازك…">
      <Block className="h-64" />
      <Block className="mt-6 h-32" />
      <Block className="mt-10 h-96" />
      <CardRow />
    </Skeleton>
  );
}
