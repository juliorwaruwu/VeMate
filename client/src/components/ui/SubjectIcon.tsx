import { useEffect, useRef, useMemo } from 'react';
import { useTheme } from '@/contexts/ThemeContext';

type SubjectName = 'Mathematics' | 'Physics' | 'Chemistry' | 'Biology' | 'General Knowledge';

interface SubjectIconProps {
  subject: SubjectName | string;
  size?: number;
  className?: string;
}

const COLORS: Record<string, { main: string; glow: string }> = {
  Mathematics:       { main: '#6366f1', glow: '#818cf8' },
  Physics:           { main: '#8b5cf6', glow: '#a78bfa' },
  Chemistry:         { main: '#10b981', glow: '#34d399' },
  Biology:           { main: '#f59e0b', glow: '#fbbf24' },
  'General Knowledge': { main: '#0ea5e9', glow: '#38bdf8' },
};

const DARK_OVERRIDES: Record<string, { main: string; glow: string }> = {
  Mathematics:       { main: '#818cf8', glow: '#a5b4fc' },
  Physics:           { main: '#a78bfa', glow: '#c4b5fd' },
  Chemistry:         { main: '#34d399', glow: '#6ee7b7' },
  Biology:           { main: '#fbbf24', glow: '#fde68a' },
  'General Knowledge': { main: '#38bdf8', glow: '#7dd3fc' },
};

function drawMathSymbol(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number) {
  const pulse = 1 + 0.06 * Math.sin(t * 2);
  const rot = t * 0.3;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);

  // Draw Σ (Sigma) character
  ctx.font = `bold ${r * 1.4}px "Georgia", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Σ', 0, -r * 0.08);

  // Orbiting small dot (electron feel)
  const orbitR = r * 1.55;
  const ox = Math.cos(rot) * orbitR;
  const oy = Math.sin(rot) * orbitR;
  ctx.beginPath();
  ctx.arc(ox, oy, r * 0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPhysicsAtom(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy);

  // Nucleus
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Electron orbits (3 rings at different angles)
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI) / 3 + t * 0.15;
    ctx.save();
    ctx.rotate(angle);

    // Orbit path
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.2, r * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Electron on orbit
    const eAngle = t * (1.8 + i * 0.4);
    const ex = Math.cos(eAngle) * r * 1.2;
    const ey = Math.sin(eAngle) * r * 0.35;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

function drawChemistryFlask(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy);

  const s = r / 40; // scale factor

  // Flask body (trapezoid)
  ctx.beginPath();
  ctx.moveTo(-12 * s, -20 * s);
  ctx.lineTo(12 * s, -20 * s);
  ctx.lineTo(24 * s, 15 * s);
  ctx.lineTo(-24 * s, 15 * s);
  ctx.closePath();
  ctx.stroke();

  // Flask neck
  ctx.beginPath();
  ctx.moveTo(-8 * s, -28 * s);
  ctx.lineTo(8 * s, -28 * s);
  ctx.lineTo(12 * s, -20 * s);
  ctx.lineTo(-12 * s, -20 * s);
  ctx.closePath();
  ctx.stroke();

  // Bubbles inside (animated)
  const bubbleCount = 4;
  for (let i = 0; i < bubbleCount; i++) {
    const phase = t * 2 + i * 1.6;
    const bx = Math.sin(phase * 1.3 + i) * 12 * s;
    const by = 5 * s - ((phase * 8) % (30 * s));
    const br = (2.5 + Math.sin(phase) * 0.8) * s;
    if (by > -18 * s && by < 15 * s) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(phase);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}

function drawBiologyDNA(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy);

  const helixH = r * 2.8;
  const helixW = r * 0.6;
  const steps = 30;

  // Draw DNA double helix
  for (let i = 0; i < steps; i++) {
    const frac = i / steps;
    const y = -helixH / 2 + frac * helixH;
    const phase = frac * Math.PI * 4 + t * 2;

    const x1 = Math.cos(phase) * helixW;
    const x2 = Math.cos(phase + Math.PI) * helixW;

    // Connecting rungs (base pairs) every few steps
    if (i % 4 === 0) {
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.globalAlpha = 0.35;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Strand dots
    const dotR = r * 0.08;
    ctx.beginPath();
    ctx.arc(x1, y, dotR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x2, y, dotR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawGeneralGlobe(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy);

  // Globe circle
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
  ctx.stroke();

  // Latitude lines
  for (let i = -2; i <= 2; i++) {
    const latY = i * r * 0.35;
    const latR = Math.sqrt(Math.max(0, (r * 1.1) ** 2 - latY ** 2));
    ctx.beginPath();
    ctx.ellipse(0, latY, latR, latR * 0.25, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.25;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Longitude lines (rotating)
  const lonPhase = t * 0.3;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 4 + lonPhase;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.abs(Math.cos(angle)) * r * 1.1, r * 1.1, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export default function SubjectIcon({ subject, size = 48, className }: SubjectIconProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const themeRef = useRef(resolvedTheme);

  useEffect(() => {
    themeRef.current = resolvedTheme;
  }, [resolvedTheme]);

  const key = subject in COLORS ? subject : 'Mathematics';
  const palette = useMemo(() => {
    return resolvedTheme === 'dark' ? (DARK_OVERRIDES[key] ?? DARK_OVERRIDES.Mathematics) : (COLORS[key] ?? COLORS.Mathematics);
  }, [resolvedTheme, key]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const logicalSize = size;
    canvas.width = logicalSize * dpr;
    canvas.height = logicalSize * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let running = true;
    const startTime = performance.now();

    const draw = () => {
      if (!running) return;
      const t = (performance.now() - startTime) / 1000;

      ctx.clearRect(0, 0, logicalSize, logicalSize);
      ctx.fillStyle = palette.main;
      ctx.strokeStyle = palette.main;
      ctx.lineWidth = 1.5;

      const cx = logicalSize / 2;
      const cy = logicalSize / 2;
      const r = logicalSize * 0.32;

      // Glow backdrop
      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2);
      grad.addColorStop(0, palette.glow + '22');
      grad.addColorStop(1, palette.glow + '00');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw subject-specific icon
      ctx.fillStyle = palette.main;
      ctx.strokeStyle = palette.main;

      switch (subject) {
        case 'Mathematics':
          drawMathSymbol(ctx, cx, cy, r, t);
          break;
        case 'Physics':
          drawPhysicsAtom(ctx, cx, cy, r, t);
          break;
        case 'Chemistry':
          drawChemistryFlask(ctx, cx, cy, r, t);
          break;
        case 'Biology':
          drawBiologyDNA(ctx, cx, cy, r, t);
          break;
        case 'General Knowledge':
          drawGeneralGlobe(ctx, cx, cy, r, t);
          break;
        default:
          drawMathSymbol(ctx, cx, cy, r, t);
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
    };
  }, [size, palette, subject]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size }}
    />
  );
}
