import { MapPin, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { distanceLabel } from "@/lib/labels";
import { LandmarkImage } from "./LandmarkImage";

export interface CardData {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  era: string;
  governorate: string;
  eraRef: { name: string; art: string };
  governorateRef: { name: string };
  isEndangered: boolean;
  standInFrom?: string;
}

// بطاقة معلم في السجل: رقمه وصورته وبياناته
export function LandmarkCard({ landmark, distance }: { landmark: CardData; distance?: number }) {
  return (
    <Link href={`/landmarks/${landmark.id}`} className="panel entry group flex h-full flex-col p-2">
      <span className="px-1 pb-1.5 text-sm text-muted">{landmark.eraRef.name}</span>
      <span className="block aspect-[8/5] overflow-hidden border border-nile">
        <LandmarkImage
          src={landmark.imageUrl}
          standIn={!!landmark.standInFrom}
          title={landmark.title}
          governorate={landmark.governorateRef.name}
          era={landmark.era}
          width={800}
          height={500}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </span>
      <span className="flex flex-1 flex-col gap-1.5 px-1 pt-3">
        <h3 className="text-2xl font-bold break-words">{landmark.title}</h3>
        <span className="line-clamp-2 text-sm text-muted">{landmark.description}</span>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 pb-0.5 text-sm font-semibold text-bronze">
          <span className="flex items-center gap-1">
            <MapPin size={15} aria-hidden="true" />
            {landmark.governorateRef.name}
            {distance !== undefined && <span>، {distanceLabel(distance)}</span>}
          </span>
          {landmark.isEndangered && (
            <span className="tag tag-risk">
              <TriangleAlert size={13} aria-hidden="true" /> مهدد بالاندثار
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
