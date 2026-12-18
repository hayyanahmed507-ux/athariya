import type { Metadata } from "next";
import { Suspense } from "react";
import { Explorer } from "@/components/explorer";
import { listApprovedLandmarks } from "@/server/landmarks";
import { getTaxonomy } from "@/server/taxonomy";

export const metadata: Metadata = { title: "استكشف الخريطة" };

export default async function ExplorePage() {
  const [landmarks, taxonomy] = await Promise.all([listApprovedLandmarks(), getTaxonomy()]);
  // نرسل للمتصفح ما تحتاجه الخريطة والبطاقات فقط
  const items = landmarks.map(
    ({ id, title, description, imageUrl, era, governorate, eraRef, governorateRef, region, latitude, longitude, isEndangered, standInFrom }) => ({
      id, title, description, imageUrl, era, governorate, region, latitude, longitude, isEndangered, eraRef, governorateRef, standInFrom,
    }),
  );
  return (
    <Suspense>
      <Explorer items={items} governorates={taxonomy.governorates} eras={taxonomy.eras} />
    </Suspense>
  );
}
