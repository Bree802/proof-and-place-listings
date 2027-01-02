import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ID, Permission, Role as AppwriteRole } from "appwrite";
import {
  APPWRITE_DATABASE_ID,
  appwriteAccount,
  appwriteDatabases,
  getAppwriteProfile,
  PROFILES_TABLE_ID,
  type AppwriteProfileDocument,
} from "@/integrations/appwrite/client";
import { newPaymentProfile, type AppwriteUserRole } from "@/lib/mpesa-payment";
import { AppwriteAccountContext } from "@/components/appwrite-account-context";

export function AppwriteAccountProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [userLabels, setUserLabels] = useState<string[]>([]);
  const [profile, setProfile] = useState<AppwriteProfileDocument | null>(null);
  const [ready, setReady] = useState(false);
  const mounted = useRef(true);

  const refreshProfile = useCallback(
    async (requestedUserId?: string) => {
      const targetUserId = requestedUserId ?? userId;
      if (!targetUserId) return null;
      const currentProfile = await getAppwriteProfile(targetUserId);
      if (mounted.current) {
        setUserId(targetUserId);
        setProfile(currentProfile);
      }
      return currentProfile;
    },
    [userId],
  );

  useEffect(() => {
    mounted.current = true;
    appwriteAccount
      .get()
      .then(async (user) => {
        if (mounted.current) {
          setUserId(user.$id);
          setUserLabels(user.labels);
        }
        await refreshProfile(user.$id);
      })
      .catch(() => {
        // No Appwrite session yet. The existing Keja Direct sign-in remains untouched.
        if (mounted.current) {
          setUserId(null);
          setUserLabels([]);
          setProfile(null);
        }
      })
      .finally(() => {
        if (mounted.current) setReady(true);
      });
    return () => {
      mounted.current = false;
    };
  }, [refreshProfile]);

  const requireUserId = useCallback(async () => {
    try {
      const user = await appwriteAccount.get();
      if (mounted.current) {
        setUserId(user.$id);
        setUserLabels(user.labels);
      }
      return user.$id;
    } catch {
      throw new Error("Sign in with your Appwrite email and password before paying.");
    }
  }, []);

  const createProfile = useCallback(async (role: AppwriteUserRole) => {
    const user = await appwriteAccount.get();
    const existing = await getAppwriteProfile(user.$id);
    if (existing) {
      if (mounted.current) {
        setUserId(user.$id);
        setUserLabels(user.labels);
        setProfile(existing);
      }
      return existing;
    }
    const created = await appwriteDatabases.createDocument<AppwriteProfileDocument>(
      APPWRITE_DATABASE_ID,
      PROFILES_TABLE_ID,
      ID.unique(),
      newPaymentProfile(user.$id, role),
      [Permission.read(AppwriteRole.user(user.$id))],
    );
    if (mounted.current) {
      setUserId(user.$id);
      setUserLabels(user.labels);
      setProfile(created);
    }
    return created;
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      await appwriteAccount.createEmailPasswordSession(email, password);
      const user = await appwriteAccount.get();
      if (mounted.current) {
        setUserId(user.$id);
        setUserLabels(user.labels);
      }
      return refreshProfile(user.$id);
    },
    [refreshProfile],
  );

  const signUp = useCallback(
    async (email: string, password: string, role: AppwriteUserRole) => {
      await appwriteAccount.create(ID.unique(), email, password);
      await appwriteAccount.createEmailPasswordSession(email, password);
      try {
        return await createProfile(role);
      } catch (error) {
        await appwriteAccount.deleteSession("current").catch(() => undefined);
        if (mounted.current) {
          setUserId(null);
          setUserLabels([]);
          setProfile(null);
        }
        throw error;
      }
    },
    [createProfile],
  );

  const signOut = useCallback(async () => {
    await appwriteAccount.deleteSession("current");
    if (mounted.current) {
      setUserId(null);
      setUserLabels([]);
      setProfile(null);
    }
  }, []);

  return (
    <AppwriteAccountContext.Provider
      value={{
        userId,
        userLabels,
        profile,
        ready,
        requireUserId,
        refreshProfile,
        signIn,
        signUp,
        createProfile,
        signOut,
      }}
    >
      {children}
    </AppwriteAccountContext.Provider>
  );
}
