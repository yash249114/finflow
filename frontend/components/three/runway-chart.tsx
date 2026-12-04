"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function Bars({ path }: { path: number[] }) {
  const group = useRef<THREE.Group>(null);
  const max = Math.max(1, ...path.map((v) => Math.abs(v)));
  useFrame((s) => {
    if (!group.current) return;
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, -0.5 + s.pointer.x * 0.5, 0.06);
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, 0.35 - s.pointer.y * 0.2, 0.06);
  });
  return (
    <group ref={group}>
      {path.map((v, i) => {
        const h = Math.max(0.04, (Math.abs(v) / max) * 3);
        const neg = v < 0;
        return (
          <mesh key={i} position={[(i - path.length / 2) * 0.46, neg ? -h / 2 : h / 2, 0]}>
            <boxGeometry args={[0.32, h, 0.32]} />
            <meshStandardMaterial
              color={neg ? "#ef4444" : "#7dd3fc"}
              emissive={neg ? "#7f1d1d" : "#0c4a6e"}
              metalness={0.6}
              roughness={0.3}
            />
          </mesh>
        );
      })}
      <gridHelper args={[7, 14, "#1e293b", "#0f172a"]} position={[0, -0.01, 0]} />
    </group>
  );
}

export default function RunwayChart({ path }: { path: number[] }) {
  return (
    <Canvas camera={{ position: [0, 2.2, 7], fov: 40 }} dpr={[1, 1.5]} aria-label="3D cash projection" role="img">
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} />
      <Bars path={path} />
    </Canvas>
  );
}
