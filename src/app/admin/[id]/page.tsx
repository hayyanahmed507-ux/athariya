import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandmarkForm } from "@/components/landmark-form";
import { requirePageAdmin } from "@/server/guards";
import { getManagedLandmark } from "@/server/landmarks";
import { getTaxonomy } from "@/server/taxonomy";

export const metadata: Metadata = { title: "تعديل معلم" };

export default async function EditLandmarkPage({ params }: PageProps<"/admin/[id]">) {
  const { id } = await params;
  await requirePageAdmin();
  const [landmark, taxonomy] = await Promise.all([getManagedLandmark(id), getTaxonomy()]);
  if (!landmark) notFound();

  return (
    <div className="wrap mt-8 max-w-3xl">
      <h1 className="mb-6 text-3xl font-extrabold break-words">تعديل: {landmark.title}</h1>
      <LandmarkForm admin values={landmark} governorates={taxonomy.governorates} eras={taxonomy.eras} />
    </div>
  );
}
