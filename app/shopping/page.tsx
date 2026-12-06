import type { Metadata } from "next";
import { MarketExplorer } from "@/components/market/MarketExplorer";

export const metadata: Metadata = {
  title: "Local Shopping | YatraMind",
  description: "Explore fictional Jaipur shopping samples, sample products, illustrative prices and unavailable inventory in YatraMind.",
};

export default function ShoppingPage() {
  return <MarketExplorer initialMode="shopping" />;
}
