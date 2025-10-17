"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import { EmployeeHeader } from "@/components/employee/EmployeeHeader";
import { EmployeeSidebar } from "@/components/employee/EmployeeSidebar";
import CommandPalette from "@/components/employee/CommandPalette";
import { OfflineIndicator } from "@/components/offline/OfflineIndicator";
import { registerServiceWorker } from "@/lib/offline/sw-registration";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useEmployeeAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/employee/login");
    }
  }, [isAuthenticated, isLoading, router]);

  // Register service worker for offline functionality
  useEffect(() => {
    if (isAuthenticated) {
      registerServiceWorker();
    }
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col">
        <EmployeeHeader />
        <div className="flex-1 flex overflow-hidden">
          <EmployeeSidebar />
          <main className="flex-1 overflow-y-auto pb-20 lg:pb-0">
            <div className="max-w-[1800px] mx-auto p-3 sm:p-6">{children}</div>
          </main>
        </div>
        <CommandPalette />
        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
