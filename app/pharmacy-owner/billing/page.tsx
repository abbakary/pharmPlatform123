"use client";

import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatTZS } from "@/lib/utils";
import { CreditCard, Download, Sparkles, Upload, Loader2, CheckCircle, Image as ImageIcon, Video, FileUp, AlertCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePlatformAuth } from "@/lib/platform-auth-context";
import { apiFetchJson, ApiError } from "@/lib/api-client";

export default function BillingPage() {
  const { session } = usePlatformAuth();
  
  const [plans, setPlans] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isCreatingSubscription, setIsCreatingSubscription] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  // Payment Form
  const [payAmount, setPayAmount] = useState("");
  const [payRef, setPayRef] = useState("");
  const [payMethod, setPayMethod] = useState("mobile_money");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState("");

  // Ad Form
  const [adUrl, setAdUrl] = useState("");
  const [adType, setAdType] = useState("image");
  const [isAdSubmitting, setIsAdSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || null;
  const linkedSubscription = subscriptions.find((s) => s.id === selectedSubscriptionId) || null;
  const resolveMediaUrl = (url: string) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return url.startsWith("/") ? url : `/${url}`;
  };

  const clearAdMedia = () => {
    setAdUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!session?.accessToken) return;
      
      try {
        setIsInitialLoading(true);
        const [plansData, subsData, paymentsData, adsData] = await Promise.all([
          apiFetchJson<any[]>("/plans", { accessToken: session.accessToken }),
          apiFetchJson<any[]>("/subscriptions", { accessToken: session.accessToken }),
          apiFetchJson<any[]>("/payments", { accessToken: session.accessToken }),
          apiFetchJson<any[]>("/ads", { accessToken: session.accessToken })
        ]);

        setPlans(plansData);
        setSubscriptions(subsData);
        setPayments(paymentsData);
        setAds(adsData);

        const existingSub = (subsData || []).find((s) => s.status === "active") || (subsData || [])[0];
        if (existingSub?.id) {
          setSelectedSubscriptionId(existingSub.id);
          if (existingSub.plan_id) {
            setSelectedPlanId(existingSub.plan_id);
            const plan = (plansData || []).find((p) => p.id === existingSub.plan_id);
            if (plan?.price) setPayAmount(String(plan.price));
          }
          setWizardStep(2);
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
        toast.error("Failed to load billing information");
      } finally {
        setIsInitialLoading(false);
      }
    };
    
    fetchData();
  }, [session]);

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payAmount || !payRef) return toast.error("Enter amount and reference");
    if (!selectedSubscriptionId) return toast.error("Create/select a subscription first");
    if (!session?.accessToken) return toast.error("Not authenticated");
    
    setIsLoading(true);

    try {
      const newPayment = await apiFetchJson<any>("/payments/manual", {
          method: "POST",
          accessToken: session.accessToken,
          body: JSON.stringify({
              amount: parseInt(payAmount),
              method: payMethod,
              reference: payRef,
              subscription_id: selectedSubscriptionId
          })
      });
      
      setPayments([newPayment, ...payments]);
      toast.success("Payment submitted for review");
      setPayAmount("");
      setPayRef("");
      setWizardStep(3);
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : "Network error";
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSubscription = async () => {
    if (!selectedPlanId) return toast.error("Select a plan first");
    if (!session?.accessToken) return toast.error("Not authenticated");

    setIsCreatingSubscription(true);
    try {
      const sub = await apiFetchJson<any>("/subscriptions", {
        method: "POST",
        accessToken: session.accessToken,
        body: JSON.stringify({ plan_id: selectedPlanId }),
      });
      setSubscriptions((prev) => [sub, ...prev]);
      setSelectedSubscriptionId(sub.id);
      const plan = plans.find((p) => p.id === selectedPlanId);
      if (plan?.price) setPayAmount(String(plan.price));
      setWizardStep(2);
      toast.success("Subscription draft created. Continue with payment.");
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : "Failed to create subscription";
      toast.error(msg);
    } finally {
      setIsCreatingSubscription(false);
    }
  };

  const handleLinkSubscription = (subscriptionId: string) => {
    const sub = subscriptions.find((s) => s.id === subscriptionId);
    setSelectedSubscriptionId(subscriptionId);
    if (sub?.plan_id) {
      setSelectedPlanId(sub.plan_id);
      const plan = plans.find((p) => p.id === sub.plan_id);
      if (plan?.price) setPayAmount(String(plan.price));
    }
    if (wizardStep < 2) setWizardStep(2);
    toast.success("Subscription linked to payment step.");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session?.accessToken) return;

    // Basic validation
    if (file.size > 100 * 1024 * 1024) { // 100MB limit
      return toast.error("File is too large (max 100MB)");
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      // Use the proxy URL to avoid CORS issues if they exist
      const baseUrl = "/api";
      const res = await fetch(`${baseUrl}/ads/upload`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${session.accessToken}`
        },
        body: formData
      });

      if (!res.ok) {
        const text = await res.text();
        let detail = "Upload failed";
        try {
          const data = JSON.parse(text);
          detail = data.detail || detail;
        } catch {
          detail = text || detail;
        }
        throw new Error(detail);
      }

      const data = await res.json();
      setAdUrl(data.url);
      toast.success("Media uploaded successfully");
      
      // Auto-detect type
      if (file.type.startsWith("video/")) setAdType("video");
      else setAdType("image");

    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adUrl) return toast.error("Please upload or enter a Media URL");
    if (!selectedSubscriptionId) return toast.error("Create and select a subscription first");
    const hasLinkedPayment = payments.some((p) => p.subscription_id === selectedSubscriptionId);
    if (!hasLinkedPayment) return toast.error("Submit payment for the selected subscription first");
    if (!session?.accessToken) return toast.error("Not authenticated");
    
    setIsAdSubmitting(true);

    try {
      const newAd = await apiFetchJson<any>("/ads", {
          method: "POST",
          accessToken: session.accessToken,
          body: JSON.stringify({
              content_url: adUrl,
              type: adType,
              duration: 5
          })
      });
      
      setAds([newAd, ...ads]);
      toast.success("Ad campaign submitted for approval");
      clearAdMedia();
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : "Network error";
      toast.error(msg);
    } finally {
      setIsAdSubmitting(false);
    }
  };

  if (isInitialLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        <p className="text-muted-foreground animate-pulse">Loading billing details...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Billing & Promotion</h1>
          <p className="mt-2 text-lg text-slate-600">Manage SaaS subscriptions, manual payments, and Ad promotions.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 px-3 py-1">
            <CheckCircle className="w-3 h-3 mr-1" /> Connected to Registry
          </Badge>
        </div>
      </div>

      <Card className="p-5 border-blue-100 bg-blue-50/40">
        <h2 className="text-base font-bold text-slate-900">Guided Flow: Subscription to Payment to Ad</h2>
        <p className="text-sm text-slate-600 mt-1">
          Follow these steps in order so super admin approvals are linked correctly.
        </p>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className={`rounded-lg border p-3 ${wizardStep >= 1 ? "border-blue-300 bg-white" : "border-slate-200 bg-slate-50"}`}>
            <p className="text-xs font-semibold text-slate-500">STEP 1</p>
            <p className="text-sm font-bold text-slate-900">Choose Plan & Create Subscription</p>
          </div>
          <div className={`rounded-lg border p-3 ${wizardStep >= 2 ? "border-blue-300 bg-white" : "border-slate-200 bg-slate-50"}`}>
            <p className="text-xs font-semibold text-slate-500">STEP 2</p>
            <p className="text-sm font-bold text-slate-900">Submit Manual Payment</p>
          </div>
          <div className={`rounded-lg border p-3 ${wizardStep >= 3 ? "border-blue-300 bg-white" : "border-slate-200 bg-slate-50"}`}>
            <p className="text-xs font-semibold text-slate-500">STEP 3</p>
            <p className="text-sm font-bold text-slate-900">Upload and Submit Ad</p>
          </div>
        </div>
      </Card>

      <Tabs defaultValue="subscription" className="space-y-8">
          <TabsList className="grid w-full grid-cols-2 max-w-[500px] bg-slate-100 p-1 rounded-xl">
            <TabsTrigger value="subscription" className="rounded-lg py-2.5 transition-all data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <CreditCard className="w-4 h-4 mr-2" />
              Subscription & Billing
            </TabsTrigger>
            <TabsTrigger value="ads" className="rounded-lg py-2.5 transition-all data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <ImageIcon className="w-4 h-4 mr-2" />
              Ad Promotions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="subscription" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <Card className="p-6 border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">Step 1: Choose a Plan</h3>
              <p className="text-sm text-slate-600 mt-1">
                Plans are configured by super admin. Select one below, then create a subscription draft.
              </p>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                {plans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  return (
                    <div key={plan.id} className={`rounded-xl border p-4 ${isSelected ? "border-emerald-400 bg-emerald-50/40" : "border-slate-200 bg-white"}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{plan.name}</p>
                          <p className="text-sm text-slate-600 mt-1">{formatTZS(plan.price)} / {plan.duration_days} days</p>
                        </div>
                        {isSelected ? <Badge className="bg-emerald-600">Selected</Badge> : null}
                      </div>
                      <ul className="mt-3 space-y-1 text-xs text-slate-600">
                        {(plan.features || []).slice(0, 3).map((f: string, i: number) => (
                          <li key={i}>- {f}</li>
                        ))}
                      </ul>
                      <div className="mt-4 flex gap-2">
                        <Button
                          type="button"
                          variant={isSelected ? "secondary" : "outline"}
                          onClick={() => setSelectedPlanId(plan.id)}
                          className="flex-1"
                        >
                          {isSelected ? "Selected" : "Use This Plan"}
                        </Button>
                        <Button
                          type="button"
                          onClick={() => {
                            setSelectedPlanId(plan.id);
                            void handleCreateSubscription();
                          }}
                          disabled={isCreatingSubscription}
                          className="flex-1 bg-[#01358d] hover:bg-blue-800"
                        >
                          Create Draft
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-6 border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">Step 2: Link a Subscription to Payment</h3>
              <p className="text-sm text-slate-600 mt-1">
                Pick the exact subscription you want this payment to approve.
              </p>
              <div className="mt-4 space-y-3">
                {subscriptions.length === 0 ? (
                  <p className="text-sm text-slate-500">No subscriptions yet. Create one from Step 1.</p>
                ) : subscriptions.map((sub) => (
                  <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {sub.id.slice(0, 8)}... <span className="text-slate-500">({sub.status})</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        Plan: {plans.find((p) => p.id === sub.plan_id)?.name || "Unknown"}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={selectedSubscriptionId === sub.id ? "secondary" : "outline"}
                      onClick={() => handleLinkSubscription(sub.id)}
                    >
                      {selectedSubscriptionId === sub.id ? "Linked" : "Link to Payment"}
                    </Button>
                  </div>
                ))}
              </div>
              {linkedSubscription ? (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  Linked subscription: <span className="font-semibold">{linkedSubscription.id.slice(0, 8)}...</span>
                </div>
              ) : null}
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Current Plan Overview */}
              <Card className="p-8 lg:col-span-2 border-emerald-100 bg-gradient-to-br from-emerald-50/50 via-white to-white shadow-sm hover:shadow-md transition-shadow">
                <div className="flex flex-col h-full justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-emerald-100 rounded-xl">
                          <Sparkles className="h-6 w-6 text-emerald-600" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-slate-900">Professional + Ads Plan</h2>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge className="bg-emerald-600 hover:bg-emerald-700">Active</Badge>
                            <span className="text-sm text-slate-500">Billed monthly</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-black text-slate-900">
                          {formatTZS(99000)}
                        </p>
                        <p className="text-sm font-medium text-slate-500">per month</p>
                      </div>
                    </div>
                    
                    <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        "Unlimited POS Terminals",
                        "AI Stock Forecasting",
                        "Regional Demand Insights",
                        "Priority Customer Ad Placement",
                        "Advanced Inventory Reports",
                        "Staff Activity Monitoring"
                      ].map((feature, i) => (
                        <div key={i} className="flex items-center gap-2 text-slate-600">
                          <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span className="text-sm font-medium">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between text-sm text-slate-500">
                    <p>Next billing date: <span className="font-bold text-slate-700">June 15, 2024</span></p>
                    <button className="text-emerald-600 font-bold hover:text-emerald-700 transition-colors">Manage Plan Features →</button>
                  </div>
                </div>
              </Card>

              {/* Submit Manual Payment Form */}
              <Card className="p-8 border-slate-200 shadow-lg bg-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-bl-full -z-10" />
                <h3 className="font-bold text-xl text-slate-900 mb-6 flex items-center gap-2">
                  <FileUp className="h-5 w-5 text-emerald-600" />
                  Manual Payment
                </h3>
                <form onSubmit={handleSubmitPayment} className="space-y-5">
                   <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                     {linkedSubscription ? (
                       <>This payment is currently linked to subscription <span className="font-semibold">{linkedSubscription.id.slice(0, 8)}...</span>.</>
                     ) : (
                       <>Link a subscription first in Step 2, then submit payment.</>
                     )}
                   </div>
                   <div className="space-y-2">
                       <Label className="text-slate-700 font-semibold">Plan / Service (Step 1)</Label>
                       <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                           <SelectTrigger className="h-11 border-slate-200 focus:ring-emerald-500">
                               <SelectValue placeholder="Select Plan" />
                           </SelectTrigger>
                           <SelectContent>
                               {plans.map(p => (
                                   <SelectItem key={p.id} value={p.id}>{p.name} - {formatTZS(p.price)}</SelectItem>
                               ))}
                           </SelectContent>
                       </Select>
                       <Button
                         type="button"
                         variant="outline"
                         onClick={handleCreateSubscription}
                         disabled={isCreatingSubscription || !selectedPlanId}
                         className="w-full"
                       >
                         {isCreatingSubscription ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                         Create Subscription Draft
                       </Button>
                   </div>
                   <div className="space-y-2">
                     <Label className="text-slate-700 font-semibold">Linked Subscription (Step 2)</Label>
                     <Select value={selectedSubscriptionId} onValueChange={setSelectedSubscriptionId}>
                       <SelectTrigger className="h-11 border-slate-200 focus:ring-emerald-500">
                         <SelectValue placeholder="Select subscription to pay for" />
                       </SelectTrigger>
                       <SelectContent>
                         {subscriptions.map((s) => (
                           <SelectItem key={s.id} value={s.id}>
                             {s.id.slice(0, 8)}... - {s.status}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>
                   <div className="space-y-2">
                       <Label className="text-slate-700 font-semibold">Amount (TZS)</Label>
                       <Input type="number" placeholder="99000" value={payAmount} onChange={e => setPayAmount(e.target.value)} className="h-11 border-slate-200 focus:ring-emerald-500" required />
                   </div>
                   <div className="space-y-2">
                       <Label className="text-slate-700 font-semibold">Payment Method</Label>
                       <Select value={payMethod} onValueChange={setPayMethod}>
                           <SelectTrigger className="h-11 border-slate-200 focus:ring-emerald-500"><SelectValue /></SelectTrigger>
                           <SelectContent>
                               <SelectItem value="mobile_money">Mobile Money (M-Pesa/Tigo)</SelectItem>
                               <SelectItem value="bank">Bank Transfer</SelectItem>
                           </SelectContent>
                       </Select>
                   </div>
                   <div className="space-y-2">
                       <Label className="text-slate-700 font-semibold">Reference Number</Label>
                       <Input type="text" placeholder="e.g. 7X8Z9A1" value={payRef} onChange={e => setPayRef(e.target.value)} className="h-11 border-slate-200 focus:ring-emerald-500" required />
                   </div>
                   <Button type="submit" disabled={isLoading} className="w-full h-12 bg-[#01358d] hover:bg-blue-800 text-white font-bold rounded-lg shadow-md transition-all hover:translate-y-[-1px]">
                     {isLoading ? (
                       <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                     ) : (
                       <CheckCircle className="mr-2 h-5 w-5" />
                     )}
                     Submit for Approval
                   </Button>
                </form>
              </Card>
            </div>

            {/* Invoices/Payments History */}
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-bold text-slate-900">Payment History</h2>
                <Button type="button" variant="outline" size="sm" className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors">
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="font-bold text-slate-700">Reference ID</TableHead>
                      <TableHead className="font-bold text-slate-700">Date</TableHead>
                      <TableHead className="font-bold text-slate-700">Method</TableHead>
                      <TableHead className="text-right font-bold text-slate-700">Amount</TableHead>
                      <TableHead className="font-bold text-slate-700">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((pmt, i) => (
                      <TableRow key={pmt.id || i} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell className="font-mono text-sm font-medium text-slate-600">{pmt.reference || pmt.id}</TableCell>
                        <TableCell className="whitespace-nowrap text-slate-600 font-medium">{new Date(pmt.created_at || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</TableCell>
                        <TableCell className="capitalize text-slate-600 font-medium">{pmt.method.replace('_', ' ')}</TableCell>
                        <TableCell className="text-right font-bold text-slate-900">{formatTZS(pmt.amount)}</TableCell>
                        <TableCell>
                          <Badge 
                            className={
                              pmt.status === "confirmed" ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200" : 
                              pmt.status === "rejected" ? "bg-red-100 text-red-700 hover:bg-red-100 border-red-200" : 
                              "bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200"
                            }
                          >
                            {pmt.status.charAt(0).toUpperCase() + pmt.status.slice(1)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {payments.length === 0 && (
                       <TableRow>
                           <TableCell colSpan={5} className="text-center text-slate-400 py-12">
                              <div className="flex flex-col items-center gap-2">
                                <AlertCircle className="w-8 h-8 opacity-20" />
                                <p>No payment records found.</p>
                              </div>
                           </TableCell>
                       </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </TabsContent>


          <TabsContent value="ads" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card className="p-8 border-slate-200 shadow-lg bg-white relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-bl-full -z-10" />
                        <div className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                                <div className="p-2 bg-blue-100 rounded-xl">
                                  <Upload className="h-6 w-6 text-blue-600" />
                                </div>
                                Create New Campaign
                            </h2>
                            <p className="mt-3 text-slate-600">Submit a new banner or video ad. Subject to platform administrator approval.</p>
                        </div>
                        
                        <form onSubmit={handleSubmitAd} className="space-y-6">
                            <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                              Linked subscription:{" "}
                              <span className="font-semibold">
                                {selectedSubscriptionId ? `${selectedSubscriptionId.slice(0, 8)}...` : "Not selected"}
                              </span>
                            </div>
                            <div className="space-y-4 p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                                <div className="flex items-center justify-between mb-2">
                                  <Label className="text-slate-900 font-bold block">Ad Media Content</Label>
                                  {adUrl && (
                                    <Button 
                                      type="button" 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={clearAdMedia}
                                      className="text-red-500 hover:text-red-600 hover:bg-red-50 h-8 px-2 font-bold"
                                    >
                                      <X className="w-4 h-4 mr-1" /> Remove
                                    </Button>
                                  )}
                                </div>
                                
                                <div className="flex flex-col gap-4">
                                  <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    onChange={handleFileChange} 
                                    className="hidden" 
                                    accept="image/*,video/*"
                                  />
                                  
                                  {!adUrl ? (
                                    <Button 
                                      type="button" 
                                      variant="outline" 
                                      className="h-32 border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 transition-all flex flex-col gap-2"
                                      onClick={() => fileInputRef.current?.click()}
                                      disabled={isUploading}
                                    >
                                      {isUploading ? (
                                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                                      ) : (
                                        <>
                                          <FileUp className="w-8 h-8 text-slate-400" />
                                          <span className="font-bold text-slate-600">Upload Media from Computer</span>
                                          <span className="text-xs text-slate-400 font-medium">Supports Images and Videos up to 100MB</span>
                                        </>
                                      )}
                                    </Button>
                                  ) : (
                                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-video shadow-inner">
                                      {adType === "image" ? (
                                        <img 
                                          src={resolveMediaUrl(adUrl)} 
                                          className="w-full h-full object-contain" 
                                          alt="Ad Preview" 
                                        />
                                      ) : (
                                        <video 
                                          src={resolveMediaUrl(adUrl)} 
                                          className="w-full h-full object-contain" 
                                          controls 
                                        />
                                      )}
                                      <div className="absolute top-2 right-2 bg-emerald-500 text-white p-1 rounded-full shadow-lg">
                                        <CheckCircle className="w-4 h-4" />
                                      </div>
                                    </div>
                                  )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                  <Label className="text-slate-700 font-semibold">Media Type</Label>
                                  <Select value={adType} onValueChange={setAdType}>
                                      <SelectTrigger className="h-11 border-slate-200"><SelectValue /></SelectTrigger>
                                      <SelectContent>
                                          <SelectItem value="image">
                                            <div className="flex items-center gap-2">
                                              <ImageIcon className="w-4 h-4" /> Image Banner
                                            </div>
                                          </SelectItem>
                                          <SelectItem value="video">
                                            <div className="flex items-center gap-2">
                                              <Video className="w-4 h-4" /> Video Clip
                                            </div>
                                          </SelectItem>
                                      </SelectContent>
                                  </Select>
                              </div>
                              <div className="space-y-2">
                                  <Label className="text-slate-700 font-semibold">Duration (Days)</Label>
                                  <Input type="number" defaultValue={5} className="h-11 border-slate-200" readOnly />
                              </div>
                            </div>

                            <Button type="submit" disabled={isAdSubmitting || isUploading || !adUrl} className="bg-emerald-600 hover:bg-emerald-700 text-white w-full h-12 font-bold rounded-lg shadow-lg transition-all hover:scale-[1.01]">
                                {isAdSubmitting ? (
                                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                ) : (
                                  <CheckCircle className="mr-2 h-5 w-5" />
                                )}
                                Submit Campaign for Review
                            </Button>
                        </form>
                    </Card>

                    <Card className="border-slate-200 shadow-sm overflow-hidden flex flex-col">
                        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                          <h2 className="font-bold text-slate-900">Campaign History</h2>
                          <Badge variant="outline" className="bg-white">{ads.length} Total</Badge>
                        </div>
                        
                        <div className="flex-1 overflow-auto max-h-[600px]">
                          {ads.length === 0 ? (
                              <div className="flex flex-col items-center justify-center py-24 px-6 text-center space-y-4">
                                  <div className="p-4 bg-slate-50 rounded-full">
                                    <ImageIcon className="h-12 w-12 text-slate-300" />
                                  </div>
                                  <div>
                                    <h3 className="font-bold text-slate-900">No campaigns yet</h3>
                                    <p className="text-slate-500 text-sm mt-1">Submit your first ad banner to start promoting your products.</p>
                                  </div>
                              </div>
                          ) : (
                              <div className="divide-y divide-slate-100">
                                 {ads.map((ad, i) => (
                                    <div key={ad.id || i} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                                        <div className="flex items-center gap-4">
                                             <div className="h-16 w-16 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-inner group-hover:border-blue-200 transition-colors">
                                                 {ad.type === "image" ? (
                                                    <img src={resolveMediaUrl(ad.content_url)} className="h-full w-full object-cover" />
                                                 ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-slate-900">
                                                      <Video className="w-6 h-6 text-white opacity-40" />
                                                    </div>
                                                 )}
                                             </div>
                                             <div>
                                                 <p className="font-bold text-slate-900 capitalize">{ad.type} Campaign</p>
                                                 <p className="text-xs font-medium text-slate-400 mt-1">{new Date(ad.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                                             </div>
                                        </div>
                                        <Badge 
                                          className={
                                            ad.status === "active" ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200" : 
                                            ad.status === "pending" ? "bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200" : 
                                            "bg-red-100 text-red-700 hover:bg-red-100 border-red-200"
                                          }
                                        >
                                            {ad.status.charAt(0).toUpperCase() + ad.status.slice(1)}
                                        </Badge>
                                    </div>
                                 ))}
                              </div>
                          )}
                        </div>
                    </Card>
               </div>
          </TabsContent>
      </Tabs>
      
    </div>
  );
}
