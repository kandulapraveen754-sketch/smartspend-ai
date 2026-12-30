import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';

export interface ChartDatum3D {
  label: string;
  spent: number;
  allocated: number;
  pct: number;
  color: string;
}

function BarPillar({
  datum,
  index,
  total,
  maxValue,
  isHovered,
  onHover,
}: {
  datum: ChartDatum3D;
  index: number;
  total: number;
  maxValue: number;
  isHovered: boolean;
  onHover: (idx: number | null) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const capRef = useRef<THREE.Mesh>(null);
  const targetHeight = Math.max(0.35, (datum.spent / Math.max(1, maxValue)) * 3.6);
  const angle = (index / Math.max(1, total)) * Math.PI * 2;
  const radius = 2.45;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  const displayColor = isHovered ? '#ff7a29' : datum.pct >= 90 ? '#ff5722' : index % 2 === 0 ? '#a855f7' : '#ff8c38';

  useFrame((state, delta) => {
    const m = meshRef.current;
    const c = capRef.current;
    if (!m || !c) return;
    const h = THREE.MathUtils.lerp(m.scale.y, targetHeight * (isHovered ? 1.08 : 1), Math.min(1, delta * 4.5));
    m.scale.y = h;
    m.position.y = h / 2;
    c.position.y = h + 0.08 + Math.sin(state.clock.elapsedTime * 2.4 + index) * 0.03;
  });

  return (
    <group position={[x, 0, z]}>
      {/* Main glass-metallic glowing pillar */}
      <mesh
        ref={meshRef}
        castShadow
        scale={[1, 0.2, 1]}
        position={[0, 0.1, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(index);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <boxGeometry args={[0.62, 1, 0.62]} />
        <meshPhysicalMaterial
          color={displayColor}
          emissive={displayColor}
          emissiveIntensity={isHovered ? 1.2 : 0.42}
          metalness={0.55}
          roughness={0.18}
          clearcoat={0.9}
        />
      </mesh>

      {/* Luminous crown cap */}
      <mesh ref={capRef} position={[0, 0.4, 0]}>
        <boxGeometry args={[0.66, 0.08, 0.66]} />
        <meshBasicMaterial color={isHovered ? '#fff7ed' : '#ff9442'} />
      </mesh>

      {/* Subtle base pad */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.5, 32]} />
        <meshBasicMaterial color={displayColor} transparent opacity={isHovered ? 0.9 : 0.35} />
      </mesh>
    </group>
  );
}

function ChartRig({
  data,
  hovered,
  setHovered,
}: {
  data: ChartDatum3D[];
  hovered: number | null;
  setHovered: (idx: number | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const maxVal = useMemo(() => Math.max(...data.map((d) => d.spent), 100), [data]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    // Slow continuous cinematic rotation, pausing softly while user inspects a bar
    const speed = hovered !== null ? 0.03 : 0.22;
    groupRef.current.rotation.y += delta * speed;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.03;
  });

  return (
    <group ref={groupRef} position={[0, -1.0, 0]}>
      {/* Base precision disc */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <cylinderGeometry args={[3.4, 3.65, 0.14, 64]} />
        <meshPhysicalMaterial color="#120721" metalness={0.85} roughness={0.22} clearcoat={0.9} />
      </mesh>

      {/* Glowing perimeter ring */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.35, 0.03, 14, 100]} />
        <meshBasicMaterial color="#a855f7" />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.6, 0.02, 14, 80]} />
        <meshBasicMaterial color="#ff6b1a" transparent opacity={0.75} />
      </mesh>

      {data.map((d, i) => (
        <BarPillar
          key={d.label}
          datum={d}
          index={i}
          total={data.length}
          maxValue={maxVal}
          isHovered={hovered === i}
          onHover={setHovered}
        />
      ))}
    </group>
  );
}

export function AnalyticsChart3D({
  data,
  onSelectChange,
}: {
  data: ChartDatum3D[];
  onSelectChange?: (item: ChartDatum3D | null) => void;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  const handleHover = (idx: number | null) => {
    setHovered(idx);
    onSelectChange?.(idx !== null ? data[idx] ?? null : null);
  };

  return (
    <CanvasErrorBoundary>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 3.3, 8.2], fov: 40 }}
        className="h-full w-full"
      >
        <color attach="background" args={['#07030F']} />
        <fog attach="fog" args={['#07030F', 10, 22]} />
        <ambientLight intensity={0.45} color="#d8b4fe" />
        <pointLight position={[5, 6, 4]} intensity={40} color="#ff7a29" />
        <pointLight position={[-6, 5, -3]} intensity={35} color="#9333ea" />

        <ChartRig data={data} hovered={hovered} setHovered={handleHover} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.08, 0]}>
          <planeGeometry args={[28, 28]} />
          <MeshReflectorMaterial
            blur={[200, 60]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={1.2}
            roughness={0.42}
            color="#0a0414"
            metalness={0.8}
            mirror={0.5}
          />
        </mesh>
      </Canvas>
    </CanvasErrorBoundary>
  );
}
