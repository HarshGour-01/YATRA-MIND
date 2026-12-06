"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import type { MarketFilterOptions, MarketMode } from "./types";

const categoryOptions: Record<MarketMode, Array<[string, string]>> = {
  food: [["rajasthani", "Rajasthani cuisine"], ["street_food", "Street food"], ["restaurant", "Restaurants"], ["cafe", "Cafes"], ["local_specialities", "Local specialities"]],
  shopping: [["budget_market", "Budget markets"], ["budget-friendly", "Budget friendly"], ["traditional-products", "Traditional products"], ["local-market", "Local markets"], ["clothing", "Clothing"], ["textiles", "Textiles"], ["handicrafts", "Handicrafts"], ["home-decor", "Home decor"], ["jewellery", "Jewellery"], ["souvenirs", "Souvenirs"], ["accessories", "Accessories"]],
  all: [["rajasthani", "Rajasthani cuisine"], ["street_food", "Street food"], ["restaurant", "Restaurants"], ["cafe", "Cafes"], ["local_specialities", "Local specialities"], ["budget_market", "Budget markets"], ["budget-friendly", "Budget friendly"], ["traditional-products", "Traditional products"], ["local-market", "Local markets"], ["clothing", "Clothing"], ["textiles", "Textiles"], ["handicrafts", "Handicrafts"], ["home-decor", "Home decor"], ["souvenirs", "Souvenirs"]],
};

const fieldClass = "mt-1.5 w-full rounded-xl border border-line bg-ivory px-3 py-2.5 text-xs font-semibold text-navy outline-none transition focus:border-teal";

export function MarketFilters({
  mode,
  value,
  onChangeAction,
  onClearAction,
  onCloseAction,
}: {
  mode: MarketMode;
  value: MarketFilterOptions;
  onChangeAction: (next: Partial<MarketFilterOptions>) => void;
  onClearAction: () => void;
  onCloseAction?: () => void;
}) {
  const options = categoryOptions[mode];
  return <div className="rounded-[20px] border border-line bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm font-extrabold text-navy"><SlidersHorizontal size={15} className="text-teal" />Refine your discovery</div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onClearAction} className="text-[10px] font-bold text-teal-deep hover:underline">Clear</button>
        {onCloseAction && <button type="button" aria-label="Close filters" onClick={onCloseAction} className="grid h-8 w-8 place-items-center rounded-full bg-cream text-navy xl:hidden"><X size={15} /></button>}
      </div>
    </div>

    <label className="block text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Search
      <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-line bg-ivory px-3 py-2.5 focus-within:border-teal">
        <Search size={14} className="shrink-0 text-teal" />
        <input value={value.q} onChange={(event) => onChangeAction({ q: event.target.value })} maxLength={120} placeholder={mode === "food" ? "Dish, outlet or area" : mode === "shopping" ? "Product, shop or area" : "Food, product or shop"} className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-navy outline-none placeholder:font-normal placeholder:text-muted" />
      </span>
    </label>

    <div className="mt-4 grid grid-cols-2 gap-3">
      <label className="text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Destination
        <select value={value.destination} onChange={(event) => onChangeAction({ destination: event.target.value })} className={fieldClass}>
          <option value="Jaipur">Jaipur · demo catalogue</option>
          <option value="Udaipur">Udaipur · not available</option>
          <option value="Goa">Goa · not available</option>
          <option value="Manali">Manali · not available</option>
        </select>
      </label>
      <label className="text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Category
        <select value={value.category} onChange={(event) => onChangeAction({ category: event.target.value })} className={fieldClass}>
          <option value="all">All categories</option>
          {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">{mode === "food" ? "Food price level" : mode === "shopping" ? "Shop price level" : "Price level"}
        <select value={value.price_level} onChange={(event) => onChangeAction({ price_level: event.target.value })} className={fieldClass}>
          <option value="all">Any level</option><option value="budget">Budget</option><option value="mid-range">Mid-range</option><option value="premium">Premium</option>
        </select>
      </label>
      <label className="text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Demo availability
        <select value={value.availability} onChange={(event) => onChangeAction({ availability: event.target.value as MarketFilterOptions["availability"] })} className={fieldClass}>
          <option value="all">All sample stock</option><option value="available">Marked available</option><option value="unavailable">Marked unavailable</option>
        </select>
      </label>
      {mode !== "shopping" && <label className="text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Food preference
        <select value={value.dietary} onChange={(event) => onChangeAction({ dietary: event.target.value as MarketFilterOptions["dietary"] })} className={fieldClass}>
          <option value="all">All demo categories</option><option value="vegetarian">Vegetarian sample tags</option><option value="vegan">Vegan sample tags</option><option value="non-vegetarian">Non-vegetarian sample tags</option>
        </select>
      </label>}
      <div className="col-span-2">
        <p className="text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Illustrative price range · INR</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <label className="sr-only" htmlFor="market-min-price">Minimum price</label><input id="market-min-price" type="number" min="0" inputMode="decimal" value={value.min_price} onChange={(event) => onChangeAction({ min_price: event.target.value })} placeholder="Min ₹" className={fieldClass.replace("mt-1.5", "mt-0")} />
          <label className="sr-only" htmlFor="market-max-price">Maximum price</label><input id="market-max-price" type="number" min="0" inputMode="decimal" value={value.max_price} onChange={(event) => onChangeAction({ max_price: event.target.value })} placeholder="Max ₹" className={fieldClass.replace("mt-1.5", "mt-0")} />
        </div>
      </div>
      <label className="col-span-2 text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Sort listings
        <select value={value.sort_by} onChange={(event) => onChangeAction({ sort_by: event.target.value as MarketFilterOptions["sort_by"] })} className={fieldClass}>
          <option value="recommended">Recommended demo order</option><option value="lowest_price">Lowest starting price</option><option value="highest_price">Highest starting price</option><option value="nearest">Nearest to demo anchor</option><option value="most_available">Most marked available</option><option value="highest_rating" disabled>Highest rating · unavailable</option>
        </select>
      </label>
      <label className="col-span-2 text-[10px] font-extrabold uppercase tracking-[.1em] text-muted">Approximate radius from demo anchor
        <select value={value.max_distance_km} onChange={(event) => onChangeAction({ max_distance_km: event.target.value })} className={fieldClass}>
          <option value="">Any demo distance</option><option value="1">Within 1 km</option><option value="3">Within 3 km</option><option value="5">Within 5 km</option><option value="10">Within 10 km</option>
        </select>
      </label>
    </div>
    <div className="mt-4 rounded-xl bg-cream px-3 py-2.5 text-[10px] leading-4 text-muted">“Nearest” and the radius selector use approximate sample pins from a fixed central-Jaipur anchor, not your live location. Rating and opening-hour data are unavailable, so those controls stay disabled. In All mode, food preference filters affect menus only and do not remove shopping listings.</div>
    {mode !== "shopping" && value.dietary === "non-vegetarian" && <p className="mt-2 rounded-xl border border-orange/20 bg-orange/5 px-3 py-2.5 text-[10px] leading-4 text-muted">This fictional sample menu contains no non-vegetarian entries, so this filter currently returns no food listings.</p>}
    {onCloseAction && <button type="button" onClick={onCloseAction} className="mt-4 w-full rounded-full bg-teal py-3 text-xs font-extrabold text-white xl:hidden">Show matching listings</button>}
  </div>;
}
