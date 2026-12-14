"use client";

import { Tilt } from "@/components/ui/tilt";

interface GlowCardProps {
  children: React.ReactNode;
  className?: string;
}

export function GlowCard({ children, className = "" }: GlowCardProps) {
  return (
    <Tilt className={`hud overflow-hidden ${className}`}>
      <div className="relative [transform:translateZ(24px)]">{children}</div>
    </Tilt>
  );
}
