import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function ComingSoonCard({
  title,
  subtitle,
  backHref,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
}) {
  return (
    <Card className="p-6">
      <div className="space-y-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          {subtitle ? <p className="text-sm text-muted-foreground mt-1">{subtitle}</p> : null}
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">
            This page is coming soon. Navigation is wired so you can continue integrating the UI.
          </p>
        </div>

        {backHref ? (
          <Button asChild variant="outline" className="mt-2">
            <Link href={backHref}>Back</Link>
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

