"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { ADMIN_BACKEND_MODE, DEMO_ADMIN_ACCOUNTS, signInDemoAdmin, useAdminSession } from "@/lib/admin/session";
import { adminSignInWithPassword } from "@/lib/admin/backend-client";
import { ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/admin/roles";

function LoginCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy/[0.03] px-4 py-12">
      <div className="w-full max-w-xl rounded-2xl border border-navy/10 bg-white p-8" style={{ boxShadow: "var(--tc-shadow-card)" }}>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-white">
            <ShieldCheck size={20} />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold text-navy">TripConsole Admin</h1>
            <p className="font-body text-sm text-text-grey">Sign in to the admin panel</p>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

function BackendLoginForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await adminSignInWithPassword(email, password);
      onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
      setBusy(false);
    }
  };

  const field = "mt-1 w-full rounded-xl border border-navy/15 px-3 py-2.5 font-body text-sm normal-case tracking-normal text-navy outline-none focus:border-orange";
  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
      <label className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
        Email
        <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </label>
      <label className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">
        Password
        <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
      </label>
      {error && <p className="font-body text-sm text-red-700">{error}</p>}
      <Button type="submit" variant="accent" className="w-full disabled:opacity-50" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </Button>
      <p className="font-body text-xs text-text-grey">Only accounts with the backend ADMIN role can sign in here.</p>
    </form>
  );
}

export default function AdminLoginPage() {
  const router = useRouter();
  const { session, loaded } = useAdminSession();
  const [selected, setSelected] = useState(DEMO_ADMIN_ACCOUNTS[0].id);

  useEffect(() => {
    if (loaded && session) router.replace("/admin/dashboard");
  }, [loaded, session, router]);

  if (ADMIN_BACKEND_MODE) {
    return (
      <LoginCard>
        <BackendLoginForm onSignedIn={() => router.replace("/admin/dashboard")} />
      </LoginCard>
    );
  }

  const handleSignIn = () => {
    if (signInDemoAdmin(selected)) router.replace("/admin/dashboard");
  };

  return (
    <LoginCard>
      <div className="mt-6 rounded-xl border border-orange/30 bg-orange/5 p-4">
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-orange">Demo mode</p>
        <p className="mt-1 font-body text-sm text-navy">
          Pick a demo admin account to see what each role can access. Turn demo mode off to sign in with a backend admin account.
        </p>
      </div>

      <fieldset className="mt-6 flex flex-col gap-2">
        <legend className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Demo admin account</legend>
        {DEMO_ADMIN_ACCOUNTS.map((account) => (
          <label
            key={account.id}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
              selected === account.id ? "border-orange bg-orange/5" : "border-navy/10 hover:bg-navy/[0.02]"
            )}
          >
            <input
              type="radio"
              name="admin-account"
              value={account.id}
              checked={selected === account.id}
              onChange={() => setSelected(account.id)}
              className="mt-1 accent-orange"
            />
            <span>
              <span className="block font-body text-sm font-semibold text-navy">{account.roles.map((r) => ROLE_LABEL[r]).join(" + ")}</span>
              <span className="block font-body text-xs text-text-grey">{account.roles.map((r) => ROLE_DESCRIPTION[r]).join(" ")}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <Button variant="accent" className="mt-6 w-full" onClick={handleSignIn}>
        Sign in
      </Button>
    </LoginCard>
  );
}
