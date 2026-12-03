"use client";

/**
 * "Nord" in 3D: procedural low-poly figure (no external model) in the brand palette.
 * Idle: breathing bob, waving arm, blinking, head follows the pointer. Static if !animate.
 */
import { useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";

const C = {
  skin: "#E8C4A0",
  skinShade: "#D3A47E",
  beard: "#8A5A3C",
  beardDark: "#6E452C",
  jacket: "#145A5E",
  jacketDark: "#0F4A4E",
  aqua: "#6FD3C8",
  aquaLight: "#B9ECE6",
  foam: "#EEF6F4",
  pants: "#0C2A30",
  boot: "#2B2F30",
  ink: "#061619",
  buoy: "#FF6B4A",
  buoyDark: "#d9553a",
  metal: "#94A8A6",
};

const mat = (color: string, rough = 0.75) => <meshStandardMaterial color={color} roughness={rough} metalness={0.02} />;

function Leg({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.52, 0]}>
        <capsuleGeometry args={[0.15, 0.55, 6, 16]} />
        {mat(C.pants)}
      </mesh>
      <mesh position={[0, 0.5, 0.13]} scale={[1, 0.8, 0.35]}>
        <sphereGeometry args={[0.13, 16, 12]} />
        {mat(C.jacket)}
      </mesh>
      <RoundedBox args={[0.3, 0.2, 0.46]} radius={0.08} position={[0, 0.1, 0.06]}>
        {mat(C.boot, 0.9)}
      </RoundedBox>
      <mesh position={[0, 0.005, 0.06]}>
        <boxGeometry args={[0.32, 0.03, 0.48]} />
        {mat(C.ink, 0.9)}
      </mesh>
      {[0.1, 0.16].map((z) => (
        <mesh key={z} position={[0, 0.2, z]}>
          <boxGeometry args={[0.16, 0.015, 0.02]} />
          {mat(C.buoy)}
        </mesh>
      ))}
    </group>
  );
}

function Backpack() {
  return (
    <group position={[0, 1.38, -0.42]}>
      <RoundedBox args={[0.7, 0.85, 0.36]} radius={0.12}>
        {mat(C.buoy)}
      </RoundedBox>
      <RoundedBox args={[0.5, 0.3, 0.1]} radius={0.05} position={[0, -0.15, -0.2]}>
        {mat(C.buoyDark)}
      </RoundedBox>
      {/* bedroll */}
      <mesh position={[0, 0.52, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.14, 0.14, 0.78, 20]} />
        {mat(C.aqua)}
      </mesh>
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.52, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.145, 0.018, 8, 20]} />
          {mat(C.jacketDark)}
        </mesh>
      ))}
    </group>
  );
}

function Torso() {
  return (
    <group>
      <mesh position={[0, 1.28, 0]} scale={[1, 1, 0.82]}>
        <capsuleGeometry args={[0.44, 0.52, 8, 24]} />
        {mat(C.jacket)}
      </mesh>
      {/* hem */}
      <mesh position={[0, 0.88, 0]} scale={[1, 1, 0.82]}>
        <cylinderGeometry args={[0.45, 0.45, 0.1, 24]} />
        {mat(C.jacketDark)}
      </mesh>
      {/* zip + pull */}
      <mesh position={[0, 1.28, 0.36]}>
        <boxGeometry args={[0.025, 0.86, 0.02]} />
        {mat(C.aqua)}
      </mesh>
      <mesh position={[0, 1.55, 0.375]}>
        <boxGeometry args={[0.05, 0.09, 0.02]} />
        {mat(C.foam)}
      </mesh>
      {/* chest pockets */}
      {[-0.2, 0.2].map((x) => (
        <RoundedBox key={x} args={[0.2, 0.16, 0.04]} radius={0.02} position={[x, 1.08, 0.34]} rotation={[0, x * 0.9, 0]}>
          {mat(C.jacketDark)}
        </RoundedBox>
      ))}
      {/* chest logo */}
      <mesh position={[0.2, 1.42, 0.35]} rotation={[0, 0.25, 0]}>
        <boxGeometry args={[0.13, 0.05, 0.01]} />
        {mat(C.aqua)}
      </mesh>
      {/* backpack straps */}
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[x, 1.42, 0.24]} rotation={[0.15, 0, 0]}>
          <boxGeometry args={[0.09, 0.62, 0.06]} />
          {mat(C.buoyDark)}
        </mesh>
      ))}
      <mesh position={[0, 1.3, 0.32]}>
        <boxGeometry args={[0.52, 0.04, 0.03]} />
        {mat(C.boot)}
      </mesh>
      {/* collar / neck gaiter */}
      <mesh position={[0, 1.78, 0]}>
        <cylinderGeometry args={[0.26, 0.3, 0.16, 24]} />
        {mat(C.aqua)}
      </mesh>
    </group>
  );
}

function Head({ blink }: { blink: React.RefObject<THREE.Group | null> }) {
  return (
    <group position={[0, 2.12, 0]}>
      <mesh>
        <sphereGeometry args={[0.38, 32, 24]} />
        {mat(C.skin, 0.65)}
      </mesh>
      {/* ears */}
      {[-0.37, 0.37].map((x) => (
        <mesh key={x} position={[x, -0.02, 0]} scale={[0.5, 1, 0.8]}>
          <sphereGeometry args={[0.09, 12, 10]} />
          {mat(C.skinShade)}
        </mesh>
      ))}
      {/* beard: lower shell of a sphere, pushed forward */}
      <mesh position={[0, -0.06, 0.04]} scale={[1.02, 1.15, 0.98]}>
        <sphereGeometry args={[0.38, 32, 24, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52]} />
        {mat(C.beard, 0.95)}
      </mesh>
      {/* moustache */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.08, -0.1, 0.35]} rotation={[0, 0, s * -0.35]}>
          <capsuleGeometry args={[0.04, 0.1, 4, 8]} />
          {mat(C.beardDark, 0.95)}
        </mesh>
      ))}
      {/* nose */}
      <mesh position={[0, -0.02, 0.38]}>
        <sphereGeometry args={[0.065, 16, 12]} />
        {mat(C.skinShade)}
      </mesh>
      {/* cheeks */}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, -0.04, 0.3]} scale={[1, 0.7, 0.4]}>
          <sphereGeometry args={[0.06, 12, 10]} />
          <meshStandardMaterial color={C.buoy} transparent opacity={0.35} roughness={1} />
        </mesh>
      ))}
      {/* eyes + brows */}
      <group ref={blink} position={[0, 0.03, 0]}>
        {[-0.13, 0.13].map((x) => (
          <group key={x} position={[x, 0, 0.345]}>
            <mesh scale={[1, 1.2, 0.6]}>
              <sphereGeometry args={[0.045, 16, 12]} />
              {mat(C.ink, 0.3)}
            </mesh>
            <mesh position={[0.015, 0.02, 0.025]}>
              <sphereGeometry args={[0.012, 8, 6]} />
              <meshBasicMaterial color={C.foam} />
            </mesh>
          </group>
        ))}
      </group>
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 0.115, 0.345]} rotation={[0, 0, x > 0 ? -0.15 : 0.15]}>
          <capsuleGeometry args={[0.018, 0.09, 4, 8]} />
          {mat(C.beardDark)}
        </mesh>
      ))}
      {/* beanie: dome, knit ribs, cuff, patch, pompom */}
      <mesh position={[0, 0.17, 0]}>
        <sphereGeometry args={[0.4, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        {mat(C.aqua, 0.95)}
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[0, 0.17, 0]} rotation={[0, (i / 10) * Math.PI * 2, 0]}>
          <torusGeometry args={[0.4, 0.008, 4, 24, Math.PI / 2]} />
          <meshStandardMaterial color="#4FB8AD" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.41, 0.41, 0.13, 32]} />
        {mat(C.aquaLight, 0.95)}
      </mesh>
      <RoundedBox args={[0.14, 0.1, 0.03]} radius={0.015} position={[0, 0.22, 0.405]}>
        {mat(C.buoy)}
      </RoundedBox>
      <mesh position={[0, 0.6, 0]}>
        <sphereGeometry args={[0.1, 16, 12]} />
        {mat(C.foam, 1)}
      </mesh>
    </group>
  );
}

function Rod() {
  // Held in the left hand, leaning back over the shoulder.
  return (
    <group position={[-0.62, 1.0, 0.18]} rotation={[-0.25, 0, 0.42]}>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.03, 0.035, 0.45, 10]} />
        {mat(C.boot, 0.9)}
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.008, 0.022, 2.2, 8]} />
        {mat(C.foam, 0.4)}
      </mesh>
      {[0.6, 1.2, 1.8].map((y) => (
        <mesh key={y} position={[0.02, y, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.02, 0.004, 6, 12]} />
          {mat(C.aquaLight, 0.3)}
        </mesh>
      ))}
      {/* reel */}
      <group position={[0.07, 0.12, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.06, 20]} />
          {mat(C.metal, 0.35)}
        </mesh>
        <mesh position={[0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.03, 12]} />
          {mat(C.foam, 0.3)}
        </mesh>
      </group>
      {/* line + lure */}
      <mesh position={[0.06, 1.95, 0]}>
        <cylinderGeometry args={[0.002, 0.002, 0.6, 4]} />
        <meshBasicMaterial color={C.aquaLight} />
      </mesh>
      <mesh position={[0.06, 1.62, 0]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.035, 0.1, 8]} />
        {mat(C.buoy, 0.4)}
      </mesh>
    </group>
  );
}

function Figure({ animate }: { animate: boolean }) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const blink = useRef<THREE.Group>(null);
  useFrame(({ clock, pointer }, dt) => {
    if (!animate) return;
    const t = clock.elapsedTime;
    if (root.current) root.current.position.y = Math.sin(t * 1.6) * 0.025;
    if (head.current) {
      const k = 1 - Math.exp(-dt * 4);
      head.current.rotation.y += (pointer.x * 0.45 - head.current.rotation.y) * k;
      head.current.rotation.x += (-pointer.y * 0.2 - head.current.rotation.x) * k;
    }
    // Wave in bursts: three swings, then rest.
    if (arm.current) {
      const phase = t % 4;
      arm.current.rotation.z = 2.5 + (phase < 1.6 ? Math.sin(phase * Math.PI * 2.5) * 0.35 : 0);
    }
    if (blink.current) blink.current.scale.y = t % 4.5 < 0.12 ? 0.1 : 1;
  });
  return (
    <group ref={root}>
      <Leg x={-0.2} />
      <Leg x={0.2} />
      <Backpack />
      <Torso />
      {/* left arm, holding the rod */}
      <group position={[-0.5, 1.6, 0]} rotation={[0.2, 0, -0.35]}>
        <mesh position={[0, -0.32, 0]}>
          <capsuleGeometry args={[0.13, 0.42, 6, 16]} />
          {mat(C.jacket)}
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.06, 16]} />
          {mat(C.aqua)}
        </mesh>
        <mesh position={[0, -0.7, 0.02]}>
          <sphereGeometry args={[0.12, 16, 12]} />
          {mat(C.boot, 0.9)}
        </mesh>
      </group>
      <Rod />
      {/* right arm, waving (pivot at the shoulder) */}
      <group ref={arm} position={[0.5, 1.6, 0]} rotation={[0, 0, 2.5]}>
        <mesh position={[0, -0.32, 0]}>
          <capsuleGeometry args={[0.13, 0.42, 6, 16]} />
          {mat(C.jacket)}
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.06, 16]} />
          {mat(C.aqua)}
        </mesh>
        <mesh position={[0, -0.72, 0]}>
          <sphereGeometry args={[0.12, 16, 12]} />
          {mat(C.skin, 0.65)}
        </mesh>
      </group>
      <group ref={head}>
        <Head blink={blink} />
      </group>
    </group>
  );
}

export default function NordCanvas({ animate, active }: { animate: boolean; active: boolean }) {
  return (
    <Canvas
      frameloop={active && animate ? "always" : "demand"}
      dpr={[1, 2]}
      camera={{ position: [0.6, 1.5, 6.2], fov: 30 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ camera }) => camera.lookAt(0, 1.3, 0)}
    >
      <ambientLight intensity={0.9} />
      <hemisphereLight args={["#B9ECE6", "#061619", 0.8]} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} color="#FFF4E6" />
      <directionalLight position={[-4, 3, -3]} intensity={1.4} color="#6FD3C8" />
      <group rotation={[0, 0.2, 0]}>
        <Figure animate={animate} />
      </group>
      <ContactShadows position={[0, 0, 0]} opacity={0.55} scale={4} blur={2.4} far={2} color="#061619" />
    </Canvas>
  );
}
