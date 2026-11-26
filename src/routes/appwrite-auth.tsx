import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAppwriteAccount } from "@/components/appwrite-account-context";
import type { AppwriteUserRole } from "@/lib/mpesa-payment";

export const Route = createFileRoute("/appwrite-auth")({
  head: () => ({
    meta: [
      { title: "Payment account sign-in — Keja Direct" },
      {
        name: "description",
        content:
          "Create a permanent tenant or host account to pay for contact unlocks and Featured Reels on Keja Direct.",
      },
      { property: "og:title", content: "Payment account sign-in — Keja Direct" },
      {
        property: "og:description",
        content: "Sign up with email and password for Keja Direct M-Pesa services.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppwriteAuth,
});

function AppwriteAuth() {
  const { userId, profile, ready, signIn, signUp, createProfile, signOut } = useAppwriteAccount();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AppwriteUserRole>("tenant");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const continueAfterSignIn = useCallback(() => {
    const returnTo = sessionStorage.getItem("keja-direct:payment-return");
    if (returnTo === "/manage") return navigate({ to: "/manage" });
    return navigate({ to: "/listings" });
  }, [navigate]);

  useEffect(() => {
    if (ready && userId && profile && sessionStorage.getItem("keja-direct:pending-payment"))
      continueAfterSignIn();
  }, [continueAfterSignIn, ready, userId, profile]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Account access failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const finishProfile = () =>
    run(async () => {
      await createProfile(role);
      continueAfterSignIn();
    });

  return (
    <main className="mx-auto max-w-md space-y-5 p-4 pb-12">
      <header className="space-y-1">
        <p className="text-sm font-bold text-primary">Keja Direct</p>
        <h1 className="text-2xl font-bold">Payment account</h1>
        <p className="text-sm text-muted-foreground">
          Use a permanent email and password account for M-Pesa contact unlocks and Featured Reels.
        </p>
      </header>

      {!ready ? (
        <p className="text-sm text-muted-foreground" role="status">
          Checking your payment account…
        </p>
      ) : userId && profile ? (
        <section className="space-y-3 rounded-lg border bg-card p-4">
          <p className="font-medium">
            You’re signed in as a {profile.Role === "host" ? "host" : "tenant"}.
          </p>
          <Button className="w-full" onClick={continueAfterSignIn}>
            Continue
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              sessionStorage.removeItem("keja-direct:pending-payment");
              sessionStorage.removeItem("keja-direct:payment-return");
              void run(signOut);
            }}
          >
            Sign out of payment account
          </Button>
        </section>
      ) : userId ? (
        <section className="space-y-3 rounded-lg border bg-card p-4">
          <h2 className="font-semibold">Finish your profile</h2>
          <p className="text-sm text-muted-foreground">
            Choose your account type. Both paid services start locked.
          </p>
          <label className="block text-sm font-medium">
            Account type
            <select
              className="field"
              value={role}
              onChange={(event) => setRole(event.target.value as AppwriteUserRole)}
            >
              <option value="tenant">Tenant</option>
              <option value="host">Host</option>
            </select>
          </label>
          <Button className="w-full" disabled={busy} onClick={finishProfile}>
            {busy ? "Saving profile…" : "Finish profile"}
          </Button>
          <Button
            variant="outline"
            className="w-full"
            disabled={busy}
            onClick={() => void run(signOut)}
          >
            Use another account
          </Button>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Account action">
            <Button
              variant={mode === "sign-in" ? "default" : "outline"}
              onClick={() => {
                setMode("sign-in");
                setError("");
              }}
            >
              Sign in
            </Button>
            <Button
              variant={mode === "sign-up" ? "default" : "outline"}
              onClick={() => {
                setMode("sign-up");
                setError("");
              }}
            >
              Create account
            </Button>
          </div>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                const result =
                  mode === "sign-up"
                    ? await signUp(email, password, role)
                    : await signIn(email, password);
                if (result) continueAfterSignIn();
              });
            }}
          >
            <label className="block text-sm font-medium">
              Email
              <input
                className="field"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                className="field"
                type="password"
                autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {mode === "sign-up" && (
              <label className="block text-sm font-medium">
                I am a
                <select
                  className="field"
                  value={role}
                  onChange={(event) => setRole(event.target.value as AppwriteUserRole)}
                >
                  <option value="tenant">Tenant looking for a place</option>
                  <option value="host">Host listing a property</option>
                </select>
              </label>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy
                ? "Please wait…"
                : mode === "sign-up"
                  ? "Create payment account"
                  : "Sign in to payment account"}
            </Button>
          </form>
        </>
      )}

      {error && (
        <p
          role="alert"
          className="break-words rounded-md bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <Button asChild variant="link" className="px-0">
        <Link to="/listings">Back to listings</Link>
      </Button>
    </main>
  );
}
