import type { Metadata } from "next";
import "./globals.css";
import "./stage2-shell.css";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Cloudmine — Weather, with Context",
  description: "A Philippines-first weather workspace with clear forecasts and useful context.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
