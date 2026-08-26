import { useEffect, useRef } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface Background3DProps {
  variant?: 'hero' | 'ambient';
  className?: string;
}

export default function Background3D({ variant = 'hero', className }: Background3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const themeRef = useRef(resolvedTheme);
  themeRef.current = resolvedTheme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let running = true;
    let w = 0;
    let h = 0;
    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;

    interface Star {
      x: number; y: number; r: number; alpha: number; pulse: number; speed: number; hue: number;
      vx?: number; vy?: number;
    }
    interface ShootingStar {
      x: number; y: number; vx: number; vy: number; life: number; maxLife: number; hue: number;
    }
    interface ZodiacSign {
      x: number; y: number; vx: number; vy: number; symbol: string; size: number;
      alpha: number; pulse: number; rot: number; rotSpeed: number;
    }
    interface Planet {
      name: string;
      orbitRadius: number;
      size: number;
      speed: number;
      colorHue: number;
      colorSat: number;
      colorLight: number;
      hasRing?: boolean;
      ringColor?: string;
      bands?: boolean;
    }

    const PLANETS: Planet[] = [
      { name: 'Mercury',  orbitRadius: 2.0,  size: 0.08, speed: 0.012,  colorHue: 30,  colorSat: 20,  colorLight: 55 },
      { name: 'Venus',    orbitRadius: 2.6,  size: 0.12, speed: 0.009,  colorHue: 40,  colorSat: 50,  colorLight: 70 },
      { name: 'Earth',    orbitRadius: 3.3,  size: 0.13, speed: 0.0065, colorHue: 210, colorSat: 65,  colorLight: 55 },
      { name: 'Mars',     orbitRadius: 4.0,  size: 0.10, speed: 0.005,  colorHue: 10,  colorSat: 70,  colorLight: 45 },
      { name: 'Jupiter',  orbitRadius: 5.0,  size: 0.28, speed: 0.003,  colorHue: 25,  colorSat: 55,  colorLight: 60, bands: true },
      { name: 'Saturn',   orbitRadius: 6.0,  size: 0.24, speed: 0.0022, colorHue: 42,  colorSat: 50,  colorLight: 65, hasRing: true, ringColor: 'hsla(40,40%,70%,0.35)' },
      { name: 'Uranus',   orbitRadius: 7.0,  size: 0.18, speed: 0.0015, colorHue: 185, colorSat: 50,  colorLight: 60 },
      { name: 'Neptune',  orbitRadius: 8.0,  size: 0.17, speed: 0.001,  colorHue: 230, colorSat: 60,  colorLight: 50 },
    ];

    const ZODIAC_SYMBOLS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
    let stars: Star[] = [];
    let shootingStars: ShootingStar[] = [];
    let zodiacs: ZodiacSign[] = [];
    let planetAngles = PLANETS.map(() => Math.random() * Math.PI * 2);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: 140 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.5 + Math.random() * 2.0,
        alpha: 0.35 + Math.random() * 0.65,
        pulse: Math.random() * Math.PI * 2,
        speed: 0.001 + Math.random() * 0.004,
        hue: 190 + Math.random() * 80,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.1,
      }));
      zodiacs = ZODIAC_SYMBOLS.map((symbol) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.25,
        symbol,
        size: 16 + Math.random() * 12,
        alpha: 0.25 + Math.random() * 0.3,
        pulse: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.003,
      }));
    };

    const onMouse = (e: MouseEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };

    // ─── Draw a single planet ─────────────────────────────────────────
    function drawPlanet(
      cx: number, cy: number,
      planet: Planet,
      angle: number,
      sunR: number,
      dark: boolean,
      t: number
    ) {
      if (!ctx) return;
      const orbitR = sunR * planet.orbitRadius;
      const px = cx + Math.cos(angle) * orbitR;
      const py = cy + Math.sin(angle) * orbitR * 0.35;
      const pz = Math.sin(angle);
      const pR = sunR * planet.size;
      const pAlpha = 0.4 + pz * 0.6;

      // Orbit path
      ctx.save();
      ctx.globalAlpha = pAlpha * 0.1;
      ctx.strokeStyle = dark
        ? `hsla(${planet.colorHue},${planet.colorSat}%,${planet.colorLight + 10}%,1)`
        : `hsla(${planet.colorHue},${planet.colorSat - 10}%,${planet.colorLight}%,1)`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, orbitR, orbitR * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();

      // Glow
      for (let i = 3; i >= 0; i--) {
        const spread = 1 + i * 1.0;
        const ga = (0.1 - i * 0.02) * pAlpha;
        const pg = ctx.createRadialGradient(px, py, 0, px, py, pR * spread);
        pg.addColorStop(0, `hsla(${planet.colorHue},${planet.colorSat}%,${planet.colorLight + 15}%,${ga})`);
        pg.addColorStop(1, 'transparent');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, pR * spread, 0, Math.PI * 2);
        ctx.fill();
      }

      // Planet body
      const pGrad = ctx.createRadialGradient(
        px - pR * 0.3, py - pR * 0.3, 0,
        px, py, pR
      );
      pGrad.addColorStop(0, `hsla(${planet.colorHue},${planet.colorSat}%,${planet.colorLight + 20}%,${pAlpha})`);
      pGrad.addColorStop(0.6, `hsla(${planet.colorHue},${planet.colorSat}%,${planet.colorLight}%,${pAlpha})`);
      pGrad.addColorStop(1, `hsla(${planet.colorHue},${planet.colorSat}%,${planet.colorLight - 15}%,${pAlpha * 0.9})`);
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, pR, 0, Math.PI * 2);
      ctx.fill();

      // Jupiter bands
      if (planet.bands) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, pR, 0, Math.PI * 2);
        ctx.clip();
        for (let b = -2; b <= 2; b++) {
          const by = py + b * pR * 0.3;
          ctx.fillStyle = b % 2 === 0
            ? `hsla(${planet.colorHue + 5},${planet.colorSat - 10}%,${planet.colorLight + 10}%,${pAlpha * 0.25})`
            : `hsla(${planet.colorHue - 5},${planet.colorSat + 5}%,${planet.colorLight - 10}%,${pAlpha * 0.2})`;
          ctx.fillRect(px - pR, by - pR * 0.08, pR * 2, pR * 0.16);
        }
        ctx.restore();
      }

      // Saturn rings
      if (planet.hasRing) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.3);
        ctx.scale(1, 0.3);

        // Outer ring
        ctx.strokeStyle = planet.ringColor ?? `hsla(40,40%,70%,${pAlpha * 0.3})`;
        ctx.lineWidth = pR * 0.35;
        ctx.beginPath();
        ctx.arc(0, 0, pR * 1.8, 0, Math.PI * 2);
        ctx.stroke();

        // Inner ring
        ctx.strokeStyle = `hsla(38,35%,65%,${pAlpha * 0.2})`;
        ctx.lineWidth = pR * 0.2;
        ctx.beginPath();
        ctx.arc(0, 0, pR * 1.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }

      // Earth's moon
      if (planet.name === 'Earth') {
        const moonAngle = t * 0.002;
        const moonDist = pR * 2.5;
        const moonX = px + Math.cos(moonAngle) * moonDist;
        const moonY = py + Math.sin(moonAngle) * moonDist * 0.6;
        const moonR = pR * 0.18;

        const mg = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonR * 2);
        mg.addColorStop(0, `hsla(50,50%,80%,${pAlpha * 0.15})`);
        mg.addColorStop(1, 'transparent');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR * 2, 0, Math.PI * 2);
        ctx.fill();

        const moonGrad = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonR);
        moonGrad.addColorStop(0, `hsla(50,40%,85%,${pAlpha})`);
        moonGrad.addColorStop(1, `hsla(40,30%,60%,${pAlpha})`);
        ctx.fillStyle = moonGrad;
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ─── HERO (landing page) ──────────────────────────────────────────
    const drawHero = (dark: boolean, t: number) => {
      const cx = w * 0.5 + mx * w * 0.08;
      const cy = h * 0.45 + my * h * 0.08;
      const sunR = dark ? Math.min(w, h) * 0.07 : Math.min(w, h) * 0.055;

      // Sun outer glow layers
      for (let i = 6; i >= 0; i--) {
        const spread = 1 + i * 0.85;
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, sunR * spread);
        if (dark) {
          const a = 0.14 - i * 0.016;
          glow.addColorStop(0, `hsla(45,100%,75%,${a})`);
          glow.addColorStop(0.4, `hsla(30,95%,60%,${a * 0.5})`);
          glow.addColorStop(1, 'transparent');
        } else {
          const a = 0.1 - i * 0.012;
          glow.addColorStop(0, `hsla(45,90%,65%,${a})`);
          glow.addColorStop(0.4, `hsla(30,80%,55%,${a * 0.4})`);
          glow.addColorStop(1, 'transparent');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, sunR * spread, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sun corona rays
      const coronaPulse = 1 + Math.sin(t * 0.0008) * 0.08;
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2 + t * 0.00015;
        const rayLen = sunR * (2.5 + Math.sin(t * 0.001 + i) * 0.6) * coronaPulse;
        const rayW = sunR * 0.13;
        const ra = ctx.createRadialGradient(cx, cy, sunR * 0.5, cx, cy, rayLen);
        if (dark) {
          ra.addColorStop(0, 'hsla(40,100%,80%,0.07)');
          ra.addColorStop(0.5, 'hsla(30,90%,65%,0.03)');
          ra.addColorStop(1, 'transparent');
        } else {
          ra.addColorStop(0, 'hsla(40,80%,65%,0.05)');
          ra.addColorStop(0.5, 'hsla(30,70%,55%,0.02)');
          ra.addColorStop(1, 'transparent');
        }
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(rayLen * 0.5, 0, rayLen * 0.5, rayW, 0, 0, Math.PI * 2);
        ctx.fillStyle = ra;
        ctx.fill();
        ctx.restore();
      }

      // Sun body
      const sunGrad = ctx.createRadialGradient(cx - sunR * 0.2, cy - sunR * 0.2, 0, cx, cy, sunR);
      if (dark) {
        sunGrad.addColorStop(0, 'hsla(55,100%,95%,1)');
        sunGrad.addColorStop(0.3, 'hsla(45,100%,80%,1)');
        sunGrad.addColorStop(0.7, 'hsla(30,95%,60%,1)');
        sunGrad.addColorStop(1, 'hsla(20,90%,45%,0.9)');
      } else {
        sunGrad.addColorStop(0, 'hsla(55,90%,85%,1)');
        sunGrad.addColorStop(0.3, 'hsla(45,85%,70%,1)');
        sunGrad.addColorStop(0.7, 'hsla(30,80%,55%,1)');
        sunGrad.addColorStop(1, 'hsla(20,75%,40%,0.9)');
      }
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Sun inner glow
      const sunGlow = ctx.createRadialGradient(cx, cy, sunR * 0.8, cx, cy, sunR * 1.3);
      if (dark) {
        sunGlow.addColorStop(0, 'hsla(45,100%,85%,0.35)');
        sunGlow.addColorStop(1, 'transparent');
      } else {
        sunGlow.addColorStop(0, 'hsla(45,80%,70%,0.25)');
        sunGlow.addColorStop(1, 'transparent');
      }
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR * 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Draw all 8 planets
      for (let i = 0; i < PLANETS.length; i++) {
        planetAngles[i] += PLANETS[i].speed;
        drawPlanet(cx, cy, PLANETS[i], planetAngles[i], sunR, dark, t);
      }

      // Nebulae
      const nebulaColors = dark
        ? [
            { x: w * 0.12, y: h * 0.18, r: w * 0.28, hue: 260, a: 0.07 },
            { x: w * 0.82, y: h * 0.72, r: w * 0.22, hue: 200, a: 0.06 },
            { x: w * 0.6,  y: h * 0.12, r: w * 0.2,  hue: 300, a: 0.05 },
            { x: w * 0.25, y: h * 0.85, r: w * 0.24, hue: 180, a: 0.055 },
          ]
        : [
            { x: w * 0.12, y: h * 0.18, r: w * 0.28, hue: 250, a: 0.05 },
            { x: w * 0.82, y: h * 0.72, r: w * 0.22, hue: 210, a: 0.04 },
            { x: w * 0.6,  y: h * 0.12, r: w * 0.2,  hue: 280, a: 0.035 },
            { x: w * 0.25, y: h * 0.85, r: w * 0.24, hue: 190, a: 0.035 },
          ];

      for (const neb of nebulaColors) {
        const drift = Math.sin(t * 0.00015 + neb.hue) * 30;
        const nx = neb.x + drift;
        const ny = neb.y + Math.cos(t * 0.0001 + neb.hue) * 20;
        const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.r);
        ng.addColorStop(0, `hsla(${neb.hue},60%,55%,${neb.a})`);
        ng.addColorStop(0.5, `hsla(${neb.hue + 20},50%,45%,${neb.a * 0.4})`);
        ng.addColorStop(1, 'transparent');
        ctx.fillStyle = ng;
        ctx.fillRect(nx - neb.r, ny - neb.r, neb.r * 2, neb.r * 2);
      }

      // Stars
      for (const s of stars) {
        s.pulse += s.speed;
        const twinkle = 0.5 + Math.sin(s.pulse) * 0.5;
        const sa = s.alpha * twinkle;
        const sr = s.r * (0.8 + twinkle * 0.4);

        const sg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, sr * 4);
        if (dark) {
          sg.addColorStop(0, `hsla(${s.hue},50%,90%,${(sa * 0.45).toFixed(3)})`);
          sg.addColorStop(1, 'transparent');
        } else {
          sg.addColorStop(0, `hsla(${s.hue},40%,70%,${(sa * 0.25).toFixed(3)})`);
          sg.addColorStop(1, 'transparent');
        }
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(s.x, s.y, sr * 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = dark
          ? `hsla(${s.hue},40%,95%,${sa.toFixed(3)})`
          : `hsla(${s.hue},30%,65%,${sa.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Star connections
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x;
          const dy = stars[i].y - stars[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 8000) {
            const a = (1 - Math.sqrt(d2) / 90) * 0.09;
            if (a > 0.005) {
              ctx.strokeStyle = dark
                ? `hsla(210,40%,75%,${a.toFixed(3)})`
                : `hsla(210,30%,60%,${a.toFixed(3)})`;
              ctx.lineWidth = 0.5;
              ctx.beginPath();
              ctx.moveTo(stars[i].x, stars[i].y);
              ctx.lineTo(stars[j].x, stars[j].y);
              ctx.stroke();
            }
          }
        }
      }

      // Shooting stars
      if (Math.random() < 0.008 && shootingStars.length < 4) {
        shootingStars.push({
          x: Math.random() * w * 0.6,
          y: Math.random() * h * 0.4,
          vx: 2 + Math.random() * 5,
          vy: 0.5 + Math.random() * 2,
          life: 0,
          maxLife: 35 + Math.random() * 40,
          hue: 190 + Math.random() * 60,
        });
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life++;
        if (s.life > s.maxLife) { shootingStars.splice(i, 1); continue; }
        const p = s.life / s.maxLife;
        const sa = Math.min(p * 6, 1) * Math.max(1 - (p - 0.5) / 0.5, 0);
        const tailX = s.x - s.vx * 8;
        const tailY = s.y - s.vy * 8;

        const sg = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        if (dark) {
          sg.addColorStop(0, `hsla(${s.hue},80%,90%,${sa.toFixed(3)})`);
          sg.addColorStop(0.3, `hsla(${s.hue},70%,80%,${(sa * 0.6).toFixed(3)})`);
          sg.addColorStop(1, 'transparent');
        } else {
          sg.addColorStop(0, `hsla(${s.hue},60%,75%,${sa.toFixed(3)})`);
          sg.addColorStop(0.3, `hsla(${s.hue},50%,65%,${(sa * 0.5).toFixed(3)})`);
          sg.addColorStop(1, 'transparent');
        }
        ctx.strokeStyle = sg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = dark
          ? `hsla(${s.hue},80%,95%,${sa.toFixed(3)})`
          : `hsla(${s.hue},60%,80%,${sa.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cursor glow
      const cursorR = 220;
      const cursorGlow = ctx.createRadialGradient(
        w * 0.5 + mx * w * 0.12, h * 0.5 + my * h * 0.12, 0,
        w * 0.5 + mx * w * 0.12, h * 0.5 + my * h * 0.12, cursorR
      );
      if (dark) {
        cursorGlow.addColorStop(0, 'hsla(220,70%,75%,0.07)');
        cursorGlow.addColorStop(0.5, 'hsla(240,60%,70%,0.03)');
        cursorGlow.addColorStop(1, 'transparent');
      } else {
        cursorGlow.addColorStop(0, 'hsla(220,50%,65%,0.05)');
        cursorGlow.addColorStop(0.5, 'hsla(240,40%,60%,0.02)');
        cursorGlow.addColorStop(1, 'transparent');
      }
      ctx.fillStyle = cursorGlow;
      ctx.fillRect(0, 0, w, h);
    };

    // ─── AMBIENT (dashboard / other pages) ────────────────────────────
    const drawAmbient = (dark: boolean, t: number) => {
      // Central glow — much brighter
      const pulse = 0.08 + Math.sin(t * 0.0005) * 0.03;
      const cg = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.min(w, h) * 0.5);
      if (dark) {
        cg.addColorStop(0, `hsla(225,60%,65%,${pulse})`);
        cg.addColorStop(0.5, `hsla(240,50%,55%,${pulse * 0.3})`);
        cg.addColorStop(1, 'transparent');
      } else {
        cg.addColorStop(0, `hsla(225,45%,55%,${pulse * 0.7})`);
        cg.addColorStop(0.5, `hsla(240,35%,50%,${pulse * 0.2})`);
        cg.addColorStop(1, 'transparent');
      }
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, w, h);

      // Mini solar system in the background (small, centered)
      const miniCx = w * 0.75;
      const miniCy = h * 0.2;
      const miniSunR = 4;
      const miniScale = Math.min(w, h) * 0.0015;

      // Mini sun glow
      const msGlow = ctx.createRadialGradient(miniCx, miniCy, 0, miniCx, miniCy, miniSunR * 8);
      msGlow.addColorStop(0, dark ? 'hsla(45,100%,80%,0.12)' : 'hsla(45,80%,65%,0.08)');
      msGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = msGlow;
      ctx.beginPath();
      ctx.arc(miniCx, miniCy, miniSunR * 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = dark ? 'hsla(45,100%,80%,0.6)' : 'hsla(45,80%,65%,0.4)';
      ctx.beginPath();
      ctx.arc(miniCx, miniCy, miniSunR, 0, Math.PI * 2);
      ctx.fill();

      // Mini planets
      for (let i = 0; i < PLANETS.length; i++) {
        const p = PLANETS[i];
        const orbR = p.orbitRadius * miniSunR * 1.2 * miniScale;
        const pa = planetAngles[i] + t * p.speed * 0.01;
        const ppx = miniCx + Math.cos(pa) * orbR;
        const ppy = miniCy + Math.sin(pa) * orbR * 0.4;
        const pr = Math.max(1, p.size * miniSunR * 0.6);

        // Orbit line
        ctx.strokeStyle = dark
          ? `hsla(${p.colorHue},${p.colorSat}%,${p.colorLight}%,0.06)`
          : `hsla(${p.colorHue},${p.colorSat}%,${p.colorLight}%,0.04)`;
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.ellipse(miniCx, miniCy, orbR, orbR * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Planet dot
        ctx.fillStyle = dark
          ? `hsla(${p.colorHue},${p.colorSat}%,${p.colorLight + 10}%,0.5)`
          : `hsla(${p.colorHue},${p.colorSat}%,${p.colorLight}%,0.35)`;
        ctx.beginPath();
        ctx.arc(ppx, ppy, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nebulae — bigger and brighter
      const nebulae = [
        { x: w * 0.18, y: h * 0.25, r: w * 0.25, hue: 250, a: 0.08 },
        { x: w * 0.82, y: h * 0.65, r: w * 0.22, hue: 210, a: 0.07 },
        { x: w * 0.5,  y: h * 0.08, r: w * 0.18, hue: 280, a: 0.06 },
        { x: w * 0.1,  y: h * 0.8,  r: w * 0.2,  hue: 180, a: 0.05 },
        { x: w * 0.9,  y: h * 0.15, r: w * 0.17, hue: 320, a: 0.045 },
      ];
      for (const n of nebulae) {
        const nx = n.x + Math.sin(t * 0.0002 + n.hue) * 30;
        const ny = n.y + Math.cos(t * 0.00015 + n.hue) * 22;
        const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.r);
        ng.addColorStop(0, `hsla(${n.hue},60%,55%,${n.a})`);
        ng.addColorStop(0.5, `hsla(${n.hue + 20},50%,45%,${n.a * 0.35})`);
        ng.addColorStop(1, 'transparent');
        ctx.fillStyle = ng;
        ctx.fillRect(nx - n.r, ny - n.r, n.r * 2, n.r * 2);
      }

      // Stars with drift
      const px = mx * 18;
      const py = my * 18;
      const linkDist = 100;

      for (const s of stars) {
        s.x += (s.vx ?? 0) * s.r * 0.5;
        s.y += (s.vy ?? 0) * s.r * 0.5;
        s.x += Math.sin(t * 0.0003 + s.pulse) * 0.12;
        s.y += Math.cos(t * 0.0004 + s.pulse) * 0.09;
        if (s.x < -10) s.x = w + 10;
        else if (s.x > w + 10) s.x = -10;
        if (s.y < -10) s.y = h + 10;
        else if (s.y > h + 10) s.y = -10;
        s.pulse += s.speed;
      }

      // Star connections — brighter
      ctx.lineWidth = 0.7;
      for (let i = 0; i < stars.length; i++) {
        const a = stars[i];
        const ax = a.x + px * a.r;
        const ay = a.y + py * a.r;
        for (let j = i + 1; j < stars.length; j++) {
          const b = stars[j];
          const dx = ax - (b.x + px * b.r);
          const dy = ay - (b.y + py * b.r);
          const d2 = dx * dx + dy * dy;
          if (d2 < linkDist * linkDist) {
            const alpha = (1 - Math.sqrt(d2) / linkDist) * 0.18;
            ctx.strokeStyle = dark
              ? `rgba(129,140,248,${alpha.toFixed(3)})`
              : `rgba(99,102,241,${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(b.x + px * b.r, b.y + py * b.r);
            ctx.stroke();
          }
        }
      }

      // Stars — brighter
      for (const s of stars) {
        const x = s.x + px * s.r;
        const y = s.y + py * s.r;
        const twinkle = 0.5 + Math.sin(s.pulse) * 0.5;
        const sa = (0.35 + s.r * 0.35) * twinkle;
        const sr = s.r * (0.7 + twinkle * 0.3);

        const sg = ctx.createRadialGradient(x, y, 0, x, y, sr * 3.5);
        if (dark) {
          sg.addColorStop(0, `hsla(${s.hue},50%,85%,${(sa * 0.4).toFixed(3)})`);
          sg.addColorStop(1, 'transparent');
        } else {
          sg.addColorStop(0, `hsla(${s.hue},40%,70%,${(sa * 0.25).toFixed(3)})`);
          sg.addColorStop(1, 'transparent');
        }
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(x, y, sr * 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = dark
          ? `hsla(${s.hue},40%,92%,${sa.toFixed(3)})`
          : `hsla(${s.hue},30%,65%,${sa.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Zodiac signs — bigger, brighter, more glow
      for (const z of zodiacs) {
        z.x += z.vx;
        z.y += z.vy;
        z.x += Math.sin(t * 0.0002 + z.pulse) * 0.18;
        z.y += Math.cos(t * 0.00025 + z.pulse) * 0.14;
        z.rot += z.rotSpeed;
        if (z.x < -40) z.x = w + 40;
        else if (z.x > w + 40) z.x = -40;
        if (z.y < -40) z.y = h + 40;
        else if (z.y > h + 40) z.y = -40;
        z.pulse += 0.01;

        const za = z.alpha * (0.55 + Math.sin(z.pulse) * 0.45);
        const zx = z.x + mx * 14;
        const zy = z.y + my * 14;

        // Glow behind zodiac
        const zGlow = ctx.createRadialGradient(zx, zy, 0, zx, zy, z.size * 1.5);
        zGlow.addColorStop(0, dark
          ? `hsla(45,60%,70%,${za * 0.2})`
          : `hsla(45,50%,60%,${za * 0.12})`);
        zGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = zGlow;
        ctx.beginPath();
        ctx.arc(zx, zy, z.size * 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(zx, zy);
        ctx.rotate(z.rot);
        ctx.font = `${z.size}px "Georgia", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = dark
          ? `hsla(${40 + Math.sin(z.pulse) * 30},55%,82%,${za.toFixed(3)})`
          : `hsla(${40 + Math.sin(z.pulse) * 30},45%,55%,${za.toFixed(3)})`;
        ctx.fillText(z.symbol, 0, 0);
        ctx.restore();
      }

      // Cursor glow — brighter
      const cursorGlow = ctx.createRadialGradient(
        w * 0.5 + mx * w * 0.1, h * 0.5 + my * h * 0.1, 0,
        w * 0.5 + mx * w * 0.1, h * 0.5 + my * h * 0.1, 200
      );
      if (dark) {
        cursorGlow.addColorStop(0, 'hsla(220,65%,75%,0.08)');
        cursorGlow.addColorStop(0.5, 'hsla(240,55%,70%,0.035)');
        cursorGlow.addColorStop(1, 'transparent');
      } else {
        cursorGlow.addColorStop(0, 'hsla(220,50%,65%,0.05)');
        cursorGlow.addColorStop(0.5, 'hsla(240,40%,60%,0.02)');
        cursorGlow.addColorStop(1, 'transparent');
      }
      ctx.fillStyle = cursorGlow;
      ctx.fillRect(0, 0, w, h);

      // Shooting stars in ambient too
      if (Math.random() < 0.003 && shootingStars.length < 2) {
        shootingStars.push({
          x: Math.random() * w * 0.7,
          y: Math.random() * h * 0.5,
          vx: 2 + Math.random() * 3,
          vy: 0.3 + Math.random() * 1.5,
          life: 0,
          maxLife: 30 + Math.random() * 35,
          hue: 200 + Math.random() * 50,
        });
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life++;
        if (s.life > s.maxLife) { shootingStars.splice(i, 1); continue; }
        const p = s.life / s.maxLife;
        const sa = Math.min(p * 6, 1) * Math.max(1 - (p - 0.5) / 0.5, 0);
        const tailX = s.x - s.vx * 7;
        const tailY = s.y - s.vy * 7;

        const sg = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        if (dark) {
          sg.addColorStop(0, `hsla(${s.hue},80%,88%,${sa.toFixed(3)})`);
          sg.addColorStop(0.3, `hsla(${s.hue},70%,78%,${(sa * 0.5).toFixed(3)})`);
          sg.addColorStop(1, 'transparent');
        } else {
          sg.addColorStop(0, `hsla(${s.hue},60%,73%,${sa.toFixed(3)})`);
          sg.addColorStop(1, 'transparent');
        }
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = dark
          ? `hsla(${s.hue},80%,92%,${sa.toFixed(3)})`
          : `hsla(${s.hue},60%,78%,${sa.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      if (!running) return;
      const t = performance.now();
      const dark = themeRef.current === 'dark';
      ctx.clearRect(0, 0, w, h);
      mx += (tx - mx) * 0.04;
      my += (ty - my) * 0.04;

      if (variant === 'hero') {
        drawHero(dark, t);
      } else {
        drawAmbient(dark, t);
      }
      raf = requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouse);
    document.addEventListener('visibilitychange', onVisibility);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const t = performance.now();
      const dark = themeRef.current === 'dark';
      if (variant === 'hero') drawHero(dark, t);
      else drawAmbient(dark, t);
    } else {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouse);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [variant]);

  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden="true">
      <div className="orb orb-a bg-primary-400/30 dark:bg-primary-600/20 w-[42rem] h-[42rem] -top-40 -left-40" />
      <div className="orb orb-b bg-violet-400/25 dark:bg-violet-600/15 w-[36rem] h-[36rem] top-1/3 -right-52" />
      <div
        className="orb orb-c bg-sky-300/20 dark:bg-sky-500/10 w-[30rem] h-[30rem] -bottom-48 left-1/3"
        style={{ animationDelay: '-13s' }}
      />
      <div
        className="orb orb-b bg-emerald-300/15 dark:bg-emerald-500/8 w-[28rem] h-[28rem] top-20 right-1/4"
        style={{ animationDelay: '-20s' }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
