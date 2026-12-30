import * as THREE from 'three';

export interface CardTextureConfig {
  id: string;
  primary: string;
  secondary: string;
  accent: string;
  holder: string;
  last4: string;
  tier: string;
}

const CARD_TEX_CACHE = new Map<string, THREE.CanvasTexture>();

export function createCardFaceTexture(cfg: CardTextureConfig): THREE.CanvasTexture {
  const existing = CARD_TEX_CACHE.get(cfg.id);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    return fallback;
  }

  // Deep luxurious gradient base
  const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bg.addColorStop(0, cfg.primary);
  bg.addColorStop(0.55, cfg.secondary);
  bg.addColorStop(1, '#08040f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle glowing aurora orb
  const orb = ctx.createRadialGradient(820, 120, 20, 820, 120, 420);
  orb.addColorStop(0, cfg.accent + 'cc');
  orb.addColorStop(0.45, cfg.accent + '35');
  orb.addColorStop(1, 'transparent');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Fine geometric guilloche arcs
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(880, 560, 180 + i * 52, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }

  // Subtle top hairline border
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // SmartSpend brand wordmark
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SmartSpend', 68, 108);

  ctx.fillStyle = cfg.accent;
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('AI', 338, 108);

  // Card tier pill
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '600 22px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(cfg.tier.toUpperCase(), canvas.width - 68, 104);
  ctx.textAlign = 'left';

  // EMV gold/metallic chip
  const chipGrad = ctx.createLinearGradient(72, 215, 192, 305);
  chipGrad.addColorStop(0, '#ffd8a8');
  chipGrad.addColorStop(0.5, '#f59e0b');
  chipGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = chipGrad;
  ctx.beginPath();
  ctx.roundRect(72, 215, 122, 92, 16);
  ctx.fill();

  ctx.strokeStyle = 'rgba(60,25,0,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(72, 246);
  ctx.lineTo(194, 246);
  ctx.moveTo(72, 276);
  ctx.lineTo(194, 276);
  ctx.moveTo(116, 215);
  ctx.lineTo(116, 307);
  ctx.moveTo(150, 215);
  ctx.lineTo(150, 307);
  ctx.stroke();

  // Contactless arcs
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(232, 261, 14 + i * 13, -0.75, 0.75);
    ctx.stroke();
  }

  // Card masked digits
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '600 46px "Space Grotesk", ui-monospace, monospace';
  ctx.fillText(`••••   ••••   ••••   ${cfg.last4}`, 72, 415);

  // Holder & expiry
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.font = '500 18px "Inter", system-ui, sans-serif';
  ctx.fillText('CARD HOLDER', 72, 505);
  ctx.fillText('SMART LIMIT', 520, 505);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 30px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(cfg.holder.toUpperCase(), 72, 548);
  ctx.fillText('ADAPTIVE', 520, 548);

  // Interlocking dual rings mark (bottom right)
  ctx.fillStyle = '#ff6b1a';
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.arc(canvas.width - 135, 526, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a855f7';
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(canvas.width - 92, 526, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  CARD_TEX_CACHE.set(cfg.id, texture);
  return texture;
}

let COIN_TEX: THREE.CanvasTexture | null = null;

export function createCoinFaceTexture(): THREE.CanvasTexture {
  if (COIN_TEX) return COIN_TEX;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createRadialGradient(size * 0.38, size * 0.32, 30, size / 2, size / 2, size * 0.52);
  grad.addColorStop(0, '#ffe4b5');
  grad.addColorStop(0.42, '#fb923c');
  grad.addColorStop(0.78, '#c2410c');
  grad.addColorStop(1, '#451a03');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Embossed outer ring
  ctx.strokeStyle = 'rgba(255,247,237,0.75)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 206, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dotted precision ring
  ctx.setLineDash([8, 12]);
  ctx.strokeStyle = 'rgba(255,247,237,0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 174, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center SmartSpend Spark / Currency Emblem
  ctx.fillStyle = '#fff7ed';
  ctx.font = '800 180px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', size / 2, size / 2 + 8);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  COIN_TEX = texture;
  return texture;
}

let RING_DIAL_TEX: THREE.CanvasTexture | null = null;

export function createPlatformDialTexture(): THREE.CanvasTexture {
  if (RING_DIAL_TEX) return RING_DIAL_TEX;

  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Radial dark disc with subtle concentric glow
  const discGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 490);
  discGrad.addColorStop(0, 'rgba(255, 107, 26, 0.25)');
  discGrad.addColorStop(0.28, 'rgba(124, 58, 237, 0.22)');
  discGrad.addColorStop(0.75, 'rgba(18, 8, 36, 0.96)');
  discGrad.addColorStop(1, 'rgba(5, 3, 10, 0.0)');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 500, 0, Math.PI * 2);
  ctx.fill();

  // Precision radial ticks
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = isMajor ? 395 : 418;
    const r1 = 448;
    ctx.strokeStyle = isMajor ? 'rgba(255,148,66,0.9)' : 'rgba(168,85,247,0.45)';
    ctx.lineWidth = isMajor ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Concentric glowing hairlines
  const rings = [
    { r: 210, c: 'rgba(255,107,26,0.6)', w: 3 },
    { r: 300, c: 'rgba(168,85,247,0.55)', w: 2 },
    { r: 380, c: 'rgba(255,148,66,0.45)', w: 2 },
    { r: 465, c: 'rgba(168,85,247,0.75)', w: 4 },
  ];
  for (const ring of rings) {
    ctx.strokeStyle = ring.c;
    ctx.lineWidth = ring.w;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  RING_DIAL_TEX = texture;
  return texture;
}
