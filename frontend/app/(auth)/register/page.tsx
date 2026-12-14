"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AuthShell, Divider, ErrorBox, Field, GoogleButton } from "@/components/auth/auth-shell";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";

export default function RegisterPage() {
  const router = useRouter();
  const { refetch } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirmPassword) return setError("Passwords do not match.");

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 501 && data.fallback) {
        const { data: su, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username, username_lc: username.toLowerCase(), full_name: username } },
        });
        if (err) return setError(err.message);
        if (!su.session) return setNotice("Account created. Check your email to confirm, then sign in.");
      } else if (!res.ok) {
        return setError(data.error || "Could not create the account.");
      } else if (!data.signedIn) {
        router.replace("/login");
        return;
      }

      await refetch();
      router.replace("/dashboard");
    } catch {
      setError("Unable to reach the server. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create account" subtitle="Username, email and password. That's it.">
      <form onSubmit={submit} className="space-y-5">
        <Field label="Username" id="username" value={username} onChange={setUsername} autoComplete="username" placeholder="alex" />
        <Field label="Email" id="email" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="alex@company.com" />
        <Field label="Password" id="password" password value={password} onChange={setPassword} autoComplete="new-password" placeholder="At least 8 characters" />
        <Field label="Retype password" id="confirmPassword" password value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" placeholder="Repeat password" />
        <ErrorBox error={error} />
        {notice && <p role="status" className="text-xs text-emerald-400">{notice}</p>}
        <Button type="submit" size="lg" disabled={loading} className="w-full">
          {loading ? "Creating…" : "Sign up"}
        </Button>
      </form>
      <Divider />
      <GoogleButton disabled={loading} onError={setError} label="Sign up with Google" />
      <p className="text-center text-xs text-gray-400">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-sky-300 hover:text-sky-200">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
