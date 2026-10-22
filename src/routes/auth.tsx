import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/components/account-nav";
import "@lovable.dev/cloud-auth-js/styles.css";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [ { title: "Sign in — Keja Direct" }, { name: "description", content: "Sign in to manage your Keja Direct listings and availability." }, { property: "og:title", content: "Sign in — Keja Direct" }, { property: "og:description", content: "Manage rental listings and availability securely." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: Auth,
});
function Auth() {
  const { user } = useAccount();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) navigate({ to: "/manage", replace: true }); }, [user, navigate]);
  const signIn = async (provider: "google" | "lovable") => {
    setBusy(true); setError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) setError(result.error.message);
    } catch (e) { setError(e instanceof Error ? e.message : "Sign-in failed. Please try again."); }
    finally { setBusy(false); }
  };
  return <main className="mx-auto max-w-md space-y-5 p-4"><p className="font-bold text-primary">Keja Direct</p><h1 className="text-2xl font-bold">Sign in</h1><Button className="w-full" variant="outline" disabled={busy} onClick={() => signIn("google")}>Continue with Google</Button><Button className="lovable-auth-button w-full" disabled={busy} onClick={() => signIn("lovable")}>Continue with Lovable</Button>{error && <p role="alert" className="break-words text-destructive">{error}</p>}</main>;
}
