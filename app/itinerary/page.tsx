"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock3, CloudSun, LoaderCircle, MapPin, Plus, Save, Sparkles, Trash2, Wallet } from "lucide-react";
import { DataBadge } from "@/components/data-badge";
import { useDemo, type DemoActivity } from "@/components/demo-provider";

const sampleDays: DemoActivity[][] = [
  [{ time: "09:00", title: "Breakfast near the old city", detail: "A gentle start with local flavours", cost: 450, kind: "Food" }, { time: "10:30", title: "Explore Amber Fort", detail: "Architecture, courtyards, and a hilltop view", cost: 900, kind: "Culture" }, { time: "14:00", title: "Lunch and a slow break", detail: "Choose a nearby spot that suits your group", cost: 800, kind: "Food" }, { time: "16:30", title: "Wander the Pink City", detail: "Browse local crafts at your own pace", cost: 500, kind: "Explore" }],
  [{ time: "09:30", title: "City Palace & museum", detail: "A morning for courtyards and collections", cost: 750, kind: "History" }, { time: "12:30", title: "Lunch in the old quarter", detail: "Try a regional thali; dietary options vary", cost: 700, kind: "Food" }, { time: "15:00", title: "Hawa Mahal viewpoint", detail: "Take in the facade and nearby lanes", cost: 300, kind: "Culture" }, { time: "18:00", title: "Sunset from a rooftop", detail: "A relaxed end to the day", cost: 650, kind: "Viewpoint" }],
  [{ time: "08:30", title: "A relaxed market morning", detail: "Browse textiles and small local makers", cost: 600, kind: "Shopping" }, { time: "11:30", title: "Jantar Mantar", detail: "Historic observatory and open-air instruments", cost: 450, kind: "History" }, { time: "14:30", title: "Free time & lunch", detail: "Keep this block flexible for your group", cost: 850, kind: "Food" }],
  [{ time: "09:00", title: "Local breakfast", detail: "Pick a favourite from the neighbourhood", cost: 400, kind: "Food" }, { time: "11:00", title: "Last walk and souvenirs", detail: "Leave room for a final unhurried stop", cost: 500, kind: "Explore" }]
];
type SavedTrip = { id: string; destination: string; start_date: string | null; end_date: string | null; traveller_count: number; total_group_budget: string; itinerary: { day_number: number; sort_order: number; time_label: string; title: string; description: string; category: string; estimated_cost: string; location: string | null }[] };
function dayCountFor(trip: SavedTrip) {
  if (!trip.start_date || !trip.end_date) return Math.max(1, ...trip.itinerary.map((item) => item.day_number));
  const from = new Date(`${trip.start_date}T00:00:00Z`).getTime();
  const to = new Date(`${trip.end_date}T00:00:00Z`).getTime();
  return Math.max(1, Math.min(30, Math.round((to - from) / 86_400_000) + 1), ...trip.itinerary.map((item) => item.day_number));
}

export default function ItineraryPage() {
  const { trip, active, hydrated, saveDemoTrip } = useDemo();
  const [day, setDay] = useState(0);
  const [days, setDays] = useState<DemoActivity[][]>(sampleDays);
  const [adding, setAdding] = useState(false);
  const [newActivity, setNewActivity] = useState("");
  const [saved, setSaved] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState("");
  const [accountTripId, setAccountTripId] = useState("");
  const [accountDestination, setAccountDestination] = useState("");
  const [accountStart, setAccountStart] = useState<string | null>(null);
  const [accountBudget, setAccountBudget] = useState(0);
  const [accountTravellers, setAccountTravellers] = useState(1);
  const [loadingAccountTrip, setLoadingAccountTrip] = useState(false);
  const [error, setError] = useState("");
  const isDemo = active || (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "1");

  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    const tripId = active ? null : new URLSearchParams(window.location.search).get("trip");
    if (tripId) {
      setLoadingAccountTrip(true); setError("");
      fetch(`/api/v1/trips/${encodeURIComponent(tripId)}`, { cache: "no-store" }).then(async (response) => {
        const data = await response.json() as { trip?: SavedTrip; detail?: string };
        if (!response.ok || !data.trip) throw new Error(data.detail ?? "This saved itinerary could not be loaded.");
        const savedTrip = data.trip;
        const count = dayCountFor(savedTrip);
        const restored: DemoActivity[][] = Array.from({ length: count }, () => []);
        savedTrip.itinerary.forEach((item) => {
          restored[item.day_number - 1]?.push({ time: item.time_label, title: item.title, detail: item.description, cost: Number(item.estimated_cost), kind: item.category });
        });
        if (alive) {
          setAccountTripId(savedTrip.id); setAccountDestination(savedTrip.destination); setAccountStart(savedTrip.start_date);
          setAccountBudget(Number(savedTrip.total_group_budget)); setAccountTravellers(savedTrip.traveller_count);
          setDays(restored); setDay(0); setSaveFeedback("Loaded from your private saved trip.");
        }
      }).catch((exception) => { if (alive) setError(exception instanceof Error ? exception.message : "This saved itinerary could not be loaded."); }).finally(() => { if (alive) setLoadingAccountTrip(false); });
    } else {
      setAccountTripId("");
      if (active && trip.itinerary) setDays(trip.itinerary);
      else setDays(sampleDays);
      setSaveFeedback("");
    }
    return () => { alive = false; };
  }, [hydrated, active, trip.itinerary]);

  const current = days[day] ?? [];
  const daySpend = current.reduce((sum, item) => sum + item.cost, 0);
  const allSpend = days.flat().reduce((sum, item) => sum + item.cost, 0);
  const destination = accountTripId ? accountDestination : trip.destination ?? "Jaipur";
  const budget = accountTripId ? accountBudget : trip.budget ?? 24000;
  const travellers = accountTripId ? accountTravellers : trip.travellers ?? 2;
  const startLabel = accountTripId ? accountStart ?? "Dates flexible" : trip.startDate ?? "Dates flexible";
  const estimatedCount = useMemo(() => days.flat().length, [days]);

  function applyDays(next: DemoActivity[][]) {
    setDays(next); setSaved(false);
    if (active) { saveDemoTrip({ itinerary: next }); setSaved(true); setSaveFeedback("Demo itinerary saved in this browser only."); }
    else if (accountTripId) setSaveFeedback("Unsaved account changes. Select Save draft to persist them.");
    else setSaveFeedback("Try Demo to save itinerary edits in this browser.");
  }

  function addActivity() {
    const title = newActivity.trim();
    if (!title) return;
    applyDays(days.map((list, index) => index === day ? [...list, { time: "Flexible", title, detail: "Added to your itinerary · edit this stop anytime", cost: 0, kind: "Added" }] : list));
    setNewActivity(""); setAdding(false);
  }
  function removeActivity(index: number) {
    applyDays(days.map((list, dayIndex) => dayIndex === day ? list.filter((_, i) => i !== index) : list));
  }
  function moveActivity(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= current.length) return;
    applyDays(days.map((list, dayIndex) => {
      if (dayIndex !== day) return list;
      const reordered = [...list];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      return reordered;
    }));
  }
  async function saveDraft() {
    if (accountTripId && !active) {
      setError(""); setSaveFeedback("Saving your private itinerary…");
      try {
        const items = days.flatMap((list, index) => list.map((item, sort_order) => ({ day_number: index + 1, sort_order, time_label: item.time.slice(0, 40) || "Flexible", title: item.title.slice(0, 200), description: item.detail.slice(0, 2000), location: null, category: item.kind.slice(0, 48) || "Explore", estimated_cost: String(Math.max(0, item.cost)) })));
        const response = await fetch(`/api/v1/trips/${accountTripId}/itinerary`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
        const data = await response.json() as { detail?: string };
        if (!response.ok) throw new Error(data.detail ?? "The itinerary could not be saved.");
        setSaved(true); setSaveFeedback("Itinerary saved to your account.");
      } catch (exception) { setError(exception instanceof Error ? exception.message : "The itinerary could not be saved."); setSaveFeedback(""); }
      return;
    }
    if (!active) { setSaved(false); setSaveFeedback("Try Demo to save this sample itinerary in this browser."); return; }
    saveDemoTrip({ itinerary: days }); setSaved(true); setSaveFeedback("Demo itinerary saved in this browser only.");
  }

  const viewTripId = active ? "" : accountTripId;
  const dayPath = viewTripId ? `/budget?trip=${viewTripId}` : isDemo ? "/budget?demo=1" : "/budget";
  const editPath = viewTripId ? `/plan-trip?trip=${viewTripId}` : "/plan-trip";

  return <section className="page-wrap py-10 md:py-14">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Built around your pace</p><h1 className="mt-2 text-3xl font-extrabold tracking-[-.055em] text-navy md:text-[42px]">Your journey, beautifully planned.</h1><p className="mt-2 text-sm text-muted">{destination} · {startLabel} · {travellers} traveller{travellers === 1 ? "" : "s"}</p></div><DataBadge status={viewTripId ? "ESTIMATED" : "DEMO"} /></div>
    <div className="mt-5 flex flex-wrap items-center gap-2"><span className="rounded-full bg-white px-3 py-2 text-[10px] font-bold text-navy"><CloudSun size={13} className="mr-1 inline text-teal" /> Weather data unavailable</span><span className="rounded-full bg-white px-3 py-2 text-[10px] font-bold text-navy"><Wallet size={13} className="mr-1 inline text-orange" /> Group budget: ₹{budget.toLocaleString("en-IN")}</span><span className="rounded-full bg-white px-3 py-2 text-[10px] font-bold text-muted">{viewTripId ? "Your edits are private; itinerary estimates are not live." : "Sample timings & costs · not live"}</span></div>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
    {loadingAccountTrip ? <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-line bg-white p-10 text-sm font-bold text-muted"><LoaderCircle className="animate-spin" size={17}/> Loading your saved itinerary…</div> : <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="rounded-[24px] border border-line bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-teal-deep">{viewTripId ? "Saved trip itinerary" : "Your itinerary"}</p><h2 className="mt-1 text-xl font-extrabold text-navy">Day {day + 1} <span className="text-sm font-semibold text-muted">of {days.length}</span></h2></div><button onClick={() => void saveDraft()} className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-2 text-[10px] font-extrabold text-navy hover:border-teal/40"><Save size={13} /> {saved ? "Saved" : "Save draft"}</button></div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">{days.map((_, i) => <button key={i} onClick={() => { setDay(i); setAdding(false); }} className={`min-w-[80px] rounded-xl px-3 py-2.5 text-left ${day === i ? "bg-navy text-white" : "bg-cream text-muted hover:bg-teal-pale"}`}><span className="block text-[9px] font-bold uppercase tracking-[.12em] opacity-70">Day {i + 1}</span><span className="mt-1 block text-[10px] font-extrabold">{i === 0 ? "Arrive" : i === days.length - 1 ? "Depart" : "Explore"}</span></button>)}</div>
        {!current.length && <div className="mt-5 rounded-xl border border-dashed border-teal/30 bg-teal-pale/25 p-5 text-center"><p className="text-xs font-extrabold text-navy">A little room to begin.</p><p className="mt-1 text-[10px] leading-5 text-muted">Add the first activity for this day. Nothing has been booked.</p></div>}
        <div className="mt-5">{current.map((item, index) => <div key={`${item.title}-${index}`} className="group relative grid grid-cols-[54px_1fr_auto] gap-3 pb-5 sm:grid-cols-[68px_1fr_auto] sm:gap-4"><div className="relative text-right"><span className="text-[10px] font-extrabold text-teal-deep">{item.time}</span><span className="absolute -right-[20px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-teal ring-1 ring-teal/20 sm:-right-[23px]"/>{index < current.length - 1 && <span className="absolute -right-[16px] top-4 bottom-0 w-px bg-teal/20 sm:-right-[19px]"/>}</div><div className="min-w-0 rounded-xl border border-line/80 bg-cream/45 px-4 py-3"><div className="flex flex-wrap items-center gap-2"><h3 className="text-xs font-extrabold text-navy">{item.title}</h3><span className="rounded-full bg-white px-2 py-0.5 text-[8px] font-bold text-muted">{item.kind}</span></div><p className="mt-1 text-[10px] leading-5 text-muted">{item.detail}</p><p className="mt-1 flex items-center gap-1 text-[9px] text-muted"><MapPin size={10}/> Location detail unavailable · travel time not sourced</p></div><div className="flex flex-col items-end gap-2"><span className="whitespace-nowrap text-[10px] font-extrabold text-navy">{item.cost ? `₹${item.cost.toLocaleString("en-IN")}` : "—"}</span><div className="flex gap-1"><button aria-label={`Move ${item.title} earlier`} disabled={index === 0} onClick={() => moveActivity(index,-1)} className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-teal-pale disabled:opacity-30">↑</button><button aria-label={`Move ${item.title} later`} disabled={index === current.length-1} onClick={() => moveActivity(index,1)} className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-teal-pale disabled:opacity-30">↓</button><button aria-label={`Remove ${item.title}`} onClick={() => removeActivity(index)} className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-red-50 hover:text-red-600"><Trash2 size={12}/></button></div></div></div>)}</div>
        {adding ? <div className="ml-[65px] flex flex-col gap-2 rounded-xl border border-teal/20 bg-teal-pale/35 p-3 sm:ml-[80px] sm:flex-row"><input autoFocus value={newActivity} onChange={(e) => setNewActivity(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addActivity()} placeholder="Name an activity to add" className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-xs outline-none focus:border-teal"/><button type="button" onClick={addActivity} className="rounded-lg bg-teal px-4 py-2 text-xs font-bold text-white">Add activity</button><button type="button" onClick={() => setAdding(false)} className="rounded-lg px-3 py-2 text-xs font-bold text-muted">Cancel</button></div> : <button type="button" onClick={() => setAdding(true)} className="ml-[65px] inline-flex items-center gap-2 rounded-full border border-dashed border-teal/35 px-4 py-2.5 text-[10px] font-extrabold text-teal-deep hover:bg-teal-pale/40 sm:ml-[80px]"><Plus size={13}/> Add an activity</button>}
        {saveFeedback && <p role="status" className="mt-4 text-[10px] font-bold text-teal-deep">{saveFeedback}</p>}
        <div className="mt-6 flex items-center justify-between border-t border-line pt-4"><button onClick={() => setDay(Math.max(0,day-1))} disabled={day===0} className="text-[10px] font-bold text-muted disabled:opacity-30">Previous day</button><button onClick={() => setDay(Math.min(days.length-1,day+1))} disabled={day===days.length-1} className="inline-flex items-center gap-1 text-[10px] font-extrabold text-teal-deep disabled:opacity-30">Next day <ArrowRight size={13}/></button></div>
      </div>
      <aside className="space-y-4"><div className="rounded-[22px] bg-navy p-5 text-white"><div className="flex items-center justify-between"><p className="text-xs font-extrabold">Day {day+1} at a glance</p><Clock3 size={15} className="text-[#a8e5dc]"/></div><p className="mt-4 text-3xl font-extrabold">₹{daySpend.toLocaleString("en-IN")}</p><p className="mt-1 text-[10px] text-white/55">{viewTripId ? "Your itinerary estimate" : "Illustrative demo spend"}</p><div className="my-4 h-px bg-white/10"/><div className="flex items-center justify-between text-[10px]"><span className="text-white/55">Activities</span><span className="font-bold">{current.length}</span></div><div className="mt-2 flex items-center justify-between text-[10px]"><span className="text-white/55">Trip estimate</span><span className="font-bold">₹{allSpend.toLocaleString("en-IN")}</span></div><p className="mt-4 rounded-xl bg-white/[.08] p-3 text-[9px] leading-4 text-white/60">{viewTripId ? `${estimatedCount} saved itinerary items; no operating hours, routes or weather have been checked.` : "Costs and timings are demo values. Opening hours, routes and weather have not been checked."}</p></div><div className="rounded-[22px] border border-line bg-white p-5"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-pale text-[#aa6327]"><Sparkles size={15}/></span><h3 className="text-xs font-extrabold text-navy">Planning tools</h3></div><p className="mt-2 text-[10px] leading-5 text-muted">Reorder stops to match your pace. Live route optimisation is not connected yet.</p><button onClick={() => void saveDraft()} className="mt-3 w-full rounded-xl bg-cream px-3 py-2.5 text-[10px] font-bold text-navy">Save this itinerary</button></div><Link href={dayPath} className="flex items-center justify-between rounded-[18px] border border-line bg-white px-4 py-3.5 text-[11px] font-extrabold text-teal-deep"><span className="flex items-center gap-2"><Wallet size={15}/> Review trip budget</span><ArrowRight size={14}/></Link></aside>
    </div>}
    <div className="mt-5"><Link href={editPath} className="inline-flex items-center gap-2 text-xs font-bold text-muted"><ArrowLeft size={14}/> Edit trip preferences</Link></div>
  </section>;
}
