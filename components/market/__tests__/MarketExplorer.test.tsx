import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { MarketExplorer } from "../MarketExplorer";
import * as marketApi from "../market-api";
import type { MarketListing } from "../types";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a"> & { href: string }) => <a href={href} {...props}>{children}</a>,
}));

vi.mock("@/components/demo-provider", () => ({
  useDemo: () => ({ active: true, hydrated: true, exitDemo: vi.fn() }),
}));

vi.mock("../market-api", () => ({
  deleteSavedPlace: vi.fn(),
  getAccountStatus: vi.fn(),
  getMarketComparison: vi.fn(),
  getMarketDetail: vi.fn(),
  getMarketListings: vi.fn(),
  getOwnedTrips: vi.fn(),
  getSavedPlaces: vi.fn(),
  saveMarketPlace: vi.fn(),
}));

const listing: MarketListing = {
  id: "food-pink-city-street-kitchen",
  name: "Pink City Street Kitchen",
  business_type: "food",
  category: "street_food",
  price_level: "budget",
  description: "Fictional food sample for an isolated UI test.",
  destination: "Jaipur",
  address: "Approximate demo area only",
  area: "Near Bapu Bazaar",
  latitude: 26.9166,
  longitude: 75.8238,
  website: null,
  opening_hours: null,
  rating: null,
  tags: ["street-food", "rajasthani"],
  image_url: null,
  data_status: "DEMO",
  source: "Isolated test fixture",
  last_updated: "2026-01-01T00:00:00+00:00",
  starting_price: "15.00",
  currency: "INR",
  item_count: 1,
  available_count: 1,
  unavailable_count: 0,
  distance_km: 0.6,
  distance_label: "Approx. 0.6 km from the demo anchor",
  location_label: "Approx. area near Bapu Bazaar",
  data_warning: "Illustrative demonstration data only.",
  items_preview: [{
    id: "menu-pink-city-masala-chai",
    name: "Masala Chai",
    description: "Illustrative sample menu item.",
    category: "Beverages",
    price: "15.00",
    currency: "INR",
    availability: "available",
    comparison_key: null,
    data_status: "DEMO",
    last_updated: "2026-01-01T00:00:00+00:00",
    dietary_type: "vegetarian",
  }],
};

function prepareApi() {
  vi.mocked(marketApi.getMarketListings).mockResolvedValue({
    items: [listing], count: 1, destination: "Jaipur", data_status: "DEMO",
    source: "Isolated fixture", notice: "Illustrative demonstration data only.",
  });
  vi.mocked(marketApi.getAccountStatus).mockResolvedValue({ user: null });
  vi.mocked(marketApi.getMarketDetail).mockResolvedValue({ outlet: { ...listing, items: listing.items_preview } });
  vi.mocked(marketApi.getSavedPlaces).mockResolvedValue({ items: [], count: 0 });
}

beforeEach(() => {
  localStorage.clear();
  prepareApi();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn().mockImplementation((media: string) => ({
      matches: false,
      media,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Local Market Explorer interactions", () => {
  it("persists browser-demo saves across remounts without calling the account save API", async () => {
    const firstRender = render(<MarketExplorer initialMode="food" />);
    await screen.findByText("Pink City Street Kitchen");
    fireEvent.click(screen.getByRole("button", { name: "Save Pink City Street Kitchen" }));

    const storageValue = await waitFor(() => {
      const raw = localStorage.getItem("yatramind.market-demo.v1");
      expect(raw).toBeTruthy();
      return JSON.parse(raw as string) as { savedIds: string[]; tripIds: string[] };
    });
    expect(storageValue.savedIds).toContain(listing.id);
    expect(marketApi.saveMarketPlace).not.toHaveBeenCalled();
    expect(await screen.findByText("Browser demo saves")).toBeTruthy();

    firstRender.unmount();
    render(<MarketExplorer initialMode="food" />);
    const savedButton = await screen.findByRole("button", { name: "Remove Pink City Street Kitchen from saved places" });
    expect(savedButton.getAttribute("aria-pressed")).toBe("true");
    expect(marketApi.saveMarketPlace).not.toHaveBeenCalled();
  });

  it("has no embedded map UI while preserving market, compare, saved-place, trip, and standalone map actions", async () => {
    render(<MarketExplorer initialMode="food" />);
    await screen.findByText("Pink City Street Kitchen");

    expect(screen.queryByText("Explore by area")).toBeNull();
    expect(screen.queryByRole("button", { name: /Show map/i })).toBeNull();
    expect(screen.queryByText("Show approximate pin on map")).toBeNull();
    expect(screen.queryByTestId("market-map-frame")).toBeNull();
    expect(document.getElementById("market-map-mobile")).toBeNull();
    expect(document.getElementById("market-map")).toBeNull();

    expect(screen.getByRole("button", { name: /Compare sample prices for Pink City Street Kitchen/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Save Pink City Street Kitchen/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Add Pink City Street Kitchen to trip/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Open trip map/i }).getAttribute("href")).toBe("/map");
    fireEvent.click(screen.getByRole("button", { name: /View menu/i }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByRole("heading", { name: "Pink City Street Kitchen" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: /Add to trip/i })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: /Save place/i })).toBeTruthy();
  });
});
