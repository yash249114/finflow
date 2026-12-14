"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AuthShell, Divider, ErrorBox, Field, GoogleButton } from "@/components/auth/auth-shell";
import { useAuth } from "@/lib/auth-context";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { refetch } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") === "auth-callback-failed" ? "Google sign-in failed. Please try again." : null
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Sign-in failed. Please try again.");
        return;
      }
      await refetch();
      const from = params.get("from");
      router.replace(from && from.startsWith("/") && !from.startsWith("//") ? from : "/dashboard");
    } catch {
      setError("Unable to reach the server. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Use your username or email.">
      <form onSubmit={submit} className="space-y-5">
        <Field
          label="Username or email"
          id="identifier"
          value={identifier}
          onChange={setIdentifier}
          autoComplete="username"
          placeholder="alex or alex@company.com"
        />
        <Field label="Password" id="password" password value={password} onChange={setPassword} autoComplete="current-password" placeholder="••••••••" />
        <ErrorBox error={error} />
        <Button type="submit" size="lg" disabled={loading} className="w-full">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <Divider />
      <GoogleButton disabled={loading} onError={setError} label="Continue with Google" />
      <p className="text-center text-xs text-gray-400">
        No account?{" "}
        <Link href="/register" className="font-semibold text-sky-300 hover:text-sky-200">
          Sign up
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#05070a]" />}>
      <LoginForm />
    </Suspense>
  );
}
