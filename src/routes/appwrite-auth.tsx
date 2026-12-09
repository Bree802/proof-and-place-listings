import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAppwriteAccount } from "@/components/appwrite-account-context";
import { appwriteAccount } from "@/integrations/appwrite/client";
import type { AppwriteUserRole } from "@/lib/mpesa-payment";

export const Route = createFileRoute("/appwrite-auth")({
  head: () => ({
    meta: [
      { title: "Account sign-in — Keja Direct" },
      {
        name: "description",
        content:
          "Create a permanent tenant or host account to manage listings and paid services on Keja Direct.",
      },
      { property: "og:title", content: "Account sign-in — Keja Direct" },
      {
        property: "og:description",
        content: "Sign up with email and password for Keja Direct.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppwriteAuth,
});

function readRecoveryParams() {
  if (typeof window === "undefined") return { userId: "", secret: "" };
  const searchParams = new URLSearchParams(window.location.search);
  let userId = searchParams.get("userId") ?? "";
  let secret = searchParams.get("secret") ?? "";

  if ((!userId || !secret) && window.location.hash.includes("?")) {
    const hashQuery = window.location.hash.slice(window.location.hash.indexOf("?"));
    const hashParams = new URLSearchParams(hashQuery);
    userId = userId || hashParams.get("userId") || "";
    secret = secret || hashParams.get("secret") || "";
  }
  return { userId, secret };
}

function AppwriteAuth() {
  const { userId, profile, ready, signIn, signUp, createProfile, signOut } = useAppwriteAccount();
  const navigate = useNavigate();
  const [recovery, setRecovery] = useState(() => readRecoveryParams());
  const isRecovery = Boolean(recovery.userId && recovery.secret);

  const [mode, setMode] = useState<"sign-in" | "sign-up" | "forgot">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<AppwriteUserRole>("tenant");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const continueAfterSignIn = useCallback(() => {
    const returnTo = sessionStorage.getItem("keja-direct:payment-return");
    if (returnTo === "/manage") return navigate({ to: "/manage" });
    return navigate({ to: "/listings" });
  }, [navigate]);

  useEffect(() => {
    if (!isRecovery && ready && userId && profile && sessionStorage.getItem("keja-direct:pending-payment"))
      continueAfterSignIn();
  }, [continueAfterSignIn, isRecovery, ready, userId, profile]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    setNotice("");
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

  const handleSendRecovery = () =>
    run(async () => {
      const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
      const redirectUrl = `${window.location.origin}${basePath}/appwrite-auth`;
      await appwriteAccount.createRecovery(email.trim(), redirectUrl);
      setNotice("Password reset link sent. Check your email inbox (and Spam folder).");
    });

  const handleCompleteRecovery = () =>
    run(async () => {
      if (password !== confirmPassword) {
        throw new Error("Passwords do not match. Please enter the same password twice.");
      }
      await appwriteAccount.updateRecovery(recovery.userId, recovery.secret, password);
      window.history.replaceState({}, "", window.location.pathname);
      setRecovery({ userId: "", secret: "" });
      setPassword("");
      setConfirmPassword("");
      setMode("sign-in");
      setNotice("Password updated! Sign in below with your new password.");
    });

  return (
    <main className="mx-auto max-w-md space-y-5 p-4 pb-12">
      <header className="space-y-1">
        <p className="text-sm font-bold text-primary">Keja Direct</p>
        <h1 className="text-2xl font-bold">
          {isRecovery ? "Set a new password" : "Keja Direct account"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isRecovery
            ? "Choose a new password (at least 8 characters) for your account."
            : "Use one permanent email and password account to manage listings and paid services."}
        </p>
      </header>

      {isRecovery ? (
        <form
          className="space-y-4 rounded-lg border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleCompleteRecovery();
          }}
        >
          <label className="block text-sm font-medium">
            New password
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Confirm new password
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </label>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Updating password…" : "Save new password"}
          </Button>
        </form>
      ) : !ready ? (
        <p className="text-sm text-muted-foreground" role="status">
          Checking your account…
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
      ) : mode === "forgot" ? (
        <form
          className="space-y-4 rounded-lg border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSendRecovery();
          }}
        >
          <h2 className="font-semibold">Reset your password</h2>
          <p className="text-sm text-muted-foreground">
            Enter your account email and we will send you a password reset link.
          </p>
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
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Sending link…" : "Send reset link"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={busy}
            onClick={() => {
              setMode("sign-in");
              setError("");
              setNotice("");
            }}
          >
            Back to sign in
          </Button>
        </form>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Account action">
            <Button
              variant={mode === "sign-in" ? "default" : "outline"}
              onClick={() => {
                setMode("sign-in");
                setError("");
                setNotice("");
              }}
            >
              Sign in
            </Button>
            <Button
              variant={mode === "sign-up" ? "default" : "outline"}
              onClick={() => {
                setMode("sign-up");
                setError("");
                setNotice("");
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
            {mode === "sign-in" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  className="text-sm font-medium text-primary underline"
                  onClick={() => {
                    setMode("forgot");
                    setError("");
                    setNotice("");
                  }}
                >
                  Forgot password?
                </button>
              </div>
            )}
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

      {notice && (
        <p
          role="status"
          className="break-words rounded-md bg-primary/10 p-3 text-sm text-primary"
        >
          {notice}
        </p>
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
