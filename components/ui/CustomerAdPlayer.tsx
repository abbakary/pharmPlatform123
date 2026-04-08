"use client";

import { useState, useEffect } from "react";
import { apiFetchJson } from "@/lib/api-client";

type AdData = {
  id: string;
  pharmacy_id: string;
  pharmacy_name: string;
  content_url: string;
  media_url?: string;
  type: "image" | "video";
  duration: number;
};

interface CustomerAdPlayerProps {
  ads?: AdData[];
}

export function CustomerAdPlayer({ ads }: CustomerAdPlayerProps) {
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (!ads || ads.length === 0) {
      setCurrentAdIndex(0);
      setTimeLeft(0);
      return;
    }
    setCurrentAdIndex(0);
    setTimeLeft(Math.max(1, ads[0]?.duration || 5));
  }, [ads]);

  useEffect(() => {
    if (!ads || ads.length === 0 || timeLeft <= 0) return;
    const timer = setTimeout(() => setTimeLeft((prev) => Math.max(prev - 1, 0)), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, ads]);

  if (!ads || ads.length === 0) {
    return null;
  }

  const currentAd = ads[currentAdIndex];
  const mediaSrc = currentAd.media_url || currentAd.content_url;

  const handleSkip = async () => {
    try {
      await apiFetchJson(`/api/ads/${currentAd.id}/views`, {
        method: "POST",
        body: JSON.stringify({ skipped: true }),
      });
    } catch (e) {
      console.error(e);
    }
    nextAd();
  };

  const handleFinish = async () => {
     try {
      await apiFetchJson(`/api/ads/${currentAd.id}/views`, {
        method: "POST",
        body: JSON.stringify({ skipped: false }),
      });
    } catch (e) {
      console.error(e);
    }
    nextAd();
  };

  const nextAd = () => {
    if (currentAdIndex < ads.length - 1) {
      const nextIndex = currentAdIndex + 1;
      setCurrentAdIndex(nextIndex);
      setTimeLeft(Math.max(1, ads[nextIndex]?.duration || 5));
    } else {
      // Keep rotating ads so sponsored content stays visible.
      setCurrentAdIndex(0);
      setTimeLeft(Math.max(1, ads[0]?.duration || 5));
    }
  };

  return (
    <div className="mx-3 mt-3 mb-4 overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-b from-[#0b3d91] to-[#0a2f6a] shadow-lg">
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <h3 className="text-sm font-semibold tracking-wide">Sponsored Ad</h3>
        <span className="rounded-md bg-white/20 px-2 py-1 text-xs font-semibold">
          {timeLeft > 0 ? `Skip in ${timeLeft}s` : "Skip Ad"}
        </span>
      </div>

      <div className="mx-3 mb-3 overflow-hidden rounded-xl bg-white shadow-md">
        <div className="flex items-center justify-between px-3 py-2">
          <div className="text-sm font-bold text-[#0b3d91]">{currentAd.pharmacy_name}</div>
          <div className="text-xs text-slate-500 uppercase">Sponsored</div>
        </div>

        <div className="relative aspect-[4/3] bg-slate-100">
          {currentAd.type === "video" ? (
            <video
              src={mediaSrc}
              autoPlay
              controls
              muted
              playsInline
              onEnded={handleFinish}
              className="h-full w-full object-cover"
            />
          ) : (
            <img src={mediaSrc} alt="Ad" className="h-full w-full object-cover" />
          )}

          <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
            <button
              onClick={handleSkip}
              disabled={timeLeft > 0}
              className="rounded-lg bg-black/65 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-80"
            >
              {timeLeft > 0 ? `${timeLeft}s` : "Skip Ad"}
            </button>
            <button
              onClick={handleFinish}
              className="flex-1 rounded-lg bg-[#2fb34a] px-4 py-2 text-sm font-bold text-white shadow"
            >
              Shop Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
