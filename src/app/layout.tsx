import type { Metadata } from "next";
import "./globals.css";
import "./mobile-targets.css";
import { AnalyticsConsent } from "@/components/analytics-consent";

export const metadata: Metadata = {
  metadataBase: new URL("https://lokalbord.skovacic.dev"),
  title: "Događaji u Kutini — Lokalbord",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="hr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try { var theme = localStorage.getItem('lokalbord-theme'); if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme; } catch (e) {}` }} />
      </head>
      <body>{children}<AnalyticsConsent /></body>
    </html>
  );
}
