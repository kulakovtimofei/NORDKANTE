"use client";

/**
 * Extra procedural models for category blueprints (jackets, base layers, tackle, trail gear).
 * Geometry only matters here — the blueprint renderer swaps materials for edge lines.
 * Units ≈ fit inside a 2×2×2 box, centered.
 */
import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";

const mat = <meshBasicMaterial />;

/** Front silhouette of a garment, mirrored around x = 0. `half` lists the left half, top (neck) to bottom (hem). */
function garmentShape(half: [number, number][]) {
  const s = new THREE.Shape();
  const right = [...half].reverse().map(([x, y]) => [-x, y] as [number, number]);
  const pts = [...half, ...right];
  s.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  s.closePath();
  return s;
}

function useExtruded(half: [number, number][], depth: number) {
  return useMemo(() => {
    const g = new THREE.ExtrudeGeometry(garmentShape(half), { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2 });
    g.translate(0, 0, -depth / 2);
    return g;
  }, [half, depth]);
}

const JACKET: [number, number][] = [
  [-0.22, 0.86], [-0.6, 0.74], [-0.94, 0.06], [-1.0, -0.58], [-0.78, -0.62], [-0.7, -0.02], [-0.6, 0.26], [-0.62, -0.9], [-0.02, -0.9],
];
const BASE_LAYER: [number, number][] = [
  [-0.2, 0.82], [-0.52, 0.72], [-0.92, 0.0], [-0.98, -0.62], [-0.84, -0.66], [-0.66, -0.06], [-0.52, 0.3], [-0.5, -0.92], [-0.02, -0.92],
];

export function Jacket() {
  const body = useExtruded(JACKET, 0.36);
  const hood = useMemo(() => new THREE.TorusGeometry(0.3, 0.07, 10, 28, Math.PI * 1.1), []);
  return (
    <group rotation={[0.08, -0.45, 0]} scale={0.95}>
      <mesh geometry={body}>{mat}</mesh>
      {/* hood */}
      <mesh geometry={hood} position={[0, 0.86, -0.08]} rotation={[0.35, 0, -0.05 * Math.PI]}>{mat}</mesh>
      {/* zip */}
      <mesh position={[0, -0.02, 0.23]}>
        <boxGeometry args={[0.03, 1.72, 0.02]} />
        {mat}
      </mesh>
      {/* chest + hand pockets */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.3, -0.5, 0.23]} rotation={[0, 0, s * 0.25]}>
            <boxGeometry args={[0.04, 0.34, 0.02]} />
            {mat}
          </mesh>
          <mesh position={[s * 0.3, 0.38, 0.23]}>
            <boxGeometry args={[0.24, 0.03, 0.02]} />
            {mat}
          </mesh>
          {/* cuff */}
          <mesh position={[s * 0.89, -0.56, 0]} rotation={[0, 0, s * -0.12]}>
            <boxGeometry args={[0.24, 0.06, 0.4]} />
            {mat}
          </mesh>
        </group>
      ))}
      {/* hem drawcord */}
      <mesh position={[0, -0.84, 0]}>
        <boxGeometry args={[1.24, 0.06, 0.42]} />
        {mat}
      </mesh>
    </group>
  );
}

export function BaseLayer() {
  const body = useExtruded(BASE_LAYER, 0.22);
  const collar = useMemo(() => new THREE.TorusGeometry(0.2, 0.035, 8, 28, Math.PI), []);
  return (
    <group rotation={[0.05, -0.4, 0]} scale={0.95}>
      <mesh geometry={body}>{mat}</mesh>
      <mesh geometry={collar} position={[0, 0.84, 0.05]} rotation={[0, 0, Math.PI]}>{mat}</mesh>
      {/* flatlock seams */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.36, -0.2, 0.15]}>
            <boxGeometry args={[0.015, 1.3, 0.01]} />
            {mat}
          </mesh>
          <mesh position={[s * 0.89, -0.6, 0]} rotation={[0, 0, s * -0.1]}>
            <boxGeometry args={[0.18, 0.08, 0.28]} />
            {mat}
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.86, 0]}>
        <boxGeometry args={[1.04, 0.08, 0.28]} />
        {mat}
      </mesh>
    </group>
  );
}

export function TackleBox() {
  const handle = useMemo(() => new THREE.TorusGeometry(0.28, 0.04, 8, 24, Math.PI), []);
  return (
    <group rotation={[0.45, -0.6, 0]} position={[0, -0.15, 0]}>
      {/* body */}
      <RoundedBox args={[1.7, 0.62, 0.9]} radius={0.05} smoothness={2}>{mat}</RoundedBox>
      {/* lid */}
      <RoundedBox args={[1.74, 0.16, 0.94]} radius={0.05} smoothness={2} position={[0, 0.42, 0]}>{mat}</RoundedBox>
      <mesh geometry={handle} position={[0, 0.5, 0]}>{mat}</mesh>
      {/* latches */}
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.28, 0.47]}>
          <boxGeometry args={[0.16, 0.18, 0.04]} />
          {mat}
        </mesh>
      ))}
      {/* tray compartments */}
      {[-0.56, 0, 0.56].map((x) => (
        <mesh key={x} position={[x, -0.05, 0.46]}>
          <boxGeometry args={[0.5, 0.36, 0.01]} />
          {mat}
        </mesh>
      ))}
    </group>
  );
}

export function TrailGear() {
  return (
    <group rotation={[0.2, -0.3, 0]}>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[0, 0, s * 0.2]} position={[s * 0.1, 0, 0]}>
          {/* shaft (3 telescopic sections) */}
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.9, 12]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.55, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.8, 12]} />
            {mat}
          </mesh>
          {/* grip + strap */}
          <mesh position={[0, 0.88, 0]}>
            <cylinderGeometry args={[0.055, 0.05, 0.36, 12]} />
            {mat}
          </mesh>
          {/* basket + tip */}
          <mesh position={[0, -0.82, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.02, 20]} />
            {mat}
          </mesh>
          <mesh position={[0, -0.98, 0]}>
            <coneGeometry args={[0.02, 0.1, 8]} />
            {mat}
          </mesh>
        </group>
      ))}
      {/* compass */}
      <group position={[0.62, -0.35, 0.25]} rotation={[1.1, 0, 0.2]}>
        <mesh>
          <cylinderGeometry args={[0.28, 0.28, 0.06, 32]} />
          {mat}
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[0, 0.6, Math.PI / 2]}>
          <coneGeometry args={[0.04, 0.4, 4]} />
          {mat}
        </mesh>
      </group>
    </group>
  );
}
