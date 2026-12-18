import type { Metadata } from "next";
import { LandmarkForm } from "@/components/landmark-form";
import { requirePageAdmin } from "@/server/guards";
import { getTaxonomy } from "@/server/taxonomy";

export const metadata: Metadata = { title: "إضافة معلم" };

export default async function NewLandmarkPage() {
  await requirePageAdmin("/admin/new");
  const { governorates, eras } = await getTaxonomy();
  return (
    <div className="wrap mt-8 max-w-3xl">
      <h1 className="mb-6 text-3xl font-extrabold">إضافة معلم</h1>
      <LandmarkForm admin governorates={governorates} eras={eras} />
    </div>
  );
}
