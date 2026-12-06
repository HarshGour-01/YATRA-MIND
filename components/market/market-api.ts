import type {
  BusinessType,
  MarketComparison,
  MarketFilterOptions,
  MarketListing,
  MarketListResponse,
  MarketMode,
  OwnedTrip,
  SavedPlace,
} from "./types";

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store", ...init });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const record = payload && typeof payload === "object" ? payload as Record<string, unknown> : null;
    const detail = record?.detail ?? record?.error;
    throw new Error(typeof detail === "string" ? detail : `Request failed (${response.status}).`);
  }
  return payload as T;
}

function toQuery(values: Record<string, string>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== "" && value !== "all") params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function getMarketListings(mode: MarketMode, filters: MarketFilterOptions): Promise<MarketListResponse> {
  const params = toQuery({
    destination: filters.destination,
    q: filters.q,
    category: filters.category,
    price_level: filters.price_level,
    min_price: filters.min_price,
    max_price: filters.max_price,
    max_distance_km: filters.max_distance_km,
    availability: filters.availability,
    dietary: filters.dietary,
    sort_by: filters.sort_by,
    ...(mode === "all" ? { mode: "all" } : {}),
  });
  const route = mode === "food" ? "/api/v1/food/outlets" : mode === "shopping" ? "/api/v1/shopping/shops" : "/api/v1/market/search";
  return requestJson<MarketListResponse>(`${route}${params}`);
}

export function getMarketDetail(type: BusinessType, id: string): Promise<{ outlet?: MarketListing; shop?: MarketListing }> {
  const route = type === "food" ? "food/outlets" : "shopping/shops";
  return requestJson<{ outlet?: MarketListing; shop?: MarketListing }>(`/api/v1/${route}/${encodeURIComponent(id)}`);
}

export function getMarketComparison(type: BusinessType, key: string): Promise<MarketComparison> {
  const route = type === "food" ? "/api/v1/food/compare" : "/api/v1/shopping/compare";
  return requestJson<MarketComparison>(`${route}?${new URLSearchParams({ comparison_key: key })}`);
}

export function getSavedPlaces(): Promise<{ items: SavedPlace[]; count: number }> {
  return requestJson<{ items: SavedPlace[]; count: number }>("/api/v1/market/saved");
}

export function saveMarketPlace(businessId: string, mode: BusinessType, tripId: string | null): Promise<{ saved: SavedPlace; created: boolean; message: string }> {
  return requestJson<{ saved: SavedPlace; created: boolean; message: string }>("/api/v1/market/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ business_id: businessId, mode, trip_id: tripId }),
  });
}

export function deleteSavedPlace(id: string): Promise<void> {
  return fetch(`/api/v1/market/saved/${encodeURIComponent(id)}`, { method: "DELETE", credentials: "same-origin", cache: "no-store" }).then(async (response) => {
    if (response.ok) return;
    const payload: unknown = await response.json().catch(() => null);
    const record = payload && typeof payload === "object" ? payload as Record<string, unknown> : null;
    throw new Error(typeof record?.detail === "string" ? record.detail : `Request failed (${response.status}).`);
  });
}

export function getOwnedTrips(): Promise<{ items: OwnedTrip[]; count: number }> {
  return requestJson<{ items: OwnedTrip[]; count: number }>("/api/v1/trips");
}

export function getAccountStatus(): Promise<{ user: { id: string; name: string | null; email: string | null; provider: string } | null }> {
  return requestJson<{ user: { id: string; name: string | null; email: string | null; provider: string } | null }>("/api/auth/me");
}
