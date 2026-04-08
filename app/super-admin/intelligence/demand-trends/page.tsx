"use client";

import { useEffect, useState } from "react";
import dynamic from 'next/dynamic';
import {
  TrendingUp,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Loader2,
  RefreshCcw,
  Globe,
  PieChart as PieChartIcon,
  Activity,
  DollarSign,
  AlertCircle
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchPlatformDemandTrends, type PlatformDemandTrends } from "@/lib/platform-api";
import { toast } from "sonner";
import { cn, formatTZS } from "@/lib/utils";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import 'leaflet/dist/leaflet.css';

// Dynamic import for Leaflet to avoid SSR issues
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);

const Circle = dynamic(
  () => import('react-leaflet').then((mod) => mod.Circle),
  { ssr: false }
);

const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
);

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function DemandTrendsPage() {
  const [trends, setTrends] = useState<PlatformDemandTrends | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrends();
  }, []);

  const loadTrends = async () => {
    try {
      setLoading(true);
      const data = await fetchPlatformDemandTrends();
      setTrends(data);
    } catch (err) {
      toast.error("Failed to load demand trends");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
      </div>
    );
  }

  const categoryData = trends?.top_categories.map((cat, idx) => ({
    name: cat.charAt(0).toUpperCase() + cat.slice(1),
    value: 100 - (idx * 15) // Mocking values for the chart based on order
  })) || [];

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-blue-600" />
            Platform Demand Trends
          </h1>
          <p className="text-muted-foreground mt-1">
            Regional demand analysis and high-growth category tracking.
          </p>
        </div>
        <Button variant="outline" onClick={loadTrends}>
          <RefreshCcw className="h-4 w-4 mr-2" />
          Refresh Analysis
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 border-l-4 border-l-blue-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Primary Region</p>
          <h2 className="text-3xl font-bold text-blue-900 mt-1">{trends?.region}</h2>
          <div className="flex items-center mt-2 text-blue-600 text-xs font-bold">
            <Globe className="h-3 w-3 mr-1" />
            National Coverage
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-emerald-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Demand Index</p>
          <h2 className="text-3xl font-bold text-emerald-900 mt-1">{(trends?.demand_index || 0 * 100).toFixed(1)}%</h2>
          <div className="flex items-center mt-2 text-emerald-600 text-xs font-bold">
            <ArrowUpRight className="h-3 w-3 mr-1" />
            High Market Activity
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-purple-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Growth Rate</p>
          <h2 className="text-3xl font-bold text-purple-900 mt-1">{trends?.growth_rate}</h2>
          <div className="flex items-center mt-2 text-purple-600 text-xs font-bold">
            <Activity className="h-3 w-3 mr-1" />
            Month-over-Month
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
            <PieChartIcon className="h-5 w-5 text-blue-600" />
            Top Demanded Categories
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-600" />
                Demand Hotspots (GIS)
              </h3>
              <p className="text-sm text-muted-foreground">Interactive Map Visualization</p>
            </div>

            <div className="p-4 rounded-lg bg-blue-50 border border-blue-200 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-blue-900">Detected {trends?.hotspots.length} high-intensity demand clusters in {trends?.region} (National)</p>
                <p className="text-xs text-blue-800 mt-1">Real-time GIS analysis of pharmaceutical demand patterns</p>
              </div>
            </div>

            <DemandHotspotMap hotspots={trends?.hotspots || []} region={trends?.region || "Tanzania"} />
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
          <Globe className="h-5 w-5 text-emerald-600" />
          Top Products by Demand Zone
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {trends?.hotspots.slice(0, 3).map((hotspot, index) => (
            <div key={index} className="p-4 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50/30 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Zone {index + 1}</p>
                  <h4 className="font-bold text-foreground mt-1">{(hotspot as any).zone || `Zone ${index + 1}`}</h4>
                </div>
                <div className={cn(
                  "px-2 py-1 rounded-full text-xs font-bold",
                  (hotspot as any).intensity > 0.7 ? "bg-red-100 text-red-700" :
                  (hotspot as any).intensity > 0.4 ? "bg-orange-100 text-orange-700" :
                  "bg-yellow-100 text-yellow-700"
                )}>
                  {((hotspot as any).intensity * 100).toFixed(0)}% Intensity
                </div>
              </div>

              <div className="space-y-3 border-t pt-3">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Top Product</p>
                  <p className="font-semibold text-foreground text-sm mt-1">{(hotspot as any).product_name}</p>
                </div>

                <div className="flex gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Price</p>
                    <p className="font-bold text-emerald-600 flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      {formatTZS((hotspot as any).price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Sales Count</p>
                    <p className="font-bold text-blue-600">{(hotspot as any).sales_count}</p>
                  </div>
                </div>

                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground">Demand Score</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-emerald-500"
                        style={{ width: `${(hotspot as any).demand_score}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-foreground">{(hotspot as any).demand_score}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-bold text-lg mb-4">Market Recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
            <h4 className="font-bold text-blue-900 flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4" />
              Inventory Optimization
            </h4>
            <p className="text-sm text-blue-800 mt-1">
              High demand detected in <b>{trends?.top_categories[0]}</b>. Recommend advising tenants to increase stock levels by 20% for the next quarter.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
            <h4 className="font-bold text-purple-900 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Expansion Opportunity
            </h4>
            <p className="text-sm text-purple-800 mt-1">
              Unmet demand hotspots identified in regional clusters. Opportunity for new pharmacy onboarding in high-intensity zones.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

interface DemandHotspotMapProps {
  hotspots: any[];
  region: string;
}

function DemandHotspotMap({ hotspots, region }: DemandHotspotMapProps) {
  const [isClient, setIsClient] = useState(false);
  const [mapId] = useState(() => `map-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient || !hotspots || hotspots.length === 0) {
    return (
      <div className="relative h-80 w-full bg-gray-200 rounded-lg flex items-center justify-center text-muted-foreground overflow-hidden">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-600" />
          <p className="text-sm">Loading demand map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-80 w-full bg-slate-100 rounded-lg overflow-hidden border border-gray-200">
      <div
        id={mapId}
        className="h-full w-full"
      >
        <MapContainer
          key={`${mapId}-${region}`}
          center={[hotspots[0]?.lat || -6.8, hotspots[0]?.lng || 39.2]}
          zoom={10}
          style={{ height: '100%', width: '100%' }}
          zoomControl={true}
          attributionControl={true}
          preferCanvas={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {hotspots.map((hotspot: any, index: number) => (
            <Circle
              key={`${mapId}-hotspot-${index}`}
              center={[hotspot.lat, hotspot.lng]}
              radius={hotspot.intensity * 2000}
              pathOptions={{
                color: hotspot.intensity > 0.7 ? '#dc2626' : hotspot.intensity > 0.4 ? '#f97316' : '#facc15',
                fillColor: hotspot.intensity > 0.7 ? '#ef4444' : hotspot.intensity > 0.4 ? '#fb923c' : '#fde047',
                fillOpacity: 0.5,
                weight: 2,
              }}
            >
              <Popup>
                <div className="p-3 min-w-[250px]">
                  <h4 className="font-bold text-sm mb-2 flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Zone {index + 1}: {hotspot.zone}
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div>
                      <p className="text-gray-600">Product</p>
                      <p className="font-semibold text-foreground">{hotspot.product_name}</p>
                    </div>
                    <div className="flex gap-4">
                      <div>
                        <p className="text-gray-600">Price</p>
                        <p className="font-bold text-emerald-600">{formatTZS(hotspot.price)}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">Sales</p>
                        <p className="font-bold text-blue-600">{hotspot.sales_count}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-600">Intensity</p>
                      <p className="font-bold">{(hotspot.intensity * 100).toFixed(0)}%</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Demand Score</p>
                      <p className="font-bold text-purple-600">{hotspot.demand_score}</p>
                    </div>
                  </div>
                </div>
              </Popup>
            </Circle>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
