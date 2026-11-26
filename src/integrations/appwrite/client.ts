import { Account, Client, Databases, Functions, Query, type Models } from "appwrite";
import type { PaymentProfile } from "@/lib/mpesa-payment";

const APPWRITE_ENDPOINT = "https://fra.cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = "6b00eefc001109ecc0ca";

// Public project configuration, not a secret. The environment variable can override it at deploy time.
export const APPWRITE_DATABASE_ID =
  import.meta.env["VITE_APPWRITE_DATABASE_ID"] || "6b00f265001429573122";
export const PROFILES_TABLE_ID = "6b00f6970007887a4506";
export const PAYMENTS_TABLE_ID = "payments";
export const TRIGGER_MPESA_FUNCTION_ID = "trigger_mpesa_stk";

const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);

export const appwriteAccount = new Account(client);
export const appwriteDatabases = new Databases(client);
export const appwriteFunctions = new Functions(client);

export type AppwriteProfileDocument = Models.Document & PaymentProfile;

export async function getAppwriteProfile(userId: string): Promise<AppwriteProfileDocument | null> {
  const result = await appwriteDatabases.listDocuments<AppwriteProfileDocument>(
    APPWRITE_DATABASE_ID,
    PROFILES_TABLE_ID,
    [Query.equal("user_id", userId), Query.limit(1)],
  );
  return result.documents[0] ?? null;
}
