import { PlatformAuthGate } from "@/components/platform-auth-gate";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { PlatformAuthProvider } from "@/lib/platform-auth-context";

export default function PharmacyOwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PlatformAuthGate roles={["pharmacy_owner"]}>
      <PlatformAuthProvider>
        <div className="flex h-screen overflow-hidden">
          <DashboardSidebar role="pharmacy_owner" pharmacyName="Florisse" />
          <main className="flex-1 overflow-auto bg-background">{children}</main>
        </div>
      </PlatformAuthProvider>
    </PlatformAuthGate>
  );
}
