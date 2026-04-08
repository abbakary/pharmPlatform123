import { ComingSoonCard } from "@/components/super-admin/coming-soon-card";

export default function SecurityPage() {
  return (
    <ComingSoonCard
      title="Security"
      subtitle="Manage authentication, authorization and audit settings"
      backHref="/super-admin/settings"
    />
  );
}

