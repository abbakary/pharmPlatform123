"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Mail, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  tryPlatformLogin,
  setPlatformSession,
  PLATFORM_LOGIN_HINTS,
} from "@/lib/platform-auth";
import { cn } from "@/lib/utils";

const labelClass = "text-sm font-semibold text-[#101828]";
const inputWrapClass =
  "relative flex items-center rounded-lg border border-[#D0D5DD] bg-white shadow-sm focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/20";

export default function PortalLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("password");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [nextPath, setNextPath] = useState("/super-admin");

  useEffect(() => {
    const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
    const n = params.get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) {
      setNextPath(n);
    }
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await tryPlatformLogin(email, password);
    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }
    setPlatformSession(result.session);

    const roleHome: Record<string, string> = {
      super_admin: "/super-admin",
      pharmacy_owner: "/pharmacy-owner",
      staff: "/staff",
    };
    const prefix = roleHome[result.session.role] ?? result.redirect;
    let target = prefix;
    if (
      nextPath &&
      nextPath.startsWith("/") &&
      !nextPath.startsWith("/login") &&
      (nextPath === prefix || nextPath.startsWith(`${prefix}/`))
    ) {
      target = nextPath;
    }
    router.replace(target);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left — full branding artwork (logo, tagline, illustration in one asset) */}
      <div
        className={cn(
          "relative w-full overflow-hidden bg-[#155EEF]",
          "min-h-[260px] max-h-[42vh] sm:min-h-[300px] sm:max-h-[45vh]",
          "lg:max-h-none lg:min-h-screen lg:w-1/2 lg:shrink-0"
        )}
      >
        <Image
          src="/images/login-brand-panel.png"
          alt="MediCare Pharmacy SaaS Platform — Streamlined solutions for Tanzanian pharmacies"
          fill
          className="object-cover object-[center_15%] lg:object-center"
          priority
          sizes="(max-width: 1023px) 100vw, 50vw"
        />
      </div>

      {/* Right — form */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 xl:px-24 bg-white lg:w-1/2">
        <div className="mx-auto w-full max-w-[400px]">
          <h2 className="text-3xl font-bold tracking-tight text-[#101828]">Welcome Back!</h2>
          <p className="mt-2 text-base text-[#667085]">Sign in to your account.</p>

          <form onSubmit={onSubmit} className="mt-10 space-y-6">
            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
            ) : null}

            <div className="space-y-2">
              <label htmlFor="email" className={labelClass}>
                Email Address
              </label>
              <div className={inputWrapClass}>
                <Mail className="ml-3 h-5 w-5 text-[#667085] shrink-0" aria-hidden />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="border-0 shadow-none focus-visible:ring-0 h-11 pl-2 pr-3 text-[#101828] placeholder:text-[#667085]"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>
                <button
                  type="button"
                  className="text-sm font-semibold text-[#155EEF] hover:text-[#1447e6] hover:underline"
                  onClick={() => alert("Contact your administrator to reset your portal password.")}
                >
                  Forgot Password?
                </button>
              </div>
              <div className={inputWrapClass}>
                <Lock className="ml-3 h-5 w-5 text-[#667085] shrink-0" aria-hidden />
                <Input
                  id="password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="border-0 shadow-none focus-visible:ring-0 h-11 pl-2 pr-3 text-[#101828]"
                  required
                />
                <button
                  type="button"
                  className="mr-2 text-xs font-medium text-[#667085] hover:text-[#101828] px-1"
                  onClick={() => setShowPw((s) => !s)}
                  tabIndex={-1}
                >
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-lg bg-[#155EEF] text-base font-semibold text-white shadow-sm hover:bg-[#1447e6] disabled:opacity-70"
            >
              {loading ? "Signing in…" : "Sign In"}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-[#667085]">
            Need Help?{" "}
            <a href="mailto:support@medicare.tz" className="font-semibold text-[#155EEF] hover:underline">
              Contact Support
            </a>
          </p>

          <p className="mt-6 text-center text-xs text-[#667085] leading-relaxed px-2">
            By signing in, you agree to our{" "}
            <Link href="/legal/terms" className="font-semibold text-[#155EEF] hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/legal/terms" className="font-semibold text-[#155EEF] hover:underline">
              Privacy Policy
            </Link>
            .
          </p>

          <div className="mt-10 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
            <p className="text-xs font-semibold text-[#101828] mb-2">Demo accounts (no registration)</p>
            <ul className="text-xs text-[#667085] space-y-1.5">
              {PLATFORM_LOGIN_HINTS.map((h) => (
                <li key={h.email}>
                  <span className="font-medium text-[#344054]">{h.label}:</span> {h.email} / {h.password}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-[#667085]">
              Customers use the dedicated storefront link (e.g. <Link href="/customer" className="text-[#155EEF] font-medium">/customer</Link>
              ).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
