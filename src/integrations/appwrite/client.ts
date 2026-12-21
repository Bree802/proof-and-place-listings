import { Account, Client, Databases, Functions, Query, Storage, type Models } from "appwrite";
import type { PaymentProfile } from "@/lib/mpesa-payment";

export const APPWRITE_ENDPOINT =
  export const APPWRITE_ENDPOINT =
  import.meta.env["VITE_APPWRITE_ENDPOINT"] || "https://api.kejadirect.store/v1";

export const APPWRITE_PROJECT_ID =
  import.meta.env["VITE_APPWRITE_PROJECT_ID"] || "6b00eefc001109ecc0ca";

export const APPWRITE_DATABASE_ID =
  import.meta.env["VITE_APPWRITE_DATABASE_ID"] || "6b00f265001429573122";
export const PROFILES_TABLE_ID =
  import.meta.env["VITE_APPWRITE_PROFILES_COLLECTION_ID"] || "6b00f6970007887a4506";
export const PAYMENTS_TABLE_ID =
  import.meta.env["VITE_APPWRITE_PAYMENTS_COLLECTION_ID"] || "payments";
export const LISTINGS_COLLECTION_ID =
  import.meta.env["VITE_APPWRITE_LISTINGS_COLLECTION_ID"] || "listings";
export const REPORTS_COLLECTION_ID =
  import.meta.env["VITE_APPWRITE_REPORTS_COLLECTION_ID"] || "reports";
export const REFUND_REQUESTS_COLLECTION_ID =
  import.meta.env["VITE_APPWRITE_REFUND_REQUESTS_COLLECTION_ID"] || "refund_requests";
export const USER_ROLES_COLLECTION_ID =
  import.meta.env["VITE_APPWRITE_USER_ROLES_COLLECTION_ID"] || "user_roles";
export const VIDEOS_BUCKET_ID = import.meta.env["VITE_APPWRITE_VIDEOS_BUCKET_ID"] || "videos";
export const LISTING_API_FUNCTION_ID =
  
  import.meta.env["VITE_APPWRITE_LISTING_API_FUNCTION_ID"] || "trigger_mpesa_stk";
export const TRIGGER_MPESA_FUNCTION_ID =
  import.meta.env["VITE_APPWRITE_MPESA_FUNCTION_ID"] || "trigger_mpesa_stk";

export const appwriteClient = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

export const appwriteAccount = new Account(appwriteClient);
export const appwriteDatabases = new Databases(appwriteClient);
export const appwriteFunctions = new Functions(appwriteClient);
export const appwriteStorage = new Storage(appwriteClient);

export type AppwriteProfileDocument = Models.Document & PaymentProfile;

export async function getAppwriteProfile(userId: string): Promise<AppwriteProfileDocument | null> {
  const result = await appwriteDatabases.listDocuments<AppwriteProfileDocument>(
    APPWRITE_DATABASE_ID,
    PROFILES_TABLE_ID,
    [Query.equal("user_id", userId), Query.limit(1)],
  );
  return result.documents[0] ?? null;
}
