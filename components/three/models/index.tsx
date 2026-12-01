"use client";

/**
 * Procedural product models (no external assets). Each accepts `color` so selecting a
 * variant can recolor the main material live. Units ≈ fit inside a 2×2×2 box, centered.
 */
import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";

export type ModelProps = { color?: string };
export const MODEL_TYPES = ["rod", "reel", "tent", "lantern", "backpack", "lure", "sleepingbag", "stove"] as const;
export type ModelType = (typeof MODEL_TYPES)[number];

const metal = { metalness: 0.85, roughness: 0.25 } as const;
const fabric = { metalness: 0, roughness: 0.85 } as const;

export function Rod({ color = "#202628" }: ModelProps) {
  const guides = [0.25, 0.55, 0.85, 1.12, 1.36, 1.56];
  return (
    <group rotation={[0, 0, -Math.PI / 2.6]} position={[0.1, -0.1, 0]}>
      <mesh position={[0, -0.95, 0]}>
        <cylinderGeometry args={[0.045, 0.05, 0.42, 16]} />
        <meshStandardMaterial color="#c79a6b" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.66, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.16, 16]} />
        <meshStandardMaterial color="#1a1d1e" {...metal} />
      </mesh>
      <mesh position={[0, -0.52, 0]}>
        <cylinderGeometry args={[0.04, 0.045, 0.12, 16]} />
        <meshStandardMaterial color="#c79a6b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.008, 0.032, 1.6, 12]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.3} />
      </mesh>
      {guides.map((y, i) => (
        <group key={y} position={[0.035 - i * 0.003, y - 0.5, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.035 - i * 0.004, 0.006, 8, 16]} />
            <meshStandardMaterial color="#c7ccd0" {...metal} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.12, 0]}>
        <sphereGeometry args={[0.012, 8, 8]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
    </group>
  );
}

export function Reel({ color = "#3b4a4f" }: ModelProps) {
  return (
    <group rotation={[0.2, -0.6, 0]}>
      {/* spool */}
      <mesh position={[0.45, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.32, 0.36, 0.34, 32]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
      <mesh position={[0.45, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.3, 0.3, 0.26, 32]} />
        <meshStandardMaterial color="#6fd3c8" roughness={0.6} />
      </mesh>
      {/* rotor */}
      <mesh position={[0.15, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.36, 0.26, 0.3, 32]} />
        <meshStandardMaterial color={color} {...metal} />
      </mesh>
      {/* body */}
      <mesh position={[-0.2, 0.08, 0]}>
        <sphereGeometry args={[0.34, 32, 24]} />
        <meshStandardMaterial color={color} {...metal} />
      </mesh>
      {/* stem + foot */}
      <mesh position={[-0.2, 0.5, 0]}>
        <boxGeometry args={[0.12, 0.5, 0.1]} />
        <meshStandardMaterial color={color} {...metal} />
      </mesh>
      <mesh position={[-0.2, 0.76, 0]}>
        <boxGeometry args={[0.6, 0.05, 0.14]} />
        <meshStandardMaterial color={color} {...metal} />
      </mesh>
      {/* handle */}
      <mesh position={[-0.2, 0.08, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.12, 12]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
      <mesh position={[-0.2, -0.15, 0.45]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.05, 0.5, 0.04]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
      <mesh position={[-0.2, -0.42, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.16, 16]} />
        <meshStandardMaterial color="#1a1d1e" roughness={0.5} />
      </mesh>
      {/* bail */}
      <mesh position={[0.25, 0.1, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.4, 0.015, 8, 32, Math.PI]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
    </group>
  );
}

export function Tent({ color = "#6fd3c8" }: ModelProps) {
  const fly = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.9, 0);
    shape.quadraticCurveTo(-0.55, 0.95, 0, 1.0);
    shape.quadraticCurveTo(0.55, 0.95, 0.9, 0);
    shape.lineTo(-0.9, 0);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 18 });
    g.translate(0, 0, -0.75);
    return g;
  }, []);
  return (
    <group position={[0, -0.5, 0]} rotation={[0, -0.6, 0]}>
      <mesh geometry={fly} castShadow>
        <meshStandardMaterial color={color} {...fabric} side={THREE.DoubleSide} />
      </mesh>
      {/* door */}
      <mesh position={[0, 0.34, 0.79]}>
        <circleGeometry args={[0.42, 24, 0, Math.PI]} />
        <meshStandardMaterial color="#061619" />
      </mesh>
      <mesh position={[0, 0.02, 0.79]}>
        <planeGeometry args={[0.84, 0.04]} />
        <meshStandardMaterial color="#061619" />
      </mesh>
      {/* poles */}
      {[-0.5, 0, 0.5].map((z) => (
        <mesh key={z} position={[0, 0, z]} scale={[0.92, 1.05, 1]}>
          <torusGeometry args={[0.98, 0.014, 8, 32, Math.PI]} />
          <meshStandardMaterial color="#1a1d1e" {...metal} />
        </mesh>
      ))}
      {/* guy lines */}
      {[[-1.4, 0.75], [1.4, 0.75], [-1.4, -0.75], [1.4, -0.75]].map(([x, z], i) => (
        <mesh key={i} position={[x * 0.83, 0.3, z]} rotation={[0, 0, (x > 0 ? 1 : -1) * 1.05]}>
          <cylinderGeometry args={[0.004, 0.004, 0.75, 4]} />
          <meshStandardMaterial color="#ff6b4a" />
        </mesh>
      ))}
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 32]} />
        <meshStandardMaterial color="#0c2a30" roughness={1} />
      </mesh>
    </group>
  );
}

export function Lantern({ color = "#6fd3c8" }: ModelProps) {
  return (
    <group position={[0, -0.4, 0]}>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.42, 0.46, 0.18, 32]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.72, 32, 1, true]} />
        <meshPhysicalMaterial color="#fff3dc" transmission={0.6} roughness={0.15} transparent opacity={0.55} emissive="#ffb86b" emissiveIntensity={1.2} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.5, 16]} />
        <meshStandardMaterial color="#ffd59a" emissive="#ffb86b" emissiveIntensity={3} />
      </mesh>
      <pointLight position={[0, 0.45, 0]} color="#ffb86b" intensity={2.5} distance={4} />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 0.34, 0.45, Math.sin((i * Math.PI) / 2) * 0.34]}>
          <boxGeometry args={[0.04, 0.74, 0.04]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.2, 0.42, 0.18, 32]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <torusGeometry args={[0.2, 0.025, 10, 32, Math.PI]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
    </group>
  );
}

export function Backpack({ color = "#6fd3c8" }: ModelProps) {
  return (
    <group position={[0, -0.15, 0]} rotation={[0, -0.5, 0]}>
      <RoundedBox args={[0.95, 1.35, 0.55]} radius={0.16} smoothness={4}>
        <meshStandardMaterial color={color} {...fabric} />
      </RoundedBox>
      {/* roll-top */}
      <RoundedBox args={[0.9, 0.22, 0.5]} radius={0.1} position={[0, 0.78, 0]} smoothness={4}>
        <meshStandardMaterial color="#145a5e" {...fabric} />
      </RoundedBox>
      {/* front pocket */}
      <RoundedBox args={[0.7, 0.6, 0.18]} radius={0.08} position={[0, -0.25, 0.32]} smoothness={4}>
        <meshStandardMaterial color="#0c2a30" {...fabric} />
      </RoundedBox>
      {/* compression straps */}
      {[0.2, -0.05].map((y) => (
        <mesh key={y} position={[0, y, 0.285]}>
          <boxGeometry args={[0.98, 0.04, 0.02]} />
          <meshStandardMaterial color="#1a1d1e" />
        </mesh>
      ))}
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} position={[x, 0.55, 0.3]}>
          <boxGeometry args={[0.08, 0.06, 0.03]} />
          <meshStandardMaterial color="#ff6b4a" />
        </mesh>
      ))}
      {/* side bottle */}
      <mesh position={[0.56, -0.25, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.45, 16]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
      {/* shoulder straps */}
      {[-0.25, 0.25].map((x) => (
        <mesh key={x} position={[x, 0.05, -0.33]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[0.12, 1.1, 0.08]} />
          <meshStandardMaterial color="#1a1d1e" {...fabric} />
        </mesh>
      ))}
    </group>
  );
}

export function Lure({ color = "#c7ccd0" }: ModelProps) {
  return (
    <group rotation={[0, 0, -0.35]}>
      {/* wire shaft */}
      <mesh>
        <cylinderGeometry args={[0.01, 0.01, 1.6, 8]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
      <mesh position={[0, 0.82, 0]}>
        <torusGeometry args={[0.05, 0.01, 8, 16]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
      {/* blade */}
      <mesh position={[0.17, 0.42, 0]} rotation={[0, 0.5, -0.25]} scale={[0.6, 1, 0.12]}>
        <sphereGeometry args={[0.3, 32, 16]} />
        <meshStandardMaterial color={color} metalness={0.55} roughness={0.22} emissive={color} emissiveIntensity={0.15} />
      </mesh>
      {/* body beads */}
      {[0.08, -0.06, -0.22].map((y, i) => (
        <mesh key={y} position={[0, y, 0]}>
          <sphereGeometry args={[0.08 + i * 0.02, 24, 16]} />
          <meshStandardMaterial color={i === 1 ? "#ff6b4a" : "#c7ccd0"} metalness={i === 1 ? 0.1 : 0.9} roughness={0.25} />
        </mesh>
      ))}
      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.09, 0.05, 0.3, 24]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
      {/* treble hook */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, -0.72, 0]} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
          <mesh position={[0.08, -0.08, 0]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.08, 0.008, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#2a2f31" {...metal} />
          </mesh>
          <mesh position={[0.16, 0.0, 0]} rotation={[0, 0, 0.5]}>
            <coneGeometry args={[0.012, 0.05, 6]} />
            <meshStandardMaterial color="#2a2f31" {...metal} />
          </mesh>
        </group>
      ))}
      {/* feather tail */}
      <mesh position={[0, -0.82, 0]}>
        <coneGeometry args={[0.06, 0.2, 12]} />
        <meshStandardMaterial color="#ff6b4a" roughness={1} />
      </mesh>
    </group>
  );
}

export function SleepingBag({ color = "#6fd3c8" }: ModelProps) {
  const baffles = [-0.6, -0.3, 0, 0.3, 0.6];
  return (
    <group rotation={[0.25, -0.6, Math.PI / 2.2]}>
      <mesh scale={[0.5, 1, 0.34]}>
        <capsuleGeometry args={[0.6, 1.1, 8, 24]} />
        <meshStandardMaterial color={color} {...fabric} />
      </mesh>
      {baffles.map((y) => (
        <mesh key={y} position={[0, y, 0]} scale={[0.5, 1, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.6, 0.03, 8, 32]} />
          <meshStandardMaterial color="#145a5e" {...fabric} />
        </mesh>
      ))}
      {/* hood opening */}
      <mesh position={[0, 0.98, 0.1]} rotation={[-0.4, 0, 0]} scale={[0.26, 0.2, 0.1]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#061619" />
      </mesh>
      {/* zipper */}
      <mesh position={[0.3, 0, 0.12]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.02, 1.6, 0.02]} />
        <meshStandardMaterial color="#c7ccd0" {...metal} />
      </mesh>
    </group>
  );
}

export function Stove({ color = "#c7ccd0" }: ModelProps) {
  return (
    <group position={[0, -0.55, 0]}>
      {/* gas canister */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.42, 32]} />
        <meshStandardMaterial color="#ff6b4a" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <sphereGeometry args={[0.45, 32, 12, 0, Math.PI * 2, 0, Math.PI / 4]} />
        <meshStandardMaterial color="#ff6b4a" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 0.12, 16]} />
        <meshStandardMaterial color={color} {...metal} />
      </mesh>
      {/* burner */}
      <mesh position={[0, 0.82, 0]}>
        <cylinderGeometry args={[0.16, 0.08, 0.22, 24]} />
        <meshStandardMaterial color={color} {...metal} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.04, 24]} />
        <meshStandardMaterial color="#2a2f31" {...metal} />
      </mesh>
      {/* flame */}
      <mesh position={[0, 1.04, 0]}>
        <coneGeometry args={[0.15, 0.16, 24, 1, true]} />
        <meshStandardMaterial color="#6fb6ff" emissive="#4f9bff" emissiveIntensity={2.5} transparent opacity={0.7} />
      </mesh>
      <pointLight position={[0, 1.1, 0]} color="#6fb6ff" intensity={1.2} distance={2} />
      {/* pot supports */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[Math.cos((i * Math.PI * 2) / 3) * 0.24, 1.0, Math.sin((i * Math.PI * 2) / 3) * 0.24]} rotation={[0, -(i * Math.PI * 2) / 3, 0.5]}>
          <boxGeometry args={[0.28, 0.025, 0.04]} />
          <meshStandardMaterial color={color} {...metal} />
        </mesh>
      ))}
    </group>
  );
}

export function PriceTag({ color = "#ff6b4a" }: ModelProps) {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.55, -0.75);
    s.lineTo(0.55, -0.75);
    s.lineTo(0.55, 0.45);
    s.lineTo(0, 0.85);
    s.lineTo(-0.55, 0.45);
    s.lineTo(-0.55, -0.75);
    const hole = new THREE.Path();
    hole.absarc(0, 0.5, 0.09, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 3 });
    g.translate(0, 0, -0.03);
    return g;
  }, []);
  // "%" glyph built from primitives (no font loading)
  return (
    <group rotation={[0, -0.35, 0.18]}>
      <mesh geometry={shape}>
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
      </mesh>
      <group position={[0, -0.18, 0.075]}>
        <mesh position={[-0.17, 0.17, 0]}>
          <torusGeometry args={[0.1, 0.035, 12, 24]} />
          <meshStandardMaterial color="#eef6f4" />
        </mesh>
        <mesh position={[0.17, -0.17, 0]}>
          <torusGeometry args={[0.1, 0.035, 12, 24]} />
          <meshStandardMaterial color="#eef6f4" />
        </mesh>
        <mesh rotation={[0, 0, -Math.PI / 4]}>
          <boxGeometry args={[0.07, 0.62, 0.05]} />
          <meshStandardMaterial color="#eef6f4" />
        </mesh>
      </group>
      {/* string */}
      <mesh position={[0, 0.85, -0.01]} rotation={[0, 0, 0.3]}>
        <torusGeometry args={[0.32, 0.012, 8, 32, Math.PI * 1.2]} />
        <meshStandardMaterial color="#c79a6b" roughness={1} />
      </mesh>
    </group>
  );
}

export function ProductModel({ type, color }: { type: string; color?: string }) {
  switch (type) {
    case "rod": return <Rod color={color} />;
    case "reel": return <Reel color={color} />;
    case "tent": return <Tent color={color} />;
    case "lantern": return <Lantern color={color} />;
    case "backpack": return <Backpack color={color} />;
    case "lure": return <Lure color={color} />;
    case "sleepingbag": return <SleepingBag color={color} />;
    case "stove": return <Stove color={color} />;
    default: return <Lantern color={color} />;
  }
}
