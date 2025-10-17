import { BookingProvider } from "@/contexts/BookingContext";

export default function ScheduleLayout({ children }: { children: React.ReactNode }) {
  return <BookingProvider>{children}</BookingProvider>;
}
