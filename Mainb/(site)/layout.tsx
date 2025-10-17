// src/app/(site)/layout.tsx
import type { Metadata } from "next";
import Header from "@/components/Header";
import SiteFooter from "@/components/Footer";

/**
 * SiteLayout
 * - Shared header/footer for all customer-facing pages in the (site) group.
 * - NOTE: Do NOT import globals.css here; it's already imported in /app/layout.tsx.
 * - Implements proper landmark regions for accessibility
 */
export const metadata: Metadata = {
  title: {
    default: "2 Seasons",
    template: "%s | 2 Seasons",
  },
  description: "Heating • Cooling • Mini-Splits • Humidifiers",
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main
        id="main-content"
        className="max-w-7xl mx-auto w-full px-4 sm:px-6"
        role="main"
        aria-label="Main content"
      >
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

