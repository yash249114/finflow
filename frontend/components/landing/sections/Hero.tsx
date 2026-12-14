"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Scene } from "@/components/three/scene";

const telemetry = [
  ["CASH RUNWAY", "T+ 11.4 MO"],
  ["TXNS CLASSIFIED", "97.4%"],
  ["FORECAST HORIZON", "90 DAYS"],
];

export function Hero() {
  return (
    <section className="relative min-h-[100dvh] flex items-center overflow-hidden pt-24">
      <div className="grid-floor absolute inset-x-0 bottom-0 h-[70%] opacity-70" aria-hidden />
      <Scene className="absolute inset-0 lg:left-[28%] z-0" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05070a] via-[#05070a]/70 to-transparent z-[1]" />

      <div className="max-w-7xl mx-auto px-6 py-20 relative z-10 w-full">
        <div className="max-w-3xl">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="telemetry mb-8 flex items-center gap-3"
          >
            <span className="h-px w-10 bg-sky-300/70" />
            Financial mission control
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-5xl md:text-7xl lg:text-[5.5rem] font-semibold uppercase tracking-[-0.02em] leading-[0.95] mb-6"
          >
            Know your runway{" "}
            <span className="text-sky-300">before you need it</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-lg md:text-xl text-slate-400 max-w-[540px] leading-relaxed mb-10"
          >
            Upload a messy bank CSV. FinFlow classifies every transaction, forecasts
            cash 90 days out, and tells you exactly how many months of runway you
            have under each scenario.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-start gap-5"
          >
            <Link href="/register">
              <Button size="lg" className="group">
                Launch
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="secondary" size="lg">
                View console
              </Button>
            </Link>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="mt-14 grid grid-cols-3 gap-4 max-w-xl"
          >
            {telemetry.map(([k, v]) => (
              <div key={k} className="hud px-4 py-3">
                <dt className="telemetry !text-[0.58rem] !text-slate-500">{k}</dt>
                <dd className="mt-1 font-mono text-sm text-slate-100">{v}</dd>
              </div>
            ))}
          </motion.dl>
        </div>
      </div>
    </section>
  );
}
