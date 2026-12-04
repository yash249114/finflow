"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Lazy WebGL scene; renders nothing on SSR, reduced-motion or no WebGL. */
export function Scene({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setOn(!reduce && webglOk());
  }, []);
  if (!on) return <div className={`scene-fallback ${className}`} aria-hidden />;
  return (
    <div className={className} aria-hidden>
      <HeroScene />
    </div>
  );
}
