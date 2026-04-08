"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle, ShieldCheck, MapPin, BadgeCheck, Loader2, Store, AlertCircle, ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { apiFetchJson, ApiError } from "@/lib/api-client";

export default function VerifyPharmacyPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();

  const [pharmacy, setPharmacy] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const verifyPharmacy = async () => {
      try {
        setLoading(true);
        const data = await apiFetchJson<any>(`/pharmacies/${id}`);
        setPharmacy(data);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setError("Pharmacy not found or not registered.");
        } else {
          setError("Network error while verifying pharmacy.");
        }
        console.error("Verification failed:", err);
      } finally {
        setLoading(false);
      }
    };
    verifyPharmacy();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-emerald-50/30">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600 mb-4" />
        <p className="text-emerald-800 font-medium">Connecting to Tanzanian Pharmacy Council Database...</p>
      </div>
    );
  }

  if (error || !pharmacy) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-red-50 px-4">
        <Card className="max-w-md p-8 border-red-200 shadow-xl flex flex-col items-center text-center">
          <AlertCircle className="h-14 w-14 text-red-500 mb-4" />
          <h1 className="text-xl font-bold text-red-900 mb-2">Verification Failed</h1>
          <p className="text-sm text-red-700 mb-6">{error}</p>
          <Button onClick={() => router.push("/")} variant="outline" className="w-full">
            Return to Home
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 flex justify-center">
      <div className="max-w-xl w-full">
        {/* Top Back Navigation for Mobile UX */}
        <div className="mb-6">
          <Button 
            variant="ghost" 
            onClick={() => router.back()} 
            className="flex items-center gap-2 text-slate-500 hover:text-emerald-700 transition-colors p-0"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium text-lg">Back</span>
          </Button>
        </div>

        {/* Certificate Header visually striking */}
        <div className="bg-gradient-to-b from-emerald-700 to-teal-900 text-white p-8 rounded-t-2xl flex flex-col items-center text-center relative overflow-hidden shadow-lg">
          <div className="absolute inset-0 opacity-10 flex items-center justify-center">
            <ShieldCheck className="w-64 h-64" />
          </div>
          <div className="relative z-10 flex flex-col items-center">
            <div className="bg-white/20 p-3 rounded-full mb-4 backdrop-blur-md">
              <ShieldCheck className="h-12 w-12 text-white" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Verified Pharmacy</h1>
            <p className="text-emerald-100 font-medium mt-2 max-w-sm">
              Official Compliance Certificate inside the Republic of Tanzania
            </p>
          </div>
        </div>

        {/* Certificate Body */}
        <Card className="rounded-t-none rounded-b-2xl border-t-0 p-8 shadow-xl bg-white border border-slate-200 relative">
          <div className="absolute top-4 right-6 text-emerald-500/10">
            <BadgeCheck className="w-32 h-32" />
          </div>

          <div className="flex items-center gap-4 border-b border-slate-100 pb-6 mb-6">
            <div className="h-16 w-16 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 overflow-hidden shadow-inner">
              {pharmacy.logo_url ? (
                <img src={pharmacy.logo_url} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <Store className="w-8 h-8 opacity-50" />
              )}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{pharmacy.name}</h2>
              <div className="flex items-center text-slate-500 mt-1 gap-1.5 text-sm">
                <MapPin className="w-4 h-4" /> {pharmacy.location || "Location not provided"}
              </div>
            </div>
          </div>

          <div className="space-y-5 relative z-10">
            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Business License</p>
                <p className="font-mono text-slate-900 font-semibold mt-1 text-lg">
                  {pharmacy.business_license_no 
                    ? `••••-${pharmacy.business_license_no.slice(-4)}` 
                    : "N/A"}
                </p>
              </div>
              <CheckCircle className="text-emerald-500 w-6 h-6" />
            </div>

            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">TIN Number</p>
                <p className="font-mono text-slate-900 font-semibold mt-1 text-lg">
                  {pharmacy.tin_number 
                    ? `••••-${pharmacy.tin_number.slice(-4)}` 
                    : "N/A"}
                </p>
              </div>
              <CheckCircle className="text-emerald-500 w-6 h-6" />
            </div>

            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Compliance Status</p>
                {pharmacy.verified_legal_pharmacy ? (
                  <div className="flex items-center gap-2 text-emerald-600 font-bold mt-1 text-lg">
                    <BadgeCheck className="w-5 h-5" /> Active & Lawful
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-amber-600 font-bold mt-1 text-lg">
                    <AlertCircle className="w-5 h-5" /> Pending Final Review
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3">
            <Button 
              onClick={() => {
                if (pharmacy.slug) {
                  router.push(`/${pharmacy.slug}`);
                } else {
                  router.back();
                }
              }} 
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-6 rounded-xl font-bold text-lg shadow-lg shadow-emerald-200 flex items-center justify-center gap-2"
            >
              <Store className="w-5 h-5" />
              Return to Pharmacy
            </Button>
            
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto text-center mt-2">
              This certificate is digitally issued. Scanning the pharmacy QR code directs seamlessly to this verifiable record. Trust is our commitment.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
