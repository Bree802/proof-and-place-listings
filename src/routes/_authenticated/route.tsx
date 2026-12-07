import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { appwriteAccount } from "@/integrations/appwrite/client";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    try {
      await appwriteAccount.get();
    } catch {
      throw redirect({ to: "/appwrite-auth" });
    }
  },
  component: Outlet,
});
