"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import {
  getPlatformSession,
  refreshPlatformSession,
  PlatformSession,
  clearPlatformSession,
} from "@/lib/platform-auth";

interface PlatformAuthContextType {
  session: PlatformSession | null;
  isLoading: boolean;
  refreshSession: () => Promise<void>;
  logout: () => void;
}

const PlatformAuthContext = createContext<PlatformAuthContextType | undefined>(
  undefined
);

export function PlatformAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<PlatformSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = async () => {
    setIsLoading(true);
    const refreshedSession = await refreshPlatformSession();
    setSession(refreshedSession);
    setIsLoading(false);
  };

  const logout = () => {
    clearPlatformSession();
    setSession(null);
  };

  useEffect(() => {
    const currentSession = getPlatformSession();
    if (currentSession) {
      setSession(currentSession);
    }
    setIsLoading(false);
  }, []);

  return (
    <PlatformAuthContext.Provider
      value={{ session, isLoading, refreshSession, logout }}
    >
      {children}
    </PlatformAuthContext.Provider>
  );
}

export function usePlatformAuth() {
  const context = useContext(PlatformAuthContext);
  if (context === undefined) {
    throw new Error("usePlatformAuth must be used within a PlatformAuthProvider");
  }
  return context;
}
