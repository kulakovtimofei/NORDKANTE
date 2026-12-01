"use client";

/**
 * Procedural low-poly diorama for the home hero: a tiny pond on a floating island,
 * pines, a wooden jetty and an angler in modern gear (puffer jacket, beanie, pack) fishing
 * at dawn. Built only from Three.js primitives — no external models or HDRs.
 */
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";

const C = {
  abyss: "#061619",
  grass: "#1d4a42",
  grassLight: "#2a6157",
  dirt: "#3b2e27",
  rock: "#4b5d5d",
  rockDark: "#2c3a3b",
  pine: "#0f3b35",
  pineLight: "#165247",
  trunk: "#4a3426",
  water: "#38b3a6",
  wood: "#8a6142",
  woodDark: "#5e412c",
  jacket: "#ff6b4a",
  jacketDark: "#d9502f",
  pants: "#1b2a30",
  boots: "#2a2522",
  sole: "#6fd3c8",
  beanie: "#6fd3c8",
  skin: "#e2b08e",
  pack: "#145a5e",
  cork: "#c79a6b",
  rod: "#202628",
  lantern: "#ffb86b",
};

type Anim = { animate: boolean };

function mat(color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0, ...extra });
}

/* ── Island & pond ───────────────────────────────────────────────────────── */

function Island() {
  const grass = useMemo(() => mat(C.grass), []);
  const dirt = useMemo(() => mat(C.dirt), []);
  const rock = useMemo(() => mat(C.rockDark), []);
  return (
    <group>
      {/* grass top */}
      <mesh receiveShadow position={[0, -0.05, 0]} material={grass}>
        <cylinderGeometry args={[3, 2.9, 0.1, 9]} />
      </mesh>
      {/* soil body */}
      <mesh position={[0, -0.45, 0]} material={dirt} castShadow>
        <cylinderGeometry args={[2.9, 2.3, 0.7, 9]} />
      </mesh>
      {/* rocky underside */}
      <mesh position={[0, -1.35, 0]} rotation={[Math.PI, 0.3, 0]} material={rock}>
        <coneGeometry args={[2.3, 1.2, 9]} />
      </mesh>
    </group>
  );
}

function Pond({ animate, bobberRef }: Anim & { bobberRef: React.RefObject<THREE.Group | null> }) {
  const water = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: C.water,
        roughness: 0.12,
        metalness: 0.25,
        emissive: new THREE.Color("#1d8c83"),
        emissiveIntensity: 0.55,
      }),
    [],
  );
  const bank = useMemo(() => mat(C.rock), []);
  const rings = useRef<THREE.Mesh[]>([]);

  useFrame(({ clock }) => {
    if (!animate) return;
    const t = clock.elapsedTime;
    const b = bobberRef.current;
    rings.current.forEach((ring, i) => {
      if (!ring) return;
      const phase = ((t * 0.35 + i / 3) % 1 + 1) % 1;
      const s = 0.15 + phase * 1.1;
      ring.scale.set(s, s, s);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - phase);
      if (b) ring.position.set(b.position.x, 0.036, b.position.z);
    });
  });

  return (
    <group position={[0.6, 0, 0.3]}>
      {/* sunken bank */}
      <mesh position={[0, -0.02, 0]} material={bank} receiveShadow>
        <cylinderGeometry args={[1.62, 1.5, 0.08, 14]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} material={water} receiveShadow>
        <circleGeometry args={[1.5, 28]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(m) => {
            if (m) rings.current[i] = m;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0.35, 0.036, 0.25]}
        >
          <ringGeometry args={[0.18, 0.2, 32]} />
          <meshBasicMaterial color="#d7fbf6" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
      {/* reeds */}
      {[
        [-1.2, 0.9], [-1.35, 0.6], [-1.05, 1.1], [1.3, -0.7], [1.15, -0.95], [1.4, -0.4],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.22, z]} rotation={[0.05 * (i % 3), 0, 0.08 * ((i % 2) * 2 - 1)]} castShadow>
          <cylinderGeometry args={[0.012, 0.02, 0.45, 4]} />
          <meshStandardMaterial color="#4f7a4a" flatShading />
        </mesh>
      ))}
    </group>
  );
}

/* ── Scenery ─────────────────────────────────────────────────────────────── */

function Pine({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const a = useMemo(() => mat(C.pine), []);
  const b = useMemo(() => mat(C.pineLight), []);
  const trunk = useMemo(() => mat(C.trunk), []);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]} material={trunk} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 0.4, 5]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.55 + i * 0.32, 0]} material={i % 2 ? b : a} castShadow>
          <coneGeometry args={[0.42 - i * 0.1, 0.55, 7]} />
        </mesh>
      ))}
    </group>
  );
}

function Rocks() {
  const m = useMemo(() => mat(C.rock), []);
  const items: [number, number, number, number][] = [
    [2.1, 0.1, -0.9, 0.22], [1.9, 0.06, -1.2, 0.14], [-0.2, 0.08, 1.95, 0.18], [2.4, 0.05, 0.9, 0.12], [-2.2, 0.08, 1.0, 0.16],
  ];
  return (
    <>
      {items.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={s} rotation={[i, i * 2, 0]} material={m} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </>
  );
}

function Jetty({ animate }: Anim) {
  const wood = useMemo(() => mat(C.wood), []);
  const dark = useMemo(() => mat(C.woodDark), []);
  const flame = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (!animate || !flame.current) return;
    const t = clock.elapsedTime;
    flame.current.intensity = 2.4 + Math.sin(t * 9) * 0.25 + Math.sin(t * 23) * 0.15;
  });
  // planks run from the shore (x≈-1.9) out over the water (x≈-0.6)
  return (
    <group position={[-1.25, 0.08, 0.35]}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-0.6 + i * 0.24, 0, 0]} material={i % 2 ? wood : dark} castShadow receiveShadow>
          <boxGeometry args={[0.22, 0.05, 0.7]} />
        </mesh>
      ))}
      {[[-0.65, 0.3], [-0.65, -0.3], [0.65, 0.3], [0.65, -0.3]].map(([x, z], i) => (
        <mesh key={i} position={[x, -0.12, z]} material={dark} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.35, 6]} />
        </mesh>
      ))}
      {/* lantern post */}
      <mesh position={[-0.65, 0.3, -0.3]} material={dark} castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.62, 6]} />
      </mesh>
      <group position={[-0.65, 0.66, -0.3]}>
        <mesh>
          <boxGeometry args={[0.1, 0.13, 0.1]} />
          <meshStandardMaterial color={C.lantern} emissive={C.lantern} emissiveIntensity={2.2} />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <coneGeometry args={[0.09, 0.07, 4]} />
          <meshStandardMaterial color="#1a1f20" flatShading />
        </mesh>
        <pointLight ref={flame} color={C.lantern} intensity={2.4} distance={3.2} decay={1.6} castShadow shadow-mapSize={[512, 512]} />
      </group>
      {/* tackle box */}
      <mesh position={[0.05, 0.08, -0.22]} castShadow>
        <boxGeometry args={[0.2, 0.11, 0.13]} />
        <meshStandardMaterial color={C.sole} flatShading roughness={0.5} />
      </mesh>
    </group>
  );
}

/* ── The angler ──────────────────────────────────────────────────────────── */

const ROD_TIP = new THREE.Vector3();

function Angler({ animate, rodTipRef }: Anim & { rodTipRef: React.RefObject<THREE.Object3D | null> }) {
  const jacket = useMemo(() => mat(C.jacket, { roughness: 0.6 }), []);
  const jacketDark = useMemo(() => mat(C.jacketDark, { roughness: 0.6 }), []);
  const pants = useMemo(() => mat(C.pants), []);
  const boots = useMemo(() => mat(C.boots), []);
  const sole = useMemo(() => mat(C.sole), []);
  const skin = useMemo(() => mat(C.skin), []);
  const beanie = useMemo(() => mat(C.beanie, { roughness: 0.95 }), []);
  const pack = useMemo(() => mat(C.pack), []);
  const rodMat = useMemo(() => new THREE.MeshStandardMaterial({ color: C.rod, roughness: 0.35, metalness: 0.4 }), []);
  const cork = useMemo(() => mat(C.cork), []);
  const rod = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!animate) return;
    const t = clock.elapsedTime;
    if (rod.current) rod.current.rotation.z = -0.95 + Math.sin(t * 1.3) * 0.035;
    if (torso.current) torso.current.rotation.x = Math.sin(t * 0.8) * 0.02;
  });

  // Seated on the end of the jetty, facing +x (towards the pond).
  return (
    <group position={[-0.72, 0.1, 0.35]} rotation={[0, -0.25, 0]} scale={1.45}>
      <group ref={torso}>
        {/* puffer jacket: stacked segments */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0.2 + i * 0.11, 0]} material={i === 1 ? jacketDark : jacket} castShadow>
            <cylinderGeometry args={[0.15 - i * 0.012, 0.165 - i * 0.012, 0.12, 10]} />
          </mesh>
        ))}
        {/* hood collar */}
        <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={jacketDark} castShadow>
          <torusGeometry args={[0.1, 0.045, 6, 12]} />
        </mesh>
        {/* head + beanie */}
        <mesh position={[0.02, 0.6, 0]} material={skin} castShadow>
          <sphereGeometry args={[0.1, 10, 8]} />
        </mesh>
        <mesh position={[0.02, 0.645, 0]} material={beanie} castShadow>
          <sphereGeometry args={[0.105, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0.02, 0.645, 0]} rotation={[Math.PI / 2, 0, 0]} material={beanie}>
          <torusGeometry args={[0.1, 0.025, 6, 14]} />
        </mesh>
        <mesh position={[0.02, 0.76, 0]} material={beanie}>
          <sphereGeometry args={[0.035, 6, 6]} />
        </mesh>
        {/* backpack */}
        <mesh position={[-0.19, 0.3, 0]} material={pack} castShadow>
          <boxGeometry args={[0.12, 0.3, 0.24]} />
        </mesh>
        <mesh position={[-0.255, 0.22, 0]} material={sole}>
          <boxGeometry args={[0.02, 0.12, 0.16]} />
        </mesh>
        {/* arms reaching forward to the rod */}
        {[-1, 1].map((side) => (
          <group key={side} position={[0.02, 0.4, side * 0.15]} rotation={[side * 0.25, 0, -1.05]}>
            <mesh position={[0, -0.12, 0]} material={jacket} castShadow>
              <capsuleGeometry args={[0.045, 0.18, 4, 8]} />
            </mesh>
            <mesh position={[0, -0.26, 0]} material={skin}>
              <sphereGeometry args={[0.035, 6, 6]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* legs: thighs forward, shins hanging over the edge */}
      {[-1, 1].map((side) => (
        <group key={side} position={[0.05, 0.13, side * 0.075]}>
          <mesh position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={pants} castShadow>
            <capsuleGeometry args={[0.05, 0.18, 4, 8]} />
          </mesh>
          <mesh position={[0.26, -0.15, 0]} material={pants} castShadow>
            <capsuleGeometry args={[0.045, 0.2, 4, 8]} />
          </mesh>
          <mesh position={[0.29, -0.3, 0]} material={boots} castShadow>
            <boxGeometry args={[0.13, 0.08, 0.08]} />
          </mesh>
          <mesh position={[0.29, -0.345, 0]} material={sole}>
            <boxGeometry args={[0.135, 0.015, 0.085]} />
          </mesh>
        </group>
      ))}

      {/* rod held at the hands, leaning out over the water */}
      <group ref={rod} position={[0.2, 0.18, 0]} rotation={[0, 0, -0.95]}>
        <mesh position={[0, 0.06, 0]} material={cork}>
          <cylinderGeometry args={[0.02, 0.02, 0.18, 6]} />
        </mesh>
        <mesh position={[0, 0.17, 0]} material={rodMat}>
          <cylinderGeometry args={[0.03, 0.03, 0.05, 8]} />
        </mesh>
        <mesh position={[0, 1.0, 0]} material={rodMat} castShadow>
          <cylinderGeometry args={[0.006, 0.016, 1.7, 6]} />
        </mesh>
        <object3D ref={rodTipRef} position={[0, 1.85, 0]} />
      </group>
    </group>
  );
}

/* ── Fishing line + bobber ───────────────────────────────────────────────── */

function LineAndBobber({ animate, rodTipRef, bobberRef }: Anim & {
  rodTipRef: React.RefObject<THREE.Object3D | null>;
  bobberRef: React.RefObject<THREE.Group | null>;
}) {
  const SEG = 24;
  const lineRef = useRef<THREE.Line | null>(null);
  const tmpRef = useRef(new THREE.Vector3());
  const [line] = useState(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 3), 3));
    return new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#d9f5f1", transparent: true, opacity: 0.7 }));
  });

  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime : 0;
    const b = bobberRef.current;
    if (b) {
      b.position.set(0.95 + Math.sin(t * 0.4) * 0.03, 0.05 + Math.sin(t * 2.1) * 0.018, 0.55);
      b.rotation.z = Math.sin(t * 1.7) * 0.12;
    }
    const tip = rodTipRef.current;
    if (!tip || !b) return;
    tip.getWorldPosition(ROD_TIP);
    const ln = lineRef.current;
    if (!ln) return;
    ln.parent?.worldToLocal(ROD_TIP);
    const tmp = tmpRef.current.copy(b.position);
    tmp.y += 0.06;
    const pos = ln.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= SEG; i++) {
      const k = i / SEG;
      const sag = Math.sin(Math.PI * k) * 0.18;
      pos.setXYZ(
        i,
        ROD_TIP.x + (tmp.x - ROD_TIP.x) * k,
        ROD_TIP.y + (tmp.y - ROD_TIP.y) * k - sag,
        ROD_TIP.z + (tmp.z - ROD_TIP.z) * k,
      );
    }
    pos.needsUpdate = true;
  });

  return (
    <>
      <primitive ref={lineRef} object={line} />
      <group ref={bobberRef}>
        <mesh position={[0, 0.04, 0]}>
          <sphereGeometry args={[0.045, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={C.jacket} emissive={C.jacket} emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI, 0, 0]}>
          <sphereGeometry args={[0.045, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f4f7f6" />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.07, 4]} />
          <meshStandardMaterial color={C.jacket} />
        </mesh>
      </group>
    </>
  );
}

/* ── Fireflies ───────────────────────────────────────────────────────────── */

function Fireflies({ animate, count = 24 }: Anim & { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const seeds = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ x: (Math.sin(i * 12.9) * 0.5) * 5, z: (Math.cos(i * 7.3) * 0.5) * 5, y: 0.4 + ((i * 37) % 10) / 8, s: 0.3 + ((i * 13) % 7) / 10 })),
    [count],
  );
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,240,190,1)");
    g.addColorStop(0.3, "rgba(255,210,120,0.6)");
    g.addColorStop(1, "rgba(255,200,100,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime : 0;
    const pts = ref.current;
    if (!pts) return;
    const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
    seeds.forEach((s, i) => {
      pos.setXYZ(i, s.x + Math.sin(t * s.s + i) * 0.3, s.y + Math.sin(t * s.s * 1.7 + i * 2) * 0.15, s.z + Math.cos(t * s.s + i) * 0.3);
    });
    pos.needsUpdate = true;
    (pts.material as THREE.PointsMaterial).opacity = 0.7 + Math.sin(t * 3) * 0.2;
  });

  return (
    <points ref={ref} geometry={geom}>
      <pointsMaterial map={texture} size={0.16} transparent depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

/* ── Rig: slow drift + pointer parallax ─────────────────────────────────── */

function Rig({ animate, children }: Anim & { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock, pointer }, dt) => {
    if (!g.current) return;
    const t = animate ? clock.elapsedTime : 0;
    const targetY = -0.35 + Math.sin(t * 0.12) * 0.2 + (animate ? pointer.x * 0.25 : 0);
    const targetX = animate ? -pointer.y * 0.06 : 0;
    const k = 1 - Math.exp(-dt * 2.5);
    g.current.rotation.y += (targetY - g.current.rotation.y) * k;
    g.current.rotation.x += (targetX - g.current.rotation.x) * k;
    g.current.position.y = animate ? Math.sin(t * 0.6) * 0.06 : 0;
  });
  return (
    <group ref={g} rotation={[0, -0.35, 0]}>
      {children}
    </group>
  );
}

function Scene({ animate }: Anim) {
  const rodTip = useRef<THREE.Object3D>(null);
  const bobber = useRef<THREE.Group>(null);

  return (
    <>
      <fog attach="fog" args={[C.abyss, 11, 20]} />
      <hemisphereLight args={["#bff3ec", "#0c2a30", 1.05]} />
      <ambientLight intensity={0.3} color="#9fe7df" />
      {/* low dawn sun from behind-left */}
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
      {/* cool rim light */}
      <directionalLight position={[4, 3, 6]} intensity={0.9} color="#a7ece4" />
      <Stars radius={30} depth={12} count={900} factor={2.2} saturation={0} fade speed={animate ? 0.4 : 0} />

      <Rig animate={animate}>
        <Island />
        <Pond animate={animate} bobberRef={bobber} />
        <Jetty animate={animate} />
        <Angler animate={animate} rodTipRef={rodTip} />
        <group position={[0.6, 0, 0.3]}>
          <LineAndBobber animate={animate} rodTipRef={rodTip} bobberRef={bobber} />
        </group>
        <Pine position={[-1.9, 0, -1.4]} scale={1.15} />
        <Pine position={[-1.2, 0, -2.1]} scale={0.95} />
        <Pine position={[-2.4, 0, -0.5]} scale={0.8} />
        <Pine position={[1.6, 0, -1.9]} scale={1.3} />
        <Pine position={[2.4, 0, -1.0]} scale={0.75} />
        <Pine position={[-2.2, 0, 1.6]} scale={0.7} />
        <Rocks />
        <Fireflies animate={animate} />
      </Rig>
    </>
  );
}

export default function PondScene({ animate, active }: { animate: boolean; active: boolean }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={active ? (animate ? "always" : "demand") : "never"}
      camera={{ position: [6.6, 4.1, 7.6], fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 0.1, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.25;
      }}
      aria-hidden="true"
    >
      <Scene animate={animate} />
    </Canvas>
  );
}
