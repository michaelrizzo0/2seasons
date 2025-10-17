import { EmployeeAuthProvider } from "@/contexts/EmployeeAuthContext";
import { ToastProvider } from "@/components/Toast";

export default function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <EmployeeAuthProvider>{children}</EmployeeAuthProvider>
    </ToastProvider>
  );
}
