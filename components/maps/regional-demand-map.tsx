"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from 'next/dynamic';
import { RegionalDemand } from "@/lib/analytics-api";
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

interface RegionalDemandMapProps {
  regionalDemand: RegionalDemand | null;
  loading?: boolean;
}

export function RegionalDemandMap({ regionalDemand, loading }: RegionalDemandMapProps) {
  const [isClient, setIsClient] = useState(false);
  const [mapId] = useState(() => `map-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    setIsClient(true);
    // Delay rendering to avoid React strict mode issues
    const timer = setTimeout(() => {
      setShouldRender(true);
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  // Clean up any existing map containers
  useEffect(() => {
    if (typeof window !== 'undefined' && mapContainerRef.current) {
      const container = mapContainerRef.current;
      const existingMaps = container.querySelectorAll('.leaflet-container');
      existingMaps.forEach(map => map.remove());
    }
  }, [regionalDemand]);

  if (!isClient || !shouldRender || loading || !regionalDemand?.hotspots || regionalDemand.hotspots.length === 0) {
    return (
      <div className="relative h-64 w-full bg-gray-200 rounded-lg flex items-center justify-center text-muted-foreground overflow-hidden">
        {loading ? (
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto mb-2"></div>
            <p className="text-sm">Loading heatmap data...</p>
          </div>
        ) : (
          <div className="text-center">
            <div className="h-8 w-8 mx-auto mb-2 text-gray-400">📍</div>
            <p className="text-sm">No regional heatmap data available.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative h-64 w-full bg-slate-100 rounded-lg overflow-hidden">
      <div 
        ref={mapContainerRef}
        id={mapId}
        className="h-full w-full"
        style={{ position: 'relative' }}
      >
        {shouldRender && (
          <MapContainer
            key={`${mapId}-${regionalDemand.region || 'default'}`}
            center={[regionalDemand.hotspots[0]?.lat || -6.8, regionalDemand.hotspots[0]?.lng || 39.2]}
            zoom={10}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
            attributionControl={false}
            preferCanvas={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {regionalDemand.hotspots.map((hotspot: any, index: number) => (
              <Circle
                key={`${mapId}-hotspot-${index}-${hotspot.lat}-${hotspot.lng}`}
                center={[hotspot.lat, hotspot.lng]}
                radius={hotspot.intensity * 1000}
                pathOptions={{
                  color: hotspot.intensity > 0.7 ? '#dc2626' : hotspot.intensity > 0.4 ? '#f97316' : '#facc15',
                  fillColor: hotspot.intensity > 0.7 ? '#ef4444' : hotspot.intensity > 0.4 ? '#fb923c' : '#fde047',
                  fillOpacity: 0.6,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="p-2 min-w-[200px]">
                    <h4 className="font-bold text-sm mb-1">Demand Hotspot</h4>
                    <p className="text-xs text-gray-600 mb-1">Intensity: {(hotspot.intensity * 100).toFixed(0)}%</p>
                    {hotspot.product_name && (
                      <p className="text-xs font-medium">Product: {hotspot.product_name}</p>
                    )}
                    {hotspot.demand_score && (
                      <p className="text-xs">Demand Score: {hotspot.demand_score}</p>
                    )}
                  </div>
                </Popup>
              </Circle>
            ))}
          </MapContainer>
        )}
      </div>
    </div>
  );
}
