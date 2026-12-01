"use client";

import { useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import { Fireflies, Island, Pine, PondDiorama, Rig } from "./pond-scene";
import { Backpack, Lure, PriceTag, Tent } from "./models";

type Anim = { animate: boolean };

/** Crossfades between slide scenes by scaling the inactive ones away. */
function SlideGroup({ active, animate, children }: { active: boolean; animate: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const el = g.current;
    if (!el) return;
    const target = active ? 1 : 0.001;
    const k = animate ? 1 - Math.exp(-dt * 4) : 1;
    const s = el.scale.x + (target - el.scale.x) * k;
    el.scale.setScalar(s);
    el.visible = s > 0.01;
    el.rotation.y += (active ? 0 : -0.8 - el.rotation.y) * k * 0.5;
  });
  return (
    <group ref={g} scale={active ? 1 : 0.001}>
      {children}
    </group>
  );
}

function TentNight({ animate }: Anim) {
  const fire = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (!animate || !fire.current) return;
    const t = clock.elapsedTime;
    fire.current.intensity = 3 + Math.sin(t * 11) * 0.5 + Math.sin(t * 27) * 0.3;
  });
  return (
    <Rig animate={animate}>
      <Island />
      <group position={[-0.3, 0, -0.2]} scale={1.15}>
        <group position={[0, 0.5, 0]}>
          <Tent color="#6fd3c8" />
        </group>
      </group>
      {/* campfire */}
      <group position={[1.3, 0.02, 0.9]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0.35]} position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.03, 0.04, 0.36, 6]} />
            <meshStandardMaterial color="#4a3426" flatShading />
          </mesh>
        ))}
        <mesh position={[0, 0.2, 0]}>
          <coneGeometry args={[0.12, 0.32, 7]} />
          <meshStandardMaterial color="#ffb86b" emissive="#ff8a3d" emissiveIntensity={3} />
        </mesh>
        <pointLight ref={fire} position={[0, 0.35, 0]} color="#ff9a4d" intensity={3} distance={4.5} decay={1.6} />
      </group>
      <Pine position={[-1.9, 0, -1.4]} scale={1.2} />
      <Pine position={[1.7, 0, -1.7]} scale={1.3} />
      <Pine position={[-2.3, 0, 0.7]} scale={0.8} />
      <Pine position={[2.3, 0, 0.1]} scale={0.7} />
      <Fireflies animate={animate} count={30} />
    </Rig>
  );
}

function Ridge({ animate }: Anim) {
  const peaks: [number, number, number, number, string][] = [
    [-1.5, -1.5, 0.95, 1.5, "#145a5e"],
    [0.3, -1.9, 1.15, 2.0, "#0c2a30"],
    [1.8, -1.3, 0.8, 1.25, "#145a5e"],
    [-0.6, -1.0, 0.6, 0.9, "#1d4a42"],
  ];
  return (
    <Rig animate={animate}>
      <Island />
      {peaks.map(([x, z, r, h, c], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, h / 2, 0]}>
            <coneGeometry args={[r, h, 6]} />
            <meshStandardMaterial color={c} flatShading />
          </mesh>
          <mesh position={[0, h * 0.82 + 0.01, 0]} scale={1.04}>
            <coneGeometry args={[r * 0.36, h * 0.36, 6]} />
            <meshStandardMaterial color="#eef6f4" flatShading />
          </mesh>
        </group>
      ))}
      <Float speed={animate ? 1.6 : 0} rotationIntensity={0.3} floatIntensity={0.4}>
        <group position={[0.5, 0.95, 0.9]} scale={1.05}>
          <Backpack color="#ff6b4a" />
        </group>
      </Float>
    </Rig>
  );
}

function Sale({ animate }: Anim) {
  return (
    <Rig animate={animate}>
      <Float speed={animate ? 1.4 : 0} rotationIntensity={0.6} floatIntensity={0.6}>
        <group position={[-0.3, 0.7, 0]} rotation={[0, 1.05, 0]} scale={1.6}>
          <PriceTag />
        </group>
      </Float>
      <Float speed={animate ? 2 : 0} rotationIntensity={1} floatIntensity={0.8}>
        <group position={[1.2, 0.5, 1.4]} rotation={[0, 1.05, 0]} scale={1.3}>
          <Lure color="#c9a14a" />
        </group>
      </Float>
      <Fireflies animate={animate} count={40} />
    </Rig>
  );
}

export default function HeroCanvas({ slide, animate, active }: { slide: number; animate: boolean; active: boolean }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={active ? (animate ? "always" : "demand") : "never"}
      camera={{ position: [6.6, 4.1, 7.6], fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 0.3, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.25;
      }}
      aria-hidden="true"
    >
      <fog attach="fog" args={["#061619", 11, 20]} />
      <hemisphereLight args={["#bff3ec", "#0c2a30", 1.05]} />
      <ambientLight intensity={0.3} color="#9fe7df" />
      <directionalLight
        position={[-5, 4, -3]}
        intensity={2.6}
        color="#ffd9c4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[4, 3, 6]} intensity={0.9} color="#a7ece4" />
      <Stars radius={30} depth={12} count={900} factor={2.2} saturation={0} fade speed={animate ? 0.4 : 0} />

      <SlideGroup active={slide === 0} animate={animate}><PondDiorama animate={animate && slide === 0} /></SlideGroup>
      <SlideGroup active={slide === 1} animate={animate}><TentNight animate={animate && slide === 1} /></SlideGroup>
      <SlideGroup active={slide === 2} animate={animate}><Ridge animate={animate && slide === 2} /></SlideGroup>
      <SlideGroup active={slide === 3} animate={animate}><Sale animate={animate && slide === 3} /></SlideGroup>
    </Canvas>
  );
}
