import type { Metadata } from "next";
import { MarketExplorer } from "@/components/market/MarketExplorer";

export const metadata: Metadata = {
  title: "Food Discovery | YatraMind",
  description: "Explore fictional Jaipur food samples, menus, illustrative prices and demo inventory in the YatraMind Local Market Explorer.",
};

export default function FoodPage() {
  return <MarketExplorer initialMode="food" />;
}
