"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  getPlatformSession,
  refreshPlatformSession,
  type PlatformRole,
} from "@/lib/platform-auth";
import { isApiConfigured } from "@/lib/api-config";

export function PlatformAuthGate({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles: PlatformRole[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const s = getPlatformSession();
      if (!s || !roles.includes(s.role)) {
        router.replace(`/login?next=${encodeURIComponent(pathname || "/")}`);
        return;
      }
      if (isApiConfigured() && s.accessToken) {
        const next = await refreshPlatformSession();
        if (cancelled) return;
        if (!next || !roles.includes(next.role)) {
          router.replace(`/login?next=${encodeURIComponent(pathname || "/")}`);
          return;
        }
      }
      if (!cancelled) setAllowed(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [router, pathname, roles]);

  if (!allowed) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#f9fafb]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#155EEF] border-t-transparent" />
          <p className="text-sm text-[#667085]">Checking session…</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
