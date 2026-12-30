import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';

const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uEnergy;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying float vNoise;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec3 p = position;
    float n =
      sin(p.x * 3.1 + uTime * 1.8) *
      cos(p.y * 3.3 - uTime * 1.4) *
      sin(p.z * 2.9 + uTime * 1.5);
    float ripple = sin(length(p.xy) * 6.0 - uTime * 2.8) * 0.04;
    float disp = (n * 0.14 + ripple) * (1.0 + uEnergy * 0.85);
    vNoise = n;
    vec3 newPos = p + normal * disp;
    vPosition = (modelViewMatrix * vec4(newPos, 1.0)).xyz;
    gl_Position = projectionMatrix * vec4(vPosition, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uEnergy;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying float vNoise;

  void main() {
    vec3 viewDir = normalize(-vPosition);
    float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 2.35);

    vec3 deepPurple = vec3(0.18, 0.04, 0.38);
    vec3 electricViolet = vec3(0.62, 0.24, 0.96);
    vec3 moltenOrange = vec3(1.0, 0.42, 0.08);
    vec3 hotCore = vec3(1.0, 0.85, 0.62);

    float mixVal = clamp(vNoise * 0.5 + 0.5, 0.0, 1.0);
    vec3 base = mix(deepPurple, electricViolet, mixVal);
    base = mix(base, moltenOrange, fresnel * 0.95 + sin(uTime * 1.8 + vNoise * 4.0) * 0.12 + uEnergy * 0.28);
    base += hotCore * pow(fresnel, 3.6) * (0.9 + uEnergy * 0.7);

    gl_FragColor = vec4(base, 0.96);
  }
`;

function NeuralPlasmaOrb({ active }: { active: boolean }) {
  const orbRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const satGroupRef = useRef<THREE.Group>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uEnergy: { value: 0 },
    }),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    uniforms.uTime.value = t * (active ? 1.85 : 1.0);
    uniforms.uEnergy.value = THREE.MathUtils.lerp(
      uniforms.uEnergy.value,
      active ? 1.0 : 0.0,
      Math.min(1, delta * 3.5)
    );

    const spinBoost = active ? 2.4 : 1.0;
    if (orbRef.current) {
      orbRef.current.rotation.y += delta * 0.25 * spinBoost;
      orbRef.current.position.y = Math.sin(t * 1.2) * 0.12;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.55 * spinBoost;
      ring1Ref.current.rotation.x = 1.15 + Math.sin(t * 0.4) * 0.12;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * 0.68 * spinBoost;
      ring2Ref.current.rotation.z = 0.75;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x = t * 0.45 * spinBoost;
      ring3Ref.current.rotation.y = 0.45;
    }
    if (satGroupRef.current) {
      satGroupRef.current.rotation.y = t * 0.5 * spinBoost;
    }
  });

  return (
    <group>
      {/* Core Shader Plasma Sphere */}
      <mesh ref={orbRef}>
        <icosahedronGeometry args={[1.42, 48]} />
        <shaderMaterial
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
        />
      </mesh>

      {/* Soft Outer Volumetric Aura */}
      <mesh>
        <sphereGeometry args={[1.82, 32, 32]} />
        <meshBasicMaterial
          color={active ? '#ff6b1a' : '#9333ea'}
          transparent
          opacity={active ? 0.16 : 0.1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Three Counter-Rotating Gyroscopic Energy Rings */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[2.18, 0.025, 16, 128]} />
        <meshBasicMaterial color="#ff7a29" transparent opacity={0.85} />
      </mesh>
      <mesh ref={ring2Ref}>
        <torusGeometry args={[2.45, 0.018, 16, 128]} />
        <meshBasicMaterial color="#c084fc" transparent opacity={0.75} />
      </mesh>
      <mesh ref={ring3Ref}>
        <torusGeometry args={[1.95, 0.014, 16, 128]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.5} />
      </mesh>

      {/* Orbiting Intelligence Spark Satellites */}
      <group ref={satGroupRef}>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 2.55, Math.sin(a * 2) * 0.65, Math.sin(a) * 2.55]}>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshBasicMaterial color={i % 2 === 0 ? '#ff9442' : '#d8b4fe'} />
            </mesh>
          );
        })}
      </group>

      <Sparkles
        count={active ? 80 : 45}
        scale={6.5}
        size={active ? 3.5 : 2.2}
        speed={active ? 1.1 : 0.4}
        color="#ff9442"
        opacity={0.75}
      />
    </group>
  );
}

export function AiOrb3D({ active = false }: { active?: boolean }) {
  return (
    <CanvasErrorBoundary>
      <Canvas camera={{ position: [0, 0, 6.2], fov: 44 }} dpr={[1, 2]} className="h-full w-full">
        <color attach="background" args={['#06030D']} />
        <ambientLight intensity={0.4} />
        <pointLight position={[4, 3, 4]} intensity={25} color="#ff6b1a" />
        <pointLight position={[-4, -2, 3]} intensity={22} color="#a855f7" />
        <NeuralPlasmaOrb active={active} />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
