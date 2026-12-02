"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, ContactShadows, Environment, Lightformer, OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useTranslations } from "next-intl";
import { Maximize2, Minimize2, Move3d, RotateCcw } from "lucide-react";
import { ProductModel } from "@/components/three/models";
import { cn } from "@/lib/utils";

const HOTSPOTS: Record<string, { key: string; pos: [number, number, number] }[]> = {
  rod: [{ key: "tip", pos: [0.9, 0.45, 0] }, { key: "guides", pos: [0.2, 0.15, 0.05] }, { key: "grip", pos: [-0.8, -0.45, 0] }],
  reel: [{ key: "spool", pos: [0.45, 0.45, 0.1] }, { key: "drag", pos: [0.6, 0.1, -0.3] }, { key: "handle", pos: [-0.2, -0.45, 0.5] }],
  tent: [{ key: "fly", pos: [0.2, 0.55, 0] }, { key: "poles", pos: [-0.6, 0.35, 0.3] }, { key: "door", pos: [0.4, -0.15, 0.6] }],
  lantern: [{ key: "light", pos: [0.35, 0.05, 0.2] }, { key: "handle", pos: [0, 0.75, 0] }, { key: "base", pos: [0.45, -0.4, 0] }],
  backpack: [{ key: "rolltop", pos: [0, 0.75, 0.2] }, { key: "pocket", pos: [0.1, -0.35, 0.45] }, { key: "bottle", pos: [0.65, -0.35, 0] }],
  lure: [{ key: "blade", pos: [0.3, 0.45, 0.1] }, { key: "body", pos: [0.15, -0.1, 0] }, { key: "hook", pos: [-0.2, -0.75, 0] }],
  sleepingbag: [{ key: "hood", pos: [-0.9, 0.3, 0.1] }, { key: "baffles", pos: [0.2, 0.2, 0.3] }, { key: "zip", pos: [0.4, -0.25, 0.3] }],
  stove: [{ key: "burner", pos: [0.25, 0.45, 0] }, { key: "supports", pos: [-0.3, 0.5, 0.1] }, { key: "canister", pos: [0.5, -0.3, 0] }],
};

const HOME = new THREE.Vector3(2.6, 1.5, 3.4);

function Glb({ url, color }: { url: string; color?: string }) {
  const { scene } = useGLTF(url);
  const [model] = useState(() => scene.clone(true));
  useEffect(() => {
    if (!color) return;
    model.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && "color" in m && o.userData.recolor !== false) m.color = new THREE.Color(color);
    });
  }, [model, color]);
  return <primitive object={model} />;
}

function CameraRig({ resetSignal, controls }: { resetSignal: number; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  const animating = useRef(false);
  useEffect(() => {
    if (resetSignal > 0) animating.current = true;
  }, [resetSignal]);
  useFrame((_, dt) => {
    if (!animating.current) return;
    const k = 1 - Math.exp(-dt * 6);
    camera.position.lerp(HOME, k);
    controls.current?.target.lerp(new THREE.Vector3(0, 0, 0), k);
    controls.current?.update();
    if (camera.position.distanceTo(HOME) < 0.01) animating.current = false;
  });
  return null;
}

/** Loading ring as a plain DOM overlay (drei <Html> mounts extra React roots that unmount mid-render). */
function Loader({ label }: { label: (p: number) => string }) {
  const { progress, active } = useProgress();
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      <div className="flex flex-col items-center gap-3 text-xs whitespace-nowrap text-pebble-400" role="status">
        <svg viewBox="0 0 36 36" className="size-12 -rotate-90" aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
          <circle cx="18" cy="18" r="16" fill="none" stroke="#6fd3c8" strokeWidth="3" strokeDasharray={`${progress} 100`} pathLength={100} />
        </svg>
        {label(Math.round(progress))}
      </div>
    </div>
  );
}

/** Projects hotspot positions to screen space every frame and moves the DOM labels via refs. */
function HotspotProjector({ points, els }: { points: [number, number, number][]; els: React.RefObject<(HTMLElement | null)[]> }) {
  const { camera, size } = useThree();
  const v = useRef(new THREE.Vector3());
  useFrame(() => {
    points.forEach((p, i) => {
      const el = els.current[i];
      if (!el) return;
      v.current.set(...p).project(camera);
      const hidden = v.current.z > 1;
      el.style.transform = `translate(${((v.current.x + 1) / 2) * size.width}px, ${((1 - v.current.y) / 2) * size.height}px) translate(-10px, -50%)`;
      el.style.opacity = hidden ? "0" : "1";
    });
  });
  return null;
}

export default function Viewer3D({
  type,
  modelUrl,
  color,
  name,
}: {
  type: string;
  modelUrl: string | null;
  color: string | null;
  name: string;
}) {
  const t = useTranslations("product.viewer");
  const th = useTranslations("product.hotspots");
  const wrap = useRef<HTMLDivElement>(null);
  const controls = useRef<OrbitControlsImpl | null>(null);
  const [interacted, setInteracted] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [reset, setReset] = useState(0);
  const [full, setFull] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reduced] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const hotspots = HOTSPOTS[type] ?? [];
  const hotspotEls = useRef<(HTMLElement | null)[]>([]);
  const btn = "grid size-10 place-items-center rounded-full border border-foam-50/15 bg-abyss-950/60 text-foam-50 backdrop-blur transition-colors hover:border-aqua-400 hover:text-aqua-400";

  return (
    <div ref={wrap} className="relative size-full bg-[radial-gradient(70%_60%_at_50%_40%,#145a5e_0%,#0c2a30_55%,#061619_100%)]" role="group" aria-label={t("label", { name })}>
      <Canvas dpr={[1, 1.75]} camera={{ position: HOME.toArray(), fov: 38 }} gl={{ antialias: true }} onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
      }}>
        <ambientLight intensity={0.35} />
        <directionalLight position={[3, 4, 2]} intensity={1.6} />
        <Environment resolution={256}>
          <Lightformer intensity={2.5} position={[0, 4, 2]} scale={[6, 2, 1]} color="#ffffff" />
          <Lightformer intensity={1.5} position={[-4, 1, -2]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} color="#6fd3c8" />
          <Lightformer intensity={1.2} position={[4, 0, 1]} rotation-y={-Math.PI / 2} scale={[4, 3, 1]} color="#ffd9c4" />
        </Environment>
        <Suspense fallback={null}>
          <Center>
            {modelUrl ? <Glb url={modelUrl} color={color ?? undefined} /> : <ProductModel type={type} color={color ?? undefined} />}
          </Center>
          <HotspotProjector points={hotspots.map((h) => h.pos)} els={hotspotEls} />
        </Suspense>
        <ContactShadows position={[0, -1.05, 0]} opacity={0.55} scale={6} blur={2.4} far={2.5} />
        <OrbitControls
          ref={controls}
          enablePan={false}
          minDistance={2.2}
          maxDistance={6.5}
          minPolarAngle={0.25}
          maxPolarAngle={Math.PI / 1.85}
          autoRotate={autoRotate && !reduced}
          autoRotateSpeed={0.8}
          enableDamping
          onStart={() => {
            setInteracted(true);
            setAutoRotate(false);
            if (idleTimer.current) clearTimeout(idleTimer.current);
          }}
          onEnd={() => {
            idleTimer.current = setTimeout(() => setAutoRotate(true), 4000);
          }}
        />
        <CameraRig resetSignal={reset} controls={controls} />
      </Canvas>

      <Loader label={(p) => t("loading", { progress: p })} />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {hotspots.map((h, i) => (
          <span
            key={h.key}
            ref={(el) => { hotspotEls.current[i] = el; }}
            className="absolute top-0 left-0 flex items-center opacity-0 transition-opacity"
          >
            <span className="relative grid size-5 place-items-center rounded-full border border-aqua-400 bg-abyss-950/70">
              <span className="size-1.5 rounded-full bg-aqua-400" />
              <span className="absolute inset-0 animate-ping rounded-full border border-aqua-400/60 motion-reduce:animate-none" />
            </span>
            <span className="ml-2 rounded-full bg-abyss-950/80 px-2.5 py-1 text-[11px] whitespace-nowrap text-foam-50 backdrop-blur">
              {th(`${type}.${h.key}` as "rod.tip")}
            </span>
          </span>
        ))}
      </div>
      <p className={cn("pointer-events-none absolute inset-x-0 bottom-5 flex items-center justify-center gap-2 text-xs text-[#94a8a6] transition-opacity duration-700", interacted && "opacity-0")}>
        <Move3d className="size-4" aria-hidden="true" />
        {t("hint")}
      </p>
      <div className="absolute top-3 right-3 flex gap-2">
        <button type="button" className={btn} onClick={() => setReset((r) => r + 1)} aria-label={t("reset")}>
          <RotateCcw className="size-4" />
        </button>
        <button
          type="button"
          className={btn}
          aria-label={full ? t("exitFullscreen") : t("fullscreen")}
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen())}
        >
          {full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
      </div>
    </div>
  );
}
