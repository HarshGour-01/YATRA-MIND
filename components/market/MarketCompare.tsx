"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ChevronDown, LoaderCircle, Scale, Sparkles } from "lucide-react";
import { DataBadge } from "@/components/data-badge";
import { getMarketComparison } from "./market-api";
import type { BusinessType, MarketComparison, MarketListing, MarketMode } from "./types";

export type ComparisonChoice = { type: BusinessType; key: string; label: string };

const quickComparisons: ComparisonChoice[] = [
  { type: "food", key: "kachori", label: "Kachori" },
  { type: "food", key: "lassi", label: "Lassi" },
  { type: "shopping", key: "cotton-scarf", label: "Cotton scarf" },
  { type: "shopping", key: "traditional-jutti", label: "Traditional jutti" },
];

function formatINR(value: string | null | undefined) {
  if (!value) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value));
}

export function MarketCompare({ mode, choice, onChooseAction, onOpenListingAction }: { mode: MarketMode; choice: ComparisonChoice | null; onChooseAction: (choice: ComparisonChoice) => void; onOpenListingAction: (listing: MarketListing) => void }) {
  const [data, setData] = useState<MarketComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const relevantChoices = useMemo(() => quickComparisons.filter((item) => mode === "all" || item.type === mode), [mode]);

  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) setExpanded(true);
  }, []);
  useEffect(() => { if (choice) setExpanded(true); }, [choice]);

  useEffect(() => {
    if (!choice) { setData(null); setError(""); return; }
    let active = true;
    setLoading(true);
    setError("");
    getMarketComparison(choice.type, choice.key).then((value) => { if (active) setData(value); }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Comparison is unavailable right now.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [choice]);

  return <section className="rounded-[22px] border border-line bg-white p-4 shadow-sm sm:p-6" aria-labelledby="market-comparison-title">
    <div className="flex items-start justify-between gap-3">
      <button type="button" aria-expanded={expanded} aria-controls="market-comparison-content" onClick={() => setExpanded((value) => !value)} className="min-w-0 flex-1 text-left">
        <p className="eyebrow flex items-center gap-1.5"><Scale size={12} />DEMO PRICE COMPARISON</p><h2 id="market-comparison-title" className="mt-1.5 text-xl font-extrabold tracking-[-.035em] text-navy sm:text-2xl">Where Can I Find This More Affordably?</h2><p className="mt-1.5 max-w-2xl text-xs leading-5 text-muted">Only items explicitly marked as comparable in this illustrative catalogue are shown. Check the product specifications and current prices with a merchant.</p>
      </button>
      <div className="flex shrink-0 items-center gap-2"><DataBadge status="DEMO" /><ChevronDown size={16} className={`mt-1 text-muted transition-transform ${expanded ? "rotate-180" : ""}`} /></div>
    </div>

    {expanded && <div id="market-comparison-content"><div className="mt-4 flex flex-wrap gap-2" aria-label="Choose a demo item to compare">
      {relevantChoices.map((item) => <button key={`${item.type}:${item.key}`} type="button" onClick={() => onChooseAction(item)} className={`rounded-full border px-3 py-2 text-[10px] font-extrabold transition ${choice?.key === item.key && choice.type === item.type ? "border-teal bg-teal text-white" : "border-line bg-ivory text-navy hover:border-teal/50"}`}><span className="mr-1.5 text-[8px] uppercase tracking-wider opacity-75">{item.type}</span>{item.label}</button>)}
    </div>

    {!choice && <div className="mt-4 flex items-center gap-3 rounded-xl bg-cream px-4 py-3 text-xs text-muted"><Sparkles size={15} className="shrink-0 text-teal" />Choose a sample item above, or open a listing and compare one of its marked comparable products.</div>}
    {loading && <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-muted"><LoaderCircle size={14} className="animate-spin text-teal" />Calculating from the displayed sample records…</div>}
    {error && <p role="alert" className="mt-4 rounded-xl bg-orange/10 px-4 py-3 text-xs font-semibold text-[#895323]">{error}</p>}
    {data && !loading && <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_230px]">
      <div className="space-y-3">
        {data.items.map((item) => {
          const amount = Number(item.price);
          const highest = Math.max(Number(data.highest_price), 1);
          const isLowest = amount === Number(data.lowest_price);
          const isHighest = amount === Number(data.highest_price);
          const business = item.business;
          return <article key={item.id} className="rounded-2xl border border-line bg-ivory p-3 sm:p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0"><h3 className="truncate text-sm font-extrabold text-navy">{item.business?.name ?? item.name}</h3><p className="mt-0.5 text-[10px] text-muted">{item.name} · {item.business?.area ?? "Jaipur demo area"}</p></div>
              <div className="text-right"><p className="text-base font-extrabold text-navy">{formatINR(item.price)}</p><span className={`mt-1 inline-block rounded-full px-2 py-1 text-[8px] font-extrabold uppercase tracking-wide ${item.availability === "available" ? "bg-teal-pale text-teal-deep" : "bg-[#f5ebe5] text-[#865f51]"}`}>Demo: {item.availability}</span></div>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={`${item.name}: ${formatINR(item.price)} illustrative listed price`}><div className={`h-full rounded-full ${isLowest ? "bg-teal" : "bg-orange"}`} style={{ width: `${Math.max(7, amount / highest * 100)}%` }} /></div>
            <div className="mt-2 flex flex-wrap gap-2">{isLowest && <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-teal-deep"><ArrowDownRight size={12} />Lowest listed price</span>}{isHighest && <span className="text-[9px] font-bold text-muted">Highest displayed price</span>}</div>
            {business && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2"><p className="text-[9px] text-muted">Approx. area near {business.area} · demo pin</p><button type="button" onClick={() => onOpenListingAction(business)} className="text-[9px] font-extrabold text-teal-deep hover:underline">View {business.business_type === "shopping" ? "shop" : "outlet"}</button></div>}
          </article>;
        })}
      </div>
      <aside className="rounded-2xl bg-navy p-4 text-white">
        <p className="text-[9px] font-extrabold uppercase tracking-[.14em] text-white/55">Selected demo comparison</p>
        <h3 className="mt-2 text-lg font-extrabold">{data.item_name}</h3>
        <div className="mt-4 space-y-3 border-t border-white/15 pt-4 text-xs"><div className="flex justify-between gap-3"><span className="text-white/60">Lowest listed</span><strong>{formatINR(data.lowest_price)}</strong></div><div className="flex justify-between gap-3"><span className="text-white/60">Highest listed</span><strong>{formatINR(data.highest_price)}</strong></div><div className="flex justify-between gap-3 border-t border-white/15 pt-3"><span className="text-white/60">Difference</span><strong className="text-[#9de0d4]">{formatINR(data.difference)}</strong></div></div>
        <p className="mt-4 text-[9px] leading-4 text-white/55">Calculated from {data.items.length} matching illustrative price records. Prices, specifications and stock are not verified offers.</p>
      </aside>
    </div>}
    <p className="mt-4 text-[9px] leading-4 text-muted">{data?.notice ?? "Illustrative demonstration data only. Actual prices and stock may differ."}</p></div>}
  </section>;
}
