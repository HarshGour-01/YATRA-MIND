"use client";

import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { MarketListing } from "./types";

const center: [number, number] = [26.9124, 75.7873];
const formatSamplePrice = (value: string | null) => value === null ? "Price unavailable" : `Illustrative from ₹${Number(value).toLocaleString("en-IN")}`;
const categoryColors: Record<string, string> = {
  street_food: "#159c91", restaurant: "#116b66", cafe: "#37b5a6", local_specialities: "#087f8c",
  clothing_textiles: "#f4a261", handicrafts: "#c9824f", budget_market: "#e28b45", premium_clothing_gifts: "#a7632d",
};
const categoryLegend = [
  ["street_food", "Street food"], ["restaurant", "Restaurant"], ["cafe", "Café"], ["local_specialities", "Local food"],
  ["clothing_textiles", "Textiles"], ["handicrafts", "Handicrafts"], ["budget_market", "Budget shop"], ["premium_clothing_gifts", "Premium gifts"],
];

export function MarketMap({
  items,
  selectedId,
  onSelectAction,
}: {
  items: MarketListing[];
  selectedId: string | null;
  onSelectAction: (item: MarketListing) => void;
}) {
  const firstLocated = items.find((item) => item.latitude !== null && item.longitude !== null);
  const mapCenter: [number, number] = firstLocated?.latitude !== null && firstLocated?.latitude !== undefined && firstLocated.longitude !== null
    ? [firstLocated.latitude, firstLocated.longitude]
    : center;

  return <div className="relative h-full min-h-[360px] overflow-hidden rounded-[22px] bg-[#e7efe9]">
    <MapContainer center={mapCenter} zoom={13} scrollWheelZoom={false} className="h-full min-h-[360px] w-full" aria-label="Approximate Jaipur demonstration market map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {items.filter((item) => item.latitude !== null && item.longitude !== null).map((item) => {
        const isFood = item.business_type === "food";
        const isSelected = selectedId === item.id;
        return <CircleMarker
          key={item.id}
          center={[item.latitude as number, item.longitude as number]}
          radius={isSelected ? 11 : 8}
          pathOptions={{ color: "#fffdf9", weight: 3, fillColor: categoryColors[item.category] ?? (isFood ? "#159c91" : "#f4a261"), fillOpacity: .95 }}
          eventHandlers={{ click: () => onSelectAction(item) }}
        >
          <Popup minWidth={210}>
            <div className="min-w-[190px] p-1 font-sans">
              <p className="text-[9px] font-extrabold uppercase tracking-[.12em] text-[#116b66]">{isFood ? "DEMO FOOD LISTING" : "DEMO SHOP LISTING"}</p>
              <p className="mt-1 text-sm font-extrabold text-[#102c46]">{item.name}</p>
              <p className="mt-1 text-xs text-[#73817d]">{item.category.replaceAll("_", " ")} · {item.area}</p>
              <p className="mt-1 text-xs font-semibold text-[#102c46]">{formatSamplePrice(item.starting_price)}</p>
              <p className="mt-1 text-xs text-[#73817d]">Approx. demonstration area · not verified</p>
              <button type="button" onClick={() => onSelectAction(item)} className="mt-3 rounded-full bg-[#159c91] px-3 py-2 text-[10px] font-bold text-white">View demo details</button>
            </div>
          </Popup>
        </CircleMarker>;
      })}
    </MapContainer>
    <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-xl border border-white/80 bg-white/90 p-2.5 shadow-sm backdrop-blur"><p className="mb-1.5 text-[8px] font-extrabold uppercase tracking-[.1em] text-muted">Demo category colors</p><div className="grid grid-cols-2 gap-x-3 gap-y-1.5">{categoryLegend.map(([key, label]) => <span key={key} className="flex items-center gap-1.5 text-[8px] font-bold text-navy"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: categoryColors[key] }} />{label}</span>)}</div></div>
    <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[500] rounded-xl bg-white/90 px-3 py-2 text-[9px] font-bold leading-4 text-navy shadow-sm backdrop-blur">DEMO MAP · Pins are approximate area illustrations—not verified shop addresses or your live location. {items[0]?.data_warning ?? "These listings, prices and availability details are illustrative demonstration data. Actual prices and stock may differ."}</div>
  </div>;
}
