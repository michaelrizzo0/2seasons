// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SkipNavigation } from "@/components/SkipNavigation";
import { ErrorBoundary } from "@/components/ErrorBoundary";

/**
 * RootLayout
 * - Global CSS must be imported ONLY in this root layout (Next.js rule).
 * - Keeps the HTML shell minimal; actual site chrome (Header/Footer) lives in (site)/layout.tsx
 *   so you're free to add other route groups later (e.g., (admin)) with different shells.
 * - Includes accessibility features: skip navigation, proper landmarks, ARIA labels
 * - Wrapped in ErrorBoundary for global error handling
 */
export const metadata: Metadata = {
  title: "2 Seasons",
  description: "Heating • Cooling • Mini-Splits • Humidifiers",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* Body styles and accessibility utilities come from globals.css */}
      <body className="bg-background text-foreground">
        <ErrorBoundary>
          <SkipNavigation />
          {children}
        </ErrorBoundary>
      </body>
    </html>
  );
}
