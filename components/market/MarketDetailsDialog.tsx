"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Camera, Clock3, Heart, MapPin, PackageCheck, Search, ShoppingBag, Utensils, X } from "lucide-react";
import { DataBadge } from "@/components/data-badge";
import { getMarketDetail } from "./market-api";
import type { BusinessType, MarketCatalogItem, MarketListing } from "./types";
import type { ComparisonChoice } from "./MarketCompare";

function money(value: string | null | undefined) {
  if (value === null || value === undefined) return "Price unavailable";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value));
}

function pretty(value: string) {
  return value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function fixtureTimestamp(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "sample timestamp unavailable" : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date);
}

function InventoryRow({ item, mode, imageSrc, onCompareAction }: { item: MarketCatalogItem; mode: BusinessType; imageSrc: string | null; onCompareAction: (choice: ComparisonChoice) => void }) {
  const available = item.availability === "available";
  return <article className={`rounded-2xl border p-3 sm:p-4 ${available ? "border-line bg-white" : "border-[#ebded6] bg-[#faf5f1]"}`}>
    <div className="flex flex-wrap items-start gap-3">
      {imageSrc ? <img src={imageSrc} alt={`Illustrative ${mode === "food" ? "outlet" : "shop"} editorial image for ${item.name}; not a verified photo of this specific item`} className="h-14 w-14 shrink-0 rounded-xl object-cover" /> : <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-cream text-teal"><Camera size={17} /></div>}
      <div className="min-w-[140px] flex-1"><h4 className="text-sm font-extrabold text-navy">{item.name}</h4><p className="mt-1 text-[10px] leading-4 text-muted">{item.description}</p><div className="mt-2 flex flex-wrap items-center gap-1.5"><span className="rounded-full bg-cream px-2 py-1 text-[8px] font-bold text-muted">{pretty(item.category)}</span>{item.dietary_type && <span className="rounded-full bg-teal-pale px-2 py-1 text-[8px] font-bold text-teal-deep">{pretty(item.dietary_type)} sample tag</span>}</div></div>
      <div className="shrink-0 text-right"><p className="text-sm font-extrabold text-navy">{money(item.price)}</p><span className={`mt-1 inline-block rounded-full px-2 py-1 text-[8px] font-extrabold uppercase tracking-wide ${available ? "bg-teal-pale text-teal-deep" : "bg-[#f2e9e5] text-[#865f51]"}`}>{available ? "Demo: marked available" : "Demo: marked unavailable"}</span></div>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3"><p className="text-[9px] text-muted">Demo fixture record · last updated {fixtureTimestamp(item.last_updated)} · not live stock</p>{item.comparison_key && <button type="button" onClick={() => onCompareAction({ type: mode, key: item.comparison_key as string, label: item.name })} className="inline-flex items-center gap-1 text-[9px] font-extrabold text-teal-deep hover:underline">Compare sample prices <ArrowUpRight size={11} /></button>}</div>
  </article>;
}

export function MarketDetailsDialog({
  listing,
  mode,
  similarListings,
  isSaved,
  onCloseAction,
  onSaveAction,
  onAddToTripAction,
  onOpenSiblingAction,
  onCompareAction,
}: {
  listing: MarketListing;
  mode: BusinessType;
  similarListings: MarketListing[];
  isSaved: boolean;
  onCloseAction: () => void;
  onSaveAction: (listing: MarketListing) => void;
  onAddToTripAction: (listing: MarketListing) => void;
  onOpenSiblingAction: (listing: MarketListing) => void;
  onCompareAction: (choice: ComparisonChoice) => void;
}) {
  const [detail, setDetail] = useState<MarketListing>(listing);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [inventory, setInventory] = useState<"all" | "available" | "unavailable">("all");
  const [sortBy, setSortBy] = useState<"recommended" | "lowest_price" | "highest_price">("recommended");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setDetail(listing);
    getMarketDetail(mode, listing.id).then((response) => {
      const result = response.outlet ?? response.shop;
      if (active && result) setDetail(result);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Could not load the sample inventory.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [listing.id, mode]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onCloseAction(); };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKeyDown); };
  }, [onCloseAction]);

  const items = useMemo(() => {
    const source = detail.items ?? detail.items_preview ?? [];
    const filtered = source.filter((item) => {
      const queryMatch = !query.trim() || `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase());
      const categoryMatch = category === "all" || item.category.toLowerCase() === category.toLowerCase();
      const availabilityMatch = inventory === "all" || item.availability === inventory;
      return queryMatch && categoryMatch && availabilityMatch;
    });
    if (sortBy === "lowest_price") return [...filtered].sort((a, b) => Number(a.price) - Number(b.price));
    if (sortBy === "highest_price") return [...filtered].sort((a, b) => Number(b.price) - Number(a.price));
    return filtered;
  }, [category, detail.items, detail.items_preview, inventory, query, sortBy]);
  const categories = useMemo(() => [...new Set((detail.items ?? detail.items_preview ?? []).map((item) => item.category))].sort(), [detail.items, detail.items_preview]);
  const TypeIcon = mode === "food" ? Utensils : ShoppingBag;

  return <div className="fixed inset-0 z-[70] overflow-y-auto bg-navy/55 p-0 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onCloseAction(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="market-detail-title" className="mx-auto min-h-full max-w-4xl overflow-hidden bg-ivory shadow-2xl sm:my-6 sm:min-h-0 sm:rounded-[26px]">
      <div className="relative grid min-h-[205px] grid-cols-1 overflow-hidden bg-navy sm:min-h-[255px] sm:grid-cols-[1.1fr_.9fr]">
        <div className="relative min-h-[180px] sm:min-h-[255px]">
          {detail.image_url && <img src={detail.image_url} alt={`Illustrative demonstration photograph for ${detail.name}; not a verified merchant photo`} className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-r from-navy/70 via-navy/15 to-transparent" />
          <button type="button" aria-label="Close listing details" onClick={onCloseAction} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-navy/40 text-white backdrop-blur"><X size={18} /></button>
          <div className="absolute bottom-4 left-4 flex gap-2 sm:bottom-5 sm:left-6"><DataBadge status={detail.data_status} /><span className="rounded-full border border-white/30 bg-navy/40 px-2.5 py-1 text-[9px] font-extrabold tracking-wide text-white backdrop-blur">FICTIONAL JAIPUR DEMO</span></div>
        </div>
        <div className="relative flex flex-col justify-end bg-navy p-5 text-white sm:p-7">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#9de0d4]"><TypeIcon size={17} /></span>
          <p className="mt-3 text-[9px] font-extrabold uppercase tracking-[.16em] text-[#9de0d4]">{pretty(detail.category)}</p>
          <h2 id="market-detail-title" className="mt-1 text-2xl font-extrabold leading-tight tracking-[-.04em] sm:text-3xl">{detail.name}</h2>
          <p className="mt-2 text-[11px] leading-5 text-white/70">{detail.description}</p>
        </div>
      </div>

      <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="eyebrow">What’s in this sample catalogue</p><p className="mt-1 text-xs text-muted">Prices and inventory flags below are illustrations, not live merchant offers.</p></div>
            <span className="rounded-full bg-cream px-3 py-1.5 text-[9px] font-extrabold text-navy">{items.length} shown · {detail.unavailable_count} marked unavailable</span>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5"><Search size={13} className="shrink-0 text-teal" /><input aria-label="Search sample menu or inventory" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the sample list" className="w-full bg-transparent text-[10px] outline-none" /></label>
            <select aria-label={mode === "food" ? "Filter menu category" : "Filter product category"} value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[10px] font-bold text-navy"><option value="all">All categories</option>{categories.map((itemCategory) => <option key={itemCategory} value={itemCategory}>{pretty(itemCategory)}</option>)}</select>
            <select aria-label="Filter by sample availability" value={inventory} onChange={(event) => setInventory(event.target.value as typeof inventory)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[10px] font-bold text-navy"><option value="all">All stock flags</option><option value="available">Marked available</option><option value="unavailable">Marked unavailable</option></select>
            <select aria-label="Sort catalogue items" value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-[10px] font-bold text-navy"><option value="recommended">Default order</option><option value="lowest_price">Lowest sample price</option><option value="highest_price">Highest sample price</option></select>
          </div>
          {loading && <div className="mt-4 animate-pulse rounded-xl bg-cream p-4 text-xs text-muted">Loading demo catalogue…</div>}
          {error && <p role="alert" className="mt-4 rounded-xl bg-orange/10 p-3 text-xs font-semibold text-[#895323]">{error} Showing the available listing preview instead.</p>}
          {!loading && <div className="mt-4 space-y-2.5">{items.map((item) => <InventoryRow key={item.id} item={item} mode={mode} imageSrc={detail.image_url} onCompareAction={onCompareAction} />)}{items.length === 0 && <p className="rounded-xl border border-dashed border-line bg-white p-5 text-center text-xs text-muted">No sample inventory entries match those filters.</p>}</div>}
        </div>

        <aside className="h-fit space-y-3">
          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="eyebrow">Area & visit notes</p>
            <p className="mt-3 flex items-start gap-2 text-xs font-bold leading-5 text-navy"><MapPin size={14} className="mt-0.5 shrink-0 text-teal" />Approximate area near {detail.area}</p>
            <p className="mt-2 text-[9px] leading-4 text-muted">Not a verified street address. This is illustrative area information and does not use your live location.</p>
            <div className="my-3 h-px bg-line" />
            <div className="flex items-center gap-2 text-[10px] font-semibold text-muted"><Clock3 size={13} className="text-orange" />Opening hours not verified</div>
            <div className="mt-2 flex items-center gap-2 text-[10px] font-semibold text-muted"><Camera size={13} className="text-teal" />Editorial demo photo, not merchant-supplied</div>
            {detail.distance_km !== null && <div className="mt-2 flex items-center gap-2 text-[10px] font-semibold text-muted"><MapPin size={13} className="text-teal" />Approx. {detail.distance_km.toFixed(1)} km from demo anchor</div>}
            <div className="mt-3 flex flex-wrap gap-1.5">{detail.tags.slice(0, 5).map((tag) => <span key={tag} className="rounded-full bg-cream px-2 py-1 text-[8px] font-bold text-muted">{pretty(tag)}</span>)}</div>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4">
            <p className="flex items-center gap-2 text-xs font-extrabold text-navy"><PackageCheck size={14} className="text-teal" />Sample inventory summary</p>
            <div className="mt-3 flex justify-between text-[10px] text-muted"><span>Marked available</span><strong className="text-teal-deep">{detail.available_count}</strong></div>
            <div className="mt-2 flex justify-between text-[10px] text-muted"><span>Marked unavailable</span><strong className="text-[#865f51]">{detail.unavailable_count}</strong></div>
            <p className="mt-3 rounded-xl bg-cream p-2.5 text-[9px] leading-4 text-muted">These are fixture values only. Confirm real-time stock, price, ingredients or sizing directly before you travel or buy.</p>
          </div>
          {similarListings.length > 0 && <div className="rounded-2xl border border-line bg-white p-4"><p className="eyebrow">More fictional Jaipur listings</p><div className="mt-2 space-y-2">{similarListings.map((item) => <button type="button" key={item.id} onClick={() => onOpenSiblingAction(item)} className="flex w-full items-center justify-between gap-2 rounded-xl bg-ivory px-3 py-2 text-left hover:bg-teal-pale"><span className="min-w-0"><span className="block truncate text-[10px] font-extrabold text-navy">{item.name}</span><span className="mt-0.5 block text-[8px] text-muted">{item.area} · DEMO only</span></span><span className="shrink-0 text-[9px] font-bold text-teal-deep">{money(item.starting_price)}</span></button>)}</div></div>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onSaveAction(detail)} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-white px-2 py-3 text-[9px] font-extrabold text-navy"><Heart size={12} fill={isSaved ? "currentColor" : "none"} className={isSaved ? "text-orange" : "text-teal"} />{isSaved ? "Saved" : "Save place"}</button>
            <button type="button" onClick={() => onAddToTripAction(detail)} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-teal px-2 py-3 text-[9px] font-extrabold text-white"><ShoppingBag size={12} />Add to trip</button>
          </div>
        </aside>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-line bg-cream/70 px-4 py-3 sm:px-6"><p className="text-[9px] font-semibold leading-4 text-muted">DEMO · Fictional listing and example catalogue. {detail.data_warning}</p><button type="button" onClick={onCloseAction} className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-[10px] font-extrabold text-navy">Close</button></div>
    </section>
  </div>;
}
