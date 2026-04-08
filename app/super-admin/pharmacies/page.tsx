'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { Plus, Search, MoreHorizontal, Edit, Trash2, Eye, Loader2, Share2, Copy, ExternalLink, ShieldCheck, ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';
import { fetchAllPharmacies, deletePharmacy, updatePharmacy } from '@/lib/pharmacy-api';
import { buildCustomerPortalUrlForPharmacyProfile } from '@/lib/customer-portal';
import type { Pharmacy } from '@/lib/mock-data';
import { toast } from 'sonner';

export default function PharmaciesPage() {
  const router = useRouter();
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'suspended'>('all');

  useEffect(() => {
    loadPharmacies();
  }, []);

  const loadPharmacies = async () => {
    try {
      setLoading(true);
      const data = await fetchAllPharmacies();
      setPharmacies(data);
    } catch (err) {
      toast.error("Failed to load pharmacies");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPharmacies = pharmacies.filter((pharmacy) => {
    const matchesSearch =
      pharmacy.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pharmacy.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pharmacy.owner.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || pharmacy.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-100 text-emerald-800';
      case 'pending':
        return 'bg-gray-100 text-gray-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleAddPharmacy = () => {
    router.push('/super-admin/pharmacies/create');
  };

  const handleEditPharmacy = (pharmacy: Pharmacy) => {
    router.push(`/super-admin/pharmacies/edit/${pharmacy.id}`);
  };

  const handleDeletePharmacy = async (id: string) => {
    if (!confirm("Are you sure you want to delete this pharmacy?")) return;
    try {
      await deletePharmacy(id);
      toast.success("Pharmacy deleted");
      setPharmacies(pharmacies.filter((p) => p.id !== id));
    } catch (err) {
      toast.error("Failed to delete pharmacy");
    }
  };

  const handleSuspendPharmacy = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    try {
      await updatePharmacy(id, { status: nextStatus });
      toast.success(`Pharmacy ${nextStatus === 'suspended' ? 'suspended' : 'activated'}`);
      setPharmacies(
        pharmacies.map((p) =>
          p.id === id ? { ...p, status: nextStatus as any } : p
        )
      );
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleToggleVerification = async (id: string, currentVerified: boolean) => {
    const nextVerified = !currentVerified;
    try {
      await updatePharmacy(id, { verified_legal_pharmacy: nextVerified });
      toast.success(nextVerified ? "Pharmacy Verified" : "Verification Revoked");
      setPharmacies(
        pharmacies.map((p) =>
          p.id === id ? { ...p, verified_legal_pharmacy: nextVerified } : p
        )
      );
    } catch (err) {
      toast.error("Failed to update verification status");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Pharmacies</h1>
          <p className="mt-2 text-muted-foreground">Manage all pharmacy tenants in the system</p>
        </div>
        <Button onClick={handleAddPharmacy} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Pharmacy
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by pharmacy name, location, or owner..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2">
            {(['all', 'active', 'pending', 'suspended'] as const).map((status) => (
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

      {/* Pharmacies Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pharmacy Name</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Verification</TableHead>
              <TableHead>Customer Portal</TableHead>
              <TableHead>Active Users</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : filteredPharmacies.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No pharmacies found.
                </TableCell>
              </TableRow>
            ) : (
              filteredPharmacies.map((pharmacy) => (
                <TableRow key={pharmacy.id}>
                  <TableCell className="font-medium">{pharmacy.name}</TableCell>
                  <TableCell>{pharmacy.location}</TableCell>
                  <TableCell>{pharmacy.owner}</TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(pharmacy.status)} variant="secondary">
                      {pharmacy.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {pharmacy.verified_legal_pharmacy ? (
                      <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-xs uppercase tracking-tight bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100 w-fit">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-amber-600 font-bold text-xs uppercase tracking-tight bg-amber-50 px-2 py-1 rounded-full border border-amber-100 w-fit">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Unverified
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="max-w-[150px] truncate text-xs text-muted-foreground font-mono">
                        {buildCustomerPortalUrlForPharmacyProfile({
                          subdomain: pharmacy.subdomain,
                          customerPortalBaseUrlOverride: (pharmacy as any).customerPortalBaseUrlOverride
                        })}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          const url = buildCustomerPortalUrlForPharmacyProfile({
                            subdomain: pharmacy.subdomain,
                            customerPortalBaseUrlOverride: (pharmacy as any).customerPortalBaseUrlOverride
                          });
                          navigator.clipboard.writeText(url);
                          toast.success("Portal URL copied");
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        asChild
                      >
                        <a 
                          href={buildCustomerPortalUrlForPharmacyProfile({
                            subdomain: pharmacy.subdomain,
                            customerPortalBaseUrlOverride: (pharmacy as any).customerPortalBaseUrlOverride
                          })} 
                          target="_blank" 
                          rel="noreferrer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>{pharmacy.activeUsers}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEditPharmacy(pharmacy)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleToggleVerification(pharmacy.id, !!pharmacy.verified_legal_pharmacy)}>
                          {pharmacy.verified_legal_pharmacy ? (
                            <>
                              <XCircle className="mr-2 h-4 w-4 text-red-500" />
                              Revoke Verification
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-500" />
                              Verify License
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleSuspendPharmacy(pharmacy.id, pharmacy.status)}>
                          <Eye className="mr-2 h-4 w-4" />
                          {pharmacy.status === 'suspended' ? 'Activate' : 'Suspend'}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-red-600 focus:text-red-600"
                          onClick={() => handleDeletePharmacy(pharmacy.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
        <Card className="p-6">
          <p className="text-muted-foreground text-sm font-medium">Total Pharmacies</p>
          <p className="text-2xl font-bold">{pharmacies.length}</p>
        </Card>
        <Card className="p-6">
          <p className="text-muted-foreground text-sm font-medium text-emerald-600">Active</p>
          <p className="text-2xl font-bold">{pharmacies.filter(p => p.status === 'active').length}</p>
        </Card>
        <Card className="p-6">
          <p className="text-muted-foreground text-sm font-medium text-red-600">Suspended</p>
          <p className="text-2xl font-bold">{pharmacies.filter(p => p.status === 'suspended').length}</p>
        </Card>
        <Card className="p-6">
          <p className="text-muted-foreground text-sm font-medium text-gray-600">Pending</p>
          <p className="text-2xl font-bold">{pharmacies.filter(p => p.status === 'pending').length}</p>
        </Card>
      </div>
    </div>
  );
}
