// src/app/layout.tsx
import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import ClientBootstrap from "./ClientBootstrap";

/**
 * RootLayout
 * - Global CSS must be imported ONLY in this root layout (Next.js rule).
 * - Keeps the HTML shell minimal; actual site chrome (Header/Footer) lives in (site)/layout.tsx
 *   so you’re free to add other route groups later (e.g., (admin)) with different shells.
 */
export const metadata: Metadata = {
  title: "2 Seasons",
  description: "Heating • Cooling • Mini-Splits • Humidifiers",
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
  },
};

const themeInitScript = `
(function () {
  try {
    const storageKey = 'theme-preference';
    const stored = localStorage.getItem(storageKey);
    const mode = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    const resolved = mode === 'system' ? (prefersLight ? 'light' : 'dark') : mode;
    var root = document.documentElement;
    root.setAttribute('data-theme', resolved);
    root.setAttribute('data-theme-setting', mode);
    root.style.colorScheme = resolved;
    var mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    mediaQuery.addEventListener('change', function () {
      var current = localStorage.getItem(storageKey) || 'system';
      if (current === 'system') {
        var nextResolved = mediaQuery.matches ? 'light' : 'dark';
        root.setAttribute('data-theme', nextResolved);
        root.style.colorScheme = nextResolved;
      }
    });
  } catch (error) {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.style.colorScheme = 'dark';
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
      </head>
      <body className="bg-background text-foreground">
        <ClientBootstrap />
        {children}
      </body>
    </html>
  );
}
