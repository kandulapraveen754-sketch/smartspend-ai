import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

const TECH_TEX_CACHE = new Map<string, THREE.CanvasTexture>();

function createCanvasTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const existing = TECH_TEX_CACHE.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  TECH_TEX_CACHE.set(key, texture);
  return texture;
}

function getLaptopScreenTexture() {
  return createCanvasTexture('tech-laptop-screen', 1024, 640, (ctx, w, h) => {
    // Deep obsidian OLED wallpaper
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#07060b');
    bg.addColorStop(0.5, '#120a1f');
    bg.addColorStop(1, '#090605');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle orange-gold aurora sweep
    const g1 = ctx.createRadialGradient(w * 0.72, h * 0.34, 24, w * 0.72, h * 0.34, 420);
    g1.addColorStop(0, 'rgba(255, 176, 0, 0.78)');
    g1.addColorStop(0.32, 'rgba(255, 122, 0, 0.42)');
    g1.addColorStop(0.7, 'rgba(124, 58, 237, 0.16)');
    g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    // Subtle purple counter-aurora
    const g2 = ctx.createRadialGradient(w * 0.24, h * 0.78, 20, w * 0.24, h * 0.78, 360);
    g2.addColorStop(0, 'rgba(147, 51, 234, 0.45)');
    g2.addColorStop(0.55, 'rgba(88, 28, 135, 0.15)');
    g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    // Fine architectural grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    for (let x = 64; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 64; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Minimal glass window chrome
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = 'rgba(255,176,0,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(72, 72, w - 144, h - 144, 24);
    ctx.fill();
    ctx.stroke();

    // Window dots
    const dotColors = ['#ff7a00', '#ffb000', '#a855f7'];
    dotColors.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(114 + idx * 24, 112, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Display brand typography
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('SMARTSPEND', 114, 224);
    ctx.fillStyle = '#ffb000';
    ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('PRO AI', 506, 224);

    ctx.fillStyle = 'rgba(255,237,213,0.72)';
    ctx.font = '500 22px "Inter", system-ui, sans-serif';
    ctx.fillText('Real-time hardware price intelligence & benchmarks', 114, 268);

    // Sleek glowing price trend wave chart
    ctx.strokeStyle = '#ff7a00';
    ctx.lineWidth = 5;
    ctx.beginPath();
    const pts: Array<[number, number]> = [
      [114, 468],
      [230, 424],
      [350, 446],
      [480, 362],
      [620, 384],
      [760, 304],
      [890, 326],
    ];
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Under-curve gradient fill
    const fillG = ctx.createLinearGradient(0, 300, 0, 500);
    fillG.addColorStop(0, 'rgba(255,122,0,0.34)');
    fillG.addColorStop(1, 'rgba(255,122,0,0)');
    ctx.fillStyle = fillG;
    ctx.lineTo(890, 505);
    ctx.lineTo(114, 505);
    ctx.closePath();
    ctx.fill();

    // Glowing node markers
    pts.forEach(([px, py], i) => {
      if (i === 3 || i === 5) {
        ctx.fillStyle = '#ffb000';
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });

    // Bottom spec pills
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(114, 496, 178, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#ffb000';
    ctx.font = '700 16px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText('OLED · 16" · M-CLASS', 132, 520);

    ctx.fillStyle = 'rgba(147,51,234,0.28)';
    ctx.beginPath();
    ctx.roundRect(310, 496, 168, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#e9d5ff';
    ctx.fillText('AI MATCH 98/100', 330, 520);
  });
}

function getKeyboardDeckTexture() {
  return createCanvasTexture('tech-laptop-keyboard', 1024, 640, (ctx, w, h) => {
    // Anodized silver-graphite deck surface
    const deck = ctx.createLinearGradient(0, 0, 0, h);
    deck.addColorStop(0, '#27272e');
    deck.addColorStop(1, '#18181d');
    ctx.fillStyle = deck;
    ctx.fillRect(0, 0, w, h);

    // Subtle speaker micro-perf strips on sides
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    for (let y = 78; y < 340; y += 14) {
      for (let x = 28; x < 92; x += 14) {
        ctx.fillRect(x, y, 5, 5);
        ctx.fillRect(w - x - 5, y, 5, 5);
      }
    }

    // Recessed keyboard well
    ctx.fillStyle = '#0d0d11';
    ctx.beginPath();
    ctx.roundRect(118, 56, w - 236, 300, 14);
    ctx.fill();

    // Keycap matrix with faint warm amber backlight edges
    const rows = 5;
    const cols = 13;
    const startX = 134;
    const startY = 72;
    const keyW = (w - 268 - (cols - 1) * 8) / cols;
    const keyH = (268 - (rows - 1) * 10) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === 4 && c >= 4 && c <= 8) {
          if (c === 4) {
            ctx.fillStyle = '#18181f';
            ctx.strokeStyle = 'rgba(255,176,0,0.22)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(startX + c * (keyW + 8), startY + r * (keyH + 10), keyW * 5 + 32, keyH, 6);
            ctx.fill();
            ctx.stroke();
          }
          continue;
        }
        ctx.fillStyle = '#18181f';
        ctx.strokeStyle = 'rgba(255,150,60,0.2)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(startX + c * (keyW + 8), startY + r * (keyH + 10), keyW, keyH, 6);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Precision haptic glass trackpad
    ctx.fillStyle = '#202027';
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 165, 396, 330, 196, 16);
    ctx.fill();
    ctx.stroke();
  });
}

function getPhoneScreenTexture(variant: 'gold' | 'violet') {
  return createCanvasTexture(`tech-phone-screen-${variant}`, 512, 1024, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#07060b');
    bg.addColorStop(0.5, variant === 'gold' ? '#1a0c05' : '#140924');
    bg.addColorStop(1, '#040407');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Dynamic OLED halo sculpture
    const orb = ctx.createRadialGradient(w * 0.5, h * 0.42, 18, w * 0.5, h * 0.42, 240);
    if (variant === 'gold') {
      orb.addColorStop(0, 'rgba(255, 210, 110, 0.95)');
      orb.addColorStop(0.32, 'rgba(255, 122, 0, 0.65)');
      orb.addColorStop(0.68, 'rgba(124, 58, 237, 0.25)');
    } else {
      orb.addColorStop(0, 'rgba(216, 180, 254, 0.92)');
      orb.addColorStop(0.34, 'rgba(147, 51, 234, 0.6)');
      orb.addColorStop(0.7, 'rgba(255, 122, 0, 0.3)');
    }
    orb.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);

    // Top dynamic island pill
    ctx.fillStyle = '#020203';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 58, 28, 116, 30, 15);
    ctx.fill();

    // Time display
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = '800 92px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(variant === 'gold' ? '19:42' : '09:41', w / 2, 188);

    ctx.fillStyle = variant === 'gold' ? '#ffb000' : '#d8b4fe';
    ctx.font = '700 22px "Inter", system-ui, sans-serif';
    ctx.fillText('SMARTSPEND OS · AI', w / 2, 232);

    // Sleek glowing concentric tech ring
    ctx.strokeStyle = variant === 'gold' ? 'rgba(255,176,0,0.85)' : 'rgba(192,132,252,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.46, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.46, 136, -0.5, 2.5);
    ctx.stroke();

    // Floating glass insight cards at bottom
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.strokeStyle = 'rgba(255,176,0,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(42, 720, w - 84, 110, 24);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb000';
    ctx.font = '700 18px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText('AI SCORE · 96 / 100', 74, 766);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 22px "Inter", system-ui, sans-serif';
    ctx.fillText('Best Price Detected', 74, 804);

    // Bottom app dock dots
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === 1 ? '#ff7a00' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.roundRect(86 + i * 92, 898, 62, 62, 18);
      ctx.fill();
    }
  });
}

function getTabletScreenTexture() {
  return createCanvasTexture('tech-tablet-screen', 1024, 720, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#09070e');
    bg.addColorStop(0.6, '#1c0c2e');
    bg.addColorStop(1, '#1a0b04');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Diagonal luminous metallic ribbons
    const ribbon = ctx.createLinearGradient(0, h, w, 0);
    ribbon.addColorStop(0, 'rgba(147,51,234,0.65)');
    ribbon.addColorStop(0.48, 'rgba(255,122,0,0.75)');
    ribbon.addColorStop(1, 'rgba(255,196,60,0.85)');
    ctx.strokeStyle = ribbon;
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(80, 560);
    ctx.bezierCurveTo(320, 120, 620, 620, 940, 160);
    ctx.stroke();

    // Soft glass overlay card
    ctx.fillStyle = 'rgba(8,6,14,0.68)';
    ctx.strokeStyle = 'rgba(255,176,0,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(68, 72, 420, 220, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffb000';
    ctx.font = '700 20px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText('COMPARE · PRO DISPLAY', 106, 134);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('XDR SLATE', 106, 198);
    ctx.fillStyle = 'rgba(255,255,255,0.66)';
    ctx.font = '500 20px "Inter", system-ui, sans-serif';
    ctx.fillText('120Hz · Precision Color · AI Ready', 106, 244);

    // Sleek bar spectrum on bottom right
    const bars = [110, 175, 145, 220, 260, 195, 285];
    bars.forEach((bh, i) => {
      const bx = 560 + i * 54;
      const barGrad = ctx.createLinearGradient(0, h - 84 - bh, 0, h - 84);
      barGrad.addColorStop(0, '#ffb000');
      barGrad.addColorStop(0.55, '#ff7a00');
      barGrad.addColorStop(1, '#7c3aed');
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(bx, h - 84 - bh, 32, bh, 12);
      ctx.fill();
    });
  });
}

function getWatchFaceTexture() {
  return createCanvasTexture('tech-watch-face', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#030306';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    // Luminous activity / savings rings
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,122,0,0.92)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 196, -Math.PI * 0.5, Math.PI * 1.15);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(168,85,247,0.85)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 160, -Math.PI * 0.5, Math.PI * 0.85);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,196,60,0.92)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 128, -Math.PI * 0.5, Math.PI * 1.32);
    ctx.stroke();

    // Precision dial ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? '#ffb000' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = i % 3 === 0 ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
      ctx.lineTo(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106);
      ctx.stroke();
    }

    // Digital readout center
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 58px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText('10:09', cx, cy - 6);
    ctx.fillStyle = '#ffb000';
    ctx.font = '700 20px "Inter", system-ui, sans-serif';
    ctx.fillText('AI PULSE', cx, cy + 40);
  });
}

function getChipTexture() {
  return createCanvasTexture('tech-ai-chip', 512, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#121218');
    bg.addColorStop(1, '#26232e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Metallic border trace
    ctx.strokeStyle = '#ffb000';
    ctx.lineWidth = 8;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    // Gold circuit lines radiating from center core
    ctx.strokeStyle = 'rgba(255,140,40,0.48)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const offset = 88 + i * 48;
      ctx.beginPath();
      ctx.moveTo(offset, 28);
      ctx.lineTo(offset, 148);
      ctx.moveTo(offset, h - 28);
      ctx.lineTo(offset, h - 148);
      ctx.moveTo(28, offset);
      ctx.lineTo(148, offset);
      ctx.moveTo(w - 28, offset);
      ctx.lineTo(w - 148, offset);
      ctx.stroke();
    }

    // Center silicon die
    ctx.fillStyle = '#09090d';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(148, 148, w - 296, h - 296, 24);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb000';
    ctx.font = '800 56px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText('AI', w / 2, w / 2 - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '700 22px "Inter", system-ui, sans-serif';
    ctx.fillText('NEURAL CORE', w / 2, w / 2 + 38);
  });
}

/** 1. Premium Aluminum Ultrabook Laptop */
export function Laptop3D({ scale = 1 }: { scale?: number }) {
  const screenTex = useMemo(() => getLaptopScreenTexture(), []);
  const kbTex = useMemo(() => getKeyboardDeckTexture(), []);

  return (
    <group scale={scale}>
      {/* Precision anodized silver/titanium base deck */}
      <RoundedBox args={[3.2, 0.11, 2.18]} radius={0.035} smoothness={4} position={[0, -0.52, 0.35]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#a8adb8"
          metalness={0.92}
          roughness={0.22}
          clearcoat={0.55}
          clearcoatRoughness={0.18}
        />
      </RoundedBox>
      {/* Keyboard + glass trackpad plane */}
      <mesh position={[0, -0.461, 0.35]} rotation={[-Math.PI * 0.5, 0, 0]}>
        <planeGeometry args={[2.98, 1.98]} />
        <meshStandardMaterial map={kbTex} roughness={0.38} metalness={0.45} />
      </mesh>
      {/* Subtle glowing amber edge accent along front lip */}
      <mesh position={[0, -0.51, 1.445]}>
        <boxGeometry args={[0.92, 0.018, 0.012]} />
        <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={1.8} toneMapped={false} />
      </mesh>

      {/* Hinge cylinder */}
      <mesh position={[0, -0.48, -0.71]} rotation={[0, 0, Math.PI * 0.5]} castShadow>
        <cylinderGeometry args={[0.048, 0.048, 2.42, 24]} />
        <meshStandardMaterial color="#3f3f46" metalness={0.95} roughness={0.2} />
      </mesh>

      {/* Angled ultra-thin display lid */}
      <group position={[0, -0.48, -0.71]} rotation={[-0.24, 0, 0]}>
        <RoundedBox args={[3.2, 2.06, 0.075]} radius={0.03} smoothness={4} position={[0, 1.03, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#b4bac6"
            metalness={0.94}
            roughness={0.18}
            clearcoat={0.7}
            clearcoatRoughness={0.12}
          />
        </RoundedBox>
        {/* Black glass display bezel */}
        <mesh position={[0, 1.03, 0.041]}>
          <planeGeometry args={[3.08, 1.94]} />
          <meshPhysicalMaterial color="#050508" roughness={0.08} metalness={0.35} clearcoat={1} />
        </mesh>
        {/* Glowing OLED UI screen */}
        <mesh position={[0, 1.03, 0.044]}>
          <planeGeometry args={[2.92, 1.78]} />
          <meshStandardMaterial
            map={screenTex}
            emissiveMap={screenTex}
            emissive="#ffffff"
            emissiveIntensity={0.82}
            roughness={0.12}
            metalness={0.12}
          />
        </mesh>
        {/* Rear lid luminous brand emblem */}
        <mesh position={[0, 1.06, -0.042]} rotation={[0, Math.PI, 0]}>
          <ringGeometry args={[0.16, 0.22, 36]} />
          <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** 2. Modern Flagship Titanium Smartphone */
export function Smartphone3D({ scale = 1, variant = 'gold' }: { scale?: number; variant?: 'gold' | 'violet' }) {
  const screenTex = useMemo(() => getPhoneScreenTexture(variant), [variant]);
  const frameColor = variant === 'gold' ? '#c8b69c' : '#8b8d9e';

  return (
    <group scale={scale}>
      {/* Chamfered titanium frame */}
      <RoundedBox args={[0.98, 2.02, 0.115]} radius={0.12} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={frameColor}
          metalness={0.94}
          roughness={0.18}
          clearcoat={0.8}
          clearcoatRoughness={0.1}
        />
      </RoundedBox>
      {/* Frosted glass rear backplate */}
      <RoundedBox args={[0.9, 1.94, 0.015]} radius={0.095} smoothness={4} position={[0, 0, -0.056]}>
        <meshPhysicalMaterial
          color={variant === 'gold' ? '#1c1816' : '#181421'}
          roughness={0.28}
          metalness={0.45}
          clearcoat={0.9}
        />
      </RoundedBox>
      {/* Edge-to-edge OLED screen */}
      <mesh position={[0, 0, 0.06]}>
        <planeGeometry args={[0.88, 1.92]} />
        <meshStandardMaterial
          map={screenTex}
          emissiveMap={screenTex}
          emissive="#ffffff"
          emissiveIntensity={0.78}
          roughness={0.06}
          metalness={0.15}
        />
      </mesh>
      {/* Triple camera plateau on rear */}
      <RoundedBox args={[0.42, 0.48, 0.045]} radius={0.06} smoothness={3} position={[-0.18, 0.66, -0.074]}>
        <meshPhysicalMaterial color="#141418" metalness={0.7} roughness={0.2} clearcoat={1} />
      </RoundedBox>
      {[
        [-0.27, 0.78],
        [-0.27, 0.56],
        [-0.08, 0.67],
      ].map(([cx, cy], idx) => (
        <group key={idx} position={[cx, cy, -0.102]} rotation={[Math.PI * 0.5, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.078, 0.084, 0.032, 24]} />
            <meshStandardMaterial color={frameColor} metalness={0.96} roughness={0.15} />
          </mesh>
          <mesh position={[0, -0.012, 0]}>
            <cylinderGeometry args={[0.056, 0.056, 0.016, 20]} />
            <meshPhysicalMaterial color="#0b1120" roughness={0.02} metalness={0.9} clearcoat={1} />
          </mesh>
        </group>
      ))}
      {/* Titanium side action button */}
      <mesh position={[0.498, 0.34, 0]}>
        <boxGeometry args={[0.02, 0.24, 0.036]} />
        <meshStandardMaterial color="#ffb000" metalness={0.92} roughness={0.22} />
      </mesh>
    </group>
  );
}

/** 3. Ultra-Slim Pro Tablet with Magnetic Stylus */
export function Tablet3D({ scale = 1 }: { scale?: number }) {
  const screenTex = useMemo(() => getTabletScreenTexture(), []);

  return (
    <group scale={scale}>
      <RoundedBox args={[2.58, 1.84, 0.085]} radius={0.08} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#a1a8b5"
          metalness={0.94}
          roughness={0.2}
          clearcoat={0.75}
          clearcoatRoughness={0.14}
        />
      </RoundedBox>
      {/* Front glossy bezel */}
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[2.46, 1.72]} />
        <meshPhysicalMaterial color="#050508" roughness={0.06} metalness={0.4} clearcoat={1} />
      </mesh>
      {/* XDR glowing OLED canvas */}
      <mesh position={[0, 0, 0.048]}>
        <planeGeometry args={[2.32, 1.58]} />
        <meshStandardMaterial
          map={screenTex}
          emissiveMap={screenTex}
          emissive="#ffffff"
          emissiveIntensity={0.74}
          roughness={0.1}
        />
      </mesh>
      {/* Rear camera dot */}
      <mesh position={[-1.02, 0.66, -0.05]} rotation={[Math.PI * 0.5, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.03, 24]} />
        <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Magnetic stylus pen snapped along top edge */}
      <group position={[0.1, 0.96, 0]} rotation={[0, 0, Math.PI * 0.5]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.034, 0.034, 1.58, 18]} />
          <meshPhysicalMaterial color="#f4f4f5" roughness={0.24} metalness={0.35} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, -0.84, 0]}>
          <coneGeometry args={[0.034, 0.14, 18]} />
          <meshStandardMaterial color="#ff7a00" metalness={0.75} roughness={0.28} />
        </mesh>
      </group>
    </group>
  );
}

/** 4. Over-Ear Wireless Studio Headphones */
export function Headphones3D({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      {/* Sculpted curved headband arc */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <torusGeometry args={[0.88, 0.095, 20, 64, Math.PI]} />
        <meshPhysicalMaterial
          color="#1d1b22"
          roughness={0.38}
          metalness={0.45}
          clearcoat={0.65}
        />
      </mesh>
      {/* Inner metallic headband spine */}
      <mesh position={[0, 0.35, 0]}>
        <torusGeometry args={[0.935, 0.032, 14, 64, Math.PI]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.96} roughness={0.14} />
      </mesh>

      {/* Left & Right Earcups */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.88, -0.02, 0]} rotation={[0, 0, side * 0.08]}>
          {/* Telescoping stainless steel yoke arm */}
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 0.56, 16]} />
            <meshStandardMaterial color="#e4e4e7" metalness={0.96} roughness={0.12} />
          </mesh>
          {/* Anodized metallic outer cup shell */}
          <mesh position={[side * 0.12, -0.18, 0]} rotation={[0, 0, Math.PI * 0.5]} castShadow>
            <cylinderGeometry args={[0.46, 0.42, 0.26, 36]} />
            <meshPhysicalMaterial
              color="#9ca3af"
              metalness={0.94}
              roughness={0.18}
              clearcoat={0.85}
              clearcoatRoughness={0.08}
            />
          </mesh>
          {/* Signature golden/orange acoustic accent ring */}
          <mesh position={[side * 0.255, -0.18, 0]} rotation={[0, Math.PI * 0.5, 0]}>
            <torusGeometry args={[0.31, 0.018, 14, 40]} />
            <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          {/* Plush matte dark inner earpad cushion */}
          <mesh position={[side * -0.02, -0.18, 0]} rotation={[0, Math.PI * 0.5, 0]}>
            <torusGeometry args={[0.34, 0.125, 20, 36]} />
            <meshStandardMaterial color="#111115" roughness={0.78} metalness={0.08} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 5. Flagship Titanium Smartwatch */
export function Smartwatch3D({ scale = 1 }: { scale?: number }) {
  const faceTex = useMemo(() => getWatchFaceTexture(), []);

  return (
    <group scale={scale}>
      {/* Sculpted titanium case */}
      <RoundedBox args={[0.92, 1.08, 0.26]} radius={0.22} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#a8adb8"
          metalness={0.95}
          roughness={0.16}
          clearcoat={0.9}
          clearcoatRoughness={0.08}
        />
      </RoundedBox>
      {/* Curved sapphire face glass + dial */}
      <mesh position={[0, 0, 0.135]}>
        <planeGeometry args={[0.76, 0.9]} />
        <meshStandardMaterial
          map={faceTex}
          emissiveMap={faceTex}
          emissive="#ffffff"
          emissiveIntensity={0.86}
          roughness={0.05}
          metalness={0.2}
        />
      </mesh>
      {/* Knurled digital crown dial */}
      <mesh position={[0.495, 0.16, 0]} rotation={[0, 0, Math.PI * 0.5]}>
        <cylinderGeometry args={[0.095, 0.095, 0.09, 20]} />
        <meshStandardMaterial color="#ff7a00" metalness={0.88} roughness={0.24} />
      </mesh>
      {/* Side action bar */}
      <mesh position={[0.48, -0.18, 0]}>
        <boxGeometry args={[0.04, 0.22, 0.09]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.92} roughness={0.2} />
      </mesh>
      {/* Sculpted upper & lower dark sport straps */}
      {[1, -1].map((dir) => (
        <RoundedBox
          key={dir}
          args={[0.56, 0.88, 0.1]}
          radius={0.04}
          smoothness={3}
          position={[0, dir * 0.92, -0.16]}
          rotation={[dir * 0.36, 0, 0]}
          castShadow
        >
          <meshStandardMaterial color="#18181f" roughness={0.62} metalness={0.2} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** 6. True Wireless Earbuds Charging Case + Floating Earbuds */
export function EarbudsCase3D({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      {/* Glossy rounded pebble case */}
      <RoundedBox args={[1.18, 0.92, 0.56]} radius={0.24} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#22202a"
          metalness={0.78}
          roughness={0.16}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </RoundedBox>
      {/* Gold brushed lid hinge seam */}
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[1.2, 0.024, 0.58]} />
        <meshStandardMaterial color="#ffb000" metalness={0.94} roughness={0.18} />
      </mesh>
      {/* Glowing orange LED battery indicator */}
      <mesh position={[0, -0.04, 0.285]}>
        <sphereGeometry args={[0.032, 16, 16]} />
        <meshStandardMaterial color="#ffb000" emissive="#ff7a00" emissiveIntensity={3.2} toneMapped={false} />
      </mesh>
      {/* Two floating silver metallic earbuds above case */}
      {[-0.34, 0.34].map((ex, i) => (
        <group key={i} position={[ex, 0.72, 0.04]} rotation={[0.18, i === 0 ? 0.35 : -0.35, i === 0 ? 0.25 : -0.25]}>
          <mesh castShadow>
            <sphereGeometry args={[0.14, 24, 24]} />
            <meshPhysicalMaterial color="#d4d4d8" metalness={0.92} roughness={0.14} clearcoat={0.9} />
          </mesh>
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.032, 0.34, 16]} />
            <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.12} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 7. Precision AI Processor Chip & Kinetic Hardware Accent Ring */
export function AIChip3D({ scale = 1 }: { scale?: number }) {
  const chipTex = useMemo(() => getChipTexture(), []);
  return (
    <group scale={scale}>
      <RoundedBox args={[0.92, 0.92, 0.09]} radius={0.04} smoothness={3} castShadow>
        <meshPhysicalMaterial color="#1f1f26" metalness={0.82} roughness={0.22} clearcoat={0.7} />
      </RoundedBox>
      <mesh position={[0, 0, 0.048]}>
        <planeGeometry args={[0.84, 0.84]} />
        <meshStandardMaterial
          map={chipTex}
          emissiveMap={chipTex}
          emissive="#ff9f43"
          emissiveIntensity={0.42}
          roughness={0.25}
          metalness={0.6}
        />
      </mesh>
      <mesh position={[0, 0, -0.048]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.84, 0.84]} />
        <meshStandardMaterial color="#d97706" metalness={0.95} roughness={0.22} />
      </mesh>
    </group>
  );
}

export function OpticRing3D({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh>
        <torusGeometry args={[0.38, 0.038, 16, 48]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.96} roughness={0.12} />
      </mesh>
      <mesh rotation={[Math.PI * 0.5, 0, 0]}>
        <torusGeometry args={[0.28, 0.018, 12, 40]} />
        <meshStandardMaterial color="#a855f7" emissive="#9333ea" emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
    </group>
  );
}
