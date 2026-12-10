import { useRef, forwardRef, useImperativeHandle, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, ContactShadows } from "@react-three/drei";
import { CameraControls } from "@react-three/drei";
import type { Group, Mesh } from "three";
import { CSS3DOverlay } from "./CSS3DOverlay";

export type CameraPreset = "front" | "three-quarter" | "side";

// iPhone 15 Pro ratio: 146.6 × 70.6 × 8.25 mm → use world units ×50
const BODY_W = 3.2;
const BODY_H = 6.92;
const BODY_D = 0.35;
const BEZEL = 0.22; // visible frame around the screen
const SCREEN_W = BODY_W - BEZEL * 2; // 2.76
const SCREEN_H = BODY_H - BEZEL * 2; // 6.48
const SCREEN_INSET = 0.02; // iframe sits slightly in front of glass

// Procedural iPhone body + hidden screen mesh that the iframe tracks
function Phone({ screenRef }: { screenRef: React.MutableRefObject<Mesh | null> }) {
  const rotateGroup = useRef<Group>(null);

  return (
    <group ref={rotateGroup}>
      {/* Body — natural titanium */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[BODY_W, BODY_H, BODY_D]} />
        <meshStandardMaterial color="#7a7a80" metalness={0.95} roughness={0.28} />
      </mesh>

      {/* Glass front face (slightly inset from body edges, covers full front) */}
      <mesh position={[0, 0, BODY_D / 2 + 0.001]}>
        <planeGeometry args={[BODY_W - 0.04, BODY_H - 0.04]} />
        <meshStandardMaterial color="#0a0a0c" metalness={0.3} roughness={0.08} />
      </mesh>

      {/* Camera island on back */}
      <mesh position={[-BODY_W / 2 + 0.7, BODY_H / 2 - 0.9, -BODY_D / 2 - 0.08]}>
        <boxGeometry args={[1.2, 1.2, 0.16]} />
        <meshStandardMaterial color="#1c1c1f" metalness={0.9} roughness={0.4} />
      </mesh>

      {/* Three camera lenses */}
      {[
        [-0.25, 0.25],
        [0.25, 0.25],
        [0, -0.25],
      ].map(([dx, dy], i) => (
        <mesh
          key={i}
          position={[-BODY_W / 2 + 0.7 + dx, BODY_H / 2 - 0.9 + dy, -BODY_D / 2 - 0.18]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.18, 0.18, 0.08, 32]} />
          <meshStandardMaterial color="#050505" metalness={1} roughness={0.2} />
        </mesh>
      ))}

      {/* Screen target mesh — invisible, the iframe will overlay this */}
      <mesh
        ref={screenRef}
        position={[0, 0, BODY_D / 2 + SCREEN_INSET]}
        visible={false}
      >
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshBasicMaterial />
      </mesh>
    </group>
  );
}

export const PRESET_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  front: [0, 0, 10],
  "three-quarter": [6, 3, 7.5],
  side: [10, 0, 0.5],
};

type SceneHandle = {
  goToPreset: (preset: CameraPreset) => void;
};

export const Scene = forwardRef<SceneHandle, { url: string }>(function Scene({ url }, ref) {
  const screenRef = useRef<Mesh | null>(null);
  const controlsRef = useRef<CameraControls | null>(null);
  const lastInteractionRef = useRef<number>(Date.now());
  const IDLE_MS = 4000;

  useImperativeHandle(ref, () => ({
    goToPreset: (preset) => {
      const [x, y, z] = PRESET_POSITIONS[preset];
      controlsRef.current?.setLookAt(x, y, z, 0, 0, 0, true);
      lastInteractionRef.current = Date.now();
    },
  }));

  return (
    <Canvas
      shadows
      camera={{ position: PRESET_POSITIONS["three-quarter"], fov: 35 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={["#0d0d10"]} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} castShadow />
      <directionalLight position={[-5, 2, -5]} intensity={0.3} />

      <Suspense fallback={null}>
        <Environment preset="city" />
        <Phone screenRef={screenRef} />
        <ContactShadows position={[0, -BODY_H / 2 - 0.1, 0]} opacity={0.5} scale={10} blur={2.5} />
      </Suspense>

      <CameraControls
        ref={controlsRef}
        minDistance={4}
        maxDistance={20}
        onStart={() => (lastInteractionRef.current = Date.now())}
      />

      <IdleAutoRotate controlsRef={controlsRef} lastInteractionRef={lastInteractionRef} idleMs={IDLE_MS} />

      <CSS3DOverlay targetRef={screenRef} url={url} />
    </Canvas>
  );
});

function IdleAutoRotate({
  controlsRef,
  lastInteractionRef,
  idleMs,
}: {
  controlsRef: React.RefObject<CameraControls | null>;
  lastInteractionRef: React.MutableRefObject<number>;
  idleMs: number;
}) {
  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (Date.now() - lastInteractionRef.current < idleMs) return;
    controls.azimuthAngle += delta * 0.25;
  });
  return null;
}
