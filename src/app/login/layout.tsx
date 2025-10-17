"use client";

import { ToastProvider } from "@/components/Toast";
import { CustomerAuthProvider } from "@/contexts/CustomerAuthContext";

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <CustomerAuthProvider>
        {children}
      </CustomerAuthProvider>
    </ToastProvider>
  );
}
