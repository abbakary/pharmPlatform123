"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const tanzaniaLocations = [

];

export interface LocationValue {
  lat: number | null;
  lng: number | null;
  address?: string;
  place_name?: string;
  area?: string;
  city?: string;
  country?: string;
}

interface LocationPickerInlineProps {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  className?: string;
}

async function reverseGeocodeNominatim(lat: number, lng: number): Promise<Partial<LocationValue>> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MediCarePharmacySystem/1.0 (abbakary@example.com)', // Should be actual email in production
      },
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data || !data.address) {
      return { address: `${lat.toFixed(4)}, ${lng.toFixed(4)}` };
    }

    const addr = data.address;
    // Nominatim POI priority: building > amenity > hospital > university > shop
    const poi = addr.building || addr.amenity || addr.hospital || addr.university || addr.shop || addr.office || addr.tourism || addr.historic || addr.leisure;
    const road = addr.road || addr.street;
    const neighborhood = addr.neighborhood || addr.suburb || addr.quarter;
    const city = addr.city || addr.town || addr.municipality;
    const country = addr.country;

    const place_name = poi || road || neighborhood || "";
    const area = neighborhood || addr.county || "";
    
    // Display format: POI (Area, City)
    const subParts = [];
    if (area && area !== place_name) subParts.push(area);
    if (city) subParts.push(city);
    
    let displayAddress = place_name;
    if (subParts.length > 0) {
      displayAddress += ` (${subParts.join(", ")})`;
    }

    return {
      address: displayAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      place_name,
      area,
      city: city || "",
      country: country || "",
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      console.warn("Reverse geocoding timed out");
    } else {
      console.warn("Reverse geocoding failed (likely network or CORS):", err.message);
    }
    return { address: `${lat.toFixed(4)}, ${lng.toFixed(4)}` };
  }
}

export function LocationPickerInline({ value, onChange, className }: LocationPickerInlineProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<any>(null);
  const mapInstanceRef = useRef<any>(null);

  const [isClient, setIsClient] = useState(false);
  const [markerReady, setMarkerReady] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const defaultCenter = useMemo<[number, number]>(() => {
    if (value.lat != null && value.lng != null) return [value.lat, value.lng];
    return [-6.369028, 34.888822];
  }, [value.lat, value.lng]);

  useEffect(() => {
    if (!isClient || !mapRef.current) return;

    let isCancelled = false;

    const init = async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      if (isCancelled) return;

      const map = L.map(mapRef.current!, {
        center: defaultCenter,
        zoom: value.lat != null && value.lng != null ? 15 : 6,
        zoomControl: true,
      });

      mapInstanceRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const pinIcon = L.divIcon({
        html: `<div style="background-color: #ef4444; width: 34px; height: 34px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 3px 6px rgba(0,0,0,0.3);">
          <svg style="transform: rotate(45deg);" width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2">
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
        </div>`,
        className: "custom-location-marker",
        iconSize: [34, 34],
        iconAnchor: [17, 34],
      });

      const setMarker = async (lat: number, lng: number, shouldUpdate = true) => {
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng], { icon: pinIcon, draggable: true }).addTo(map);
        }

        markerRef.current.off("dragend");
        markerRef.current.on("dragend", async (e: any) => {
          const nextLat = e.target.getLatLng().lat;
          const nextLng = e.target.getLatLng().lng;
          const result = await reverseGeocodeNominatim(nextLat, nextLng);
          onChange({ lat: nextLat, lng: nextLng, ...result });
        });

        if (shouldUpdate) {
          const result = await reverseGeocodeNominatim(lat, lng);
          onChange({ lat, lng, ...result });
        }

        setMarkerReady(true);
      };

      // Initial marker if coordinates already selected
      if (value.lat != null && value.lng != null) {
        setMarker(value.lat, value.lng, false);
      }

      map.on("click", (e: any) => {
        setMarker(e.latlng.lat, e.latlng.lng, true);
      });
    };

    init();

    return () => {
      isCancelled = true;
      try {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }
      } catch {
        // ignore
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isClient]);

  useEffect(() => {
    if (!isClient) return;
    if (value.lat == null || value.lng == null) return;

    const map = mapInstanceRef.current;
    const marker = markerRef.current;
    
    // Crucial check: only proceed if map is initialized and has a pane
    if (map && (map as any)._panes) {
      map.setView([value.lat, value.lng], map.getZoom());
      if (marker) {
        marker.setLatLng([value.lat, value.lng]);
      }
      setMarkerReady(true);
    }
  }, [isClient, value.lat, value.lng]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const map = mapInstanceRef.current;
        if (map && (map as any)._panes) {
          map.setView([lat, lng], 16);
        }
        const result = await reverseGeocodeNominatim(lat, lng);
        onChange({ lat, lng, ...result });
      },
      () => {
        // If user denies, keep current marker/center.
      }
    );
  };

  return (
    <Card className={className}>
      <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="font-semibold text-foreground">GPS Location</p>
            <p className="text-xs text-muted-foreground">Click the map to select exact coordinates</p>
          </div>
        </div>
        <Button type="button" variant="outline" size="sm" className="gap-2" onClick={handleUseCurrentLocation}>
          <Navigation className="h-4 w-4" />
          Use GPS
        </Button>
      </div>

      <div className="relative">
        {!isClient ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            Loading map...
          </div>
        ) : (
          <div ref={mapRef} className="h-64 w-full" />
        )}

        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm border border-border rounded-lg px-3 py-2 text-xs text-muted-foreground">
          {markerReady && value.lat != null && value.lng != null ? (
            <>
              Selected: <span className="text-foreground font-medium">{value.lat.toFixed(4)}, {value.lng.toFixed(4)}</span>
            </>
          ) : (
            "Tap/click to drop a red pin"
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 border-t border-border">
        <div>
          <label className="text-sm font-medium text-foreground">Latitude</label>
          <Input
            value={value.lat == null ? "" : value.lat.toFixed(6)}
            onChange={(e) => {
              const nextLat = Number(e.target.value);
              if (Number.isFinite(nextLat)) onChange({ ...value, lat: nextLat, address: value.address });
              else onChange({ ...value, lat: null, address: value.address });
            }}
            placeholder="e.g., -6.7924"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground">Longitude</label>
          <Input
            value={value.lng == null ? "" : value.lng.toFixed(6)}
            onChange={(e) => {
              const nextLng = Number(e.target.value);
              if (Number.isFinite(nextLng)) onChange({ ...value, lng: nextLng, address: value.address });
              else onChange({ ...value, lng: null, address: value.address });
            }}
            placeholder="e.g., 39.2083"
          />
        </div>
      </div>
    </Card>
  );
}

