"use client";

/**
 * Category icons as technical drawings: procedural 3D models rendered as edge lines
 * (aqua "ink") over a blueprint grid. All icons share ONE WebGL canvas via drei <View>,
 * so a dozen icons never hit the browser's WebGL context limit.
 */
import { useLayoutEffect, useRef, useState, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera, View } from "@react-three/drei";
import { Backpack, Lantern, Lure, Reel, Rod, SleepingBag, Stove, Tent } from "@/components/three/models";
import { BaseLayer, Jacket, TackleBox, TrailGear } from "./extra-models";

const INK = new THREE.Color("#6fd3c8");
const lineMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.95 });
// Hidden edges: drawn only where something is in front of them, dashed and faint — like a technical drawing.
const hiddenMat = new THREE.LineDashedMaterial({ color: INK, transparent: true, opacity: 0.28, dashSize: 0.035, gapSize: 0.03, depthFunc: THREE.GreaterDepth, depthWrite: false });
const frameMat = new THREE.LineDashedMaterial({ color: INK, transparent: true, opacity: 0.22, dashSize: 0.06, gapSize: 0.05 });
const fillMat = new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.04, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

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

/** Turns every mesh into a faint fill + crisp visible edges + dashed hidden edges, adds a dashed bounding frame, fits to the tile. */
function Blueprint({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const fitRef = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const created: THREE.BufferGeometry[] = [];
    const ground: THREE.Object3D[] = [];
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.CircleGeometry && o.geometry.parameters.radius >= 1) ground.push(o);
    });
    ground.forEach((o) => o.removeFromParent());
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.userData.blueprint) meshes.push(o);
    });
    for (const o of meshes) {
      o.userData.blueprint = true;
      o.material = fillMat;
      const edges = new THREE.EdgesGeometry(o.geometry, 14);
      created.push(edges);
      const visible = new THREE.LineSegments(edges, lineMat);
      const hidden = new THREE.LineSegments(edges, hiddenMat);
      hidden.computeLineDistances();
      hidden.renderOrder = 2;
      o.add(visible, hidden);
    }
    // Dashed bounding frame (the "envelope" a draftsman sketches first).
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x * 1.06, size.y * 1.06, size.z * 1.06));
    created.push(frameGeo);
    const frame = new THREE.LineSegments(frameGeo, frameMat);
    frame.computeLineDistances();
    frame.position.copy(center);
    root.add(frame);
    // Fit: in isometric view the bounding sphere decides the footprint.
    const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
    const s = 1.38 / radius;
    fitRef.current!.scale.setScalar(s);
    fitRef.current!.position.copy(center.clone().multiplyScalar(-s));
    return () => {
      frame.removeFromParent();
      created.forEach((g) => g.dispose());
    };
  }, []);
  return (
    <group ref={fitRef}>
      <group ref={ref}>{children}</group>
    </group>
  );
}

// True isometric direction (35.26° elevation, 45° azimuth). A long lens at a distance ≈ orthographic.
const ISO_DIST = 13;
const ISO_POS: [number, number, number] = [ISO_DIST / Math.sqrt(3), ISO_DIST / Math.sqrt(3), ISO_DIST / Math.sqrt(3)];

// Models face +z; the iso camera sits at 45° azimuth, so turn each one to show its front plus a side.
const YAW: Record<string, number> = { jackets: 0.95, "base-layers": 0.9 };

export function BlueprintIcon({ slug }: { slug: string }) {
  const model = MODELS[slug];
  if (!model) return null;
  return (
    <View className="absolute inset-0">
      <PerspectiveCamera makeDefault position={ISO_POS} fov={12} onUpdate={(c) => c.lookAt(0, 0, 0)} />
      <Blueprint>
        <group rotation={[0, YAW[slug] ?? 0.45, 0]}>{model()}</group>
      </Blueprint>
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
