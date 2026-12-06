"use client";

import dynamic from "next/dynamic";
import type { MarketListing } from "./types";

const MarketMap = dynamic(() => import("./MarketMap").then((module) => module.MarketMap), {
  ssr: false,
  loading: () => <div className="grid h-full min-h-[360px] place-items-center rounded-[22px] bg-[#e7efe9] text-center"><div><span className="mx-auto block h-8 w-8 animate-pulse rounded-full bg-teal/30" /><p className="mt-3 text-xs font-bold text-navy">Loading approximate demo map…</p><p className="mt-1 text-[10px] text-muted">OpenStreetMap tiles · illustrative pins</p></div></div>,
});

export function MarketMapFrame(props: { items: MarketListing[]; selectedId: string | null; onSelectAction: (item: MarketListing) => void }) {
  return <div className="h-full min-h-[360px]"><MarketMap {...props} /></div>;
}
