"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { ApiError, authApi } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authApi.login(email.trim(), password);
      router.replace("/admin");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to sign in. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4">
      <div className="w-full max-w-md border border-sand bg-surface p-8 shadow-subtle">
        <div className="text-center">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center border border-sand bg-ivory text-burgundy">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-medium text-espresso">
            SalonFlow Admin
          </h1>
          <p className="mt-1 text-sm text-warmgrey">
            Sign in to manage appointments, services, and salon settings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium uppercase tracking-wider text-espresso">
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@salonflow.com"
              className="mt-1.5 w-full border border-sand bg-surface px-3.5 py-2.5 text-sm text-espresso"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium uppercase tracking-wider text-espresso">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full border border-sand bg-surface px-3.5 py-2.5 text-sm text-espresso"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 bg-burgundy px-4 py-3 text-xs font-medium uppercase tracking-[0.18em] text-surface transition-colors hover:bg-burgundy-hover disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-warmgrey hover:text-espresso">
            ← Back to SalonFlow Website
          </Link>
        </div>
      </div>
    </div>
  );
}
