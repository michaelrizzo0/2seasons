import { CustomerAuthProvider } from "@/contexts/CustomerAuthContext";
import { ToastProvider } from "@/components/Toast";

export const metadata = {
  title: "Customer Portal - 2 Seasons Heating & Cooling",
  description: "Manage your HVAC services, appointments, and invoices",
};

export default function CustomerRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <CustomerAuthProvider>
        {children}
      </CustomerAuthProvider>
    </ToastProvider>
  );
}
