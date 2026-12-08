import React, { useEffect, useRef } from 'react';
import type { GameState } from '../hooks/useTypingGame';

type Props = {
  gameState: GameState;
  combo: number;
  hitSeq: number;
  missSeq: number;
};

type GearMaterial = 'iron' | 'brass' | 'copper';

type GearNode = {
  id: number;
  x: number;
  y: number;
  teeth: number;
  pitchRadius: number;
  material: GearMaterial;
  spokes: number;
  alpha: number;
  parentIndex: number | null;
  attachPhi: number;
  rootScale: number;
};

type MeshSeam = {
  x: number;
  y: number;
};

type EmberParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  kind: 'ember' | 'wisp';
};

const GEAR_MODULE = 11.5;

function pitchRadius(teeth: number): number {
  return (teeth * GEAR_MODULE) / 2;
}

function buildGearClusters(width: number, height: number): { gears: GearNode[]; seams: MeshSeam[] } {
  const gears: GearNode[] = [];
  const seams: MeshSeam[] = [];

  const addRoot = (
    x: number,
    y: number,
    teeth: number,
    material: GearMaterial,
    spokes: number,
    alpha: number,
    rootScale: number
  ): number => {
    const idx = gears.length;
    gears.push({
      id: idx,
      x,
      y,
      teeth,
      pitchRadius: pitchRadius(teeth),
      material,
      spokes,
      alpha,
      parentIndex: null,
      attachPhi: 0,
      rootScale,
    });
    return idx;
  };

  const addMeshed = (
    parentIndex: number,
    phi: number,
    teeth: number,
    material: GearMaterial,
    spokes: number,
    alpha: number
  ): number => {
    const parent = gears[parentIndex];
    const r = pitchRadius(teeth);
    const dist = parent.pitchRadius + r;
    const x = parent.x + Math.cos(phi) * dist;
    const y = parent.y + Math.sin(phi) * dist;
    const idx = gears.length;
    gears.push({
      id: idx,
      x,
      y,
      teeth,
      pitchRadius: r,
      material,
      spokes,
      alpha,
      parentIndex,
      attachPhi: phi,
      rootScale: 1,
    });
    seams.push({
      x: parent.x + Math.cos(phi) * parent.pitchRadius,
      y: parent.y + Math.sin(phi) * parent.pitchRadius,
    });
    return idx;
  };

  const compact = width < 760;
  const edgePad = compact ? -28 : 14;

  // 左上クラスター（大鉄歯車 + 中真鍮 + 小銅）
  const tlRoot = addRoot(edgePad + 58, edgePad + 54, 24, 'iron', 6, 0.72, 1);
  const tlChild = addMeshed(tlRoot, 0.58, 14, 'brass', 5, 0.76);
  addMeshed(tlChild, 1.45, 9, 'copper', 4, 0.72);

  // 右上クラスター
  const trRoot = addRoot(width - edgePad - 64, edgePad + 48, 22, 'brass', 6, 0.68, -0.92);
  const trChild = addMeshed(trRoot, Math.PI - 0.62, 13, 'iron', 5, 0.74);
  addMeshed(trChild, Math.PI * 0.68, 9, 'copper', 3, 0.7);

  // 左下クラスター
  const blRoot = addRoot(edgePad + 50, height - edgePad - 58, 20, 'copper', 5, 0.66, 0.88);
  const blChild = addMeshed(blRoot, -0.78, 12, 'iron', 4, 0.74);
  addMeshed(blChild, -0.15, 8, 'brass', 3, 0.78);

  // 右下クラスター
  const brRoot = addRoot(width - edgePad - 54, height - edgePad - 52, 26, 'iron', 6, 0.72, -1);
  const brChild = addMeshed(brRoot, -Math.PI + 0.72, 15, 'brass', 5, 0.74);
  addMeshed(brChild, -Math.PI * 0.65, 10, 'copper', 4, 0.7);

  return { gears, seams };
}

function getPalette(material: GearMaterial): {
  rimLight: string;
  rimDark: string;
  body: string;
  stroke: string;
  hub: string;
} {
  switch (material) {
    case 'brass':
      return {
        rimLight: '#c89b46',
        rimDark: '#5b3f16',
        body: '#8e6728',
        stroke: '#e3bb69',
        hub: '#3b2912',
      };
    case 'copper':
      return {
        rimLight: '#b3663e',
        rimDark: '#4f2715',
        body: '#7a4124',
        stroke: '#d38457',
        hub: '#32190e',
      };
    case 'iron':
    default:
      return {
        rimLight: '#565c64',
        rimDark: '#1c1f24',
        body: '#32363d',
        stroke: '#707782',
        hub: '#15171b',
      };
  }
}

function drawGear(
  ctx: CanvasRenderingContext2D,
  gear: GearNode,
  angle: number,
  overdriveGlow: number
): void {
  const { teeth, pitchRadius: pr, spokes, material, alpha } = gear;
  const palette = getPalette(material);

  const addendum = GEAR_MODULE * 0.46;
  const dedendum = GEAR_MODULE * 0.54;
  const outerR = pr + addendum;
  const rootR = Math.max(12, pr - dedendum);
  const innerRimR = rootR * 0.76;
  const hubR = Math.max(11, rootR * 0.31);
  const step = (Math.PI * 2) / teeth;

  ctx.save();
  ctx.translate(gear.x, gear.y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  // 歯車外周のパス
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const halfBase = step * 0.28;
    const halfTip = step * 0.16;

    const a0 = a - step * 0.5;
    const a1 = a - halfBase;
    const a2 = a - halfTip;
    const a3 = a + halfTip;
    const a4 = a + halfBase;

    if (i === 0) {
      ctx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    } else {
      ctx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    }
    ctx.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    ctx.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  ctx.closePath();

  // スポーク間の肉抜き穴（evenodd で抜く）
  if (innerRimR > hubR + 8 && spokes >= 3) {
    const spokeStep = (Math.PI * 2) / spokes;
    const spokeHalfWidth = Math.max(0.14, 0.24 - spokes * 0.015);
    const holeInner = hubR + 5;
    const holeOuter = innerRimR - 3;

    for (let s = 0; s < spokes; s++) {
      const startA = s * spokeStep + spokeHalfWidth;
      const endA = (s + 1) * spokeStep - spokeHalfWidth;
      if (endA <= startA) continue;
      ctx.moveTo(Math.cos(startA) * holeOuter, Math.sin(startA) * holeOuter);
      ctx.arc(0, 0, holeOuter, startA, endA, false);
      ctx.lineTo(Math.cos(endA) * holeInner, Math.sin(endA) * holeInner);
      ctx.arc(0, 0, holeInner, endA, startA, true);
      ctx.closePath();
    }
  }

  const grad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
  grad.addColorStop(0, palette.rimLight);
  grad.addColorStop(0.5, palette.body);
  grad.addColorStop(1, palette.rimDark);

  ctx.fillStyle = grad;
  ctx.fill('evenodd');

  ctx.lineWidth = 1.4;
  ctx.strokeStyle =
    overdriveGlow > 0.05
      ? `rgba(255, 145, 55, ${0.25 + overdriveGlow * 0.45})`
      : palette.stroke;
  ctx.stroke();

  // 内側リムの刻線
  ctx.beginPath();
  ctx.arc(0, 0, innerRimR, 0, Math.PI * 2);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.stroke();

  // 中央ハブ
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.fillStyle = palette.hub;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.stroke;
  ctx.stroke();

  // 中心軸シャフトとリベットボルト
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(4, hubR * 0.36), 0, Math.PI * 2);
  ctx.fillStyle = '#0e0f12';
  ctx.fill();
  ctx.strokeStyle = palette.rimLight;
  ctx.lineWidth = 1;
  ctx.stroke();

  const boltR = hubR * 0.7;
  if (boltR > 8) {
    for (let b = 0; b < 4; b++) {
      const ba = (b * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ba) * boltR, Math.sin(ba) * boltR, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = palette.rimLight;
      ctx.fill();
    }
  }

  ctx.restore();
}

export const FactoryBackdrop: React.FC<Props> = ({ gameState, combo, hitSeq, missSeq }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ gameState, combo, hitSeq, missSeq });

  useEffect(() => {
    propsRef.current = { gameState, combo, hitSeq, missSeq };
  }, [gameState, combo, hitSeq, missSeq]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let scene = buildGearClusters(width, height);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      scene = buildGearClusters(width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let masterAngle = 0;
    let currentSpeed = 0.25;
    let hitImpulse = 0;
    let jamTimer = 0;
    let overdriveAlpha = 0;
    let lastHitSeq = propsRef.current.hitSeq;
    let lastMissSeq = propsRef.current.missSeq;
    let emberSpawnAccum = 0;
    const particles: EmberParticle[] = [];

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const { gameState: gs, combo: c, hitSeq: hSeq, missSeq: mSeq } = propsRef.current;

      // 打鍵インパルス検知（歯車がガチャンと噛み合う回転衝撃）
      if (hSeq !== lastHitSeq) {
        if (hSeq > lastHitSeq) {
          hitImpulse = Math.min(4.5, hitImpulse + 1.5);
        }
        lastHitSeq = hSeq;
      }

      // ミス検知（0.15秒間の逆回転・ジャム硬直）
      if (mSeq !== lastMissSeq) {
        if (mSeq > lastMissSeq) {
          jamTimer = 0.15;
          hitImpulse = 0;
        }
        lastMissSeq = mSeq;
      }

      const isOverdrive = gs === 'playing' && c >= 20;
      const targetOverdrive = isOverdrive ? 1 : 0;
      overdriveAlpha += (targetOverdrive - overdriveAlpha) * Math.min(1, dt * 4.5);

      let angularVelocity: number;
      let shudderAngle = 0;

      if (jamTimer > 0) {
        jamTimer = Math.max(0, jamTimer - dt);
        angularVelocity = -0.75;
        shudderAngle = Math.sin(now * 0.09) * 0.015;
        currentSpeed = 0.15;
      } else {
        const targetSpeed =
          gs === 'playing' ? 0.28 + Math.min(c * 0.095, 3.2) : 0.24;
        currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 3.5);
        hitImpulse *= Math.exp(-8 * dt);
        angularVelocity = currentSpeed + hitImpulse;
      }

      masterAngle += angularVelocity * dt;

      // オーバードライブ時は歯車の噛み合い隙間から火の粉と蒸気が漏れる
      if (overdriveAlpha > 0.15 && scene.seams.length > 0) {
        emberSpawnAccum += dt * (10 + overdriveAlpha * 16);
        while (emberSpawnAccum >= 1) {
          emberSpawnAccum -= 1;
          const seam = scene.seams[Math.floor(Math.random() * scene.seams.length)];
          const isWisp = Math.random() < 0.42;
          particles.push({
            x: seam.x + (Math.random() - 0.5) * 14,
            y: seam.y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * (isWisp ? 36 : 90),
            vy: -30 - Math.random() * (isWisp ? 45 : 70),
            life: 0,
            maxLife: isWisp ? 0.8 + Math.random() * 0.5 : 0.45 + Math.random() * 0.35,
            size: isWisp ? 6 + Math.random() * 10 : 1.6 + Math.random() * 2.2,
            kind: isWisp ? 'wisp' : 'ember',
          });
        }
      }

      // 描画開始
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 工場背景の微細な鉄板グリッド＋炉心のオレンジ発光
      if (overdriveAlpha > 0.02) {
        const pulse = 0.78 + Math.sin(now * 0.008) * 0.22;
        for (const seam of scene.seams) {
          const glowR = 95 * overdriveAlpha;
          const g = ctx.createRadialGradient(seam.x, seam.y, 4, seam.x, seam.y, glowR);
          g.addColorStop(0, `rgba(255, 130, 35, ${0.42 * overdriveAlpha * pulse})`);
          g.addColorStop(0.5, `rgba(235, 75, 15, ${0.18 * overdriveAlpha * pulse})`);
          g.addColorStop(1, 'rgba(235, 75, 15, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(seam.x, seam.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 歯車の角度を親から順に算出して描画（厳密な噛み合い同期）
      const angles = new Array<number>(scene.gears.length);
      for (let i = 0; i < scene.gears.length; i++) {
        const gear = scene.gears[i];
        let angle: number;
        if (gear.parentIndex === null) {
          angle = (masterAngle + shudderAngle) * gear.rootScale;
        } else {
          const parent = scene.gears[gear.parentIndex];
          const parentAngle = angles[gear.parentIndex];
          const ratio = parent.teeth / gear.teeth;
          angle =
            gear.attachPhi +
            Math.PI -
            (parentAngle - gear.attachPhi) * ratio +
            Math.PI / gear.teeth;
        }
        angles[i] = angle;
        drawGear(ctx, gear, angle, overdriveAlpha);
      }

      // 隙間から漏れる火の粉・蒸気ウィスプの更新と描画
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const progress = p.life / p.maxLife;
        const fade = 1 - progress;

        if (p.kind === 'wisp') {
          const r = p.size * (1 + progress * 1.6);
          const wg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          wg.addColorStop(0, `rgba(255, 210, 165, ${0.22 * fade})`);
          wg.addColorStop(1, 'rgba(255, 150, 80, 0)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.vy += 120 * dt;
          ctx.fillStyle = `rgba(255, ${Math.floor(170 - progress * 90)}, 40, ${0.85 * fade})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * fade, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="factory-backdrop" aria-hidden="true" />;
};
