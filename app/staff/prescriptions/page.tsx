"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { RxQueueBoard } from "@/components/pharmacy/rx-queue-board";
import { Loader2 } from "lucide-react";

function PrescriptionsContent() {
  const params = useSearchParams();
  const highlightOrderId = params.get("orderId") ?? undefined;
  return <RxQueueBoard variant="staff" highlightOrderId={highlightOrderId} />;
}

export default function StaffPrescriptionsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    }>
      <PrescriptionsContent />
    </Suspense>
  );
}
