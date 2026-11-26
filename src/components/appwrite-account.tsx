import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { appwriteAccount, getAppwriteProfile, type AppwriteProfileDocument } from "@/integrations/appwrite/client";

type AppwriteAccountValue = {
  userId: string | null;
  profile: AppwriteProfileDocument | null;
  ready: boolean;
  requireUserId: () => Promise<string>;
  refreshProfile: (userId?: string) => Promise<AppwriteProfileDocument | null>;
};

const AppwriteAccountContext = createContext<AppwriteAccountValue | null>(null);

export function AppwriteAccountProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<AppwriteProfileDocument | null>(null);
  const [ready, setReady] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    appwriteAccount.get()
      .then(async (user) => {
        const currentProfile = await getAppwriteProfile(user.$id);
        if (!mounted.current) return;
        setUserId(user.$id);
        setProfile(currentProfile);
      })
      .catch(() => {
        // No Appwrite session yet. The existing Keja Direct sign-in remains untouched.
      })
      .finally(() => { if (mounted.current) setReady(true); });
    return () => { mounted.current = false; };
  }, []);

  const requireUserId = useCallback(async () => {
    try {
      const user = await appwriteAccount.get();
      if (mounted.current) setUserId(user.$id);
      return user.$id;
    } catch {
      throw new Error("Appwrite sign-in is required before paying. Your existing Keja Direct sign-in is separate.");
    }
  }, []);

  const refreshProfile = useCallback(async (requestedUserId?: string) => {
    const targetUserId = requestedUserId ?? userId;
    if (!targetUserId) return null;
    const currentProfile = await getAppwriteProfile(targetUserId);
    if (mounted.current) {
      setUserId(targetUserId);
      setProfile(currentProfile);
    }
    return currentProfile;
  }, [userId]);

  return (
    <AppwriteAccountContext.Provider value={{ userId, profile, ready, requireUserId, refreshProfile }}>
      {children}
    </AppwriteAccountContext.Provider>
  );
}

export function useAppwriteAccount(): AppwriteAccountValue {
  const value = useContext(AppwriteAccountContext);
  if (!value) throw new Error("useAppwriteAccount must be used inside AppwriteAccountProvider");
  return value;
}
