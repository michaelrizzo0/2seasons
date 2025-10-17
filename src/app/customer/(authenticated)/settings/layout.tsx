"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { label: "Profile", href: "/customer/settings/profile" },
  { label: "Household", href: "/customer/settings/household" },
];

export default function CustomerSettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="space-y-2">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-500/80 dark:text-slate-400/70">
            Customer Settings
          </p>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white">
            Manage Your Account
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Update personal details, household access, and notification preferences.
          </p>
        </header>

        <nav className="flex flex-wrap gap-2 border-b border-slate-200/70 dark:border-white/10 pb-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-4 py-2 text-sm font-medium rounded-full transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-[0_10px_30px_rgba(37,99,235,0.25)] dark:bg-sky-500"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <section>{children}</section>
      </div>
    </div>
  );
}
