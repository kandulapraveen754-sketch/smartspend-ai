import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, RoundedBox, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';

export type MascotMood =
  | 'idle'
  | 'guiding'
  | 'listening'
  | 'thinking'
  | 'responding'
  | 'celebrating';

interface PhoneMascotSceneProps {
  mood: MascotMood;
  className?: string;
}

/**
 * Cute Floating Animated Smartphone Mascot (ZERO robot parts, ZERO legs/shoes):
 * Sleek rounded white-silver smartphone with electric-orange glowing rails,
 * adorable smiling face, expressive blinking eyes, rosy cheeks, and two small
 * floating animated hands (right hand gently points toward the shopping instructions).
 */
function CuteSmartphoneMascot({
  mood,
  reducedMotion,
}: {
  mood: MascotMood;
  reducedMotion: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftEyeGroupRef = useRef<THREE.Group>(null);
  const rightEyeGroupRef = useRef<THREE.Group>(null);
  const leftPupilRef = useRef<THREE.Group>(null);
  const rightPupilRef = useRef<THREE.Group>(null);
  const leftLidRef = useRef<THREE.Mesh>(null);
  const rightLidRef = useRef<THREE.Mesh>(null);
  const happyLeftEyeRef = useRef<THREE.Mesh>(null);
  const happyRightEyeRef = useRef<THREE.Mesh>(null);
  const smileRef = useRef<THREE.Mesh>(null);
  const openMouthRef = useRef<THREE.Mesh>(null);
  const leftHandRef = useRef<THREE.Group>(null);
  const rightHandRef = useRef<THREE.Group>(null);
  const blushLeftMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const blushRightMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const edgeGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const blinkState = useRef({ nextBlink: 2.0, blinking: 0 });
  const lookTarget = useRef({ x: 0.04, y: 0.0, nextSwitch: 2.0 });

  useEffect(() => {
    const g = rootRef.current;
    if (!g || reducedMotion) return;
    gsap.fromTo(
      g.scale,
      { x: 0.72, y: 0.72, z: 0.72 },
      { x: 1, y: 1, z: 1, duration: 1.0, ease: 'back.out(1.45)' },
    );
  }, [reducedMotion]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const m = reducedMotion ? 0.25 : 1;

    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return;

    // Smooth gentle floating
    const bobAmp = mood === 'celebrating' ? 0.26 : mood === 'listening' ? 0.09 : 0.16;
    const bobFreq = mood === 'celebrating' ? 5.2 : 1.75;
    const targetY = 0.15 + Math.sin(t * bobFreq) * bobAmp * m;
    root.position.y = THREE.MathUtils.lerp(root.position.y, targetY, 1 - Math.exp(-dt * 6));

    // Friendly slight angle toward the right-side chat/instructions panel
    let targetRotY = 0.18 + Math.sin(t * 0.65) * 0.12 * m;
    let targetRotX = Math.sin(t * 0.5) * 0.045 * m;
    let targetRotZ = Math.cos(t * 0.8) * 0.04 * m;

    if (mood === 'guiding') {
      targetRotY = 0.28 + Math.sin(t * 1.3) * 0.05;
      targetRotX = -0.04;
      targetRotZ = -0.05;
    } else if (mood === 'listening') {
      targetRotY = 0.06;
      targetRotX = -0.07;
      targetRotZ = Math.sin(t * 2.0) * 0.025;
    } else if (mood === 'thinking') {
      targetRotY = -0.14;
      targetRotX = 0.08;
      targetRotZ = -0.1 + Math.sin(t * 1.4) * 0.025;
    } else if (mood === 'responding') {
      targetRotY = 0.16 + Math.sin(t * 2.2) * 0.08;
      targetRotZ = Math.sin(t * 3.0) * 0.045;
    } else if (mood === 'celebrating') {
      targetRotY = Math.sin(t * 4.2) * 0.24;
      targetRotZ = Math.sin(t * 5.6) * 0.09;
    }

    body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, targetRotY, 1 - Math.exp(-dt * 5.5));
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, targetRotX, 1 - Math.exp(-dt * 5.5));
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, targetRotZ, 1 - Math.exp(-dt * 5.5));

    // Natural eye blinking
    const bs = blinkState.current;
    bs.nextBlink -= dt;
    if (bs.nextBlink <= 0) {
      bs.blinking = 1;
      bs.nextBlink = 2.5 + Math.random() * 2.3;
    }
    if (bs.blinking > 0) {
      bs.blinking = Math.max(0, bs.blinking - dt * 6.6);
    }
    const blinkAmount = bs.blinking > 0 ? Math.sin(bs.blinking * Math.PI) : 0;

    // Expressive gaze (looks subtly right toward instructions when guiding/idle)
    const lt = lookTarget.current;
    if (mood === 'guiding') {
      lt.x = 0.075;
      lt.y = 0.01;
    } else if (mood === 'idle') {
      lt.nextSwitch -= dt;
      if (lt.nextSwitch <= 0) {
        lt.x = Math.random() > 0.35 ? 0.055 : (Math.random() - 0.5) * 0.09;
        lt.y = (Math.random() - 0.5) * 0.04;
        lt.nextSwitch = 1.8 + Math.random() * 1.9;
      }
    } else if (mood === 'listening') {
      lt.x = 0;
      lt.y = 0.015;
    } else if (mood === 'thinking') {
      lt.x = -0.055;
      lt.y = 0.06;
    } else {
      lt.x = 0.03 + Math.sin(t * 2.2) * 0.025;
      lt.y = 0.01;
    }

    for (const pRef of [leftPupilRef, rightPupilRef]) {
      const p = pRef.current;
      if (!p) continue;
      p.position.x = THREE.MathUtils.lerp(p.position.x, lt.x, 1 - Math.exp(-dt * 8));
      p.position.y = THREE.MathUtils.lerp(p.position.y, lt.y, 1 - Math.exp(-dt * 8));
    }

    // Happy ^ ^ crescent eyes on celebration
    const showHappyArcs = mood === 'celebrating';
    if (leftEyeGroupRef.current) leftEyeGroupRef.current.visible = !showHappyArcs;
    if (rightEyeGroupRef.current) rightEyeGroupRef.current.visible = !showHappyArcs;
    if (happyLeftEyeRef.current) happyLeftEyeRef.current.visible = showHappyArcs;
    if (happyRightEyeRef.current) happyRightEyeRef.current.visible = showHappyArcs;

    const baseLid = mood === 'thinking' ? 0.28 : 0.02;
    const lidScale = Math.min(1, baseLid + blinkAmount * 0.98);
    if (leftLidRef.current) {
      leftLidRef.current.scale.y = Math.max(0.01, lidScale);
      leftLidRef.current.position.y = 0.16 - lidScale * 0.15;
    }
    if (rightLidRef.current) {
      rightLidRef.current.scale.y = Math.max(0.01, lidScale);
      rightLidRef.current.position.y = 0.16 - lidScale * 0.15;
    }

    // Mouth animation
    const smile = smileRef.current;
    const openMouth = openMouthRef.current;
    if (smile && openMouth) {
      if (mood === 'responding') {
        smile.visible = true;
        openMouth.visible = true;
        const talk = 0.42 + Math.abs(Math.sin(t * 10.2)) * 0.85;
        openMouth.scale.set(1, talk, 1);
        smile.scale.set(1.04, 0.74, 1);
        smile.position.y = -0.2;
      } else if (mood === 'celebrating') {
        smile.visible = true;
        openMouth.visible = true;
        openMouth.scale.set(1.25, 1.12, 1);
        smile.scale.set(1.18, 1.18, 1);
        smile.position.y = -0.17;
      } else if (mood === 'thinking') {
        smile.visible = false;
        openMouth.visible = true;
        openMouth.scale.set(0.45, 0.4, 1);
      } else if (mood === 'listening') {
        smile.visible = true;
        openMouth.visible = false;
        smile.scale.set(0.86, 0.84, 1);
        smile.position.y = -0.21;
      } else {
        smile.visible = true;
        openMouth.visible = false;
        smile.scale.set(1.04 + Math.sin(t * 1.4) * 0.04, 1.0, 1);
        smile.position.y = -0.19;
      }
    }

    // Warm rosy cheek pulse
    const targetBlush = mood === 'celebrating' ? 0.88 : mood === 'responding' ? 0.68 : 0.54;
    if (blushLeftMatRef.current) {
      blushLeftMatRef.current.opacity = THREE.MathUtils.lerp(
        blushLeftMatRef.current.opacity,
        targetBlush,
        1 - Math.exp(-dt * 4),
      );
    }
    if (blushRightMatRef.current) {
      blushRightMatRef.current.opacity = THREE.MathUtils.lerp(
        blushRightMatRef.current.opacity,
        targetBlush,
        1 - Math.exp(-dt * 4),
      );
    }

    // Electric-orange edge glow pulse
    if (edgeGlowMatRef.current) {
      const targetGlow =
        mood === 'celebrating'
          ? 3.8
          : mood === 'guiding'
            ? 3.2 + Math.sin(t * 4.5) * 0.5
            : mood === 'listening'
              ? 3.1 + Math.sin(t * 6.0) * 0.6
              : 2.5 + Math.sin(t * 2.0) * 0.25;
      edgeGlowMatRef.current.emissiveIntensity = targetGlow;
    }

    // ========== SMALL FLOATING ANIMATED HANDS ==========
    // Left hand: welcoming wave / expressive balance
    const lh = leftHandRef.current;
    if (lh) {
      let lx = -1.32;
      let ly = -0.1 + Math.sin(t * 2.0) * 0.09 * m;
      let lrz = -0.25 + Math.sin(t * 2.4) * 0.18 * m;

      if (mood === 'idle') {
        // Gentle friendly wave
        lx = -1.38;
        ly = 0.22 + Math.sin(t * 2.8) * 0.1 * m;
        lrz = -0.58 + Math.sin(t * 4.2) * 0.3 * m;
      } else if (mood === 'guiding') {
        // Rests welcomingly near body while right hand points
        lx = -1.26;
        ly = -0.18 + Math.sin(t * 2.0) * 0.06;
        lrz = -0.22;
      } else if (mood === 'listening') {
        lx = -1.36;
        ly = 0.08 + Math.sin(t * 2.6) * 0.05;
        lrz = -0.45;
      } else if (mood === 'thinking') {
        // Left hand softly raised near chin
        lx = -0.78;
        ly = -0.42 + Math.sin(t * 2.2) * 0.04;
        lrz = -1.1;
      } else if (mood === 'responding') {
        lx = -1.36;
        ly = 0.05 + Math.sin(t * 4.5) * 0.12;
        lrz = -0.45 + Math.sin(t * 4.5) * 0.28;
      } else if (mood === 'celebrating') {
        lx = -1.34;
        ly = 0.72 + Math.sin(t * 7.2) * 0.16;
        lrz = -0.95 + Math.sin(t * 7.2) * 0.24;
      }

      lh.position.x = THREE.MathUtils.lerp(lh.position.x, lx, 1 - Math.exp(-dt * 6));
      lh.position.y = THREE.MathUtils.lerp(lh.position.y, ly, 1 - Math.exp(-dt * 6));
      lh.rotation.z = THREE.MathUtils.lerp(lh.rotation.z, lrz, 1 - Math.exp(-dt * 6));
    }

    // Right hand: FRIENDLY POINTING HAND gesturing RIGHT (+X) toward shopping instructions!
    const rh = rightHandRef.current;
    if (rh) {
      let rx = 1.48;
      let ry = 0.08;
      let rrz = 0.0;
      let rry = 0.1;

      if (mood === 'idle' || mood === 'guiding') {
        // Distinct friendly beckoning point toward the right-side shopping instructions!
        const nudge = Math.sin(t * (mood === 'guiding' ? 5.0 : 2.8)) * (mood === 'guiding' ? 0.16 : 0.1) * m;
        rx = 1.56 + nudge;
        ry = 0.08 + Math.cos(t * 2.0) * 0.06 * m;
        rrz = -0.06 + Math.sin(t * 2.8) * 0.05 * m;
        rry = -0.08;
      } else if (mood === 'listening') {
        rx = 1.38;
        ry = 0.12 + Math.sin(t * 2.4) * 0.05;
        rrz = 0.45;
      } else if (mood === 'thinking') {
        rx = 1.32;
        ry = -0.25 + Math.sin(t * 1.8) * 0.05;
        rrz = -0.5;
      } else if (mood === 'responding') {
        rx = 1.48 + Math.sin(t * 4.4) * 0.1;
        ry = 0.12 + Math.cos(t * 4.6) * 0.12;
        rrz = 0.12 + Math.sin(t * 4.8) * 0.2;
      } else if (mood === 'celebrating') {
        rx = 1.36;
        ry = 0.74 + Math.cos(t * 7.2) * 0.16;
        rrz = 0.95 - Math.sin(t * 7.2) * 0.24;
      }

      rh.position.x = THREE.MathUtils.lerp(rh.position.x, rx, 1 - Math.exp(-dt * 6));
      rh.position.y = THREE.MathUtils.lerp(rh.position.y, ry, 1 - Math.exp(-dt * 6));
      rh.rotation.z = THREE.MathUtils.lerp(rh.rotation.z, rrz, 1 - Math.exp(-dt * 6));
      rh.rotation.y = THREE.MathUtils.lerp(rh.rotation.y, rry, 1 - Math.exp(-dt * 6));
    }
  });

  return (
    <group ref={rootRef} position={[-0.12, 0.15, 0]}>
      <group ref={bodyRef}>
        {/* Rounded pearl-white smartphone body */}
        <RoundedBox args={[1.82, 3.04, 0.34]} radius={0.32} smoothness={6} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#f8fafc"
            metalness={0.32}
            roughness={0.18}
            clearcoat={0.95}
            clearcoatRoughness={0.07}
          />
        </RoundedBox>

        {/* Brushed silver chamfered frame rim */}
        <RoundedBox args={[1.87, 3.09, 0.24]} radius={0.34} smoothness={5}>
          <meshStandardMaterial color="#cbd5e1" metalness={0.94} roughness={0.16} />
        </RoundedBox>

        {/* Electric-orange glowing edge rails */}
        <mesh position={[-0.942, 0, 0]}>
          <boxGeometry args={[0.026, 2.34, 0.085]} />
          <meshStandardMaterial
            ref={edgeGlowMatRef}
            color="#ffb000"
            emissive="#ff7a00"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0.942, 0, 0]}>
          <boxGeometry args={[0.026, 2.34, 0.085]} />
          <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.6} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.552, 0]}>
          <boxGeometry args={[1.12, 0.026, 0.085]} />
          <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
        <mesh position={[0, -1.552, 0]}>
          <boxGeometry args={[1.12, 0.026, 0.085]} />
          <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>

        {/* Glossy deep-obsidian curved OLED screen */}
        <RoundedBox args={[1.6, 2.74, 0.05]} radius={0.25} smoothness={5} position={[0, 0, 0.16]}>
          <meshPhysicalMaterial
            color="#07060b"
            roughness={0.05}
            metalness={0.35}
            clearcoat={1}
            clearcoatRoughness={0.04}
          />
        </RoundedBox>

        {/* Sleek top camera pill */}
        <RoundedBox args={[0.46, 0.085, 0.02]} radius={0.04} smoothness={3} position={[0, 1.18, 0.19]}>
          <meshStandardMaterial color="#18181f" roughness={0.38} metalness={0.65} />
        </RoundedBox>

        {/* Subtle rear dual camera bump */}
        <RoundedBox args={[0.62, 0.66, 0.075]} radius={0.11} smoothness={4} position={[-0.32, 0.9, -0.19]}>
          <meshStandardMaterial color="#141418" metalness={0.85} roughness={0.2} />
        </RoundedBox>
        {[
          [-0.45, 1.05],
          [-0.18, 0.78],
        ].map(([cx, cy], i) => (
          <mesh key={i} position={[cx, cy, -0.23]} rotation={[Math.PI * 0.5, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.13, 0.04, 24]} />
            <meshStandardMaterial color="#ff7a00" metalness={0.92} roughness={0.18} />
          </mesh>
        ))}

        {/* ========== CUTE SMILING FACE & EXPRESSIVE EYES ========== */}
        <group position={[0, 0.1, 0.198]}>
          {/* Left Eye */}
          <group ref={leftEyeGroupRef} position={[-0.36, 0.3, 0]}>
            <mesh>
              <circleGeometry args={[0.24, 36]} />
              <meshBasicMaterial color="#fff8f1" />
            </mesh>
            <group ref={leftPupilRef} position={[0, 0, 0.008]}>
              <mesh>
                <circleGeometry args={[0.15, 32]} />
                <meshBasicMaterial color="#120c09" />
              </mesh>
              <mesh position={[0, -0.028, 0.002]}>
                <circleGeometry args={[0.105, 24]} />
                <meshBasicMaterial color="#ff7a00" transparent opacity={0.48} />
              </mesh>
              <mesh position={[0.052, 0.062, 0.005]}>
                <circleGeometry args={[0.052, 20]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh position={[-0.048, -0.05, 0.005]}>
                <circleGeometry args={[0.024, 16]} />
                <meshBasicMaterial color="#ffedd5" />
              </mesh>
            </group>
            <mesh ref={leftLidRef} position={[0, 0.16, 0.018]}>
              <planeGeometry args={[0.52, 0.48]} />
              <meshBasicMaterial color="#07060b" />
            </mesh>
          </group>

          {/* Right Eye */}
          <group ref={rightEyeGroupRef} position={[0.36, 0.3, 0]}>
            <mesh>
              <circleGeometry args={[0.24, 36]} />
              <meshBasicMaterial color="#fff8f1" />
            </mesh>
            <group ref={rightPupilRef} position={[0, 0, 0.008]}>
              <mesh>
                <circleGeometry args={[0.15, 32]} />
                <meshBasicMaterial color="#120c09" />
              </mesh>
              <mesh position={[0, -0.028, 0.002]}>
                <circleGeometry args={[0.105, 24]} />
                <meshBasicMaterial color="#ff7a00" transparent opacity={0.48} />
              </mesh>
              <mesh position={[0.052, 0.062, 0.005]}>
                <circleGeometry args={[0.052, 20]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh position={[-0.048, -0.05, 0.005]}>
                <circleGeometry args={[0.024, 16]} />
                <meshBasicMaterial color="#ffedd5" />
              </mesh>
            </group>
            <mesh ref={rightLidRef} position={[0, 0.16, 0.018]}>
              <planeGeometry args={[0.52, 0.48]} />
              <meshBasicMaterial color="#07060b" />
            </mesh>
          </group>

          {/* Happy crescent ^ ^ eyes during celebration */}
          <mesh ref={happyLeftEyeRef} position={[-0.36, 0.25, 0.01]} visible={false}>
            <torusGeometry args={[0.16, 0.04, 12, 28, Math.PI]} />
            <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
          <mesh ref={happyRightEyeRef} position={[0.36, 0.25, 0.01]} visible={false}>
            <torusGeometry args={[0.16, 0.04, 12, 28, Math.PI]} />
            <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>

          {/* Rosy glowing cheeks */}
          <mesh position={[-0.52, -0.03, 0.004]} scale={[1.32, 0.72, 1]}>
            <circleGeometry args={[0.105, 24]} />
            <meshBasicMaterial ref={blushLeftMatRef} color="#ff7a59" transparent opacity={0.54} />
          </mesh>
          <mesh position={[0.52, -0.03, 0.004]} scale={[1.32, 0.72, 1]}>
            <circleGeometry args={[0.105, 24]} />
            <meshBasicMaterial ref={blushRightMatRef} color="#ff7a59" transparent opacity={0.54} />
          </mesh>

          {/* Cute tiny glowing nose */}
          <mesh position={[0, 0.025, 0.036]}>
            <sphereGeometry args={[0.056, 20, 20]} />
            <meshPhysicalMaterial
              color="#ff9f43"
              emissive="#ff7a00"
              emissiveIntensity={0.45}
              roughness={0.22}
              clearcoat={0.9}
            />
          </mesh>

          {/* Warm smiling mouth */}
          <mesh ref={smileRef} position={[0, -0.19, 0.012]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.195, 0.032, 12, 32, Math.PI]} />
            <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.1} toneMapped={false} />
          </mesh>

          {/* Animated open mouth (talking / thinking / celebrating) */}
          <mesh ref={openMouthRef} position={[0, -0.26, 0.012]} visible={false}>
            <circleGeometry args={[0.1, 24]} />
            <meshStandardMaterial color="#ff7a00" emissive="#ff7a00" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        </group>

        {/* Bottom glowing electric-orange home bar */}
        <mesh position={[0, -1.08, 0.19]}>
          <boxGeometry args={[0.62, 0.032, 0.01]} />
          <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.0} toneMapped={false} />
        </mesh>

        {/* ========== SMALL FLOATING CUTE HANDS (no robot arms or legs!) ========== */}
        {/* Left floating waving mitten hand */}
        <group ref={leftHandRef} position={[-1.36, 0.18, 0.14]}>
          {/* Orange wrist halo ring */}
          <mesh position={[0.04, -0.16, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
            <torusGeometry args={[0.125, 0.024, 12, 24]} />
            <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.1} toneMapped={false} />
          </mesh>
          {/* Cute palm */}
          <RoundedBox args={[0.3, 0.34, 0.18]} radius={0.11} smoothness={4} castShadow>
            <meshPhysicalMaterial color="#ffffff" roughness={0.18} metalness={0.22} clearcoat={0.92} />
          </RoundedBox>
          {/* Cute little thumb */}
          <mesh position={[0.15, 0.02, 0.02]} rotation={[0, 0, -0.55]} castShadow>
            <capsuleGeometry args={[0.06, 0.14, 10, 16]} />
            <meshPhysicalMaterial color="#ffffff" roughness={0.18} metalness={0.22} clearcoat={0.9} />
          </mesh>
        </group>

        {/* Right floating POINTING hand — points directly RIGHT toward shopping instructions! */}
        <group ref={rightHandRef} position={[1.56, 0.08, 0.18]}>
          {/* Orange wrist glow cuff */}
          <mesh position={[-0.22, 0, 0]} rotation={[0, Math.PI * 0.5, 0]}>
            <torusGeometry args={[0.12, 0.024, 12, 24]} />
            <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.4} toneMapped={false} />
          </mesh>
          {/* Palm base */}
          <RoundedBox args={[0.32, 0.3, 0.18]} radius={0.1} smoothness={4} castShadow>
            <meshPhysicalMaterial color="#ffffff" roughness={0.18} metalness={0.22} clearcoat={0.92} />
          </RoundedBox>
          {/* Friendly extended pointing index finger aimed RIGHT (+X) */}
          <mesh position={[0.26, 0.075, 0]} rotation={[0, 0, Math.PI * 0.5]} castShadow>
            <capsuleGeometry args={[0.062, 0.28, 12, 18]} />
            <meshPhysicalMaterial color="#ffffff" roughness={0.16} metalness={0.2} clearcoat={0.95} />
          </mesh>
          {/* Glowing electric-orange fingertip guide spark */}
          <mesh position={[0.45, 0.075, 0]}>
            <sphereGeometry args={[0.042, 14, 14]} />
            <meshStandardMaterial color="#ffe08a" emissive="#ff7a00" emissiveIntensity={3.2} toneMapped={false} />
          </mesh>
          {/* Cute tucked thumb above palm */}
          <mesh position={[0.04, 0.17, 0.02]} rotation={[0, 0, -0.35]}>
            <capsuleGeometry args={[0.055, 0.12, 10, 14]} />
            <meshPhysicalMaterial color="#f8fafc" roughness={0.2} metalness={0.2} clearcoat={0.9} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Smooth electric-orange glowing halo rings orbiting the floating smartphone mascot */
function ElectricOrangeRings({ mood, reducedMotion }: { mood: MascotMood; reducedMotion: boolean }) {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const baseRingRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const speed = mood === 'celebrating' ? 2.3 : mood === 'thinking' ? 1.5 : reducedMotion ? 0.25 : 1;
    const t = state.clock.elapsedTime * speed;

    if (r1.current) {
      r1.current.rotation.z = t * 0.36;
      r1.current.rotation.x = Math.PI * 0.44 + Math.sin(t * 0.45) * 0.08;
    }
    if (r2.current) {
      r2.current.rotation.z = -t * 0.28;
      r2.current.rotation.y = t * 0.18;
      r2.current.rotation.x = Math.PI * 0.56;
    }
    if (baseRingRef.current) {
      baseRingRef.current.rotation.z = t * 0.24;
    }
  });

  const ringEmissive = mood === 'celebrating' ? '#ffd166' : '#ff7a00';

  return (
    <group position={[-0.12, 0.05, 0]}>
      <mesh ref={r1}>
        <torusGeometry args={[2.18, 0.024, 14, 96]} />
        <meshStandardMaterial color="#ffb000" emissive={ringEmissive} emissiveIntensity={2.6} toneMapped={false} />
      </mesh>
      <mesh ref={r2}>
        <torusGeometry args={[2.65, 0.014, 12, 96]} />
        <meshStandardMaterial color="#ff9e2c" emissive="#e85d04" emissiveIntensity={1.65} toneMapped={false} />
      </mesh>
      <mesh ref={baseRingRef} position={[0, -2.06, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
        <torusGeometry args={[2.22, 0.036, 16, 120]} />
        <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={2.9} toneMapped={false} />
      </mesh>
    </group>
  );
}

function CircularStage({ isCompact }: { isCompact: boolean }) {
  return (
    <group position={[-0.12, -2.08, 0]}>
      {/* Sleek black glossy circular pedestal */}
      <mesh receiveShadow position={[0, -0.14, 0]}>
        <cylinderGeometry args={[2.25, 2.58, 0.28, 72]} />
        <meshStandardMaterial color="#0b0807" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh rotation={[-Math.PI * 0.5, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.55, 2.15, 72]} />
        <meshBasicMaterial color="#ff7a00" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>
      {/* Reflective obsidian showroom floor */}
      <mesh rotation={[-Math.PI * 0.5, 0, 0]} position={[0, -0.28, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        {isCompact ? (
          <meshStandardMaterial color="#060504" roughness={0.16} metalness={0.84} />
        ) : (
          <MeshReflectorMaterial
            mirror={0.6}
            blur={[260, 96]}
            resolution={512}
            mixBlur={1}
            mixStrength={1.6}
            roughness={0.26}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#070504"
            metalness={0.78}
          />
        )}
      </mesh>
    </group>
  );
}

function MascotCameraRig({
  mouseRef,
  isCompact,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  isCompact: boolean;
}) {
  const { camera } = useThree();
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const baseZ = isCompact ? 7.6 : 6.75;
    const tx = mouseRef.current.x * 0.36;
    const ty = 0.25 + mouseRef.current.y * 0.2;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, tx, 1 - Math.exp(-dt * 4));
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, ty, 1 - Math.exp(-dt * 4));
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, baseZ, 1 - Math.exp(-dt * 4));
    camera.lookAt(0.06, -0.05, 0);
  });
  return null;
}

export function PhoneMascotScene({ mood, className = '' }: PhoneMascotSceneProps) {
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mqWidth = window.matchMedia('(max-width: 1023px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncW = () => setIsCompact(mqWidth.matches);
    const syncM = () => setReducedMotion(mqMotion.matches);
    syncW();
    syncM();
    mqWidth.addEventListener('change', syncW);
    mqMotion.addEventListener('change', syncM);
    return () => {
      mqWidth.removeEventListener('change', syncW);
      mqMotion.removeEventListener('change', syncM);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      className={`relative h-full w-full overflow-hidden ${className}`}
    >
      {/* Clean electric-orange radial glow on deep black */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 64% 56% at 48% 48%, rgba(255,122,0,0.24) 0%, rgba(232,93,4,0.1) 42%, rgba(4,4,6,0) 80%)',
        }}
      />

      <CanvasErrorBoundary
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#040406] via-[#1A0D04] to-[#040406]">
            <div className="h-52 w-32 rounded-3xl border-2 border-[#FF7A00] bg-white/95 shadow-[0_0_55px_rgba(255,122,0,0.65)]" />
          </div>
        }
      >
        <Canvas
          shadows={!isCompact}
          dpr={isCompact ? [1, 1.25] : [1, 1.75]}
          camera={{ position: [0, 0.25, isCompact ? 7.6 : 6.75], fov: isCompact ? 46 : 42, near: 0.1, far: 50 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.14,
          }}
        >
          <fog attach="fog" args={['#050404', 11, 26]} />

          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={3.1} color="#fff7ed" position={[7, 7, 7]} rotation={[0, -Math.PI / 3, 0]} scale={[12, 5, 1]} />
            <Lightformer form="rect" intensity={2.6} color="#ff8c24" position={[-8, 3, -2]} rotation={[0, Math.PI / 2, 0]} scale={[12, 5, 1]} />
            <Lightformer form="rect" intensity={2.2} color="#ffb000" position={[6, -1, -7]} scale={[12, 5, 1]} />
            <Lightformer form="ring" intensity={2.0} color="#ffffff" position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={14} />
          </Environment>

          <hemisphereLight args={['#fff5eb', '#1f0d04', 0.48]} />
          <directionalLight
            position={[5, 9, 6]}
            intensity={2.45}
            color="#fff7ed"
            castShadow={!isCompact}
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[4.5, 2.0, -2.5]} intensity={55} color="#ff7a00" distance={22} decay={2} />
          <pointLight position={[-5.0, 2.5, 2.5]} intensity={32} color="#ffb000" distance={18} decay={2} />
          <pointLight position={[0, -1.2, 4.2]} intensity={24} color="#ff8c24" distance={14} decay={2} />

          <MascotCameraRig mouseRef={mouseRef} isCompact={isCompact} />
          <CuteSmartphoneMascot mood={mood} reducedMotion={reducedMotion} />
          <ElectricOrangeRings mood={mood} reducedMotion={reducedMotion} />
          <CircularStage isCompact={isCompact} />

          <Sparkles
            count={isCompact ? 34 : 78}
            scale={[12, 6.5, 8]}
            position={[0, 0.4, 0]}
            size={isCompact ? 1.5 : 2.1}
            speed={reducedMotion ? 0.08 : 0.36}
            opacity={0.58}
            color="#ffb000"
          />
          <Sparkles
            count={isCompact ? 18 : 42}
            scale={[11, 5.5, 8]}
            position={[0, 0.3, -1.2]}
            size={2.3}
            speed={reducedMotion ? 0.06 : 0.28}
            opacity={0.4}
            color="#ff7a00"
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
