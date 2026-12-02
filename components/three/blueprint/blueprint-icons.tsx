"use client";

/**
 * Category icons as technical drawings: procedural 3D models rendered as edge lines
 * (aqua "ink") over a blueprint grid. All icons share ONE WebGL canvas via drei <View>,
 * so a dozen icons never hit the browser's WebGL context limit.
 */
import { useLayoutEffect, useRef, useState, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerspectiveCamera, View } from "@react-three/drei";
import { Backpack, Lantern, Lure, Reel, Rod, SleepingBag, Stove, Tent } from "@/components/three/models";
import { BaseLayer, Jacket, TackleBox, TrailGear } from "./extra-models";

const INK = new THREE.Color("#6fd3c8");
const lineMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.95 });
const fillMat = new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide });

const MODELS: Record<string, () => ReactNode> = {
  rods: () => <Rod />,
  reels: () => <Reel />,
  lures: () => <Lure />,
  tackle: () => <TackleBox />,
  tents: () => <Tent />,
  "sleeping-bags": () => <SleepingBag />,
  "camp-kitchen": () => <Stove />,
  lighting: () => <Lantern />,
  backpacks: () => <Backpack />,
  "trail-gear": () => <TrailGear />,
  jackets: () => <Jacket />,
  "base-layers": () => <BaseLayer />,
};

export const hasBlueprint = (slug: string) => slug in MODELS;

/** Turns every mesh below into a faint fill + crisp edge lines. */
function Blueprint({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const created: THREE.BufferGeometry[] = [];
    // Drop ground discs/shadows: a drawing shows the object only.
    const ground: THREE.Object3D[] = [];
    ref.current?.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.CircleGeometry && o.geometry.parameters.radius >= 1) ground.push(o);
    });
    ground.forEach((o) => o.removeFromParent());
    ref.current?.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.userData.blueprint) return;
      o.userData.blueprint = true;
      o.material = fillMat;
      const edges = new THREE.EdgesGeometry(o.geometry, 28);
      created.push(edges);
      const lines = new THREE.LineSegments(edges, lineMat);
      lines.userData.blueprint = true;
      o.add(lines);
    });
    // Fit: centre the drawing and scale its largest side to the same size in every tile.
    const fit = fitRef.current;
    if (fit && ref.current) {
      const box = new THREE.Box3().setFromObject(ref.current);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      // Tile is 5:4; camera sees ≈3.3 × 2.7 units at the model depth.
      const s = Math.min(2.9 / Math.max(size.x, size.z * 0.7), 2.2 / size.y);
      fit.scale.setScalar(s);
      fit.position.copy(center.multiplyScalar(-s));
    }
    return () => created.forEach((g) => g.dispose());
  }, []);
  const fitRef = useRef<THREE.Group>(null);
  return (
    <group ref={fitRef}>
      <group ref={ref}>{children}</group>
    </group>
  );
}

function Spinner({ hovered, animate, children }: { hovered: boolean; animate: boolean; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!g.current || !animate) return;
    t.current += dt * (hovered ? 1.6 : 0.35);
    // Idle: gentle sway. Hover: turns further to show the side.
    const target = Math.sin(t.current) * (hovered ? 0.9 : 0.3);
    g.current.rotation.y += (target - g.current.rotation.y) * Math.min(1, dt * 4);
    g.current.position.y = Math.sin(t.current * 1.3) * 0.03;
  });
  return <group ref={g}>{children}</group>;
}

export function BlueprintIcon({ slug, hovered, animate }: { slug: string; hovered: boolean; animate: boolean }) {
  const model = MODELS[slug];
  if (!model) return null;
  return (
    <View className="absolute inset-0">
      <PerspectiveCamera makeDefault position={[0, 0, 4.4]} fov={34} />
      <Spinner hovered={hovered} animate={animate}>
        <Blueprint>{model()}</Blueprint>
      </Spinner>
    </View>
  );
}

/** The single shared canvas. Mount once, positioned over the area that holds the icons. */
export function BlueprintCanvas({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // The canvas must be viewport-fixed (drei View measures it once), and live outside any
  // transformed ancestor (scroll reveals), so it is portalled to <body>. Header (z-40) stays above.
  return (
    <div ref={host} className={className} aria-hidden="true">
      {createPortal(
        <Canvas
          frameloop={visible ? "always" : "never"}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
          style={{ position: "fixed", inset: 0, zIndex: 1, pointerEvents: "none" }}
        >
          <View.Port />
        </Canvas>,
        document.body,
      )}
    </div>
  );
}
