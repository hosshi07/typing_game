import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { EffectsOverlayHandle } from '../lib/effectsTypes';

type Props = {
  overdrive: boolean;
  missSeq: number;
  wordClearSeq: number;
};

type Spark = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
};

type SteamPuff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  alpha: number;
  warm: boolean;
};

export const EffectsOverlay = forwardRef<EffectsOverlayHandle, Props>(function EffectsOverlay(
  { overdrive, missSeq, wordClearSeq },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overdriveRef = useRef(overdrive);
  const sparksRef = useRef<Spark[]>([]);
  const steamRef = useRef<SteamPuff[]>([]);
  const alarmFlashRef = useRef(0);
  const lastMissRef = useRef(missSeq);
  const lastClearRef = useRef(wordClearSeq);
  const kickLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    overdriveRef.current = overdrive;
    if (overdrive) {
      kickLoopRef.current();
    }
  }, [overdrive]);

  const spawnSparks = (x: number, y: number, isOverdrive = false) => {
    const count = isOverdrive ? 5 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
      const speed = 130 + Math.random() * (isOverdrive ? 280 : 210);
      sparksRef.current.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.28,
        size: 1.8 + Math.random() * 2.2,
      });
    }
    kickLoopRef.current();
  };

  const spawnSteamBurst = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const nozzleY = h * 0.46;

    // 左右の排気パイプから24個の蒸気パーティクルを噴射
    for (let i = 0; i < 24; i++) {
      const fromLeft = i < 12;
      const dir = fromLeft ? 1 : -1;
      const startX = fromLeft ? -10 : w + 10;
      const spreadY = (Math.random() - 0.5) * 70;
      const speed = 180 + Math.random() * 300;
      steamRef.current.push({
        x: startX,
        y: nozzleY + spreadY,
        vx: dir * speed,
        vy: -35 - Math.random() * 90 + spreadY * 0.5,
        radius: 14 + Math.random() * 14,
        maxRadius: 60 + Math.random() * 55,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.65,
        alpha: 0.38 + Math.random() * 0.22,
        warm: overdriveRef.current,
      });
    }
    kickLoopRef.current();
  };

  useImperativeHandle(ref, () => ({
    emitSparks: (x: number, y: number, isOverdrive = false) => {
      spawnSparks(x, y, isOverdrive);
    },
    emitSteam: () => {
      spawnSteamBurst();
    },
  }));

  useEffect(() => {
    if (missSeq !== lastMissRef.current) {
      if (missSeq > lastMissRef.current) {
        alarmFlashRef.current = 1;
        kickLoopRef.current();
      }
      lastMissRef.current = missSeq;
    }
  }, [missSeq]);

  useEffect(() => {
    if (wordClearSeq !== lastClearRef.current) {
      if (wordClearSeq > lastClearRef.current) {
        spawnSteamBurst();
      }
      lastClearRef.current = wordClearSeq;
    }
  }, [wordClearSeq]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId: number | null = null;
    let lastTime = performance.now();
    let ambientSteamAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // オーバードライブ中は左右端から細かな高温蒸気が漏れ続ける
      if (overdriveRef.current) {
        ambientSteamAccum += dt;
        if (ambientSteamAccum >= 0.16) {
          ambientSteamAccum = 0;
          const fromLeft = Math.random() < 0.5;
          const dir = fromLeft ? 1 : -1;
          steamRef.current.push({
            x: fromLeft ? -4 : width + 4,
            y: height * (0.35 + Math.random() * 0.25),
            vx: dir * (70 + Math.random() * 80),
            vy: -30 - Math.random() * 45,
            radius: 10 + Math.random() * 8,
            maxRadius: 34 + Math.random() * 24,
            life: 0,
            maxLife: 0.8 + Math.random() * 0.4,
            alpha: 0.24,
            warm: true,
          });
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // パトランプ風レッドアラームの画面周辺フラッシュ
      if (alarmFlashRef.current > 0) {
        const a = alarmFlashRef.current;
        alarmFlashRef.current = Math.max(0, a - dt / 0.38);

        const corners: [number, number][] = [
          [width * 0.14, height * 0.08],
          [width * 0.86, height * 0.08],
        ];
        for (const [cx, cy] of corners) {
          const rg = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(width, height) * 0.42);
          rg.addColorStop(0, `rgba(255, 45, 35, ${0.42 * a})`);
          rg.addColorStop(0.5, `rgba(220, 25, 25, ${0.16 * a})`);
          rg.addColorStop(1, 'rgba(220, 25, 25, 0)');
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, width, height);
        }

        ctx.strokeStyle = `rgba(255, 50, 40, ${0.65 * a})`;
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, width - 8, height - 8);
      }

      // 蒸気パーティクル更新・描画
      const steams = steamRef.current;
      for (let i = steams.length - 1; i >= 0; i--) {
        const p = steams[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          steams.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-2.8 * dt);
        p.vx *= drag;
        p.vy = p.vy * drag - 32 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const t = p.life / p.maxLife;
        const r = p.radius + (p.maxRadius - p.radius) * Math.sqrt(t);
        const alpha = p.alpha * (1 - t) * (t < 0.15 ? t / 0.15 : 1);

        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        if (p.warm) {
          g.addColorStop(0, `rgba(255, 232, 208, ${alpha})`);
          g.addColorStop(0.55, `rgba(235, 195, 165, ${alpha * 0.55})`);
          g.addColorStop(1, 'rgba(200, 140, 100, 0)');
        } else {
          g.addColorStop(0, `rgba(244, 240, 232, ${alpha})`);
          g.addColorStop(0.55, `rgba(210, 206, 198, ${alpha * 0.55})`);
          g.addColorStop(1, 'rgba(180, 178, 172, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 火花パーティクル更新・描画（重力に従って落下するオレンジ〜黄色の軌跡）
      const sparks = sparksRef.current;
      ctx.lineCap = 'round';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.prevX = s.x;
        s.prevY = s.y;
        s.vx *= Math.exp(-1.5 * dt);
        s.vy += 880 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const t = s.life / s.maxLife;
        const fade = 1 - t;
        const green = Math.floor(235 - t * 145);
        const blue = Math.floor(130 * (1 - t));

        ctx.strokeStyle = `rgba(255, ${green}, ${blue}, ${fade})`;
        ctx.lineWidth = s.size * (0.6 + fade * 0.6);
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        // 火花の先端に明るい白熱核
        ctx.fillStyle = `rgba(255, 248, 210, ${fade * 0.9})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.65 * fade, 0, Math.PI * 2);
        ctx.fill();
      }

      const hasWork =
        sparks.length > 0 ||
        steams.length > 0 ||
        alarmFlashRef.current > 0 ||
        overdriveRef.current;

      if (hasWork) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    kickLoopRef.current = () => {
      if (rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    if (overdriveRef.current) {
      kickLoopRef.current();
    }

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="effects-overlay" aria-hidden="true" />;
});
