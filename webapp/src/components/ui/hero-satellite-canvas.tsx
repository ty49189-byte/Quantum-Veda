"use client";

import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Preload, Center, useGLTF, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function RotatingSatellite({ isDesktop }: { isDesktop: boolean }) {
  const outerRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const { scene } = useGLTF("/models/satellite.glb");

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    if (outerRef.current) {
      outerRef.current.position.x = Math.sin(t * 0.25) * (isDesktop ? 0.2 : 0.12);
      outerRef.current.position.y = Math.sin(t * 0.45) * (isDesktop ? 0.12 : 0.08);
      outerRef.current.rotation.x = Math.sin(t * 0.5) * 0.02;
      outerRef.current.rotation.y = Math.cos(t * 0.4) * 0.02;
    }

    if (innerRef.current) {
      innerRef.current.rotation.y += delta * 0.15;
    }
  });

  return (
    <group ref={outerRef} scale={isDesktop ? 0.425 : 0.375}>
      <group rotation={[0.4, 0, -0.8]}>
        <group ref={innerRef}>
          <Center>
            <primitive object={scene} />
          </Center>
        </group>
      </group>
    </group>
  );
}

export default function HeroSatelliteCanvas({
  isDesktop,
  interactionElement,
}: {
  isDesktop: boolean;
  interactionElement?: HTMLElement | null;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0, 8.5], fov: 40 }}
      className="pointer-events-none w-full h-full"
    >
      <ambientLight intensity={1.2} />
      <directionalLight position={[10, 10, 5]} intensity={2.2} />
      <directionalLight position={[-10, -5, -5]} intensity={0.5} />
      <Suspense fallback={null}>
        <RotatingSatellite isDesktop={isDesktop} />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={2} position={[0, 5, 5]} scale={[10, 5, 1]} />
          <Lightformer form="rect" intensity={1.5} position={[-6, 2, -4]} scale={[8, 4, 1]} color="#a5b4fc" />
          <Lightformer form="ring" intensity={1} position={[6, -3, 2]} scale={5} color="#fde68a" />
        </Environment>
        {interactionElement ? (
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            makeDefault
            domElement={interactionElement}
          />
        ) : (
          <OrbitControls enableZoom={false} enablePan={false} makeDefault />
        )}
        <Preload all />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload("/models/satellite.glb");