"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, CalendarDays, LoaderCircle, MapPin, Plus, RefreshCw, Trash2, Users, Wallet } from "lucide-react";
import { DataBadge } from "@/components/data-badge";
import { useDemo } from "@/components/demo-provider";

type AccountUser = { id: string; name: string | null; email: string | null };
type SavedTrip = {
  id: string; title: string; destination: string; departure_city: string | null;
  start_date: string | null; end_date: string | null; traveller_count: number;
  total_group_budget: string; currency: string; status: string; archived: boolean;
  updated_at: string | null;
};

type TripFilter = "upcoming" | "drafts" | "completed" | "archived";
const filters: { key: TripFilter; label: string }[] = [
  { key: "upcoming", label: "Upcoming" }, { key: "drafts", label: "Drafts" },
  { key: "completed", label: "Completed" }, { key: "archived", label: "Archived" }
];
const fmtDate = (date: string | null) => date ? new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Flexible dates";
const fmtMoney = (amount: string, currency: string) => `${currency === "INR" ? "₹" : `${currency} `}${Number(amount).toLocaleString("en-IN")}`;

export default function MyTripsPage() {
  const { active, trip, enterDemo } = useDemo();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<TripFilter>("upcoming");
  const city = trip.destination ?? "Jaipur";

  const loadTrips = useCallback(async () => {
    setLoading(true); setError("");
    if (active) { setUser(null); setTrips([]); setLoading(false); return; }
    try {
      const profileResponse = await fetch("/api/auth/me", { cache: "no-store" });
      const profileData = await profileResponse.json() as { user: AccountUser | null; error?: string };
      if (!profileResponse.ok) throw new Error(profileData.error ?? "Your account storage is unavailable. Please try again.");
      setUser(profileData.user);
      if (!profileData.user) { setTrips([]); return; }
      const response = await fetch(`/api/v1/trips${filter === "archived" ? "?include_archived=true" : ""}`, { cache: "no-store" });
      const data = await response.json() as { items?: SavedTrip[]; detail?: string; error?: string };
      if (!response.ok) throw new Error(data.detail ?? data.error ?? "Saved trips could not be loaded.");
      setTrips(data.items ?? []);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "Saved trips could not be loaded.");
    } finally { setLoading(false); }
  }, [active, filter]);

  useEffect(() => { void loadTrips(); }, [loadTrips]);

  const shownTrips = useMemo(() => trips.filter((item) => {
    if (filter === "archived") return item.archived || item.status === "archived";
    if (item.archived || item.status === "archived") return false;
    if (filter === "drafts") return item.status === "draft";
    if (filter === "completed") return item.status === "completed";
    return item.status !== "draft" && item.status !== "completed";
  }), [filter, trips]);

  async function updateTrip(id: string, patch: { status: string }) {
    try {
      const response = await fetch(`/api/v1/trips/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      if (!response.ok) throw new Error("Trip could not be updated.");
      await loadTrips();
    } catch (exception) { setError(exception instanceof Error ? exception.message : "Trip could not be updated."); }
  }

  async function deleteTrip(item: SavedTrip) {
    if (!window.confirm(`Permanently delete “${item.title}” and its saved itinerary? This cannot be undone.`)) return;
    try {
      const response = await fetch(`/api/v1/trips/${item.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Trip could not be deleted.");
      await loadTrips();
    } catch (exception) { setError(exception instanceof Error ? exception.message : "Trip could not be deleted."); }
  }

  return <section className="page-wrap py-10 md:py-14">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Every journey, in one place</p><h1 className="mt-2 text-3xl font-extrabold tracking-[-.055em] text-navy md:text-[42px]">Your trips, your way.</h1><p className="mt-2 text-sm text-muted">Your Manus account keeps saved journeys private and together.</p></div><Link href="/plan-trip" className="inline-flex items-center gap-2 rounded-full bg-teal px-5 py-3 text-xs font-extrabold text-white"><Plus size={14} /> Plan a trip</Link></div>
    {error && <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"><span>{error}</span><button onClick={() => void loadTrips()} className="inline-flex items-center gap-1.5 font-bold"><RefreshCw size={13} /> Retry</button></div>}
    <div className="mt-6 flex gap-2 overflow-x-auto">{filters.map((item) => <button key={item.key} onClick={() => setFilter(item.key)} className={`whitespace-nowrap rounded-full px-4 py-2 text-[10px] font-extrabold ${filter === item.key ? "bg-navy text-white" : "border border-line bg-white text-muted"}`}>{item.label}</button>)}</div>

    {active ? null : loading ? <div className="mt-10 flex items-center justify-center gap-2 rounded-2xl border border-line bg-white p-10 text-sm font-bold text-muted"><LoaderCircle className="animate-spin" size={17} /> Loading your trips…</div> : user ? <>
      {shownTrips.length ? <div className="mt-6 grid gap-5 lg:grid-cols-2">{shownTrips.map((item) => <article key={item.id} className="overflow-hidden rounded-[24px] border border-line bg-white shadow-card"><div className="relative h-44 overflow-hidden bg-gradient-to-br from-navy via-[#155b6b] to-teal"><div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(255,255,255,.22),transparent_34%)]"/><div className="absolute left-5 top-5"><span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.12em] text-white">Saved to your account</span></div><div className="absolute bottom-5 left-5 text-white"><p className="flex items-center gap-1 text-[10px] font-bold text-white/75"><MapPin size={11}/>{item.departure_city ? `${item.departure_city} → ` : "Going to "}{item.destination}</p><h2 className="mt-1 text-2xl font-extrabold">{item.title}</h2></div></div><div className="p-5"><div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-cream/75 p-3"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">Dates</p><p className="mt-1 text-xs font-extrabold text-navy">{fmtDate(item.start_date)} – {fmtDate(item.end_date)}</p></div><div className="rounded-xl bg-cream/75 p-3"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">Travellers</p><p className="mt-1 flex items-center gap-1.5 text-xs font-extrabold text-navy"><Users size={12}/>{item.traveller_count}</p></div><div className="rounded-xl bg-cream/75 p-3"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">Group budget</p><p className="mt-1 flex items-center gap-1.5 text-xs font-extrabold text-navy"><Wallet size={12}/>{fmtMoney(item.total_group_budget,item.currency)}</p></div></div><div className="mt-5 flex flex-wrap gap-2"><Link href={`/itinerary?trip=${item.id}`} className="rounded-full bg-teal px-4 py-2.5 text-[10px] font-extrabold text-white">Open itinerary</Link><Link href={`/budget?trip=${item.id}`} className="rounded-full border border-line px-4 py-2.5 text-[10px] font-extrabold text-navy">Edit budget</Link><Link href={`/plan-trip?trip=${item.id}`} className="rounded-full border border-line px-4 py-2.5 text-[10px] font-extrabold text-navy">Edit trip</Link>{item.archived || item.status === "archived" ? <button onClick={() => void updateTrip(item.id,{status:"draft"})} className="rounded-full border border-line px-4 py-2.5 text-[10px] font-bold text-navy">Restore</button> : <button onClick={() => void updateTrip(item.id,{status:"archived"})} className="inline-flex items-center gap-1 rounded-full border border-line px-4 py-2.5 text-[10px] font-bold text-navy"><Archive size={12}/> Archive</button>}<button onClick={() => void deleteTrip(item)} className="inline-flex items-center gap-1 rounded-full border border-red-100 px-4 py-2.5 text-[10px] font-bold text-red-700"><Trash2 size={12}/> Delete</button></div></div></article>)}</div> : <div className="mt-6 rounded-[24px] border border-dashed border-teal/30 bg-white p-8 text-center sm:p-12"><CalendarDays className="mx-auto text-teal" size={28}/><h2 className="mt-4 text-xl font-extrabold text-navy">{filter === "archived" ? "No archived journeys." : "Your next journey starts with an idea."}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{filter === "archived" ? "Archived trips will appear here; you can restore them anytime." : "Plan your trip and save it to this Manus account. Your draft will still be here when you return."}</p>{filter !== "archived" && <Link href="/plan-trip" className="mt-5 inline-flex items-center gap-2 rounded-full bg-teal px-5 py-3 text-xs font-extrabold text-white"><Plus size={14}/> Plan your first trip</Link>}</div>}
      <p className="mt-4 text-[10px] leading-5 text-muted">Only trips owned by your signed-in account are shown. Demo content is not automatically imported or mixed into these records.</p>
    </> : <div className="mt-8 rounded-[24px] border border-dashed border-teal/30 bg-white p-8 text-center sm:p-12"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-teal-pale text-teal"><CalendarDays size={23}/></span><h2 className="mt-4 text-xl font-extrabold text-navy">Sign in to keep trips on your account.</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Use a Manus account for real saved trips, or try the separate browser-local demo. The two modes are never blended.</p><div className="mt-5 flex flex-wrap justify-center gap-3"><button onClick={() => enterDemo()} className="rounded-full bg-teal px-5 py-3 text-xs font-extrabold text-white">Try demo mode</button><Link href="/sign-in" className="rounded-full border border-line px-5 py-3 text-xs font-extrabold text-navy">Sign in / create profile</Link></div></div>}

    {active && <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_300px]"><article className="overflow-hidden rounded-[24px] border border-orange/20 bg-white shadow-card"><div className="relative h-44 bg-teal-pale"><Image src="/manus-storage/async-images/e8vklfFToESeoDlUPKsEbn/image-1.webp" alt={`Sample travel scenery for ${city}`} width={1100} height={650} unoptimized className="h-full w-full object-cover"/><div className="absolute left-5 top-5"><DataBadge status="DEMO"/></div><div className="absolute bottom-5 left-5 text-white"><h2 className="text-2xl font-extrabold">{city} · sample plan</h2></div></div><div className="p-5"><p className="text-xs leading-5 text-muted">This sample remains in this browser only. It is not one of the trips saved to your Manus account.</p><div className="mt-4 flex flex-wrap gap-2"><Link href="/itinerary?demo=1" className="rounded-full bg-teal px-4 py-2.5 text-[10px] font-extrabold text-white">Open demo itinerary</Link><Link href="/budget?demo=1" className="rounded-full border border-line px-4 py-2.5 text-[10px] font-extrabold text-navy">Open demo budget</Link></div></div></article><aside className="rounded-[22px] bg-navy p-5 text-white"><div className="flex items-center gap-2"><CalendarDays size={16} className="text-[#a8e5dc]"/><h3 className="text-sm font-extrabold">Your next steps</h3></div><ul className="mt-4 space-y-3 text-[11px] text-white/70"><li>1. Set your destination, dates and travellers.</li><li>2. Review a transparent planning budget.</li><li>3. Shape each day around your pace.</li></ul><div className="mt-5 rounded-xl bg-white/[.08] p-3 text-[9px] leading-4 text-white/55">No live availability, payment or supplier reservation is implied.</div></aside></div>}
  </section>;
}
