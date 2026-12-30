import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import {
  type CardTextureConfig,
  createCoinFaceTexture,
  createCardFaceTexture,
  createPlatformDialTexture,
} from './textures';

const CARD_CONFIGS: Array<CardTextureConfig & { angle: number; radiusX: number; radiusZ: number; yBase: number; speed: number }> = [
  {
    id: 'card-violet',
    primary: '#2e1065',
    secondary: '#120626',
    accent: '#ff6b1a',
    holder: 'Family Prime',
    last4: '4829',
    tier: 'Decision Elite',
    angle: 0.25,
    radiusX: 4.5,
    radiusZ: 2.9,
    yBase: 1.55,
    speed: 0.24,
  },
  {
    id: 'card-sunset',
    primary: '#431407',
    secondary: '#1c0a29',
    accent: '#fb923c',
    holder: 'Smart Vault',
    last4: '9012',
    tier: 'AI Reserve',
    angle: 1.85,
    radiusX: 4.9,
    radiusZ: 3.1,
    yBase: 2.05,
    speed: 0.24,
  },
  {
    id: 'card-amethyst',
    primary: '#3b0764',
    secondary: '#0f0722',
    accent: '#c084fc',
    holder: 'Ananya Sharma',
    last4: '7741',
    tier: 'Shared Metal',
    angle: 3.45,
    radiusX: 4.35,
    radiusZ: 2.75,
    yBase: 1.35,
    speed: 0.24,
  },
  {
    id: 'card-obsidian',
    primary: '#1e1b4b',
    secondary: '#09040f',
    accent: '#ff8a3d',
    holder: 'Savings Core',
    last4: '3308',
    tier: 'Zero Fee',
    angle: 5.0,
    radiusX: 4.7,
    radiusZ: 3.0,
    yBase: 1.9,
    speed: 0.24,
  },
];

function FloatingCreditCard({ cfg }: { cfg: (typeof CARD_CONFIGS)[number] }) {
  const groupRef = useRef<THREE.Group>(null);
  const faceTex = useMemo(() => createCardFaceTexture(cfg), [cfg]);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const theta = cfg.angle + t * cfg.speed;

    // Continuous 3D elliptical carousel + depth weaving toward/away from camera
    g.position.x = Math.cos(theta) * cfg.radiusX;
    g.position.z = Math.sin(theta) * cfg.radiusZ + Math.sin(t * 0.55 + cfg.angle) * 0.7;
    g.position.y = cfg.yBase + Math.sin(t * 1.15 + cfg.angle * 2) * 0.38;

    // Smooth cinematic tilt & slow self-rotation
    g.rotation.y = -theta + Math.PI * 0.5 + Math.sin(t * 0.7 + cfg.angle) * 0.28;
    g.rotation.x = Math.sin(t * 0.8 + cfg.angle) * 0.16;
    g.rotation.z = Math.cos(t * 0.65 + cfg.angle) * 0.12;
  });

  return (
    <group ref={groupRef}>
      {/* Metallic core chassis */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.15, 1.35, 0.055]} />
        <meshStandardMaterial
          color="#1a0d2e"
          metalness={0.92}
          roughness={0.2}
          emissive={cfg.accent}
          emissiveIntensity={0.08}
        />
      </mesh>

      {/* Front luxury face */}
      <mesh position={[0, 0, 0.029]}>
        <planeGeometry args={[2.12, 1.32]} />
        <meshPhysicalMaterial
          map={faceTex}
          metalness={0.48}
          roughness={0.22}
          clearcoat={0.9}
          clearcoatRoughness={0.14}
        />
      </mesh>

      {/* Back face */}
      <mesh position={[0, 0, -0.029]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.12, 1.32]} />
        <meshPhysicalMaterial
          map={faceTex}
          metalness={0.5}
          roughness={0.26}
          clearcoat={0.85}
          color="#b8a7d6"
        />
      </mesh>

      {/* Glowing thin rim accent */}
      <mesh>
        <boxGeometry args={[2.17, 1.37, 0.02]} />
        <meshBasicMaterial color={cfg.accent} transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

function FloatingSmartCoin({
  index,
  radius,
  yBase,
  speed,
  scale,
}: {
  index: number;
  radius: number;
  yBase: number;
  speed: number;
  scale: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const faceTex = useMemo(() => createCoinFaceTexture(), []);
  const phase = index * ((Math.PI * 2) / 10);

  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const a = phase + t * speed;
    g.position.x = Math.cos(a) * radius;
    g.position.z = Math.sin(a) * (radius * 0.72);
    g.position.y = yBase + Math.sin(t * 1.6 + phase) * 0.45;
    g.rotation.y = t * 1.35 + phase;
    g.rotation.x = Math.sin(t * 0.9 + phase) * 0.35 + 0.2;
  });

  return (
    <group ref={ref} scale={scale}>
      {/* Gold/Orange rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.095, 36]} />
        <meshStandardMaterial
          color="#ff9442"
          metalness={0.95}
          roughness={0.18}
          emissive="#ff6b1a"
          emissiveIntensity={0.22}
        />
      </mesh>
      {/* Front coin face */}
      <mesh position={[0, 0, 0.049]}>
        <circleGeometry args={[0.39, 36]} />
        <meshStandardMaterial map={faceTex} metalness={0.82} roughness={0.2} />
      </mesh>
      {/* Back coin face */}
      <mesh position={[0, 0, -0.049]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[0.39, 36]} />
        <meshStandardMaterial map={faceTex} metalness={0.82} roughness={0.2} />
      </mesh>
    </group>
  );
}

function FloatingDigitalWallet({
  offsetAngle,
  radiusX,
  radiusZ,
  yBase,
}: {
  offsetAngle: number;
  radiusX: number;
  radiusZ: number;
  yBase: number;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const a = offsetAngle - t * 0.18;
    g.position.x = Math.cos(a) * radiusX;
    g.position.z = Math.sin(a) * radiusZ;
    g.position.y = yBase + Math.cos(t * 1.1 + offsetAngle) * 0.34;
    g.rotation.y = a + Math.sin(t * 0.5) * 0.35;
    g.rotation.x = Math.sin(t * 0.7 + offsetAngle) * 0.14;
    g.rotation.z = -0.15 + Math.cos(t * 0.55) * 0.08;
  });

  return (
    <group ref={ref} scale={0.92}>
      {/* Main sculpted dark violet leather-tech wallet body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.55, 1.02, 0.24]} />
        <meshPhysicalMaterial
          color="#1b0b34"
          metalness={0.55}
          roughness={0.28}
          clearcoat={0.75}
          clearcoatRoughness={0.22}
        />
      </mesh>
      {/* Front pocket flap */}
      <mesh position={[0, -0.16, 0.14]} castShadow>
        <boxGeometry args={[1.52, 0.68, 0.07]} />
        <meshPhysicalMaterial color="#27104a" metalness={0.6} roughness={0.24} clearcoat={0.8} />
      </mesh>
      {/* Glowing orange card peeking out of the wallet */}
      <mesh position={[0.08, 0.42, 0.02]} rotation={[0, 0, -0.06]}>
        <boxGeometry args={[1.28, 0.52, 0.04]} />
        <meshStandardMaterial
          color="#ff6b1a"
          emissive="#ff6b1a"
          emissiveIntensity={0.65}
          metalness={0.7}
          roughness={0.18}
        />
      </mesh>
      {/* Glowing violet LED seam */}
      <mesh position={[0, 0.19, 0.175]}>
        <boxGeometry args={[1.42, 0.025, 0.02]} />
        <meshBasicMaterial color="#c084fc" />
      </mesh>
      {/* Metallic magnetic clasp */}
      <mesh position={[0.66, -0.12, 0.185]}>
        <boxGeometry args={[0.28, 0.18, 0.05]} />
        <meshStandardMaterial color="#ffb067" metalness={0.95} roughness={0.15} />
      </mesh>
    </group>
  );
}

function FloatingPrism({ idx }: { idx: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const baseAngle = idx * ((Math.PI * 2) / 6) + 0.4;
  const radius = 2.6 + (idx % 2) * 1.9;
  const yBase = 0.8 + (idx % 3) * 1.05;
  const isOrange = idx % 2 === 0;

  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    const t = state.clock.elapsedTime;
    const a = baseAngle + t * (isOrange ? 0.32 : -0.26);
    m.position.x = Math.cos(a) * radius;
    m.position.z = Math.sin(a) * (radius * 0.78);
    m.position.y = yBase + Math.sin(t * 1.4 + idx) * 0.35;
    m.rotation.x = t * 0.65 + idx;
    m.rotation.y = t * 0.9;
  });

  return (
    <mesh ref={ref}>
      <octahedronGeometry args={[0.22, 0]} />
      <meshPhysicalMaterial
        color={isOrange ? '#ff7c2a' : '#a855f7'}
        emissive={isOrange ? '#ff5500' : '#C2410C'}
        emissiveIntensity={0.85}
        metalness={0.2}
        roughness={0.1}
        transmission={0.55}
        thickness={0.8}
        transparent
        opacity={0.92}
      />
    </mesh>
  );
}

function CircularFinancialPlatform() {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const dialRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const coreSphereRef = useRef<THREE.Mesh>(null);
  const dialTex = useMemo(() => createPlatformDialTexture(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (outerRingRef.current) outerRingRef.current.rotation.z = t * 0.25;
    if (innerRingRef.current) innerRingRef.current.rotation.z = -t * 0.42;
    if (dialRef.current) dialRef.current.rotation.z = t * 0.08;
    if (coreLightRef.current) coreLightRef.current.intensity = 9 + Math.sin(t * 2.2) * 2.5;
    if (coreSphereRef.current) {
      const s = 1 + Math.sin(t * 2.2) * 0.08;
      coreSphereRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={[0, -0.55, 0]}>
      {/* Main obsidian podium tier */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <cylinderGeometry args={[3.35, 3.85, 0.36, 72]} />
        <meshPhysicalMaterial
          color="#10061e"
          metalness={0.88}
          roughness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Upper precision dial deck */}
      <mesh ref={dialRef} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.25, 72]} />
        <meshStandardMaterial
          map={dialTex}
          transparent
          emissive="#a855f7"
          emissiveMap={dialTex}
          emissiveIntensity={0.95}
          metalness={0.5}
          roughness={0.2}
        />
      </mesh>

      {/* Glowing molten orange outer orbital ring */}
      <mesh ref={outerRingRef} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.38, 0.045, 16, 128]} />
        <meshStandardMaterial
          color="#ff9442"
          emissive="#ff6b1a"
          emissiveIntensity={2.6}
          toneMapped={false}
        />
      </mesh>

      {/* Electric violet secondary inner ring */}
      <mesh ref={innerRingRef} position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.18, 0.032, 16, 128]} />
        <meshStandardMaterial
          color="#d8b4fe"
          emissive="#9333ea"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>

      {/* Floating halo ring hovering above platform */}
      <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2 + 0.12, 0, 0]}>
        <torusGeometry args={[2.6, 0.012, 12, 128]} />
        <meshBasicMaterial color="#ff6b1a" transparent opacity={0.32} />
      </mesh>

      {/* Central floating glowing energy core */}
      <mesh ref={coreSphereRef} position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.38, 36, 36]} />
        <meshStandardMaterial
          color="#fff7ed"
          emissive="#ff6b1a"
          emissiveIntensity={2.8}
          toneMapped={false}
        />
      </mesh>

      {/* Subtle translucent core containment shell */}
      <mesh position={[0, 0.72, 0]}>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshBasicMaterial color="#a855f7" wireframe transparent opacity={0.35} />
      </mesh>

      {/* Vertical energy light beam rising through platform center */}
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.04, 1.15, 4.6, 32, 1, true]} />
        <meshBasicMaterial
          color="#ff6b1a"
          transparent
          opacity={0.07}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <pointLight ref={coreLightRef} position={[0, 0.9, 0]} color="#ff6b1a" distance={14} decay={2} />
    </group>
  );
}

function DepthOfFieldBokeh() {
  const ref = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const count = 180;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const orange = new THREE.Color('#ff8a3d');
    const violet = new THREE.Color('#a855f7');
    const white = new THREE.Color('#fde68a');

    for (let i = 0; i < count; i++) {
      // Wide foreground/background spread for cinematic depth parallax
      pos[i * 3] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 1] = Math.random() * 10 - 1;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;

      const pick = Math.random() > 0.55 ? orange : Math.random() > 0.35 ? violet : white;
      col[i * 3] = pick.r;
      col[i * 3 + 1] = pick.g;
      col[i * 3 + 2] = pick.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.025;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.14}
        vertexColors
        transparent
        opacity={0.72}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function CameraRig() {
  const { camera, pointer } = useThree();
  const targetLook = useMemo(() => new THREE.Vector3(0, 1.0, 0), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Smooth mouse-driven perspective parallax + subtle breathing dolly
    const desiredX = pointer.x * 2.1 + Math.sin(t * 0.25) * 0.45;
    const desiredY = 2.65 + pointer.y * 0.85 + Math.cos(t * 0.22) * 0.2;
    const desiredZ = 10.6 + Math.sin(t * 0.18) * 0.55;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredX, 0.045);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredY, 0.045);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, 0.035);

    targetLook.x = THREE.MathUtils.lerp(targetLook.x, pointer.x * 0.45, 0.05);
    targetLook.y = THREE.MathUtils.lerp(targetLook.y, 1.05 + pointer.y * 0.22, 0.05);
    camera.lookAt(targetLook);
  });

  return null;
}

export function HeroScene3D() {
  return (
    <CanvasErrorBoundary>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 2.7, 10.8], fov: 42, near: 0.1, far: 80 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
        className="h-full w-full"
      >
        <color attach="background" args={['#05030A']} />
        <fog attach="fog" args={['#080312', 11, 28]} />

        {/* Dramatic Cinematic Lighting */}
        <hemisphereLight args={['#a855f7', '#1a0600', 0.65]} />
        <ambientLight intensity={0.22} color="#c084fc" />
        <spotLight
          position={[8, 11, 7]}
          angle={0.45}
          penumbra={0.85}
          intensity={140}
          color="#ff9442"
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <spotLight
          position={[-9, 8, -4]}
          angle={0.5}
          penumbra={0.9}
          intensity={110}
          color="#9333ea"
        />
        <pointLight position={[-5, 2.5, 4]} intensity={22} color="#a855f7" distance={15} />
        <pointLight position={[5, 2.0, 5]} intensity={18} color="#ff6b1a" distance={14} />

        {/* Studio Lightformer reflections for luxury metallic cards & coins */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={3.5}
            color="#ff7a29"
            position={[8, 6, 4]}
            scale={[10, 3, 1]}
            target={[0, 1, 0]}
          />
          <Lightformer
            form="rect"
            intensity={3}
            color="#a855f7"
            position={[-8, 5, -2]}
            scale={[10, 4, 1]}
            target={[0, 1, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.8}
            color="#ffe4c4"
            position={[0, 9, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={8}
          />
        </Environment>

        {/* Central Circular Platform */}
        <CircularFinancialPlatform />

        {/* Floating Luxury Credit Cards */}
        {CARD_CONFIGS.map((cfg) => (
          <FloatingCreditCard key={cfg.id} cfg={cfg} />
        ))}

        {/* Floating Spinning SmartCoins */}
        {Array.from({ length: 10 }, (_, idx) => (
          <FloatingSmartCoin
            key={idx}
            index={idx}
            radius={idx % 2 === 0 ? 3.55 : 5.65}
            yBase={idx % 2 === 0 ? 0.85 : 2.65}
            speed={idx % 2 === 0 ? 0.36 : -0.22}
            scale={idx % 3 === 0 ? 1.05 : 0.78}
          />
        ))}

        {/* Futuristic Digital Wallets */}
        <FloatingDigitalWallet offsetAngle={0.9} radiusX={5.5} radiusZ={3.2} yBase={1.1} />
        <FloatingDigitalWallet offsetAngle={4.1} radiusX={5.3} radiusZ={3.4} yBase={2.35} />

        {/* Decision Intelligence Floating Glass Prisms */}
        {Array.from({ length: 6 }, (_, idx) => (
          <FloatingPrism key={idx} idx={idx} />
        ))}

        {/* Ambient Bokeh & Glowing Energy Dust */}
        <Sparkles count={70} scale={[14, 7, 10]} size={3.2} speed={0.35} color="#ff8a3d" opacity={0.65} />
        <Sparkles count={60} scale={[16, 8, 12]} size={2.6} speed={0.28} color="#c084fc" opacity={0.55} />
        <DepthOfFieldBokeh />

        {/* Realistic Glossy Reflective Floor Underneath Objects */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.92, 0]} receiveShadow>
          <planeGeometry args={[48, 48]} />
          <MeshReflectorMaterial
            blur={[260, 80]}
            resolution={512}
            mixBlur={0.85}
            mixStrength={1.6}
            roughness={0.38}
            depthScale={1.1}
            minDepthThreshold={0.3}
            maxDepthThreshold={1.4}
            color="#0b0514"
            metalness={0.78}
            mirror={0.62}
          />
        </mesh>

        <CameraRig />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
