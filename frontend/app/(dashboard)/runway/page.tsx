"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Tilt } from "@/components/ui/tilt";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { getAuthHeaders } from "@/lib/supabase";

const RunwayChart = dynamic(() => import("@/components/three/runway-chart"), { ssr: false });

interface Scenario {
  name: string;
  runway_months: number | null;
  zero_date: string | null;
  path: number[];
}
interface Report {
  current_cash: number;
  monthly_income: number;
  monthly_burn: number;
  net_burn: number;
  months_used: number;
  status: "healthy" | "warning" | "critical" | "sustainable" | "no_data";
  scenarios: Scenario[];
}

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const tone: Record<Report["status"], string> = {
  healthy: "text-emerald-400",
  sustainable: "text-emerald-400",
  warning: "text-amber-400",
  critical: "text-red-400",
  no_data: "text-slate-400",
};

export default function RunwayPage() {
  const { user } = useAuth();
  const [cash, setCash] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [active, setActive] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

  const load = useCallback(
    async (value: string) => {
      setErr(null);
      try {
        const res = await fetch(`${API_URL}/api/v1/transactions/runway?current_cash=${encodeURIComponent(value || "0")}`, {
          headers: await getAuthHeaders(),
          credentials: "include",
        });
        if (!res.ok) throw new Error("Could not compute runway");
        setReport(await res.json());
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Request failed");
      }
    },
    [API_URL]
  );

  useEffect(() => {
    if (user) load("0");
  }, [user, load]);

  const sc = report?.scenarios[active];

  return (
    <div className="space-y-6">
      <div>
        <p className="telemetry">Runway radar</p>
        <h1 className="mt-2 text-3xl font-semibold uppercase tracking-tight">Cash runway &amp; scenarios</h1>
        <p className="mt-2 max-w-xl text-sm text-slate-400">
          Enter your real bank balance. Burn and income come from your last three months of uploaded transactions.
        </p>
      </div>

      <form
        className="flex max-w-md items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          load(cash);
        }}
      >
        <label className="flex-1 text-xs text-slate-400">
          Current cash balance (USD)
          <input
            type="number"
            min="0"
            inputMode="decimal"
            value={cash}
            onChange={(e) => setCash(e.target.value)}
            placeholder="e.g. 120000"
            className="mt-1 w-full rounded-sm border border-white/10 bg-black/40 px-3 py-2 font-mono text-sm text-white outline-none focus:border-sky-300/60"
          />
        </label>
        <Button type="submit">Compute</Button>
      </form>

      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}

      {report && report.status === "no_data" && (
        <p className="text-sm text-slate-400">Upload a CSV on the Transactions page to compute burn and runway.</p>
      )}

      {report && report.status !== "no_data" && sc && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              ["Monthly income", money(report.monthly_income)],
              ["Monthly burn", money(report.monthly_burn)],
              ["Net burn", money(report.net_burn)],
              ["Runway", sc.runway_months === null ? "Sustainable" : `${sc.runway_months} mo`],
            ].map(([k, v]) => (
              <Tilt key={k} className="hud p-4">
                <p className="telemetry !text-[0.6rem]">{k}</p>
                <p className={`mt-2 font-mono text-2xl ${k === "Runway" ? tone[report.status] : "text-white"}`}>{v}</p>
              </Tilt>
            ))}
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Scenarios">
            {report.scenarios.map((s, i) => (
              <Button
                key={s.name}
                role="tab"
                aria-selected={i === active}
                variant={i === active ? "default" : "secondary"}
                size="sm"
                onClick={() => setActive(i)}
              >
                {s.name}
              </Button>
            ))}
          </div>

          <div className="hud h-[340px] w-full">
            <RunwayChart path={sc.path} />
          </div>
          <p className="telemetry">
            {sc.zero_date ? `Projected zero-cash date: ${sc.zero_date}` : "Cash does not reach zero in this scenario"} · 12-month projection
          </p>
        </>
      )}
    </div>
  );
}
