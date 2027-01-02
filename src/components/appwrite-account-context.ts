import { createContext, useContext } from "react";
import type { AppwriteProfileDocument } from "@/integrations/appwrite/client";
import type { AppwriteUserRole } from "@/lib/mpesa-payment";

export type AppwriteAccountValue = {
  userId: string | null;
  userLabels: string[];
  profile: AppwriteProfileDocument | null;
  ready: boolean;
  requireUserId: () => Promise<string>;
  refreshProfile: (userId?: string) => Promise<AppwriteProfileDocument | null>;
  signIn: (email: string, password: string) => Promise<AppwriteProfileDocument | null>;
  signUp: (
    email: string,
    password: string,
    role: AppwriteUserRole,
  ) => Promise<AppwriteProfileDocument>;
  createProfile: (role: AppwriteUserRole) => Promise<AppwriteProfileDocument>;
  signOut: () => Promise<void>;
};

export const AppwriteAccountContext = createContext<AppwriteAccountValue | null>(null);

export function useAppwriteAccount(): AppwriteAccountValue {
  const value = useContext(AppwriteAccountContext);
  if (!value) throw new Error("useAppwriteAccount must be used inside AppwriteAccountProvider");
  return value;
}
