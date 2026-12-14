"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

interface TiltProps extends React.HTMLAttributes<HTMLDivElement> {
  max?: number;
  lift?: number;
}

/** Pointer-driven 3D tilt with specular glare. Children may use `translate-z-*` style depth. */
export const Tilt = React.forwardRef<HTMLDivElement, TiltProps>(function Tilt(
  { className, children, max = 8, lift = 14, style, ...rest },
  fwd
) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 220, damping: 22 });
  const ry = useSpring(0, { stiffness: 220, damping: 22 });
  const z = useSpring(0, { stiffness: 220, damping: 22 });
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${gx}% ${gy}%, rgba(125,211,252,0.16), transparent 55%)`;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 2 * max);
    rx.set(-(py - 0.5) * 2 * max);
    z.set(lift);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
    z.set(0);
  };

  return (
    <div style={{ perspective: 1000 }} className="[transform-style:preserve-3d]">
      <motion.div
        ref={fwd}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ rotateX: rx, rotateY: ry, z, transformStyle: "preserve-3d", ...style } as never}
        className={cn("relative will-change-transform", className)}
        {...(rest as object)}
      >
        {!reduce && (
          <motion.div
            aria-hidden
            style={{ background: glare }}
            className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100 [div:hover>&]:opacity-100"
          />
        )}
        {children}
      </motion.div>
    </div>
  );
});
