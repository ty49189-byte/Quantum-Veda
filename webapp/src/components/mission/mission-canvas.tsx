"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, PerspectiveCamera } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

function LanderModel() {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => { if (ref.current) ref.current.rotation.y += 0.002; });
  return (
    <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.3}>
      <group ref={ref}>
        <mesh><boxGeometry args={[1.2, 0.6, 1.2]} /><meshStandardMaterial color="#e5e5e5" metalness={0.8} roughness={0.2} /></mesh>
        <mesh position={[0, -0.5, 0]}><cylinderGeometry args={[0.8, 0.2, 0.4, 4]} /><meshStandardMaterial color="#FF3B1F" /></mesh>
        <mesh position={[0, 0.5, 0]}><sphereGeometry args={[0.3, 16, 16]} /><meshStandardMaterial color="#ff6b35" emissive="#ff6b35" emissiveIntensity={0.3} /></mesh>
      </group>
    </Float>
  );
}

export function MissionCanvas() {
  return (
    <Canvas className="absolute inset-0" gl={{ antialias: true, alpha: true }} dpr={[1, 1.5]}>
      <PerspectiveCamera makeDefault position={[3, 2, 4]} fov={45} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 5, 5]} intensity={1.2} />
      <pointLight position={[-3, -3, -3]} intensity={0.8} color="#ff6b35" />
      <LanderModel />
      <gridHelper args={[10, 10, "#ffffff", "#1a1a1a"]} position={[0, -1.2, 0]} />
    </Canvas>
  );
}
