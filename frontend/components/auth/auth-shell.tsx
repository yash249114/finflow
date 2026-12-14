"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import Logo from "@/components/ui/logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import BackButton from "@/components/ui/back-button";
import { supabase } from "@/lib/supabase";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#05070a] flex text-gray-100 font-sans">
      <div className="hidden lg:flex lg:w-1/2 border-r border-white/5 p-12 flex-col justify-between relative overflow-hidden">
        <div className="grid-floor absolute inset-x-0 bottom-0 h-3/4 opacity-60" aria-hidden />
        <Link href="/" className="flex items-center space-x-2 w-fit relative z-10">
          <Logo size={32} glow />
          <span className="text-xl font-extrabold tracking-tight text-white">FinFlow</span>
        </Link>
        <div className="relative z-10 max-w-md">
          <p className="telemetry mb-4">Financial mission control</p>
          <h1 className="text-3xl font-semibold uppercase tracking-tight leading-tight text-white">
            Know your runway before you need it
          </h1>
        </div>
        <p className="text-xs text-gray-500 relative z-10">© 2026 FinFlow</p>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 py-12 lg:px-8 relative">
        <div className="absolute top-6 left-6 z-20">
          <BackButton href="/" label="Back to Home" />
        </div>
        <div className="sm:mx-auto sm:w-full sm:max-w-md z-10">
          <h2 className="text-2xl font-semibold uppercase tracking-tight text-white">{title}</h2>
          <p className="mt-2 text-sm text-gray-400">{subtitle}</p>
          <div className="hud mt-8 p-6 space-y-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Field({
  label,
  id,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  password,
}: {
  label: string;
  id: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  password?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="telemetry block mb-2 !text-[0.62rem] !text-slate-400">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          name={id}
          type={password ? (show ? "text" : "password") : type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          className="h-10 w-full rounded-sm border-white/10 bg-black/40 text-sm pr-10 focus-visible:border-sky-300/60"
        />
        {password && (
          <button
            type="button"
            aria-label={show ? "Hide password" : "Show password"}
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

export function ErrorBox({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <div role="alert" className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-sm p-3 flex items-start gap-2 text-xs">
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
      <span>{error}</span>
    </div>
  );
}

export function Divider() {
  return (
    <div className="relative flex items-center">
      <div className="flex-grow border-t border-white/10" />
      <span className="mx-4 text-[10px] uppercase font-bold text-gray-600">or</span>
      <div className="flex-grow border-t border-white/10" />
    </div>
  );
}

export function GoogleButton({ disabled, onError, label }: { disabled?: boolean; onError: (m: string) => void; label: string }) {
  const go = async () => {
    const origin = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin.replace(/\/+$/, "")}/auth/callback` },
    });
    if (error) {
      onError(
        /provider is not enabled/i.test(error.message)
          ? "Google sign-in is not enabled for this project yet."
          : error.message
      );
    }
  };
  return (
    <Button type="button" variant="secondary" disabled={disabled} onClick={go} className="w-full h-10 gap-2">
      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
      </svg>
      {label}
    </Button>
  );
}
