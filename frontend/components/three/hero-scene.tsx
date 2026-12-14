"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Line } from "@react-three/drei";
import * as THREE from "three";

const ACCENT = "#7dd3fc";
const WARM = "#fb923c";

function Core() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.18;
    ref.current.rotation.x += dt * 0.05;
  });
  return (
    <group ref={ref}>
      <mesh>
        <icosahedronGeometry args={[1.25, 1]} />
        <meshStandardMaterial color="#0b1220" metalness={0.9} roughness={0.25} flatShading />
      </mesh>
      <mesh scale={1.012}>
        <icosahedronGeometry args={[1.25, 1]} />
        <meshBasicMaterial color={ACCENT} wireframe transparent opacity={0.55} />
      </mesh>
      <mesh scale={0.55}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={WARM} wireframe />
      </mesh>
    </group>
  );
}

function Ring({ radius, tilt, speed, color }: { radius: number; tilt: [number, number, number]; speed: number; color: string }) {
  const ref = useRef<THREE.Group>(null);
  const pts = useMemo(() => {
    const a: [number, number, number][] = [];
    for (let i = 0; i <= 128; i++) {
      const t = (i / 128) * Math.PI * 2;
      a.push([Math.cos(t) * radius, 0, Math.sin(t) * radius]);
    }
    return a;
  }, [radius]);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * speed;
  });
  return (
    <group rotation={tilt}>
      <group ref={ref}>
        <Line points={pts} color={color} lineWidth={1} transparent opacity={0.45} />
        <mesh position={[radius, 0, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color={color} />
        </mesh>
      </group>
    </group>
  );
}

// A stream of "transactions" drifting inward toward the core.
function Stream({ count = 700 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, seeds } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 3 + Math.random() * 4;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      s[i * 3] = r;
      s[i * 3 + 1] = th;
      s[i * 3 + 2] = ph;
    }
    return { positions: p, seeds: s };
  }, [count]);
  useFrame((_, dt) => {
    const geo = ref.current?.geometry;
    if (!geo) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let r = seeds[i * 3] - dt * 0.35;
      if (r < 1.5) r = 7;
      seeds[i * 3] = r;
      const th = seeds[i * 3 + 1] + dt * (0.15 / r);
      seeds[i * 3 + 1] = th;
      const ph = seeds[i * 3 + 2];
      pos.setXYZ(i, r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color={ACCENT} size={0.035} sizeAttenuation transparent opacity={0.8} depthWrite={false} />
    </points>
  );
}

function Rig({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, state.pointer.x * 0.35, 0.05);
    ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, -state.pointer.y * 0.2, 0.05);
  });
  return <group ref={ref}>{children}</group>;
}

export default function HeroScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 6.5], fov: 45 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <ambientLight intensity={0.4} />
      <directionalLight position={[4, 3, 5]} intensity={2} color={ACCENT} />
      <pointLight position={[-4, -2, -3]} intensity={25} color={WARM} />
      <Rig>
        <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.6}>
          <Core />
        </Float>
        <Ring radius={2.1} tilt={[0.4, 0, 0.2]} speed={0.5} color={ACCENT} />
        <Ring radius={2.7} tilt={[1.1, 0.3, 0]} speed={-0.35} color={WARM} />
        <Ring radius={3.3} tilt={[-0.6, 0, 0.7]} speed={0.22} color="#a5b4fc" />
        <Stream />
      </Rig>
    </Canvas>
  );
}
