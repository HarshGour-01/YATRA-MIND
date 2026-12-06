import type { Metadata } from "next";
import { MarketExplorer } from "@/components/market/MarketExplorer";

export const metadata: Metadata = {
  title: "Local Market Explorer | YatraMind",
  description: "Discover Jaipur demo food and shopping listings, compare sample prices, view approximate market pins and save places to owner-scoped trips.",
};

export default function MarketPage() {
  return <MarketExplorer initialMode="all" />;
}
