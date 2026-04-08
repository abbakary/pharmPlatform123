"use client";

import { PlatformAuthGate } from "@/components/platform-auth-gate";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { PlatformAuthProvider } from "@/lib/platform-auth-context";

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PlatformAuthGate roles={["staff"]}>
      <PlatformAuthProvider>
        <div className="flex h-screen overflow-hidden">
          <DashboardSidebar role="staff" pharmacyName="Maff" />
          <main className="staff-app-main flex-1 overflow-auto min-h-0">{children}</main>
        </div>
      </PlatformAuthProvider>
    </PlatformAuthGate>
  );
}
