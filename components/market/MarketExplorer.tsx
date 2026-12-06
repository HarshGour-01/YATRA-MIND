"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookmarkCheck, Camera, Check, Compass, Heart, LoaderCircle, MapPin, PackageOpen, RotateCcw, Search, ShoppingBag, SlidersHorizontal, Utensils, X } from "lucide-react";
import { DataBadge } from "@/components/data-badge";
import { useDemo } from "@/components/demo-provider";
import { MarketCompare, type ComparisonChoice } from "./MarketCompare";
import { MarketDetailsDialog } from "./MarketDetailsDialog";
import { MarketFilters } from "./MarketFilters";
import { deleteSavedPlace, getAccountStatus, getMarketListings, getOwnedTrips, getSavedPlaces, saveMarketPlace } from "./market-api";
import type { BusinessType, MarketFilterOptions, MarketListing, MarketMode, OwnedTrip, SavedPlace } from "./types";

const DEFAULT_FILTERS: MarketFilterOptions = {
  q: "", category: "all", price_level: "all", min_price: "", max_price: "", max_distance_km: "",
  availability: "all", dietary: "all", sort_by: "recommended", destination: "Jaipur",
};
const DEMO_MARKET_KEY = "yatramind.market-demo.v1";

type AccountState = "checking" | "signed-in" | "signed-out" | "unavailable";
type DemoMarketState = { savedIds: string[]; tripIds: string[] };

function readDemoMarket(): DemoMarketState {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(DEMO_MARKET_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object") return { savedIds: [], tripIds: [] };
    const value = parsed as Record<string, unknown>;
    return {
      savedIds: Array.isArray(value.savedIds) ? value.savedIds.filter((item): item is string => typeof item === "string") : [],
      tripIds: Array.isArray(value.tripIds) ? value.tripIds.filter((item): item is string => typeof item === "string") : [],
    };
  } catch { return { savedIds: [], tripIds: [] }; }
}

function money(value: string | null | undefined) {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value));
}

function pretty(value: string) { return value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }

function MarketImage({ src, label, type }: { src: string | null; label: string; type: BusinessType }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <div className={`grid h-full min-h-[170px] place-items-center ${type === "food" ? "bg-[#f4e9d8]" : "bg-[#e8efe8]"}`}><div className="text-center"><Camera size={22} className="mx-auto text-teal/60" /><p className="mt-2 text-[9px] font-bold text-muted">Illustrative demo photo</p></div></div>;
  return <img src={src} alt={`Illustrative demo photo for ${label}; not a verified merchant image`} loading="lazy" className="h-full min-h-[170px] w-full object-cover transition duration-500 group-hover:scale-[1.035]" onError={() => setFailed(true)} />;
}

function MarketCard({
  listing, selected, saved, addedToTrip, onOpenAction, onSaveAction, onAddToTripAction, onCompareAction,
}: {
  listing: MarketListing;
  selected: boolean;
  saved: boolean;
  addedToTrip: boolean;
  onOpenAction: (listing: MarketListing) => void;
  onSaveAction: (listing: MarketListing) => void;
  onAddToTripAction: (listing: MarketListing) => void;
  onCompareAction: (listing: MarketListing) => void;
}) {
  const food = listing.business_type === "food";
  return <article className={`group overflow-hidden rounded-[21px] border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${selected ? "border-teal/55 ring-2 ring-teal/15" : "border-line"}`}>
    <div className="relative h-[178px] overflow-hidden bg-cream sm:h-[190px]">
      <MarketImage src={listing.image_url} label={listing.name} type={listing.business_type} />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-navy/35 to-transparent p-3.5">
        <span className="rounded-full border border-white/70 bg-white/90 px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[.13em] text-navy">{food ? "Food sample" : "Shopping sample"}</span>
        <button type="button" aria-pressed={saved} aria-label={saved ? `Remove ${listing.name} from saved places` : `Save ${listing.name}`} onClick={() => onSaveAction(listing)} className={`grid h-9 w-9 place-items-center rounded-full shadow-sm backdrop-blur transition ${saved ? "bg-orange text-white" : "bg-white/90 text-navy hover:bg-white"}`}><Heart size={15} fill={saved ? "currentColor" : "none"} /></button>
      </div>
      <div className="absolute bottom-3 left-3 flex gap-1.5"><DataBadge status={listing.data_status} /><span className="rounded-full bg-navy/70 px-2.5 py-1 text-[8px] font-extrabold text-white">{pretty(listing.category)}</span></div>
    </div>
    <div className="p-4 sm:p-4.5">
      <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-[15px] font-extrabold tracking-[-.02em] text-navy">{listing.name}</h3><p className="mt-1 flex items-center gap-1 text-[9px] font-semibold text-muted"><MapPin size={11} className="shrink-0 text-teal" />Approx. area near {listing.area}</p></div><span className="shrink-0 rounded-full bg-cream px-2 py-1 text-[8px] font-bold text-muted">{pretty(listing.price_level)}</span></div>
      <p className="mt-2.5 line-clamp-2 min-h-[36px] text-[10px] leading-[18px] text-muted">{listing.description}</p>
      {listing.items_preview && listing.items_preview.length > 0 && <p className="mt-2 line-clamp-1 text-[9px] font-semibold text-teal-deep">Sample {food ? "menu" : "products"}: {listing.items_preview.slice(0, 3).map((item) => item.name).join(" · ")}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">{listing.tags.slice(0, 3).map((tag) => <span key={tag} className="rounded-full bg-teal-pale/70 px-2 py-1 text-[8px] font-bold text-teal-deep">{pretty(tag)}</span>)}</div>
      <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-line pt-3.5">
        <div><p className="text-[8px] font-extrabold uppercase tracking-[.1em] text-muted">Sample price from</p><p className="mt-1 text-sm font-extrabold text-navy">{money(listing.starting_price)}</p><p className="text-[8px] text-muted">Illustrative INR only</p></div>
        <div className="text-right"><p className="text-[8px] font-extrabold uppercase tracking-[.1em] text-muted">Sample inventory</p><p className="mt-1 text-[10px] font-extrabold text-teal-deep">{listing.available_count} marked available</p><p className="text-[8px] text-muted">{listing.unavailable_count} unavailable · rating not verified</p></div>
      </div>
      <div className="mt-3.5 grid grid-cols-[minmax(0,1fr)_66px_42px_42px] gap-1.5">
        <button type="button" onClick={() => onOpenAction(listing)} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-teal px-3 py-2.5 text-[9px] font-extrabold text-white transition hover:bg-teal-deep">View {food ? "menu" : "products"}<ArrowRight size={12} /></button>
        <button type="button" aria-label={`Compare sample prices for ${listing.name}`} onClick={() => onCompareAction(listing)} className="rounded-full border border-line bg-cream px-2 py-2.5 text-[8px] font-extrabold text-navy hover:border-teal">Compare</button>
        <button type="button" aria-label={addedToTrip ? `Already in demo trip list: ${listing.name}` : `Add ${listing.name} to trip`} onClick={() => onAddToTripAction(listing)} className={`grid place-items-center rounded-full border ${addedToTrip ? "border-teal/30 bg-teal-pale text-teal-deep" : "border-line bg-white text-navy hover:border-teal"}`}><ShoppingBag size={14} /></button>
      </div>
    </div>
  </article>;
}

function TripPicker({
  listing, trips, selectedTripId, busy, error, onSelectAction, onConfirmAction, onCloseAction,
}: {
  listing: MarketListing;
  trips: OwnedTrip[];
  selectedTripId: string;
  busy: boolean;
  error: string;
  onSelectAction: (id: string) => void;
  onConfirmAction: () => void;
  onCloseAction: () => void;
}) {
  return <div className="fixed inset-0 z-[90] grid place-items-center bg-navy/55 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onCloseAction(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="market-trip-picker-title" className="w-full max-w-md rounded-[24px] bg-ivory p-5 shadow-2xl sm:p-6">
      <div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Owner-scoped trip save</p><h2 id="market-trip-picker-title" className="mt-1 text-xl font-extrabold text-navy">Add to your trip list</h2><p className="mt-1 text-xs text-muted">{listing.name} · demo listing</p></div><button type="button" onClick={onCloseAction} aria-label="Close trip picker" className="grid h-9 w-9 place-items-center rounded-full bg-cream text-navy"><X size={16} /></button></div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-orange/10 p-3 text-xs font-semibold text-[#895323]">{error}</p>}
      {trips.length > 0 ? <>
        <label htmlFor="market-trip-select" className="mt-5 block text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Choose one of your trips</label>
        <select id="market-trip-select" value={selectedTripId} onChange={(event) => onSelectAction(event.target.value)} className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-3 text-xs font-bold text-navy">{trips.map((trip) => <option key={trip.id} value={trip.id}>{trip.title} · {trip.destination}</option>)}</select>
        <p className="mt-3 rounded-xl bg-cream p-3 text-[9px] leading-4 text-muted">This adds a saved-place reference to the selected account-owned trip. It does not book, reserve or change the itinerary.</p>
        <button type="button" disabled={!selectedTripId || busy} onClick={onConfirmAction} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-teal py-3 text-xs font-extrabold text-white disabled:opacity-60">{busy ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={14} />}Add sample place</button>
      </> : <div className="mt-5 rounded-2xl border border-dashed border-line bg-white p-5 text-center"><PackageOpen size={25} className="mx-auto text-teal" /><h3 className="mt-2 text-sm font-extrabold text-navy">No active trips found</h3><p className="mt-1 text-[10px] leading-4 text-muted">Create or save a trip first, then return to add this place.</p><Link href="/plan-trip" onClick={onCloseAction} className="mt-4 inline-flex rounded-full bg-teal px-5 py-2.5 text-[10px] font-extrabold text-white">Plan a trip</Link></div>}
      <button type="button" onClick={onCloseAction} className="mt-3 w-full py-2 text-[10px] font-bold text-muted">Cancel</button>
    </section>
  </div>;
}

function SignInPrompt({ onCloseAction }: { onCloseAction: () => void }) {
  return <div className="fixed inset-0 z-[90] grid place-items-center bg-navy/55 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onCloseAction(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="market-signin-title" className="w-full max-w-sm rounded-[24px] bg-ivory p-6 text-center shadow-2xl">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-teal-pale text-teal-deep"><Heart size={20} /></div><p className="eyebrow mt-4">Keep your discoveries</p><h2 id="market-signin-title" className="mt-1 text-xl font-extrabold text-navy">Sign in to save across trips</h2><p className="mt-2 text-xs leading-5 text-muted">Your saved places are private to your account. Or try the separate browser demo to see saves without creating an account.</p>
      <Link href="/sign-in" onClick={onCloseAction} className="mt-5 flex items-center justify-center gap-2 rounded-full bg-teal py-3 text-xs font-extrabold text-white">Continue with Manus sign-in <ArrowRight size={13} /></Link><Link href="/market?demo=1" onClick={onCloseAction} className="mt-2 block rounded-full border border-line bg-white py-3 text-xs font-extrabold text-navy">Try the local demo mode</Link><button type="button" onClick={onCloseAction} className="mt-2 py-2 text-[10px] font-bold text-muted">Not now</button>
    </section>
  </div>;
}

export function MarketExplorer({ initialMode }: { initialMode: MarketMode }) {
  const { active: demoActive, hydrated: demoHydrated, exitDemo } = useDemo();
  const [mode, setMode] = useState<MarketMode>(initialMode);
  const [filters, setFilters] = useState<MarketFilterOptions>(DEFAULT_FILTERS);
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [responseNotice, setResponseNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<MarketListing | null>(null);
  const [comparison, setComparison] = useState<ComparisonChoice | null>(null);
  const [accountState, setAccountState] = useState<AccountState>("checking");
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [demoMarket, setDemoMarket] = useState<DemoMarketState>({ savedIds: [], tripIds: [] });
  const [demoMarketHydrated, setDemoMarketHydrated] = useState(false);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [signInPrompt, setSignInPrompt] = useState(false);
  const [filterDialog, setFilterDialog] = useState(false);
  const [tripListing, setTripListing] = useState<MarketListing | null>(null);
  const [ownedTrips, setOwnedTrips] = useState<OwnedTrip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState("");
  const [tripLoading, setTripLoading] = useState(false);
  const [tripSaving, setTripSaving] = useState(false);
  const [tripError, setTripError] = useState("");

  useEffect(() => { setMode(initialMode); }, [initialMode]);
  useEffect(() => {
    setDemoMarket(readDemoMarket());
    setDemoMarketHydrated(true);
  }, []);

  useEffect(() => {
    let active = true;
    getMarketListings(mode, filters).then((response) => {
      if (!active) return;
      setListings(response.items);
      setResponseNotice(response.notice);
      setError("");
    }).catch((reason: unknown) => {
      if (!active) return;
      setListings([]);
      setError(reason instanceof Error ? reason.message : "The market catalogue is unavailable right now.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mode, filters, retry]);

  useEffect(() => {
    let active = true;
    getAccountStatus().then((response) => {
      if (active) setAccountState(response.user ? "signed-in" : "signed-out");
    }).catch(() => { if (active) setAccountState("unavailable"); });
    return () => { active = false; };
  }, []);

  const refreshSaved = useCallback(async () => {
    if (demoActive || accountState !== "signed-in") return;
    setSavedLoading(true);
    try { const response = await getSavedPlaces(); setSavedPlaces(response.items); }
    catch (reason) { setStatusMessage(reason instanceof Error ? reason.message : "Saved places could not be loaded."); }
    finally { setSavedLoading(false); }
  }, [accountState, demoActive]);

  useEffect(() => { void refreshSaved(); }, [refreshSaved]);

  const updateDemoMarket = useCallback((update: (current: DemoMarketState) => DemoMarketState) => {
    setDemoMarket((current) => {
      const next = update(current);
      try { window.localStorage.setItem(DEMO_MARKET_KEY, JSON.stringify(next)); } catch { /* browser storage may be disabled */ }
      return next;
    });
  }, []);

  const savedIds = useMemo(() => new Set(demoActive ? demoMarket.savedIds : savedPlaces.filter((row) => row.trip_id === null).map((row) => row.business_id)), [demoActive, demoMarket.savedIds, savedPlaces]);
  const tripIds = demoActive ? new Set(demoMarket.tripIds) : new Set(savedPlaces.filter((row) => row.trip_id !== null).map((row) => row.business_id));
  const visibleListings = useMemo(() => showSavedOnly ? listings.filter((item) => savedIds.has(item.id)) : listings, [listings, savedIds, showSavedOnly]);
  const setFilterValue = useCallback((next: Partial<MarketFilterOptions>) => setFilters((current) => ({ ...current, ...next })), []);
  const clearFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);
  const closeDetail = useCallback(() => setSelected(null), []);

  const isSaved = useCallback((listing: MarketListing) => demoActive ? demoMarket.savedIds.includes(listing.id) : savedPlaces.some((row) => row.business_id === listing.id && row.trip_id === null), [demoActive, demoMarket.savedIds, savedPlaces]);
  const isInTrip = useCallback((listing: MarketListing) => demoActive ? demoMarket.tripIds.includes(listing.id) : savedPlaces.some((row) => row.business_id === listing.id && row.trip_id !== null), [demoActive, demoMarket.tripIds, savedPlaces]);

  async function toggleSave(listing: MarketListing) {
    setStatusMessage("");
    if (demoActive) {
      if (!demoMarketHydrated) return;
      const alreadySaved = demoMarket.savedIds.includes(listing.id);
      updateDemoMarket((current) => ({ ...current, savedIds: alreadySaved ? current.savedIds.filter((id) => id !== listing.id) : [...current.savedIds, listing.id] }));
      setStatusMessage(alreadySaved ? "Removed from this browser’s demo saved places." : "Saved in this browser’s demo mode. This is separate from account saves.");
      return;
    }
    if (accountState !== "signed-in") { setSignInPrompt(true); return; }
    const existing = savedPlaces.find((row) => row.business_id === listing.id && row.trip_id === null);
    setSavingId(listing.id);
    try {
      if (existing) {
        await deleteSavedPlace(existing.id);
        setSavedPlaces((current) => current.filter((row) => row.id !== existing.id));
        setStatusMessage("Removed from your account’s saved places.");
      } else {
        const response = await saveMarketPlace(listing.id, listing.business_type, null);
        setSavedPlaces((current) => [response.saved, ...current]);
        setStatusMessage(response.message);
      }
    } catch (reason) { setStatusMessage(reason instanceof Error ? reason.message : "Could not save this place."); }
    finally { setSavingId(null); }
  }

  async function beginAddToTrip(listing: MarketListing) {
    setStatusMessage("");
    if (demoActive) {
      if (!demoMarketHydrated) return;
      const alreadyAdded = demoMarket.tripIds.includes(listing.id);
      updateDemoMarket((current) => ({ ...current, tripIds: alreadyAdded ? current.tripIds.filter((id) => id !== listing.id) : [...current.tripIds, listing.id] }));
      setStatusMessage(alreadyAdded ? "Removed from this browser’s demo trip list." : "Added to this browser’s demo trip list. No booking or itinerary was created.");
      return;
    }
    if (accountState !== "signed-in") { setSignInPrompt(true); return; }
    setTripListing(listing);
    setTripLoading(true);
    setTripError("");
    try {
      const response = await getOwnedTrips();
      setOwnedTrips(response.items);
      setSelectedTripId(response.items[0]?.id ?? "");
    } catch (reason) { setTripError(reason instanceof Error ? reason.message : "Could not load your trips."); }
    finally { setTripLoading(false); }
  }

  async function confirmAddToTrip() {
    if (!tripListing || !selectedTripId) return;
    setTripSaving(true);
    setTripError("");
    try {
      const result = await saveMarketPlace(tripListing.id, tripListing.business_type, selectedTripId);
      setSavedPlaces((current) => result.created ? [result.saved, ...current] : current.some((row) => row.id === result.saved.id) ? current : [result.saved, ...current]);
      setStatusMessage(result.message);
      setTripListing(null);
    } catch (reason) { setTripError(reason instanceof Error ? reason.message : "Could not add this place to your trip."); }
    finally { setTripSaving(false); }
  }

  function compareListing(listing: MarketListing) {
    const comparable = listing.items_preview?.find((item) => item.comparison_key);
    if (comparable?.comparison_key) {
      setComparison({ type: listing.business_type, key: comparable.comparison_key, label: comparable.name });
      setSelected(null);
      window.setTimeout(() => document.getElementById("market-comparison-title")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } else {
      setSelected(listing);
    }
  }

  const title = mode === "food" ? "Discover the Taste of Your Destination." : mode === "shopping" ? "Find the Shops Locals Love." : "A little closer to the local side.";
  const subtitle = mode === "food"
    ? "Find local restaurants, street food, cafes and hidden food spots. Compare menus and prices before you visit."
    : mode === "shopping"
      ? "Explore markets, clothing stores, handicraft shops and local products. Compare prices and see what is available before visiting."
      : "Food, shopping and market finds in one explorer—with illustrative inventory, price comparisons and private trip saves.";

  return <section className="page-wrap pb-14 pt-7 sm:pt-10">
    <div className="relative overflow-hidden rounded-[27px] bg-navy px-5 py-7 text-white sm:px-8 sm:py-9 lg:px-10">
      <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-teal/35 shadow-[0_0_0_22px_rgba(21,156,145,.08),0_0_0_46px_rgba(21,156,145,.05),0_0_0_70px_rgba(21,156,145,.03)]" />
      <div className="relative grid items-end gap-6 lg:grid-cols-[1fr_auto]">
        <div className="max-w-3xl"><p className="eyebrow !text-[#9de0d4] flex items-center gap-2"><Compass size={13} />YATRAMIND LOCAL MARKET EXPLORER</p><h1 className="mt-2.5 max-w-3xl text-[30px] font-extrabold leading-[1.08] tracking-[-.055em] sm:text-[40px] lg:text-[47px]">{title}</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-white/70 sm:text-sm">{subtitle}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2"><DataBadge status="DEMO" /><span className="rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-[9px] font-bold text-white/75">Jaipur sample catalogue only</span><span className="rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-[9px] font-bold text-white/75">Ratings & hours unavailable</span></div>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          {demoActive ? <button type="button" onClick={exitDemo} className="rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-[10px] font-extrabold text-white hover:bg-white/15">Exit demo</button> : <Link href="/market?demo=1" className="rounded-full bg-orange px-4 py-2.5 text-[10px] font-extrabold text-navy hover:bg-[#f8b77c]">Try local demo</Link>}
          {accountState === "signed-in" && !demoActive && <span className="rounded-full border border-teal/40 bg-teal/15 px-3 py-2.5 text-[9px] font-extrabold text-[#9de0d4]">Signed in · saves are private</span>}
        </div>
      </div>
      <div className="relative mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-4">
        {(["all", "food", "shopping"] as MarketMode[]).map((item) => {
          const label = item === "all" ? "All nearby" : item === "food" ? "Food" : "Shopping";
          const href = item === "all" ? "/market" : `/${item}`;
          const selectedMode = mode === item;
          return initialMode === "all"
            ? <button key={item} type="button" onClick={() => { setMode(item); setFilters(DEFAULT_FILTERS); setShowSavedOnly(false); }} aria-pressed={selectedMode} className={`rounded-full border px-4 py-2 text-[10px] font-extrabold transition ${selectedMode ? "border-teal bg-teal text-white" : "border-white/20 bg-white/5 text-white/70 hover:border-white/40"}`}>{label}</button>
            : <Link key={item} href={href} aria-current={selectedMode ? "page" : undefined} className={`rounded-full border px-4 py-2 text-[10px] font-extrabold transition ${selectedMode ? "border-teal bg-teal text-white" : "border-white/20 bg-white/5 text-white/70 hover:border-white/40"}`}>{label}</Link>;
        })}
      </div>
    </div>

    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange/20 bg-[#fff8ec] px-4 py-3">
      <div className="flex min-w-0 items-start gap-2.5"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-orange/15 text-[#9a5c20]"><Camera size={14} /></span><p className="text-[10px] leading-[18px] text-[#725d46]"><strong className="font-extrabold text-[#6f4a24]">Every listing is fictional DEMO data.</strong> Sample prices, stock and photos are illustrative—not verified offers, hours, ratings or merchant addresses. No LIVE market provider is connected.</p></div>
      <span className="shrink-0 rounded-full border border-orange/25 bg-white/70 px-3 py-1.5 text-[8px] font-extrabold uppercase tracking-[.12em] text-[#8a5d2e]">DEMO ≠ LIVE</span>
    </div>

    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 xl:hidden">
      <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-3 shadow-sm"><Search size={14} className="shrink-0 text-teal" /><input aria-label="Search market listings" value={filters.q} onChange={(event) => setFilterValue({ q: event.target.value })} placeholder={mode === "food" ? "Dish, outlet or area" : mode === "shopping" ? "Product, shop or area" : "Find food, products or shops"} className="w-full min-w-0 bg-transparent text-[10px] font-semibold outline-none placeholder:font-normal" /></label>
      <button type="button" onClick={() => setFilterDialog(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-3 text-[10px] font-extrabold text-navy shadow-sm"><SlidersHorizontal size={13} className="text-teal" />Filters</button>
    </div>

    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[278px_minmax(0,1fr)] lg:gap-6">
      <aside className="hidden lg:sticky lg:top-[94px] lg:block"><MarketFilters mode={mode} value={filters} onChangeAction={setFilterValue} onClearAction={clearFilters} /></aside>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-line bg-white px-4 py-3.5 shadow-sm">
          <div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-xl bg-teal-pale text-teal-deep">{mode === "shopping" ? <ShoppingBag size={15} /> : <Utensils size={15} />}</span><div><p className="text-xs font-extrabold text-navy">{showSavedOnly ? "Your saved discoveries" : `${loading ? "Finding" : visibleListings.length} ${mode === "food" ? "food listings" : mode === "shopping" ? "shopping listings" : "local discoveries"}`}</p><p className="mt-0.5 text-[9px] text-muted">{filters.destination} · {showSavedOnly ? "saved for this view" : "sample listings"}</p></div></div>
          <div className="flex flex-wrap items-center gap-2">
            {savedLoading && <LoaderCircle size={13} className="animate-spin text-teal" />}
            <button type="button" aria-pressed={showSavedOnly} onClick={() => setShowSavedOnly((value) => !value)} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[9px] font-extrabold ${showSavedOnly ? "border-teal bg-teal text-white" : "border-line bg-ivory text-navy"}`}><BookmarkCheck size={12} />Saved{savedIds.size > 0 ? ` · ${savedIds.size}` : ""}</button>
            <span className="rounded-full bg-orange-pale px-3 py-2 text-[8px] font-extrabold uppercase tracking-[.1em] text-[#92541f]">{demoActive ? "Browser demo saves" : accountState === "signed-in" ? "Account saves" : "Sign-in to save"}</span>
          </div>
        </div>

        {statusMessage && <div role="status" aria-live="polite" className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-teal/15 bg-teal-pale/65 px-3.5 py-2.5 text-[10px] font-semibold text-teal-deep"><span>{statusMessage}</span><button type="button" onClick={() => setStatusMessage("")} aria-label="Dismiss message" className="grid h-6 w-6 shrink-0 place-items-center rounded-full hover:bg-white/70"><X size={12} /></button></div>}

        <div>
          <div className="grid gap-4">
            <div className="min-w-0 space-y-3.5 lg:max-h-[670px] lg:overflow-y-auto lg:pr-1">
              {loading && listings.length === 0 && <div className="grid min-h-[300px] place-items-center rounded-[22px] border border-line bg-white"><div className="text-center"><LoaderCircle size={24} className="mx-auto animate-spin text-teal" /><p className="mt-3 text-xs font-bold text-navy">Loading the Jaipur demo catalogue…</p></div></div>}
              {error && <div className="rounded-[20px] border border-orange/25 bg-[#fff8ec] p-5"><DataBadge status="UNAVAILABLE" /><h3 className="mt-3 text-sm font-extrabold text-navy">The market API could not be reached</h3><p className="mt-1 text-xs leading-5 text-muted">{error} The page will not substitute demo data for a failed API response.</p><button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2.5 text-[10px] font-extrabold text-white"><RotateCcw size={12} />Retry</button></div>}
              {!loading && !error && visibleListings.map((listing) => <MarketCard key={listing.id} listing={listing} selected={selected?.id === listing.id} saved={isSaved(listing)} addedToTrip={isInTrip(listing)} onOpenAction={setSelected} onSaveAction={(item) => void toggleSave(item)} onAddToTripAction={(item) => void beginAddToTrip(item)} onCompareAction={compareListing} />)}
              {!loading && !error && visibleListings.length === 0 && <div className="rounded-[22px] border border-dashed border-line bg-white px-5 py-9 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-cream text-teal"><PackageOpen size={22} /></span><h3 className="mt-3 text-sm font-extrabold text-navy">{showSavedOnly ? "No saved sample listings in this view" : filters.destination === "Jaipur" ? "No demo listings match those filters" : `No demo catalogue for ${filters.destination}`}</h3><p className="mx-auto mt-1.5 max-w-sm text-[10px] leading-5 text-muted">{showSavedOnly ? demoActive ? "Save a few sample places in demo mode and they’ll stay separate from account saves." : "Save a listing to your account to see it here. Demo listings are not substituted for unavailable city data." : filters.destination === "Jaipur" ? "Try clearing the category, price or availability filters." : "The current fictional local-market fixtures cover Jaipur only. Other destinations are not yet connected to a LIVE provider."}</p><button type="button" onClick={() => { showSavedOnly ? setShowSavedOnly(false) : clearFilters(); }} className="mt-4 rounded-full bg-teal px-4 py-2.5 text-[10px] font-extrabold text-white">{showSavedOnly ? "Browse all listings" : "Clear filters"}</button></div>}
              {listings.length > 0 && visibleListings.length > 0 && <p className="rounded-xl bg-cream px-3 py-2.5 text-[9px] leading-4 text-muted">{responseNotice || "Sample listings only; no live merchant feed was queried."}</p>}
            </div>

          </div>
        </div>
      </div>
    </div>

    <div className="mt-7"><MarketCompare mode={mode} choice={comparison} onChooseAction={setComparison} onOpenListingAction={setSelected} /></div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-white p-4 sm:px-5"><div><p className="text-xs font-extrabold text-navy">Have a real market integration to connect?</p><p className="mt-1 max-w-2xl text-[10px] leading-4 text-muted">This Jaipur catalogue is intentionally fictional. Provider credentials, merchant verification, live inventory and verified offers must be configured before any results can be labelled LIVE.</p></div><Link href="/map" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cream px-4 py-2.5 text-[9px] font-extrabold text-navy">Open trip map <MapPin size={12} /></Link></div>

    {filterDialog && <div className="fixed inset-0 z-[65] overflow-y-auto bg-navy/50 p-3 backdrop-blur-sm xl:hidden" onMouseDown={(event) => { if (event.target === event.currentTarget) setFilterDialog(false); }}><div className="mx-auto mt-12 max-w-md"><MarketFilters mode={mode} value={filters} onChangeAction={setFilterValue} onClearAction={clearFilters} onCloseAction={() => setFilterDialog(false)} /></div></div>}
    {selected && <MarketDetailsDialog listing={selected} mode={selected.business_type} similarListings={listings.filter((item) => item.business_type === selected.business_type && item.id !== selected.id).slice(0, 2)} isSaved={isSaved(selected)} onCloseAction={closeDetail} onSaveAction={(item) => void toggleSave(item)} onAddToTripAction={(item) => void beginAddToTrip(item)} onOpenSiblingAction={setSelected} onCompareAction={(choice) => { setComparison(choice); setSelected(null); window.setTimeout(() => document.getElementById("market-comparison-title")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }} />}
    {signInPrompt && <SignInPrompt onCloseAction={() => setSignInPrompt(false)} />}
    {tripListing && !tripLoading && <TripPicker listing={tripListing} trips={ownedTrips} selectedTripId={selectedTripId} busy={tripSaving} error={tripError} onSelectAction={setSelectedTripId} onConfirmAction={() => void confirmAddToTrip()} onCloseAction={() => { setTripListing(null); setTripError(""); }} />}
    {tripListing && tripLoading && <div className="fixed inset-0 z-[90] grid place-items-center bg-navy/55 p-4"><div className="rounded-2xl bg-white px-6 py-5 text-center"><LoaderCircle size={22} className="mx-auto animate-spin text-teal" /><p className="mt-2 text-xs font-bold text-navy">Loading your account trips…</p></div></div>}
  </section>;
}
