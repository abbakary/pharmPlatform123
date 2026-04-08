"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatTZS } from "@/lib/utils";
import { CreditCard, CheckCircle, XCircle, LayoutDashboard, MonitorPlay, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { usePlatformAuth } from "@/lib/platform-auth-context";
import { apiFetchJson, ApiError } from "@/lib/api-client";

export default function SuperAdminAdsBillingPage() {
  const { session } = usePlatformAuth();
  
  const [payments, setPayments] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  
  useEffect(() => {
    // Only superadmin should be here
    if (session?.accessToken) {
        apiFetchJson<any[]>("/payments", {
           accessToken: session.accessToken
        })
        .then(data => {
            if (Array.isArray(data)) setPayments(data);
            else setPayments([]);
        }).catch(() => setPayments([]));

        apiFetchJson<any[]>("/ads", {
           accessToken: session.accessToken
        })
        .then(data => {
            if (Array.isArray(data)) setAds(data);
            else setAds([]);
        }).catch(() => setAds([]));
    }
  }, [session]);

  const updatePaymentStatus = async (id: string, status: "confirmed"|"rejected") => {
      if (!session?.accessToken) return;
      try {
          const updated = await apiFetchJson<any>(`/payments/${id}/status?status=${status}`, {
              method: "PUT",
              accessToken: session.accessToken
          });
          setPayments((prev) => prev.map((p) => p.id === updated.id ? updated : p));
          toast.success(`Payment ${status}`);
      } catch (err) {
          toast.error(err instanceof ApiError ? err.detail : "Network error");
      }
  };

  const updateAdStatus = async (id: string, status: "active"|"rejected") => {
      if (!session?.accessToken) return;
      try {
          const updated = await apiFetchJson<any>(`/ads/${id}/status?status=${status}`, {
              method: "PUT",
              accessToken: session.accessToken
          });
          setAds((prev) => prev.map((add) => add.id === updated.id ? updated : add));
          toast.success(`Ad ${status}`);
      } catch (err) {
          toast.error(err instanceof ApiError ? err.detail : "Network error");
      }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Ads & Subscriptions Review</h1>
        <p className="mt-2 text-muted-foreground">Approve manual payments and ad campaigns.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="p-4 flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-xl text-blue-700">
                  <CreditCard className="h-6 w-6" />
              </div>
              <div>
                  <p className="text-sm text-muted-foreground font-semibold">Pending Payments</p>
                  <p className="text-2xl font-bold">{payments.filter(p => p.status === 'pending').length}</p>
              </div>
          </Card>
          <Card className="p-4 flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-xl text-purple-700">
                  <MonitorPlay className="h-6 w-6" />
              </div>
              <div>
                  <p className="text-sm text-muted-foreground font-semibold">Pending Ads</p>
                  <p className="text-2xl font-bold">{ads.filter(a => a.status === 'pending').length}</p>
              </div>
          </Card>
          <Card className="p-4 flex items-center gap-4">
              <div className="bg-emerald-100 p-3 rounded-xl text-emerald-700">
                  <BarChart3 className="h-6 w-6" />
              </div>
              <div>
                  <p className="text-sm text-muted-foreground font-semibold">Ad Revenue Expected</p>
                  <p className="text-2xl font-bold">{formatTZS(payments.reduce((acc, p) => acc + (p.status === 'pending' ? p.amount : 0), 0))}</p>
              </div>
          </Card>
      </div>

      <Card className="p-4">
        <h2 className="font-semibold text-lg mb-4">Pending Manual Payments</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Pharmacy ID</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.filter(p => p.status === 'pending').map((pmt, i) => (
              <TableRow key={i}>
                <TableCell className="font-mono text-sm">{pmt.reference}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{pmt.user_id}</TableCell>
                <TableCell className="capitalize">{pmt.method}</TableCell>
                <TableCell className="text-right font-bold">{formatTZS(pmt.amount)}</TableCell>
                <TableCell>
                   <Badge variant="outline" className="text-amber-600 bg-amber-50">Pending Review</Badge>
                </TableCell>
                <TableCell className="text-right">
                   <Button size="sm" variant="ghost" onClick={() => updatePaymentStatus(pmt.id, 'confirmed')} className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50">
                       <CheckCircle className="h-4 w-4 mr-1" /> Approve
                   </Button>
                   <Button size="sm" variant="ghost" onClick={() => updatePaymentStatus(pmt.id, 'rejected')} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                       <XCircle className="h-4 w-4 mr-1" /> Reject
                   </Button>
                </TableCell>
              </TableRow>
            ))}
            {payments.filter(p => p.status === 'pending').length === 0 && (
                <TableRow>
                    <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No pending payments.</TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-4">
        <h2 className="font-semibold text-lg mb-4">Pending Ad Campaigns</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Preview</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Pharmacy ID</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ads.filter(a => a.status === 'pending').map((ad, i) => (
              <TableRow key={i}>
                <TableCell>
                   <div className="h-10 w-16 bg-gray-100 flex items-center justify-center overflow-hidden rounded border">
                       {ad.type === "image" ? (
                           <img src={ad.content_url.startsWith("http") ? ad.content_url : ad.content_url} className="h-full w-full object-cover" />
                       ) : (
                           <MonitorPlay className="h-4 w-4 text-gray-500" />
                       )}
                   </div>
                </TableCell>
                <TableCell className="capitalize font-semibold">{ad.type}</TableCell>
                <TableCell className="font-mono text-xs">{ad.pharmacy_id}</TableCell>
                <TableCell>{new Date(ad.created_at).toLocaleDateString()}</TableCell>
                <TableCell className="text-right">
                   <Button size="sm" variant="ghost" onClick={() => updateAdStatus(ad.id, 'active')} className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50">
                       <CheckCircle className="h-4 w-4 mr-1" /> Approve & Go Live
                   </Button>
                   <Button size="sm" variant="ghost" onClick={() => updateAdStatus(ad.id, 'rejected')} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                       <XCircle className="h-4 w-4 mr-1" /> Reject
                   </Button>
                </TableCell>
              </TableRow>
            ))}
            {ads.filter(a => a.status === 'pending').length === 0 && (
                <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No pending ad campaigns.</TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-4">
        <h2 className="font-semibold text-lg mb-4">All Payments (History)</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">No payments found.</TableCell>
              </TableRow>
            ) : payments.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                <TableCell className="capitalize">{p.method}</TableCell>
                <TableCell className="text-right font-semibold">{formatTZS(p.amount)}</TableCell>
                <TableCell><Badge variant="outline" className="capitalize">{p.status}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-4">
        <h2 className="font-semibold text-lg mb-4">All Ads (History)</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Pharmacy</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">No ads found.</TableCell>
              </TableRow>
            ) : ads.map((ad) => (
              <TableRow key={ad.id}>
                <TableCell className="capitalize">{ad.type}</TableCell>
                <TableCell className="font-mono text-xs">{ad.pharmacy_id}</TableCell>
                <TableCell>{new Date(ad.created_at).toLocaleDateString()}</TableCell>
                <TableCell><Badge variant="outline" className="capitalize">{ad.status}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
