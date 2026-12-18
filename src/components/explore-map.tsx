"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Marker, Polygon, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { cluster } from "@/lib/cluster";
import { num } from "@/lib/labels";
import { BORDER, EGYPT_BOUNDS, type LatLng } from "@/lib/egypt";
import type { ExploreItem } from "./explorer";

// غطاء يحجب كل ما خارج مصر: مستطيل العالم وفيه فتحة بشكل الحدود
const MASK: LatLng[][] = [[[-85, -180], [-85, 180], [85, 180], [85, -180]], BORDER];
const LIMITS = L.latLngBounds(EGYPT_BOUNDS).pad(0.06);

// يضبط أقل تكبير على ما يُظهر مصر كاملة مهما كان حجم المربع
function FitEgypt() {
  const map = useMap();
  useEffect(() => {
    const fit = () => {
      map.invalidateSize();
      map.setMinZoom(map.getBoundsZoom(EGYPT_BOUNDS));
    };
    fit();
    map.fitBounds(EGYPT_BOUNDS, { animate: false });
    map.on("resize", fit);
    return () => void map.off("resize", fit);
  }, [map]);
  return null;
}

export type Focus =
  | { kind: "home" }
  | { kind: "point"; center: [number, number]; zoom: number }
  | { kind: "bounds"; points: [number, number][] };

const icon = (risk: boolean) =>
  L.divIcon({
    className: "",
    html: `<div class="pin${risk ? " pin-risk" : ""}"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 26],
    popupAnchor: [0, -24],
  });
const icons = { normal: icon(false), risk: icon(true) };

// يطير إلى المنطقة المختارة، أو ينتقل مباشرة عند تقليل الحركة
function FlyTo({ focus }: { focus: Focus }) {
  const map = useMap();
  useEffect(() => {
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const options = { animate, duration: 1.2 };
    if (focus.kind === "bounds") {
      map.flyToBounds(L.latLngBounds(focus.points), { ...options, padding: [40, 40], maxZoom: 10 });
    } else if (focus.kind === "point") {
      map.flyTo(focus.center, focus.zoom, options);
    } else {
      map.flyToBounds(EGYPT_BOUNDS, options);
    }
  }, [map, focus]);
  return null;
}

const clusterIcon = (count: number, risk: boolean) => {
  const size = count < 10 ? 34 : count < 100 ? 42 : 50;
  return L.divIcon({
    className: "",
    html: `<div class="cluster${risk ? " cluster-risk" : ""}">${num(count)}</div>`,
    iconSize: [size, size],
  });
};

function PlacePopup({ place }: { place: ExploreItem }) {
  return (
    <>
      <strong className="block">{place.title}</strong>
      <span className="block">{place.governorateRef.name}</span>
      <Link href={`/landmarks/${place.id}`}>اقرأ الحكاية</Link>
    </>
  );
}

/* تُرسم المعالم الظاهرة في النافذة فقط، والمتقاربة منها تتجمع في دائرة بعددها.
   النقر على الدائرة يقرّب، وعند أقصى تقريب تعرض قائمة أسمائها. */
function Places({ items }: { items: ExploreItem[] }) {
  const map = useMap();
  const [view, setView] = useState(0);
  useMapEvents({ moveend: () => setView((v) => v + 1), zoomend: () => setView((v) => v + 1) });

  const groups = useMemo(() => {
    void view; // يعاد الحساب بعد كل تحريك أو تكبير
    const zoom = map.getZoom();
    const near = map.getBounds().pad(0.2);
    const visible = items.filter((l) => near.contains([l.latitude, l.longitude]));
    return cluster(visible, (l) => {
      const { x, y } = map.project([l.latitude, l.longitude], zoom);
      return [x, y];
    }, 44).map((g) => ({ ...g, position: map.unproject([g.x, g.y], zoom) }));
  }, [items, map, view]);

  return groups.map(({ items: places, position }) => {
    const [first] = places;
    if (places.length === 1) {
      return (
        <Marker key={first.id} position={[first.latitude, first.longitude]} icon={first.isEndangered ? icons.risk : icons.normal} title={first.title} alt={first.title}>
          <Popup><PlacePopup place={first} /></Popup>
        </Marker>
      );
    }
    const label = `${num(places.length)} معالم متقاربة`;
    const stuck = map.getZoom() >= map.getMaxZoom();
    return (
      <Marker
        key={`group-${first.id}-${places.length}`}
        position={position}
        icon={clusterIcon(places.length, places.some((p) => p.isEndangered))}
        title={label}
        alt={label}
        eventHandlers={stuck ? {} : {
          click: () => {
            const bounds = L.latLngBounds(places.map((p) => [p.latitude, p.longitude]));
            const zoom = Math.max(map.getZoom() + 1, Math.min(map.getBoundsZoom(bounds.pad(0.3)), map.getMaxZoom()));
            map.setView(bounds.getCenter(), zoom);
          },
        }}
      >
        {stuck && (
          <Popup maxHeight={240}>
            <ul className="grid gap-2">{places.map((p) => <li key={p.id}><PlacePopup place={p} /></li>)}</ul>
          </Popup>
        )}
      </Marker>
    );
  });
}

export default function ExploreMap({
  items,
  focus,
  me,
}: {
  items: ExploreItem[];
  focus: Focus;
  me?: { lat: number; lng: number };
}) {
  return (
    <MapContainer
      bounds={EGYPT_BOUNDS}
      maxBounds={LIMITS}
      maxBoundsViscosity={1}
      zoomSnap={0.1}
      maxZoom={18}
      renderer={L.svg({ padding: 1 })}
      className="egypt-map size-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        bounds={LIMITS}
      />
      <Polygon positions={MASK} interactive={false} pathOptions={{ stroke: false, fillColor: "#f3e9d6", fillOpacity: 1 }} />
      <Polygon positions={BORDER} interactive={false} pathOptions={{ color: "#0f4c5c", weight: 2.5, fill: false }} />
      <FitEgypt />
      <FlyTo focus={focus} />
      <Places items={items} />
      {me && <CircleMarker center={[me.lat, me.lng]} radius={9} pathOptions={{ color: "#e0a63a", fillOpacity: 0.9 }} />}
    </MapContainer>
  );
}
