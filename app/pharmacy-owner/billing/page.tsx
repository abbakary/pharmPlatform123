"use client";

import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatTZS } from "@/lib/utils";
import { CreditCard, Download, Sparkles, Upload, Loader2, CheckCircle, Image as ImageIcon, Video, FileUp, AlertCircle, X, ArrowRight } from "lucide-react";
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
      toast.success("Subscription created. Now make your payment.");
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : "Failed to create subscription";
      toast.error(msg);
    } finally {
      setIsCreatingSubscription(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session?.accessToken) return;

    if (file.size > 100 * 1024 * 1024) {
      return toast.error("File is too large (max 100MB)");
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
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
      <div className="flex flex-col items-center justify-center min-h-screen space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
        <p className="text-muted-foreground animate-pulse">Loading billing details...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Billing & Ad Promotions</h1>
          <p className="text-lg text-slate-600">Follow the 3-step workflow below to launch your ad campaigns</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-12 px-4">
          <div className="flex items-center justify-between">
            {/* Step 1 */}
            <div className="flex flex-col items-center flex-1">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg mb-3 transition-all shadow-lg ${wizardStep >= 1 ? "bg-emerald-600 text-white" : "bg-slate-300 text-slate-600"}`}>
                1
              </div>
              <p className="text-sm font-semibold text-slate-900 text-center">Select Plan</p>
              <p className="text-xs text-slate-500 mt-1">Choose your subscription</p>
            </div>

            {/* Connector */}
            <div className={`flex-1 h-1 mx-2 mb-6 rounded transition-all ${wizardStep >= 2 ? "bg-emerald-600" : "bg-slate-300"}`}></div>

            {/* Step 2 */}
            <div className="flex flex-col items-center flex-1">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg mb-3 transition-all shadow-lg ${wizardStep >= 2 ? "bg-emerald-600 text-white" : "bg-slate-300 text-slate-600"}`}>
                2
              </div>
              <p className="text-sm font-semibold text-slate-900 text-center">Make Payment</p>
              <p className="text-xs text-slate-500 mt-1">Confirm your payment</p>
            </div>

            {/* Connector */}
            <div className={`flex-1 h-1 mx-2 mb-6 rounded transition-all ${wizardStep >= 3 ? "bg-emerald-600" : "bg-slate-300"}`}></div>

            {/* Step 3 */}
            <div className="flex flex-col items-center flex-1">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg mb-3 transition-all shadow-lg ${wizardStep >= 3 ? "bg-emerald-600 text-white" : "bg-slate-300 text-slate-600"}`}>
                3
              </div>
              <p className="text-sm font-semibold text-slate-900 text-center">Create Ads</p>
              <p className="text-xs text-slate-500 mt-1">Upload your content</p>
            </div>
          </div>
        </div>

        {/* Step 1: Select Plan */}
        {wizardStep === 1 && (
          <div className="space-y-6 mb-8">
            <Card className="p-6 border-slate-200 shadow-md">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Step 1: Select Your Plan</h2>
                <p className="text-slate-600">Choose a subscription plan to start promoting your pharmacy</p>
              </div>

              {plans.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-600">No plans available. Contact support to create plans.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {plans.map((plan) => (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`rounded-xl border-2 p-6 cursor-pointer transition-all ${
                        selectedPlanId === plan.id
                          ? "border-emerald-500 bg-emerald-50 shadow-lg"
                          : "border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="font-bold text-lg text-slate-900">{plan.name}</h3>
                          <p className="text-2xl font-bold text-emerald-600 mt-2">{formatTZS(plan.price)}</p>
                          <p className="text-sm text-slate-500">for {plan.duration_days} days</p>
                        </div>
                        {selectedPlanId === plan.id && (
                          <CheckCircle className="w-6 h-6 text-emerald-600" />
                        )}
                      </div>
                      <ul className="space-y-2 mb-6">
                        {(plan.features || []).map((f: string, i: number) => (
                          <li key={i} className="text-sm text-slate-700 flex items-start">
                            <CheckCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0 text-emerald-600" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-8 flex gap-3">
                <Button
                  onClick={handleCreateSubscription}
                  disabled={!selectedPlanId || isCreatingSubscription}
                  className="flex-1 h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg shadow-lg transition-all hover:scale-[1.02]"
                >
                  {isCreatingSubscription ? (
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  ) : (
                    <ArrowRight className="mr-2 h-5 w-5" />
                  )}
                  Continue to Payment
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Step 2: Make Payment */}
        {wizardStep >= 2 && (
          <div className="space-y-6 mb-8">
            <Card className="p-6 border-slate-200 shadow-md">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Step 2: Submit Payment</h2>
                <p className="text-slate-600">Complete the payment for your subscription</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Plan Summary */}
                <Card className="p-4 bg-gradient-to-br from-slate-50 to-slate-100">
                  <p className="text-xs text-slate-600 font-semibold uppercase mb-2">Selected Plan</p>
                  {selectedPlan ? (
                    <div>
                      <p className="font-bold text-slate-900 text-lg">{selectedPlan.name}</p>
                      <p className="text-2xl font-bold text-emerald-600 mt-2">{formatTZS(selectedPlan.price)}</p>
                      <p className="text-sm text-slate-600 mt-1">Duration: {selectedPlan.duration_days} days</p>
                    </div>
                  ) : (
                    <p className="text-slate-500">No plan selected</p>
                  )}
                </Card>

                {/* Subscription Status */}
                <Card className="p-4 bg-gradient-to-br from-blue-50 to-blue-100">
                  <p className="text-xs text-blue-600 font-semibold uppercase mb-2">Subscription</p>
                  {linkedSubscription ? (
                    <div>
                      <p className="font-bold text-slate-900">Created</p>
                      <p className="text-sm text-slate-600 mt-2">ID: {linkedSubscription.id.slice(0, 8)}...</p>
                      <Badge className="mt-3 bg-blue-600">{linkedSubscription.status}</Badge>
                    </div>
                  ) : (
                    <p className="text-slate-500">Waiting...</p>
                  )}
                </Card>

                {/* Payment Status */}
                <Card className="p-4 bg-gradient-to-br from-amber-50 to-amber-100">
                  <p className="text-xs text-amber-600 font-semibold uppercase mb-2">Payment Status</p>
                  {payments.some((p) => p.subscription_id === selectedSubscriptionId && p.status === "confirmed") ? (
                    <div>
                      <p className="font-bold text-slate-900 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-emerald-600" />
                        Confirmed
                      </p>
                      <p className="text-sm text-slate-600 mt-2">Ready for ads</p>
                    </div>
                  ) : (
                    <p className="text-slate-600">Pending review</p>
                  )}
                </Card>
              </div>

              {/* Payment Form */}
              <form onSubmit={handleSubmitPayment} className="space-y-4">
                <div>
                  <Label className="text-slate-700 font-semibold">Payment Method</Label>
                  <Select value={payMethod} onValueChange={setPayMethod}>
                    <SelectTrigger className="h-11 border-slate-200 focus:ring-emerald-500 mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mobile_money">Mobile Money (M-Pesa/Tigo)</SelectItem>
                      <SelectItem value="bank">Bank Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-700 font-semibold">Amount (TZS)</Label>
                    <Input
                      type="number"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder="Amount"
                      className="h-11 border-slate-200 focus:ring-emerald-500 mt-2"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-slate-700 font-semibold">Reference/Receipt #</Label>
                    <Input
                      type="text"
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="e.g. 7X8Z9A1"
                      className="h-11 border-slate-200 focus:ring-emerald-500 mt-2"
                      required
                    />
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setWizardStep(1)}
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading || !payAmount || !payRef}
                    className="flex-1 h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg shadow-lg transition-all hover:scale-[1.02]"
                  >
                    {isLoading ? (
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    ) : (
                      <ArrowRight className="mr-2 h-5 w-5" />
                    )}
                    Submit Payment & Continue
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* Step 3: Create Ads */}
        {wizardStep >= 3 && (
          <div className="space-y-6 mb-8">
            <Card className="p-6 border-slate-200 shadow-md">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Step 3: Create Your Ad Campaign</h2>
                <p className="text-slate-600">Upload your ad banner or video to promote your pharmacy</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Upload Form */}
                <Card className="p-6 lg:col-span-2 border-slate-200">
                  <form onSubmit={handleSubmitAd} className="space-y-6">
                    {/* Media Upload Area */}
                    <div className="space-y-3">
                      <Label className="text-slate-900 font-semibold block">Ad Media</Label>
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
                          className="w-full h-40 border-2 border-dashed border-slate-300 hover:border-emerald-400 hover:bg-emerald-50/50 transition-all flex flex-col gap-3"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploading}
                        >
                          {isUploading ? (
                            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                          ) : (
                            <>
                              <Upload className="w-8 h-8 text-slate-400" />
                              <div className="text-center">
                                <p className="font-bold text-slate-600">Upload Media</p>
                                <p className="text-xs text-slate-400">Images or Videos up to 100MB</p>
                              </div>
                            </>
                          )}
                        </Button>
                      ) : (
                        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-video shadow-md">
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
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => clearAdMedia()}
                            className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white h-8 px-2"
                          >
                            <X className="w-4 h-4 mr-1" /> Remove
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Media Type */}
                    <div>
                      <Label className="text-slate-900 font-semibold block mb-2">Content Type</Label>
                      <Select value={adType} onValueChange={setAdType}>
                        <SelectTrigger className="h-11">
                          <SelectValue />
                        </SelectTrigger>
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

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-900">
                        <strong>Note:</strong> Your ads will be reviewed by our admin team before going live. You'll be notified once they're approved.
                      </p>
                    </div>

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      disabled={isAdSubmitting || isUploading || !adUrl}
                      className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg shadow-lg transition-all hover:scale-[1.02]"
                    >
                      {isAdSubmitting ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      ) : (
                        <Sparkles className="mr-2 h-5 w-5" />
                      )}
                      Submit Ad for Approval
                    </Button>
                  </form>
                </Card>

                {/* Campaign History Sidebar */}
                <Card className="p-4 border-slate-200">
                  <h3 className="font-bold text-slate-900 mb-4">Campaign History</h3>
                  {ads.length === 0 ? (
                    <div className="text-center py-8">
                      <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">No campaigns yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-80 overflow-y-auto">
                      {ads.map((ad) => (
                        <div key={ad.id} className="p-3 rounded-lg border border-slate-200 hover:bg-slate-50">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                              {ad.type === "image" ? (
                                <img src={resolveMediaUrl(ad.content_url)} className="w-full h-full object-cover" alt="" />
                              ) : (
                                <Video className="w-full h-full p-2 text-slate-400" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-900 capitalize truncate">{ad.type}</p>
                              <Badge
                                className={`text-xs mt-1 ${
                                  ad.status === "active"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : ad.status === "pending"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {ad.status}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>

              {/* Navigation Buttons */}
              <div className="mt-6 flex gap-3 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setWizardStep(2)}
                >
                  Back to Payment
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Payment History (Always visible) */}
        {payments.length > 0 && (
          <div className="space-y-6">
            <Card className="p-6 border-slate-200 shadow-md">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-900">Payment History</h2>
                <Badge variant="outline">{payments.length} Total</Badge>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="font-bold text-slate-700">Reference</TableHead>
                      <TableHead className="font-bold text-slate-700">Date</TableHead>
                      <TableHead className="font-bold text-slate-700">Method</TableHead>
                      <TableHead className="text-right font-bold text-slate-700">Amount</TableHead>
                      <TableHead className="font-bold text-slate-700">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((pmt) => (
                      <TableRow key={pmt.id} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell className="font-mono text-sm font-medium text-slate-600">{pmt.reference}</TableCell>
                        <TableCell className="text-slate-600 font-medium">
                          {new Date(pmt.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </TableCell>
                        <TableCell className="capitalize text-slate-600 font-medium">{pmt.method.replace("_", " ")}</TableCell>
                        <TableCell className="text-right font-bold text-slate-900">{formatTZS(pmt.amount)}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              pmt.status === "confirmed"
                                ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                                : pmt.status === "rejected"
                                ? "bg-red-100 text-red-700 hover:bg-red-100"
                                : "bg-amber-100 text-amber-700 hover:bg-amber-100"
                            }
                          >
                            {pmt.status.charAt(0).toUpperCase() + pmt.status.slice(1)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
