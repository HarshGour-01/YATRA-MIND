"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ArrowLeft, ArrowRight, BadgeIndianRupee, CircleHelp, Lightbulb, RotateCcw, ShieldCheck, TrendingDown, Users, Wallet } from "lucide-react";
import { DataBadge } from "@/components/data-badge";
import { useDemo } from "@/components/demo-provider";

const palette = ["#159C91", "#F4A261", "#406D93", "#A7C9B8", "#D88262", "#7993A4", "#D2B867", "#DDF3EF"];
const seeds = [
  { name: "Round-trip transport", key: "round_trip_transport", share: 0.22 },
  { name: "Accommodation", key: "accommodation", share: 0.27 },
  { name: "Food", key: "food", share: 0.16 },
  { name: "Local transport", key: "local_transport", share: 0.08 },
  { name: "Activities & attractions", key: "activities", share: 0.1 },
  { name: "Shopping", key: "shopping", share: 0.05 },
  { name: "Taxes & fees", key: "taxes_fees", share: 0.04 },
  { name: "Emergency reserve", key: "emergency_reserve", share: 0.08 }
];

type Allocation = { name: string; key: string; planned: number };
type ApiSummary = { estimated_expenses: string; remaining_group_budget: string; data_status: string };
const money = (value: number) => {
  const rounded = Math.round(value);
  return rounded < 0 ? `-₹${Math.abs(rounded).toLocaleString("en-IN")}` : `₹${rounded.toLocaleString("en-IN")}`;
};

export default function BudgetPage() {
  const { trip, active, hydrated, saveDemoTrip } = useDemo();
  const initialBudget = trip.budget ?? 24000;
  const [budget, setBudget] = useState(initialBudget);
  const [travellers, setTravellers] = useState(Math.max(1, trip.travellers ?? 2));
  const [allocations, setAllocations] = useState<Allocation[]>(() => seeds.map((x) => ({ name: x.name, key: x.key, planned: Math.round(initialBudget * x.share) })));
  const [tab, setTab] = useState<"group" | "person">("group");
  const [tipOpen, setTipOpen] = useState(false);
  const [apiSummary, setApiSummary] = useState<ApiSummary | null>(null);
  const [apiMessage, setApiMessage] = useState("");
  const [calculating, setCalculating] = useState(false);
  const [accountTripId, setAccountTripId] = useState("");
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");
  useEffect(() => {
    if (!hydrated) return;
    const tripId = active ? null : new URLSearchParams(window.location.search).get("trip");
    if (tripId) {
      let alive = true;
      fetch(`/api/v1/trips/${encodeURIComponent(tripId)}`, { cache: "no-store" }).then(async (response) => {
        const data = await response.json() as { trip?: { id: string; total_group_budget: string; traveller_count: number; budget_categories: Record<string, string> }; detail?: string };
        if (!response.ok || !data.trip) throw new Error(data.detail ?? "This account trip could not be loaded.");
        if (!alive) return;
        setAccountTripId(data.trip.id);
        const savedBudget = Number(data.trip.total_group_budget);
        setBudget(savedBudget);
        setTravellers(Math.max(1, data.trip.traveller_count));
        setAllocations(seeds.map((item) => ({ name: item.name, key: item.key, planned: Number(data.trip!.budget_categories?.[item.key] ?? Math.round(savedBudget * item.share)) })));
        setAccountMessage("Loaded from your saved trip. Changes are pending until you save this budget.");
      }).catch((exception) => { if (alive) setAccountMessage(exception instanceof Error ? exception.message : "This account trip could not be loaded."); });
      return () => { alive = false; };
    }
    setAccountTripId("");
    setAccountMessage("");
    const savedBudget = trip.budget ?? 24000;
    setBudget(savedBudget);
    setTravellers(Math.max(1, trip.travellers ?? 2));
    setAllocations(seeds.map((item) => ({ name: item.name, key: item.key, planned: Math.round(savedBudget * item.share) })));
  }, [hydrated, active]);
  const plannedTotal = allocations.reduce((sum, x) => sum + Math.max(0, x.planned), 0);
  const emergency = allocations.find((x) => x.key === "emergency_reserve")?.planned ?? 0;
  const estimated = apiSummary ? Number(apiSummary.estimated_expenses) : Math.max(0, plannedTotal - emergency);
  const remaining = apiSummary ? Number(apiSummary.remaining_group_budget) : budget - estimated;
  const perPerson = Math.max(1, travellers);
  const rows = useMemo(() => allocations.map((item, index) => ({ ...item, estimated: item.key === "emergency_reserve" ? 0 : item.planned, actual: null as number | null, color: palette[index % palette.length] })), [allocations]);
  const chartData = rows.filter((x) => x.planned > 0);

  async function reallocate() {
    const next = seeds.map((x) => ({ name: x.name, key: x.key, planned: Math.round(budget * x.share) }));
    setAllocations(next);
    if (active) saveDemoTrip({ budget, travellers });
    setCalculating(true);
    setApiMessage("");
    try {
      const estimatedCategories = Object.fromEntries(next.map((item) => [item.key, String(item.planned)]));
      const response = await fetch("/api/v1/budget/estimate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ total_group_budget: String(budget), traveller_count: travellers, estimated_categories: estimatedCategories, currency: "INR" }) });
      if (!response.ok) throw new Error("Budget API unavailable");
      const result = await response.json() as ApiSummary;
      setApiSummary(result);
      setApiMessage("Budget totals recalculated by the YatraMind API. Amounts remain demo planning allocations.");
    } catch {
      setApiSummary(null);
      setApiMessage("API unavailable; browser calculation remains active. Sample allocations are not live prices.");
    } finally {
      setCalculating(false);
    }
  }
  function updateAllocation(name: string, value: number) {
    setAllocations((current) => current.map((x) => x.name === name ? { ...x, planned: Math.max(0, value) } : x));
    setApiSummary(null);
    setApiMessage("");
  }
  function resetDemo() {
    setBudget(24000); setTravellers(2); setAllocations(seeds.map((x) => ({ name: x.name, key: x.key, planned: Math.round(24000 * x.share) }))); setApiSummary(null); setApiMessage(""); if (active) saveDemoTrip({ budget: 24000, travellers: 2 });
  }

  async function saveAccountBudget() {
    if (!accountTripId || active) return;
    setAccountSaving(true); setAccountMessage("");
    try {
      const response = await fetch(`/api/v1/trips/${accountTripId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ total_group_budget: String(budget), traveller_count: travellers, budget_categories: Object.fromEntries(allocations.map((item) => [item.key, String(item.planned)])) }) });
      const data = await response.json() as { detail?: string };
      if (!response.ok) throw new Error(data.detail ?? "Budget changes could not be saved.");
      setAccountMessage("Budget and category allocations saved to your account.");
    } catch (exception) { setAccountMessage(exception instanceof Error ? exception.message : "Budget changes could not be saved."); }
    finally { setAccountSaving(false); }
  }

  const viewTripId = active ? "" : accountTripId;
  return <section className="page-wrap py-10 md:py-14">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">See the whole picture</p><h1 className="mt-2 text-3xl font-extrabold tracking-[-.055em] text-navy md:text-[42px]">Your trip. Your budget. Under control.</h1><p className="mt-2 text-sm text-muted">{trip.destination ?? "Your saved trip"} · {travellers} travellers · every line stays editable</p></div><div className="flex items-center gap-2"><DataBadge status={viewTripId ? "ESTIMATED" : apiSummary?.data_status ?? "DEMO"} />{viewTripId && <button onClick={saveAccountBudget} disabled={accountSaving} className="rounded-full bg-teal px-4 py-2.5 text-[10px] font-extrabold text-white disabled:opacity-50">{accountSaving ? "Saving…" : "Save budget"}</button>}</div></div>
    <div className="mt-5 flex items-start gap-2 rounded-2xl border border-orange/20 bg-orange-pale/55 px-4 py-3 text-[11px] leading-5 text-[#80521e]"><CircleHelp size={15} className="mt-0.5 shrink-0" /><p><strong>{viewTripId ? "Your account trip budget is editable." : "Illustrative demo budget only."}</strong> Allocations are planning estimates—not live prices, quotes, or availability. {viewTripId ? "Save budget to persist your changes to this account trip." : "Adjust them to see the calculations update."}</p></div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "Total group budget", value: money(budget), icon: Wallet, detail: viewTripId ? "Saved-trip limit" : "Your editable trip limit" },
        { label: "Estimated expenses", value: money(estimated), icon: BadgeIndianRupee, detail: "Demo allocation, not a quote" },
        { label: "Remaining budget", value: money(remaining), icon: ShieldCheck, detail: "Includes separate reserve" },
        { label: "Cost per person", value: money(estimated / perPerson), icon: Users, detail: `${travellers} traveller${travellers === 1 ? "" : "s"}` }
      ].map((card) => <article key={card.label} className="rounded-[20px] border border-line bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-cream text-navy"><card.icon size={18} /></span><DataBadge status={viewTripId ? "ESTIMATED" : "DEMO"} /></div><p className="mt-4 text-[10px] font-extrabold uppercase tracking-[.13em] text-muted">{card.label}</p><p className="mt-1 text-2xl font-extrabold tracking-tight text-navy">{card.value}</p><p className="mt-1 text-[10px] text-muted">{card.detail}</p></article>)}
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
      <article className="rounded-[22px] border border-line bg-white p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-extrabold text-navy">Where your plan goes</p><p className="mt-1 text-[10px] text-muted">Group budget · sample allocations</p></div><button onClick={reallocate} disabled={calculating} className="rounded-full border border-line px-3 py-2 text-[10px] font-bold text-navy hover:border-teal/40 disabled:opacity-50">{calculating ? "Calculating…" : "Recalculate"}</button></div><div className="mt-3 flex h-[225px] items-center"><div className="h-full w-[58%]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData} dataKey="planned" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} stroke="none">{chartData.map((entry, i) => <Cell key={entry.name} fill={palette[i % palette.length]} />)}</Pie><Tooltip formatter={(value) => money(Number(value))} /></PieChart></ResponsiveContainer></div><div className="flex-1 space-y-2">{chartData.slice(0, 5).map((entry, i) => <div key={entry.name} className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: palette[i % palette.length] }} /><span className="min-w-0 flex-1 truncate text-[9px] font-semibold text-muted">{entry.name}</span><span className="text-[9px] font-extrabold text-navy">{money(entry.planned)}</span></div>)}</div></div></article>
      <article className="rounded-[22px] border border-line bg-white p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-extrabold text-navy">Allocation details</p><p className="mt-1 text-[10px] text-muted">Edit group amounts; per-person values update automatically.</p></div><div className="flex rounded-full bg-cream p-1"><button onClick={() => setTab("group")} className={`rounded-full px-3 py-1.5 text-[9px] font-extrabold ${tab === "group" ? "bg-white text-navy shadow-sm" : "text-muted"}`}>Group</button><button onClick={() => setTab("person")} className={`rounded-full px-3 py-1.5 text-[9px] font-extrabold ${tab === "person" ? "bg-white text-navy shadow-sm" : "text-muted"}`}>Per person</button></div></div>
        <div className="mt-4 space-y-2">{rows.map((row) => <div key={row.name} className="grid grid-cols-[1fr_105px_76px] items-center gap-2 border-b border-line/70 py-2.5"><div><p className="text-[10px] font-bold text-navy">{row.name}</p><p className="mt-0.5 text-[9px] text-muted">{row.name === "Emergency reserve" ? "Kept separate" : "ESTIMATED · DEMO"}</p></div><div className="relative"><span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted">₹</span><input aria-label={`Planned amount for ${row.name}`} type="number" min="0" value={Math.round(row.planned / (tab === "person" ? perPerson : 1))} onChange={(e) => updateAllocation(row.name, Number(e.target.value) * (tab === "person" ? perPerson : 1))} className="w-full rounded-lg border border-line bg-cream/55 py-2 pl-6 pr-2 text-[10px] font-bold text-navy outline-none focus:border-teal" /></div><span className="text-right text-[10px] font-bold text-muted">{row.name === "Emergency reserve" ? "Separate" : money((row.estimated || 0) / (tab === "person" ? perPerson : 1))}</span></div>)}</div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-cream/65 px-3.5 py-3"><span className="text-[10px] font-extrabold text-navy">Estimated total · excluding reserve</span><span className="text-sm font-extrabold text-navy">{money(estimated / (tab === "person" ? perPerson : 1))}</span></div>
      </article>
    </div>
    {(apiMessage || accountMessage) && <p role="status" className="mt-3 rounded-xl bg-white px-4 py-3 text-[10px] leading-5 text-muted">{accountMessage || apiMessage}</p>}
    {remaining < 0 && <div role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">These allocations are above your group budget by {money(Math.abs(remaining))}. Adjust categories or your total limit; YatraMind will not change it for you.</div>}
    <div className="mt-5 grid gap-4 md:grid-cols-[1fr_auto]"><article className="rounded-[22px] bg-[#e8f4ef] p-5 sm:p-6"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-teal"><Lightbulb size={18} /></span><div><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-extrabold text-navy">A small idea to keep in mind</h2><DataBadge status={viewTripId ? "ESTIMATED" : "DEMO"} /></div><p className="mt-2 max-w-2xl text-xs leading-5 text-muted">Keep your emergency reserve separate from day-to-day plans. Provider search and live offers are not connected yet.</p><button onClick={() => setTipOpen((x) => !x)} className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-extrabold text-teal-deep"><TrendingDown size={13} /> {tipOpen ? "Hide planning suggestions" : "Show planning suggestions"}</button>{tipOpen && <p className="mt-3 rounded-xl bg-white/80 p-3 text-[10px] leading-5 text-muted">Review the stay allocation, compare transport offers when live search is available, and keep shopping/activity spending flexible. These are planning prompts only; no supplier offers were searched.</p>}</div></div></article><div className="flex flex-wrap items-center gap-2">{!viewTripId && <button onClick={resetDemo} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-[10px] font-bold text-navy"><RotateCcw size={13} /> Reset demo</button>}<Link href={viewTripId ? `/itinerary?trip=${viewTripId}` : active ? "/itinerary?demo=1" : "/itinerary"} className="inline-flex h-10 items-center gap-2 rounded-full bg-teal px-4 text-[10px] font-extrabold text-white">View itinerary <ArrowRight size={13} /></Link></div></div>
    <div className="mt-5 flex flex-wrap justify-between gap-3"><Link href={viewTripId ? `/plan-trip?trip=${viewTripId}` : "/plan-trip"} className="inline-flex items-center gap-2 text-xs font-bold text-muted"><ArrowLeft size={14} /> Edit trip details</Link><Link href={viewTripId ? `/itinerary?trip=${viewTripId}` : active ? "/itinerary?demo=1" : "/itinerary"} className="inline-flex items-center gap-2 text-xs font-extrabold text-teal-deep">Continue to itinerary <ArrowRight size={14} /></Link></div>
  </section>;
}
