import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import { AppShell } from "@/components/app-shell";
import { DemoProvider } from "@/components/demo-provider";

export const metadata: Metadata = {
  title: "YatraMind — Think Less. Explore More.",
  description: "Discover destinations, plan smarter itineraries, and keep your travel budget under control with YatraMind.",
  applicationName: "YatraMind",
  icons: { icon: "/images/yatramind-logo-round.png", apple: "/images/yatramind-logo-round.png" }
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <DemoProvider>
          <AppShell>{children}</AppShell>
        </DemoProvider>
      </body>
    </html>
  );
}
