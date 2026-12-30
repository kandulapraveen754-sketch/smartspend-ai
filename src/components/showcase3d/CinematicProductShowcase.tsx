import { type ComponentType, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowRight, ChevronDown, Cpu } from 'lucide-react';
import * as THREE from 'three';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import {
  AIChip3D,
  EarbudsCase3D,
  Headphones3D,
  Laptop3D,
  OpticRing3D,
  Smartphone3D,
  Smartwatch3D,
  Tablet3D,
} from './ProductModels3D';

gsap.registerPlugin(ScrollTrigger);

interface ScrollState {
  target: number;
  current: number;
}

type MotionProfile = 'laptop' | 'phone-fly' | 'tablet-sweep' | 'orbit' | 'accent';

interface TechDeviceSpec {
  id: string;
  Component: ComponentType<{ scale?: number }>;
  motion: MotionProfile;
  basePos: [number, number, number];
  scale: number;
  baseRot: [number, number, number];
  rotSpeed: [number, number, number];
  floatAmp: [number, number, number];
  floatFreq: [number, number, number];
  phase: number;
  /** Scroll range [enterStart, activeStart, activeEnd, exitEnd] */
  window: [number, number, number, number];
  enterOffset: [number, number, number];
  exitOffset: [number, number, number];
  alwaysOn?: boolean;
}

const TECH_DEVICES: TechDeviceSpec[] = [
  // SCENE 1 — Flagship Computing (0.00 -> 0.44)
  {
    id: 's1-hero-laptop',
    Component: Laptop3D,
    motion: 'laptop',
    basePos: [-1.15, -0.05, -0.35],
    scale: 1.06,
    baseRot: [0.16, 0.42, -0.04],
    rotSpeed: [0.06, 0.28, 0.03],
    floatAmp: [0.22, 0.24, 0.48],
    floatFreq: [0.38, 0.72, 0.34],
    phase: 0.2,
    window: [-0.25, 0.0, 0.3, 0.54],
    enterOffset: [-4.5, 1.0, -5.5],
    exitOffset: [-6.0, 1.2, 3.8],
  },
  {
    id: 's1-phone-fly-gold',
    Component: (props) => <Smartphone3D {...props} variant="gold" />,
    motion: 'phone-fly',
    basePos: [2.85, 0.2, 1.15],
    scale: 1.08,
    baseRot: [-0.08, -0.45, 0.12],
    rotSpeed: [0.14, 0.52, -0.1],
    floatAmp: [0.38, 0.28, 2.15],
    floatFreq: [0.42, 0.8, 0.48],
    phase: 1.2,
    window: [-0.25, 0.0, 0.32, 0.56],
    enterOffset: [5.5, 0.8, -7.2],
    exitOffset: [3.6, -1.2, 5.2],
  },
  {
    id: 's1-tablet-sweep',
    Component: Tablet3D,
    motion: 'tablet-sweep',
    basePos: [0.0, 1.48, -2.5],
    scale: 0.78,
    baseRot: [0.2, -0.22, -0.08],
    rotSpeed: [0.08, 0.18, 0.04],
    floatAmp: [4.2, 0.22, 0.55],
    floatFreq: [0.26, 0.65, 0.3],
    phase: 0.4,
    window: [-0.25, 0.0, 0.44, 0.72],
    enterOffset: [-7.0, 1.5, -4.0],
    exitOffset: [7.5, 0.8, 2.0],
  },
  {
    id: 's1-watch-side',
    Component: Smartwatch3D,
    motion: 'orbit',
    basePos: [-3.95, 1.05, 0.65],
    scale: 0.82,
    baseRot: [0.12, 0.55, -0.16],
    rotSpeed: [0.16, 0.46, 0.1],
    floatAmp: [0.32, 0.36, 0.72],
    floatFreq: [0.48, 0.84, 0.4],
    phase: 2.3,
    window: [-0.25, 0.0, 0.36, 0.62],
    enterOffset: [-6.0, 2.0, -4.5],
    exitOffset: [-5.5, -1.6, 3.8],
  },

  // SCENE 2 — Mobile & Slate (0.28 -> 0.76)
  {
    id: 's2-tablet-hero',
    Component: Tablet3D,
    motion: 'tablet-sweep',
    basePos: [0.0, 0.18, 0.25],
    scale: 1.08,
    baseRot: [0.14, -0.18, 0.05],
    rotSpeed: [0.06, 0.24, -0.04],
    floatAmp: [2.85, 0.24, 0.65],
    floatFreq: [0.3, 0.72, 0.34],
    phase: 1.6,
    window: [0.18, 0.4, 0.64, 0.88],
    enterOffset: [7.5, 0.4, -5.0],
    exitOffset: [-7.8, 0.9, 3.4],
  },
  {
    id: 's2-phone-fly-violet',
    Component: (props) => <Smartphone3D {...props} variant="violet" />,
    motion: 'phone-fly',
    basePos: [-2.65, -0.05, 1.45],
    scale: 1.12,
    baseRot: [0.06, 0.38, -0.14],
    rotSpeed: [0.16, -0.56, 0.12],
    floatAmp: [0.42, 0.28, 2.45],
    floatFreq: [0.44, 0.86, 0.52],
    phase: 0.5,
    window: [0.2, 0.42, 0.66, 0.9],
    enterOffset: [-6.2, -1.2, -8.0],
    exitOffset: [-2.4, 1.4, 5.6],
  },
  {
    id: 's2-phone-fly-gold',
    Component: (props) => <Smartphone3D {...props} variant="gold" />,
    motion: 'phone-fly',
    basePos: [3.15, 0.55, 0.65],
    scale: 0.98,
    baseRot: [-0.1, -0.42, 0.16],
    rotSpeed: [0.14, 0.48, -0.08],
    floatAmp: [0.36, 0.32, 2.1],
    floatFreq: [0.38, 0.78, 0.44],
    phase: 3.1,
    window: [0.22, 0.42, 0.68, 0.92],
    enterOffset: [6.8, 2.0, -7.2],
    exitOffset: [4.2, -1.4, 4.8],
  },
  {
    id: 's2-earbuds-accent',
    Component: EarbudsCase3D,
    motion: 'orbit',
    basePos: [0.45, -1.15, 1.55],
    scale: 0.88,
    baseRot: [0.18, 0.3, -0.08],
    rotSpeed: [0.12, 0.42, 0.08],
    floatAmp: [0.48, 0.22, 0.78],
    floatFreq: [0.5, 0.92, 0.4],
    phase: 4.2,
    window: [0.24, 0.44, 0.76, 1.0],
    enterOffset: [0.0, -3.5, -5.0],
    exitOffset: [-3.5, -2.0, 4.5],
  },

  // SCENE 3 — Wearable Audio & Ecosystem (0.56 -> 1.00)
  {
    id: 's3-headphones-hero',
    Component: Headphones3D,
    motion: 'orbit',
    basePos: [-0.15, 0.22, 0.55],
    scale: 1.24,
    baseRot: [0.14, -0.34, 0.08],
    rotSpeed: [0.08, 0.36, 0.05],
    floatAmp: [0.26, 0.24, 0.58],
    floatFreq: [0.38, 0.78, 0.36],
    phase: 0.7,
    window: [0.54, 0.76, 1.05, 1.3],
    enterOffset: [0.0, 3.6, -7.2],
    exitOffset: [0.0, 1.5, 3.0],
  },
  {
    id: 's3-smartwatch-hero',
    Component: Smartwatch3D,
    motion: 'orbit',
    basePos: [2.85, -0.1, 1.05],
    scale: 1.12,
    baseRot: [0.08, -0.45, 0.14],
    rotSpeed: [0.14, -0.44, 0.1],
    floatAmp: [0.28, 0.3, 0.78],
    floatFreq: [0.46, 0.88, 0.42],
    phase: 2.0,
    window: [0.56, 0.78, 1.05, 1.3],
    enterOffset: [6.8, -0.6, -5.5],
    exitOffset: [5.5, 1.2, 3.5],
  },
  {
    id: 's3-earbuds-hero',
    Component: EarbudsCase3D,
    motion: 'orbit',
    basePos: [-2.85, -0.35, 1.1],
    scale: 1.04,
    baseRot: [0.12, 0.42, -0.1],
    rotSpeed: [0.12, 0.48, -0.08],
    floatAmp: [0.3, 0.26, 0.68],
    floatFreq: [0.44, 0.82, 0.38],
    phase: 3.6,
    window: [0.58, 0.78, 1.05, 1.3],
    enterOffset: [-6.6, 0.8, -5.2],
    exitOffset: [-5.5, 1.2, 3.5],
  },
  {
    id: 's3-laptop-horizon',
    Component: Laptop3D,
    motion: 'laptop',
    basePos: [0.35, 0.55, -3.5],
    scale: 0.9,
    baseRot: [0.22, -0.35, 0.04],
    rotSpeed: [0.04, 0.22, 0.02],
    floatAmp: [0.35, 0.24, 0.45],
    floatFreq: [0.32, 0.6, 0.28],
    phase: 4.9,
    window: [0.6, 0.82, 1.05, 1.3],
    enterOffset: [0.0, 2.6, -8.0],
    exitOffset: [0.0, 1.8, -4.0],
  },

  // Continuous kinetic tech accents across all scroll scenes
  {
    id: 'accent-chip-1',
    Component: AIChip3D,
    motion: 'accent',
    basePos: [-4.1, -1.05, -0.9],
    scale: 0.78,
    baseRot: [0.3, 0.45, -0.22],
    rotSpeed: [0.24, 0.56, 0.16],
    floatAmp: [0.48, 0.36, 0.95],
    floatFreq: [0.42, 0.74, 0.34],
    phase: 1.1,
    window: [0, 0, 1, 1],
    enterOffset: [0, 0, 0],
    exitOffset: [0, 0, 0],
    alwaysOn: true,
  },
  {
    id: 'accent-chip-2',
    Component: AIChip3D,
    motion: 'accent',
    basePos: [4.25, 1.65, -1.8],
    scale: 0.7,
    baseRot: [-0.25, -0.5, 0.28],
    rotSpeed: [0.2, -0.52, 0.18],
    floatAmp: [0.52, 0.34, 0.88],
    floatFreq: [0.38, 0.68, 0.36],
    phase: 3.8,
    window: [0, 0, 1, 1],
    enterOffset: [0, 0, 0],
    exitOffset: [0, 0, 0],
    alwaysOn: true,
  },
  {
    id: 'accent-ring-1',
    Component: OpticRing3D,
    motion: 'accent',
    basePos: [1.65, 2.05, -1.4],
    scale: 0.92,
    baseRot: [0.4, 0.2, 0.1],
    rotSpeed: [0.28, 0.68, 0.24],
    floatAmp: [0.55, 0.32, 0.82],
    floatFreq: [0.46, 0.84, 0.4],
    phase: 0.6,
    window: [0, 0, 1, 1],
    enterOffset: [0, 0, 0],
    exitOffset: [0, 0, 0],
    alwaysOn: true,
  },
  {
    id: 'accent-ring-2',
    Component: OpticRing3D,
    motion: 'accent',
    basePos: [-2.15, 2.0, -0.8],
    scale: 0.84,
    baseRot: [-0.35, 0.55, -0.15],
    rotSpeed: [0.22, -0.62, 0.2],
    floatAmp: [0.5, 0.34, 0.9],
    floatFreq: [0.4, 0.78, 0.42],
    phase: 2.9,
    window: [0, 0, 1, 1],
    enterOffset: [0, 0, 0],
    exitOffset: [0, 0, 0],
    alwaysOn: true,
  },
];

const CHAPTERS = [
  { num: '01', label: 'Flagship Computing', caption: 'Laptops & precision hardware compared side by side' },
  { num: '02', label: 'Mobile & Slate', caption: 'Smartphones and pro tablets evaluated by AI' },
  { num: '03', label: 'Wearable Audio', caption: 'Headphones, watches & everyday tech intelligence' },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 0.0001)));
  return t * t * (3 - 2 * t);
}

function FloatingTechDevice({
  spec,
  scrollRef,
  reducedMotion,
  isMobile,
}: {
  spec: TechDeviceSpec;
  scrollRef: React.MutableRefObject<ScrollState>;
  reducedMotion: boolean;
  isMobile: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { Component } = spec;

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;

    const p = scrollRef.current.current;
    const t = reducedMotion ? state.clock.elapsedTime * 0.2 : state.clock.elapsedTime;
    const m = reducedMotion ? 0.3 : 1;

    let enterBlend = 1;
    let exitBlend = 0;
    if (!spec.alwaysOn) {
      enterBlend = smoothstep(spec.window[0], spec.window[1], p);
      exitBlend = smoothstep(spec.window[2], spec.window[3], p);
    }
    const visibility = spec.alwaysOn ? 1 : enterBlend * (1 - exitBlend);
    const enterAmt = 1 - enterBlend;
    const spreadX = isMobile ? 0.62 : 1;

    // Device-tailored kinetic motion profiles
    let fx = Math.sin(t * spec.floatFreq[0] + spec.phase) * spec.floatAmp[0] * m;
    let fy = Math.cos(t * spec.floatFreq[1] + spec.phase * 1.2) * spec.floatAmp[1] * m;
    let fz = Math.sin(t * spec.floatFreq[2] + spec.phase * 0.85) * spec.floatAmp[2] * m;

    if (spec.motion === 'phone-fly') {
      // Smartphones sweep dynamically toward and away from the camera
      fz = Math.sin(t * spec.floatFreq[2] + spec.phase) * spec.floatAmp[2] * m;
      fx = Math.cos(t * 0.32 + spec.phase) * 0.55 * m;
    } else if (spec.motion === 'tablet-sweep') {
      // Tablets glide smoothly horizontally through the 3D scene
      fx = Math.sin(t * spec.floatFreq[0] + spec.phase) * spec.floatAmp[0] * (isMobile ? 0.55 : 1) * m;
      fz = Math.cos(t * spec.floatFreq[0] + spec.phase) * 0.9 * m;
    }

    g.position.x =
      spec.basePos[0] * spreadX +
      fx +
      spec.enterOffset[0] * enterAmt +
      spec.exitOffset[0] * exitBlend;
    g.position.y =
      spec.basePos[1] +
      fy +
      spec.enterOffset[1] * enterAmt +
      spec.exitOffset[1] * exitBlend;
    g.position.z =
      spec.basePos[2] +
      fz +
      spec.enterOffset[2] * enterAmt +
      spec.exitOffset[2] * exitBlend;

    // Continuous realistic metallic rotation in perspective
    g.rotation.x =
      spec.baseRot[0] +
      Math.sin(t * (spec.rotSpeed[0] * 2.1 + 0.25) + spec.phase) * (spec.motion === 'laptop' ? 0.1 : 0.18);
    g.rotation.y =
      spec.baseRot[1] +
      t * spec.rotSpeed[1] * m +
      enterAmt * -1.0 +
      exitBlend * 1.0;
    g.rotation.z =
      spec.baseRot[2] +
      Math.cos(t * (spec.rotSpeed[2] * 2.4 + 0.22) + spec.phase) * (spec.motion === 'laptop' ? 0.06 : 0.14);

    const mobileScale = isMobile ? 0.78 : 1;
    const targetScale = spec.scale * mobileScale * (spec.alwaysOn ? 1 : Math.max(0.001, visibility));
    g.scale.setScalar(targetScale);
    g.visible = spec.alwaysOn || visibility > 0.015;
  });

  return (
    <group ref={groupRef}>
      <Component />
    </group>
  );
}

function StageHalos({
  scrollRef,
  reducedMotion,
}: {
  scrollRef: React.MutableRefObject<ScrollState>;
  reducedMotion: boolean;
}) {
  const ringGoldRef = useRef<THREE.Mesh>(null);
  const ringPurpleRef = useRef<THREE.Mesh>(null);
  const discRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = reducedMotion ? state.clock.elapsedTime * 0.18 : state.clock.elapsedTime;
    const p = scrollRef.current.current;

    if (ringGoldRef.current) {
      ringGoldRef.current.rotation.z = t * 0.2 + p * Math.PI * 0.9;
      ringGoldRef.current.rotation.x = Math.PI * 0.5 + Math.sin(t * 0.3) * 0.07 + p * 0.12;
    }
    if (ringPurpleRef.current) {
      ringPurpleRef.current.rotation.z = -t * 0.16 - p * Math.PI * 0.65;
      ringPurpleRef.current.rotation.y = t * 0.12;
    }
    if (discRef.current) {
      const pulse = 1 + Math.sin(t * 1.25) * 0.045;
      discRef.current.scale.set(pulse, pulse, 1);
    }
  });

  return (
    <group position={[0, -2.02, -0.4]}>
      <mesh ref={ringGoldRef} rotation={[Math.PI * 0.5, 0, 0]}>
        <torusGeometry args={[4.15, 0.024, 16, 128]} />
        <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.3} toneMapped={false} />
      </mesh>
      <mesh ref={ringPurpleRef} rotation={[Math.PI * 0.48, 0.08, 0]}>
        <torusGeometry args={[5.45, 0.018, 14, 128]} />
        <meshStandardMaterial color="#a855f7" emissive="#7c3aed" emissiveIntensity={1.7} toneMapped={false} />
      </mesh>
      <mesh ref={discRef} rotation={[-Math.PI * 0.5, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.9, 4.1, 96]} />
        <meshBasicMaterial color="#ff7a00" transparent opacity={0.06} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function CameraRig({
  scrollRef,
  mouseRef,
  isMobile,
}: {
  scrollRef: React.MutableRefObject<ScrollState>;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  isMobile: boolean;
}) {
  const { camera } = useThree();
  const targetLook = useRef(new THREE.Vector3(0, 0.12, 0));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    scrollRef.current.current = THREE.MathUtils.lerp(
      scrollRef.current.current,
      scrollRef.current.target,
      1 - Math.exp(-dt * 4.8),
    );
    const p = scrollRef.current.current;

    const baseZ = isMobile ? 11.4 : 8.8;
    const desiredX = Math.sin(p * Math.PI * 1.5) * (isMobile ? 1.2 : 2.35) + mouseRef.current.x * 0.65;
    const desiredY = 0.78 + Math.cos(p * Math.PI * 2) * 0.6 - p * 0.35 + mouseRef.current.y * 0.38;
    const desiredZ = baseZ - Math.sin(p * Math.PI) * 1.85 + (p > 0.72 ? (p - 0.72) * 2.0 : 0);

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredX, 1 - Math.exp(-dt * 4));
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredY, 1 - Math.exp(-dt * 4));
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, 1 - Math.exp(-dt * 4));

    targetLook.current.set(mouseRef.current.x * 0.28, 0.06 - p * 0.18, 0);
    camera.lookAt(targetLook.current);
  });

  return null;
}

function TechShowcaseScene({
  scrollRef,
  mouseRef,
  isMobile,
  reducedMotion,
}: {
  scrollRef: React.MutableRefObject<ScrollState>;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  return (
    <>
      <color attach="background" args={['#040406']} />
      <fog attach="fog" args={['#050408', 12, 31]} />

      {/* Offline studio Lightformer environment tuned for metallic silver, glass & anodized titanium */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#fff4e6"
          position={[8, 7, 7]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[12, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#ff9933"
          position={[-8, 2, -4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[14, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#9333ea"
          position={[7, -1, -8]}
          scale={[14, 6, 1]}
        />
        <Lightformer
          form="ring"
          intensity={2.0}
          color="#e2e8f0"
          position={[0, 11, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={16}
        />
      </Environment>

      {/* Deep black stage + orange/gold key & rim + subtle purple accent fill */}
      <hemisphereLight args={['#f8fafc', '#1a0b2e', 0.4]} />
      <directionalLight
        position={[7, 10, 7]}
        intensity={2.5}
        color="#fff6eb"
        castShadow={!isMobile}
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[5.5, 2.5, -4]} intensity={60} color="#ff7a00" distance={24} decay={2} />
      <pointLight position={[-6.5, 2.8, 3.5]} intensity={42} color="#9333ea" distance={22} decay={2} />
      <pointLight position={[0, -1.0, 5.2]} intensity={28} color="#ffb000" distance={16} decay={2} />

      <CameraRig scrollRef={scrollRef} mouseRef={mouseRef} isMobile={isMobile} />
      <StageHalos scrollRef={scrollRef} reducedMotion={reducedMotion} />

      {TECH_DEVICES.map((spec) => (
        <FloatingTechDevice
          key={spec.id}
          spec={spec}
          scrollRef={scrollRef}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
        />
      ))}

      {/* Subtle gold & violet light particles for cinematic depth */}
      <Sparkles
        count={isMobile ? 45 : 105}
        scale={[19, 9, 15]}
        position={[0, 0.8, 0]}
        size={isMobile ? 1.6 : 2.2}
        speed={reducedMotion ? 0.08 : 0.34}
        opacity={0.5}
        color="#ffb000"
      />
      <Sparkles
        count={isMobile ? 25 : 58}
        scale={[17, 8, 13]}
        position={[0, 0.5, -2]}
        size={2.3}
        speed={reducedMotion ? 0.06 : 0.26}
        opacity={0.34}
        color="#a855f7"
      />

      {/* Glossy dark reflective showroom floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.08, 0]} receiveShadow>
        <planeGeometry args={[56, 56]} />
        {isMobile ? (
          <meshStandardMaterial color="#07060b" roughness={0.14} metalness={0.85} />
        ) : (
          <MeshReflectorMaterial
            mirror={0.68}
            blur={[280, 100]}
            resolution={512}
            mixBlur={1}
            mixStrength={1.75}
            roughness={0.24}
            depthScale={1.15}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.45}
            color="#07060b"
            metalness={0.8}
          />
        )}
      </mesh>
    </>
  );
}

export function CinematicProductShowcase() {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<ScrollState>({ target: 0, current: 0 });
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [chapterIdx, setChapterIdx] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mqWidth = window.matchMedia('(max-width: 767px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncViewport = () => setIsMobile(mqWidth.matches);
    const syncMotion = () => setReducedMotion(mqMotion.matches);
    syncViewport();
    syncMotion();
    mqWidth.addEventListener('change', syncViewport);
    mqMotion.addEventListener('change', syncMotion);
    return () => {
      mqWidth.removeEventListener('change', syncViewport);
      mqMotion.removeEventListener('change', syncMotion);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    scrollRef.current.target = 0;
    scrollRef.current.current = 0;
  }, []);

  // Lenis smooth wheel + GSAP ScrollTrigger scroll-controlled scene transitions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let lenis: Lenis | null = null;
    let rafCallback: ((time: number) => void) | null = null;

    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.5,
      });

      lenis.on('scroll', ScrollTrigger.update);
      rafCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.75,
        onUpdate: (self) => {
          const p = self.progress;
          scrollRef.current.target = p;
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${Math.max(0.04, p)})`;
          }
          if (scrollCueRef.current) {
            scrollCueRef.current.style.opacity = String(Math.max(0, 1 - p * 5));
          }
          const nextIdx = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
          setChapterIdx((prev) => (prev === nextIdx ? prev : nextIdx));
        },
      });
    }, el);

    return () => {
      ctx.revert();
      if (rafCallback) {
        gsap.ticker.remove(rafCallback);
      }
      lenis?.destroy();
    };
  }, [reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    mouseRef.current.x = nx;
    mouseRef.current.y = ny;
  };

  const activeChapter = CHAPTERS[chapterIdx] ?? CHAPTERS[0];

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      className="relative w-full bg-[#040406] text-white"
      style={{ height: '350vh' }}
    >
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
        {/* Deep black cinematic studio glow: warm orange/gold center + subtle purple horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 52% at 52% 40%, rgba(255,122,0,0.18) 0%, rgba(124,58,237,0.16) 40%, rgba(4,4,6,1) 82%)',
          }}
        />

        {/* Real Three.js / React Three Fiber 3D Technology Showcase */}
        <div className="absolute inset-0">
          <CanvasErrorBoundary
            fallback={
              <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#040406] via-[#1B0D2E] to-[#3A1705]">
                <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-[#FF7A00]/40 via-[#7C3AED]/30 to-[#FFB000]/35 blur-3xl animate-pulse" />
              </div>
            }
          >
            <Canvas
              shadows={!isMobile}
              dpr={isMobile ? [1, 1.25] : [1, 1.75]}
              camera={{ position: [0, 0.78, isMobile ? 11.4 : 8.8], fov: isMobile ? 48 : 39, near: 0.1, far: 64 }}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.16,
              }}
            >
              <TechShowcaseScene
                scrollRef={scrollRef}
                mouseRef={mouseRef}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
              />
            </Canvas>
          </CanvasErrorBoundary>
        </div>

        {/* Cinematic edge vignette for razor-sharp typography */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(4,4,6,0.04) 26%, rgba(4,4,6,0.72) 100%), linear-gradient(to top, rgba(4,4,6,0.84) 0%, rgba(4,4,6,0) 30%, rgba(4,4,6,0.4) 100%)',
          }}
        />

        {/* Hero Typography & Primary Action */}
        <div className="pointer-events-none relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#FFB000]/30 bg-[#0B0912]/65 px-4 py-1.5 backdrop-blur-md">
            <Cpu className="h-3.5 w-3.5 text-[#FFB000]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#FFE0B5]">
              SmartSpend AI
            </span>
          </div>

          <h1
            className="font-display max-w-4xl text-4xl font-black uppercase leading-[0.98] tracking-[-0.03em] text-white sm:text-6xl md:text-7xl lg:text-[5.25rem]"
            style={{
              textShadow:
                '0 12px 46px rgba(0,0,0,0.9), 0 0 52px rgba(255,122,0,0.32)',
            }}
          >
            <span className="block">Smarter Tech.</span>
            <span
              className="mt-1 block bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(95deg, #FFFFFF 0%, #FFB000 38%, #FF7A00 72%, #C084FC 100%)',
              }}
            >
              Better Choices.
            </span>
          </h1>

          <p
            className="mt-5 max-w-xl text-base font-medium tracking-wide text-slate-200/90 sm:text-lg md:text-xl"
            style={{ textShadow: '0 4px 24px rgba(0,0,0,0.95)' }}
          >
            Your AI-powered technology shopping intelligence.
          </p>

          <Link
            to="/products"
            className="pointer-events-auto group mt-9 inline-flex items-center gap-2.5 rounded-full border border-[#FFB000]/45 bg-gradient-to-r from-[#FF7A00] via-[#E85D04] to-[#7C3AED] px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-[0_14px_46px_-8px_rgba(255,122,0,0.75)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FFB000]/80 hover:shadow-[0_18px_54px_-6px_rgba(255,122,0,0.92)] active:translate-y-0 sm:px-8 sm:py-4 sm:text-[15px]"
          >
            <span>Explore Products</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Bottom cinematic chapter readout & scroll hairline */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between px-6 pb-6 sm:px-10 sm:pb-8">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[11px] font-bold tracking-[0.22em] text-[#FFB000]">
                {activeChapter.num} / 03
              </span>
              <span className="h-px w-8 bg-[#FF7A00]/65" />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/90">
                {activeChapter.label}
              </span>
            </div>
            <p className="mt-1 hidden text-xs text-slate-300/70 sm:block">
              {activeChapter.caption}
            </p>
          </div>

          <div
            ref={scrollCueRef}
            className="hidden items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-slate-300/75 transition-opacity duration-300 sm:flex"
          >
            <span>Scroll to explore</span>
            <ChevronDown className="h-3.5 w-3.5 animate-bounce text-[#FFB000]" />
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="h-[2px] w-24 overflow-hidden rounded-full bg-white/15 sm:w-36">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FF7A00] via-[#FFB000] to-[#A855F7]"
                style={{ transform: 'scaleX(0.04)' }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
