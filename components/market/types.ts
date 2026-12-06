export type MarketMode = "food" | "shopping" | "all";
export type BusinessType = Exclude<MarketMode, "all">;
export type Availability = "all" | "available" | "unavailable";
export type DietaryType = "all" | "vegetarian" | "vegan" | "non-vegetarian";
export type MarketSort = "recommended" | "lowest_price" | "highest_price" | "nearest" | "highest_rating" | "most_available";

export interface MarketCatalogItem {
  id: string;
  name: string;
  description: string;
  category: string;
  price: string;
  currency: string;
  availability: "available" | "unavailable";
  comparison_key: string | null;
  data_status: string;
  last_updated: string;
  dietary_type?: string;
  business?: MarketListing;
}

export interface MarketListing {
  id: string;
  name: string;
  business_type: BusinessType;
  category: string;
  price_level: string;
  description: string;
  destination: string;
  address: string | null;
  area: string;
  latitude: number | null;
  longitude: number | null;
  website: string | null;
  opening_hours: string | null;
  rating: string | null;
  tags: string[];
  image_url: string | null;
  data_status: string;
  source: string;
  last_updated: string;
  starting_price: string | null;
  currency: string;
  item_count: number;
  available_count: number;
  unavailable_count: number;
  distance_km: number | null;
  distance_label: string;
  location_label: string;
  data_warning: string;
  items_preview?: MarketCatalogItem[];
  items?: MarketCatalogItem[];
}

export interface MarketListResponse {
  items: MarketListing[];
  count: number;
  destination: string;
  data_status: string;
  source: string;
  notice: string;
  distance_disclosure?: string;
}

export interface MarketComparison {
  comparison_key: string;
  item_name: string;
  items: MarketCatalogItem[];
  lowest_price: string;
  highest_price: string;
  difference: string;
  currency: string;
  data_status: string;
  notice: string;
  comparison_note: string;
}

export interface SavedPlace {
  id: string;
  business: MarketListing;
  business_id: string;
  trip_id: string | null;
  saved_at: string;
  data_status: string;
}

export interface OwnedTrip {
  id: string;
  title: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
}

export interface MarketFiltersState {
  q: string;
  category: string;
  price_level: string;
  min_price: string;
  max_price: string;
  max_distance_km: string;
  availability: Availability;
  dietary: DietaryType;
  sort_by: MarketSort;
}

export interface MarketFilterOptions extends MarketFiltersState {
  destination: string;
}
