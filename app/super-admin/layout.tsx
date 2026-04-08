import { PlatformAuthGate } from "@/components/platform-auth-gate";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { PlatformAuthProvider } from "@/lib/platform-auth-context";

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PlatformAuthGate roles={["super_admin"]}>
      <PlatformAuthProvider>
        <div className="flex h-screen overflow-hidden">
          <DashboardSidebar role="super_admin" />
          <main className="flex-1 overflow-auto bg-background">{children}</main>
        </div>
      </PlatformAuthProvider>
    </PlatformAuthGate>
  );
}
