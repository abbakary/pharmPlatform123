"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, FileText, Pill, Shield, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

const EFFECTIVE = "3 April 2026";

const SECTIONS: { id: string; title: string; body: React.ReactNode }[] = [
  {
    id: "intro",
    title: "1. Introduction",
    body: (
      <p>
        Welcome to our Smart Pharmacy SaaS Platform (“the Service”), designed for pharmacies in Tanzania to manage
        inventory, sales, customers, and online orders for medicines and cosmetics. By using this system you agree to
        these Terms and Conditions and the Privacy Policy below.
      </p>
    ),
  },
  {
    id: "defs",
    title: "2. Definitions",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li>
          <strong>Platform</strong> — web application and customer PWA.
        </li>
        <li>
          <strong>User</strong> — pharmacy owners, staff, or customers.
        </li>
        <li>
          <strong>Customer</strong> — end-user purchasing from a pharmacy tenant.
        </li>
        <li>
          <strong>Rx products</strong> — medicines requiring a doctor’s prescription.
        </li>
        <li>
          <strong>Tenant</strong> — a registered pharmacy using the SaaS.
        </li>
      </ul>
    ),
  },
  {
    id: "eligibility",
    title: "3. User eligibility",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li>Accurate, truthful registration information.</li>
        <li>Pharmacies must be legally registered in Tanzania.</li>
        <li>Users must be 18 or older.</li>
      </ul>
    ),
  },
  {
    id: "services",
    title: "4. Services provided",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li>Inventory and packaging-aware stock (base units, retail packs).</li>
        <li>POS and customer ordering.</li>
        <li>Prescription upload and staff review workflow (where enabled).</li>
        <li>Analytics and insights (aggregated where stated).</li>
      </ul>
    ),
  },
  {
    id: "pharmacy",
    title: "5. Pharmacy responsibilities",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li>Comply with Tanzanian pharmacy and drug regulations.</li>
        <li>Maintain valid business documentation (license, TIN, owner ID) where applicable.</li>
        <li>Verify prescriptions before dispensing Rx medicines.</li>
        <li>Keep stock and pricing accurate.</li>
      </ul>
    ),
  },
  {
    id: "customer",
    title: "6. Customer responsibilities",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li>Provide accurate personal and delivery information.</li>
        <li>Upload genuine prescriptions for Rx items.</li>
        <li>Do not misuse the platform or attempt fraud.</li>
      </ul>
    ),
  },
  {
    id: "rx",
    title: "7. Prescription (Rx) policy",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li>Rx medicines require a valid prescription issued by a qualified prescriber.</li>
        <li>Customers upload proof; pharmacy staff approve or reject before fulfillment.</li>
        <li>The platform does not replace professional pharmacists’ judgment.</li>
      </ul>
    ),
  },
  {
    id: "privacy",
    title: "8. Data privacy & protection",
    body: (
      <div className="space-y-3">
        <p>
          We process personal data to run the service, deliver orders, meet legal duties, and improve features. We may
          collect name, phone, location, identifiers used for verification, and transaction data.
        </p>
        <p>
          <strong>Sharing:</strong> no personal data is sold to other pharmacies. Aggregated or anonymized data may be
          used for insights. Data may be disclosed if required by law.
        </p>
        <p>
          <strong>Security:</strong> authentication, role-based access, and encryption where appropriate — implement full
          controls in production deployments.
        </p>
      </div>
    ),
  },
  {
    id: "location",
    title: "9. Location data",
    body: (
      <p>
        GPS or address data supports delivery, fraud prevention, and service quality. Users control device location
        permissions. Review settings on your phone or browser.
      </p>
    ),
  },
  {
    id: "liability",
    title: "10. Limitation of liability",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li>No medical advice — consult healthcare professionals.</li>
        <li>Not liable for incorrect prescriptions or misuse of medicines by end users.</li>
        <li>Not liable for operational errors by individual pharmacies.</li>
      </ul>
    ),
  },
  {
    id: "security",
    title: "11. Account security",
    body: <p>Users must protect credentials and report unauthorized access promptly.</p>,
  },
  {
    id: "prohibited",
    title: "12. Prohibited activities",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li>Illegal or unregistered medicines.</li>
        <li>Fake prescriptions or false information.</li>
        <li>Hacking, scraping, or disrupting the service.</li>
      </ul>
    ),
  },
  {
    id: "termination",
    title: "13. Termination",
    body: (
      <p>
        We may suspend or terminate accounts that violate these terms or applicable law, or restrict access for security
        or maintenance.
      </p>
    ),
  },
  {
    id: "ip",
    title: "14. Intellectual property",
    body: <p>The platform software and branding remain the property of the provider; no redistribution without consent.</p>,
  },
  {
    id: "availability",
    title: "15. Service availability",
    body: <p>We aim for high availability; maintenance or outages may occur without prior notice in emergencies.</p>,
  },
  {
    id: "changes",
    title: "16. Changes to terms",
    body: <p>Terms may be updated; material changes should be communicated in-app or by email where possible.</p>,
  },
  {
    id: "law",
    title: "17. Governing law",
    body: <p>These terms are governed by the laws of the United Republic of Tanzania.</p>,
  },
  {
    id: "contact",
    title: "18. Contact",
    body: (
      <p>
        Support: replace with your production email and phone. This demo uses placeholder contact details only.
      </p>
    ),
  },
  {
    id: "consent",
    title: "19. Consent",
    body: (
      <p>
        By using the platform you confirm that you have read these terms, agree to comply, and consent to data
        processing as described.
      </p>
    ),
  },
];

function FloatingParticles() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {[...Array(18)].map((_, i) => (
        <span
          key={i}
          className={cn(
            "legal-particle absolute rounded-full bg-white/25 shadow-[0_0_20px_rgba(255,255,255,0.35)]",
            i % 3 === 0 && "legal-particle-d1",
            i % 3 === 1 && "legal-particle-d2",
            i % 3 === 2 && "legal-particle-d3"
          )}
          style={{
            width: 6 + (i % 5) * 4,
            height: 6 + (i % 5) * 4,
            left: `${(i * 17) % 100}%`,
            top: `${(i * 23) % 85}%`,
          }}
        />
      ))}
    </div>
  );
}

export default function TermsAndPrivacyPage() {
  const [openId, setOpenId] = useState<string | null>("intro");

  return (
    <div className="min-h-screen bg-background">
      <header className="relative legal-hero-gradient text-white overflow-hidden">
        <FloatingParticles />
        <div className="relative z-10 max-w-3xl mx-auto px-4 pt-10 pb-16 md:pt-16 md:pb-20">
          <div className="flex flex-wrap items-center gap-2 text-white/80 text-sm mb-4">
            <Pill className="h-4 w-4" />
            <span>Smart Pharmacy SaaS · Tanzania</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight flex flex-wrap items-center gap-3">
            <FileText className="h-9 w-9 md:h-10 md:w-10 opacity-90" />
            Terms & Privacy
          </h1>
          <p className="mt-4 text-white/90 text-sm md:text-base max-w-2xl leading-relaxed">
            One place for rules that protect patients, pharmacies, and your product. Tap a section to expand. Effective
            date: {EFFECTIVE}.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              asChild
              variant="secondary"
              className="bg-white/95 text-slate-900 hover:bg-white shadow-lg"
            >
              <Link href="/customer">Back to app</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-white/40 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm"
            >
              <Link href="/pharmacy-owner">Pharmacy portal</Link>
            </Button>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background to-transparent z-[5]" />
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 md:py-14 space-y-6 -mt-6 relative z-10">
        <Card className="p-4 md:p-5 border-emerald-200/60 bg-gradient-to-br from-emerald-50/90 via-card to-cyan-50/40 dark:from-emerald-950/30 dark:via-card dark:to-cyan-950/20 shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-foreground flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-600" />
                Why this page matters
              </p>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                Prescription workflows, location for delivery, and pharmacy obligations are spelled out here. This is a
                template for your legal review — replace contact details and tune clauses with qualified counsel before
                production.
              </p>
            </div>
          </div>
        </Card>

        <div className="space-y-2">
          {SECTIONS.map((s, index) => {
            const isOpen = openId === s.id;
            return (
              <Collapsible
                key={s.id}
                open={isOpen}
                onOpenChange={(o) => setOpenId(o ? s.id : null)}
                className={cn(
                  "rounded-xl border border-border/80 bg-card/95 backdrop-blur-sm shadow-sm overflow-hidden transition-all hover:shadow-md",
                  isOpen && "border-emerald-400/45 shadow-md ring-1 ring-emerald-500/10"
                )}
              >
                <CollapsibleTrigger className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-muted/40 transition-colors">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-mono font-bold text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="flex-1 font-medium text-foreground pr-2">{s.title}</span>
                  <ChevronDown
                    className={cn("h-5 w-5 text-muted-foreground transition-transform shrink-0", isOpen && "rotate-180")}
                  />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="px-4 pb-4 pt-0 text-sm text-muted-foreground leading-relaxed border-t border-border/60 bg-muted/20">
                    <div className="pt-3">{s.body}</div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground pb-8">
          © {new Date().getFullYear()} Smart Pharmacy SaaS — Tanzania. Customize this document for your brand.
        </p>
      </main>
    </div>
  );
}
