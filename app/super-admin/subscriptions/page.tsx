'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Search, MoreHorizontal, Edit, Trash2, AlertCircle, Loader2, Plus } from 'lucide-react';
import { usePlatformAuth } from '@/lib/platform-auth-context';
import { apiFetchJson, ApiError } from '@/lib/api-client';
import { toast } from 'sonner';

interface Subscription {
  id: string;
  pharmacy_id: string;
  pharmacy_name?: string;
  plan_id: string;
  plan_name?: string;
  status: 'active' | 'pending' | 'expired' | 'cancelled';
  start_date: string;
  end_date: string;
  amount?: number;
  paymentStatus?: 'paid' | 'pending' | 'overdue';
}

interface Plan {
  id: string;
  name: string;
  price: number;
  duration_days: number;
  features: string[];
}

export default function SubscriptionsPage() {
  const { session } = usePlatformAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [pharmacies, setPharmacies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Subscription['status']>('all');
  const [showCreatePlan, setShowCreatePlan] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanPrice, setNewPlanPrice] = useState("");
  const [newPlanDurationDays, setNewPlanDurationDays] = useState("");
  const [newPlanFeatures, setNewPlanFeatures] = useState("");
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editPlanName, setEditPlanName] = useState("");
  const [editPlanPrice, setEditPlanPrice] = useState("");
  const [editPlanDurationDays, setEditPlanDurationDays] = useState("");
  const [editPlanFeatures, setEditPlanFeatures] = useState("");
  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);

  useEffect(() => {
    void loadData();
  }, [session]);

  const loadData = async () => {
    if (!session?.accessToken) return;
    try {
      setLoading(true);
      const [subsData, plansData, pharmData] = await Promise.all([
        apiFetchJson<any[]>('/subscriptions', { accessToken: session.accessToken }),
        apiFetchJson<any[]>('/plans', { accessToken: session.accessToken }),
        apiFetchJson<any[]>('/pharmacies', { accessToken: session.accessToken }),
      ]);

      const enrichedSubs = subsData.map(sub => {
        const pharm = pharmData.find(p => p.id === sub.pharmacy_id);
        const plan = plansData.find(p => p.id === sub.plan_id);
        return {
          ...sub,
          pharmacy_name: pharm?.name || 'Unknown Pharmacy',
          plan_name: plan?.name || 'Unknown Plan',
          amount: plan?.price || 0,
          paymentStatus: sub.status === 'active' ? 'paid' : 'pending'
        };
      });

      setSubscriptions(enrichedSubs);
      setPlans(plansData);
      setPharmacies(pharmData);
    } catch (err) {
      console.error('Failed to fetch subscriptions:', err);
      toast.error('Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.accessToken) return;
    if (!newPlanName.trim()) return toast.error("Plan name is required");
    const price = Number(newPlanPrice);
    const days = Number(newPlanDurationDays);
    if (!Number.isFinite(price) || price <= 0) return toast.error("Price must be greater than 0");
    if (!Number.isFinite(days) || days <= 0) return toast.error("Duration days must be greater than 0");

    const features = newPlanFeatures
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean);

    setCreatingPlan(true);
    try {
      const created = await apiFetchJson<Plan>('/plans', {
        method: 'POST',
        accessToken: session.accessToken,
        body: JSON.stringify({
          name: newPlanName.trim(),
          price: Math.round(price),
          duration_days: Math.round(days),
          features,
        }),
      });
      setPlans((prev) => [created, ...prev]);
      setNewPlanName("");
      setNewPlanPrice("");
      setNewPlanDurationDays("");
      setNewPlanFeatures("");
      setShowCreatePlan(false);
      toast.success("Plan created successfully");
      await loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : "Failed to create plan";
      toast.error(msg);
    } finally {
      setCreatingPlan(false);
    }
  };

  const startEditPlan = (plan: Plan) => {
    setEditingPlanId(plan.id);
    setEditPlanName(plan.name);
    setEditPlanPrice(String(plan.price));
    setEditPlanDurationDays(String(plan.duration_days));
    setEditPlanFeatures((plan.features || []).join("\n"));
  };

  const cancelEditPlan = () => {
    setEditingPlanId(null);
    setEditPlanName("");
    setEditPlanPrice("");
    setEditPlanDurationDays("");
    setEditPlanFeatures("");
  };

  const handleUpdatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.accessToken || !editingPlanId) return;
    if (!editPlanName.trim()) return toast.error("Plan name is required");
    const price = Number(editPlanPrice);
    const days = Number(editPlanDurationDays);
    if (!Number.isFinite(price) || price <= 0) return toast.error("Price must be greater than 0");
    if (!Number.isFinite(days) || days <= 0) return toast.error("Duration days must be greater than 0");

    const features = editPlanFeatures.split("\n").map((f) => f.trim()).filter(Boolean);
    setUpdatingPlan(true);
    try {
      await apiFetchJson<Plan>(`/plans/${editingPlanId}`, {
        method: "PUT",
        accessToken: session.accessToken,
        body: JSON.stringify({
          name: editPlanName.trim(),
          price: Math.round(price),
          duration_days: Math.round(days),
          features,
        }),
      });
      toast.success("Plan updated");
      cancelEditPlan();
      await loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : "Failed to update plan";
      toast.error(msg);
    } finally {
      setUpdatingPlan(false);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    if (!session?.accessToken) return;
    const ok = window.confirm("Delete this plan? This cannot be undone.");
    if (!ok) return;
    setDeletingPlanId(planId);
    try {
      await apiFetchJson<{ status: string }>(`/plans/${planId}`, {
        method: "DELETE",
        accessToken: session.accessToken,
      });
      toast.success("Plan deleted");
      await loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : "Failed to delete plan";
      toast.error(msg);
    } finally {
      setDeletingPlanId(null);
    }
  };

  const filteredSubscriptions = subscriptions.filter((sub) => {
    const matchesSearch = (sub.pharmacy_name || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || sub.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-100 text-emerald-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'expired':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-emerald-100 text-emerald-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const activeSubscriptions = subscriptions.filter((s) => s.status === 'active').length;
  const totalRevenue = subscriptions
    .filter((s) => s.status === 'active')
    .reduce((sum, s) => sum + (s.amount || 0), 0);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Subscriptions</h1>
          <p className="mt-2 text-muted-foreground">Monitor and manage pharmacy subscriptions</p>
        </div>
        <Button className="gap-2" onClick={() => setShowCreatePlan((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showCreatePlan ? "Close Plan Form" : "Create New Plan"}
        </Button>
      </div>

      {showCreatePlan && (
        <Card className="p-5">
          <h2 className="text-lg font-semibold text-foreground">Create Subscription Plan</h2>
          <p className="mt-1 text-sm text-muted-foreground">This plan becomes selectable for pharmacy subscriptions immediately.</p>
          <form className="mt-4 grid gap-4 md:grid-cols-2" onSubmit={handleCreatePlan}>
            <div className="space-y-2">
              <label className="text-sm font-medium">Plan Name</label>
              <Input
                value={newPlanName}
                onChange={(e) => setNewPlanName(e.target.value)}
                placeholder="e.g. Professional + Ads"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Price (TZS)</label>
              <Input
                type="number"
                min={1}
                value={newPlanPrice}
                onChange={(e) => setNewPlanPrice(e.target.value)}
                placeholder="e.g. 99000"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Duration (Days)</label>
              <Input
                type="number"
                min={1}
                value={newPlanDurationDays}
                onChange={(e) => setNewPlanDurationDays(e.target.value)}
                placeholder="e.g. 30"
                required
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Features (one per line)</label>
              <textarea
                value={newPlanFeatures}
                onChange={(e) => setNewPlanFeatures(e.target.value)}
                placeholder={"Unlimited POS terminals\nAI demand forecasting\nAd network access"}
                className="min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreatePlan(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingPlan}>
                {creatingPlan ? "Creating..." : "Create Plan"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {editingPlanId && (
        <Card className="p-5 border-amber-200">
          <h2 className="text-lg font-semibold text-foreground">Edit Subscription Plan</h2>
          <form className="mt-4 grid gap-4 md:grid-cols-2" onSubmit={handleUpdatePlan}>
            <div className="space-y-2">
              <label className="text-sm font-medium">Plan Name</label>
              <Input value={editPlanName} onChange={(e) => setEditPlanName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Price (TZS)</label>
              <Input type="number" min={1} value={editPlanPrice} onChange={(e) => setEditPlanPrice(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Duration (Days)</label>
              <Input type="number" min={1} value={editPlanDurationDays} onChange={(e) => setEditPlanDurationDays(e.target.value)} required />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Features (one per line)</label>
              <textarea
                value={editPlanFeatures}
                onChange={(e) => setEditPlanFeatures(e.target.value)}
                className="min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={cancelEditPlan}>Cancel</Button>
              <Button type="submit" disabled={updatingPlan}>{updatingPlan ? "Saving..." : "Save Changes"}</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Pricing Plans Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.id} className="p-6">
            <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
            <p className="mt-2 text-3xl font-bold text-primary">
              TZS {plan.price.toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Valid for {plan.duration_days} days
            </p>
            <div className="mt-4 space-y-2 text-sm">
              {plan.features.map((feature, idx) => (
                <p key={idx} className="flex items-center">✓ {feature}</p>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm" onClick={() => startEditPlan(plan)}>
                <Edit className="mr-1 h-3.5 w-3.5" /> Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 border-red-200 hover:bg-red-50"
                disabled={deletingPlanId === plan.id}
                onClick={() => void handleDeletePlan(plan.id)}
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" /> {deletingPlanId === plan.id ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </Card>
        ))}
        {plans.length === 0 && (
          <div className="col-span-3 py-10 text-center text-muted-foreground">
            No plans configured. Create one in the billing settings.
          </div>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by pharmacy name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
            {(['all', 'active', 'pending', 'expired', 'cancelled'] as const).map((status) => (
              <Button
                key={status}
                variant={statusFilter === status ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter(status)}
                className="capitalize"
              >
                {status}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* Subscriptions Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pharmacy</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>End Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="w-10 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSubscriptions.length > 0 ? (
              filteredSubscriptions.map((subscription) => (
                <TableRow key={subscription.id}>
                  <TableCell className="font-medium">{subscription.pharmacy_name}</TableCell>
                  <TableCell className="capitalize">{subscription.plan_name}</TableCell>
                  <TableCell>
                    <Badge className={`${getStatusColor(subscription.status)} capitalize`}>
                      {subscription.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{new Date(subscription.start_date).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(subscription.end_date).toLocaleDateString()}</TableCell>
                  <TableCell>TZS {(subscription.amount || 0).toLocaleString()}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge className={`${getPaymentColor(subscription.paymentStatus || 'pending')} capitalize`}>
                        {subscription.paymentStatus}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="cursor-pointer gap-2">
                          <Edit className="h-4 w-4" />
                          <span>Edit Plan</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer">Renew Subscription</DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer gap-2 text-red-600">
                          <Trash2 className="h-4 w-4" />
                          <span>Cancel</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                  No subscriptions found matching your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Total Subscriptions</p>
            <p className="text-2xl font-bold">{subscriptions.length}</p>
          </div>
        </Card>
        <Card className="p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Active Subscriptions</p>
            <p className="text-2xl font-bold text-emerald-600">{activeSubscriptions}</p>
          </div>
        </Card>
        <Card className="p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Monthly Revenue</p>
            <p className="text-2xl font-bold">TZS {(totalRevenue / 1000).toFixed(1)}K</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
