import React, { useEffect, useRef } from 'react';
import { sound } from '../utils/sound';
import {
  drawCloud,
  drawContinuousEarth,
  drawSolarSystemPlanets,
  drawSunOrMoon,
} from '../utils/canvasArt';

interface CanvasStageProps {
  treeLevel: number;
  magicLevel: number;
  buddies: Record<string, number>;
  isNight: boolean;
  rainbowActive: boolean;
  multiBallActive: boolean;
  celebrateTrigger: number;
  onCollectStar: (amount: number) => void;
  onShotFired: (chargeGain: number) => void;
  onComboChange: (combo: number) => void;
}

type BallKind = 'star' | 'bee' | 'bunny' | 'fox';

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: BallKind;
  hasSplit: boolean;
  shotMult: number;
  combo: number;
  stuckTimer: number;
  rotation: number;
}

interface Peg {
  x: number;
  y: number;
  radius: number;
  tier: 0 | 1 | 2 | 'bumper';
  hit: boolean;
  hitTimer: number;
  pulseOffset: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  text?: string;
  ring?: boolean;
}

type AssetKey =
  | 'bg'
  | 'bgGalaxy'
  | 'tree'
  | 'treeCosmic'
  | 'bee'
  | 'bunny'
  | 'fox'
  | 'owl'
  | 'star0'
  | 'star1'
  | 'star2'
  | 'basket'
  | 'sun'
  | 'saturn';

export const CanvasStage: React.FC<CanvasStageProps> = ({
  treeLevel,
  magicLevel,
  buddies,
  isNight,
  rainbowActive,
  multiBallActive,
  celebrateTrigger,
  onCollectStar,
  onShotFired,
  onComboChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const assetsRef = useRef<Partial<Record<AssetKey, HTMLImageElement>>>({});
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 300,
    y: 260,
    active: false,
  });

  const simRef = useRef({
    balls: [] as Ball[],
    pegs: [] as Peg[],
    particles: [] as Particle[],
    aimAngle: Math.PI * 0.5,
    shotIndex: 0,
    boardInitialized: false,
    boardW: 0,
    boardH: 0,
    basketX: 300,
    basketPop: 0,
    treeScaleX: 1,
    treeScaleY: 1,
    treeShake: 0,
    hasShotOnce: false,
    time: 0,
    visualLevel: treeLevel,
    shootCooldown: 0,
  });

  const propsRef = useRef({
    treeLevel,
    magicLevel,
    buddies,
    isNight,
    rainbowActive,
    multiBallActive,
    onCollectStar,
    onShotFired,
    onComboChange,
  });
  propsRef.current = {
    treeLevel,
    magicLevel,
    buddies,
    isNight,
    rainbowActive,
    multiBallActive,
    onCollectStar,
    onShotFired,
    onComboChange,
  };

  useEffect(() => {
    const manifest: Record<AssetKey, string> = {
      bg: './assets/bg-day.png',
      bgGalaxy: './assets/bg-galaxy.png',
      tree: './assets/tree-magic.png',
      treeCosmic: './assets/tree-cosmic.png',
      bee: './assets/buddy-bee.png',
      bunny: './assets/buddy-bunny.png',
      fox: './assets/buddy-fox.png',
      owl: './assets/buddy-owl.png',
      star0: './assets/star-gold.png',
      star1: './assets/star-blue.png',
      star2: './assets/star-diamond.png',
      basket: './assets/prop-basket.png',
      sun: './assets/planet-sun.png',
      saturn: './assets/planet-saturn.png',
    };
    (Object.keys(manifest) as AssetKey[]).forEach((key) => {
      const img = new Image();
      img.src = manifest[key];
      img.onload = () => {
        assetsRef.current[key] = img;
      };
    });
  }, []);

  useEffect(() => {
    if (celebrateTrigger <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const colors = ['#FFD43B', '#FF6B6B', '#51CF66', '#339AF0', '#CC5DE8'];
    for (let i = 0; i < 40; i++) {
      const a = (Math.PI * 2 * i) / 40;
      const spd = 100 + Math.random() * 190;
      simRef.current.particles.push({
        x: w * 0.5,
        y: h * 0.42,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        life: 0,
        maxLife: 1.1,
        color: colors[i % colors.length],
        size: 6 + Math.random() * 4,
      });
    }
  }, [celebrateTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const generateBoard = (w: number, h: number) => {
      const groundY = Math.min(h * 0.72, h - 145);
      const topY = 122;
      const botY = groundY - 66;
      const rows = Math.min(5, 3 + Math.floor(propsRef.current.treeLevel / 6));
      const cols = w < 520 ? 5 : 7;
      const padX = Math.max(46, w * 0.14);
      const usableW = Math.max(180, w - padX * 2);
      const pegs: Peg[] = [];

      for (let r = 0; r < rows; r++) {
        const y = topY + ((botY - topY) * r) / Math.max(1, rows - 1);
        const rowCols = r % 2 === 1 ? cols - 1 : cols;
        const offset = r % 2 === 1 ? usableW / (cols * 2) : 0;
        for (let c = 0; c < rowCols; c++) {
          const x =
            padX +
            offset +
            (rowCols > 1 ? (usableW - offset * 2) * (c / (rowCols - 1)) : usableW * 0.5);
          const roll = Math.random();
          let tier: 0 | 1 | 2 | 'bumper' = 0;
          if (roll < 0.09) tier = 'bumper';
          else if (roll < 0.15 + propsRef.current.magicLevel * 0.03) tier = 2;
          else if (roll < 0.36 + propsRef.current.magicLevel * 0.05) tier = 1;

          pegs.push({
            x,
            y,
            radius: tier === 'bumper' ? 19 : tier === 2 ? 18 : 15,
            tier,
            hit: false,
            hitTimer: 0,
            pulseOffset: Math.random() * Math.PI * 2,
          });
        }
      }
      simRef.current.pegs = pegs;
      simRef.current.boardInitialized = true;
      simRef.current.boardW = w;
      simRef.current.boardH = h;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (
        !simRef.current.boardInitialized ||
        Math.abs(simRef.current.boardW - rect.width) > 40
      ) {
        generateBoard(rect.width, rect.height);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const getNextBallKind = (idx: number): BallKind => {
      const unlocked: BallKind[] = ['star'];
      if ((propsRef.current.buddies.bee || 0) > 0) unlocked.push('bee');
      if ((propsRef.current.buddies.bunny || 0) > 0) unlocked.push('bunny');
      if ((propsRef.current.buddies.fox || 0) > 0) unlocked.push('fox');
      return unlocked[idx % unlocked.length];
    };

    const getPegValue = (tier: 0 | 1 | 2 | 'bumper') => {
      if (tier === 'bumper') return 2;
      const base = tier === 2 ? 25 : tier === 1 ? 5 : 1;
      const magicMult = 1 + propsRef.current.magicLevel * 0.5;
      const owlBoost = propsRef.current.isNight && (propsRef.current.buddies.owl || 0) > 0 ? 2 : 1;
      return Math.max(1, Math.round(base * magicMult * owlBoost));
    };

    const spawnBurst = (fx: number, fy: number, color: string, count = 12) => {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        const spd = 70 + Math.random() * 120;
        simRef.current.particles.push({
          x: fx,
          y: fy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 30,
          life: 0,
          maxLife: 0.65,
          color,
          size: 4.5 + Math.random() * 2.5,
        });
      }
    };

    const hitPeg = (peg: Peg, ball: Ball) => {
      if (peg.hit && peg.tier !== 'bumper') return;

      if (peg.tier === 'bumper') {
        ball.shotMult = Math.min(8, ball.shotMult * 2);
        peg.hitTimer = 0.25;
        sound.playMerge(2);
        simRef.current.particles.push({
          x: peg.x,
          y: peg.y - 14,
          vx: 0,
          vy: -40,
          life: 0,
          maxLife: 0.75,
          color: '#AE3EC9',
          size: 20,
          text: `×${ball.shotMult}`,
        });
        spawnBurst(peg.x, peg.y, '#CC5DE8', 10);
        return;
      }

      peg.hit = true;
      peg.hitTimer = 0.28;
      ball.combo += 1;
      propsRef.current.onComboChange(ball.combo);
      sound.playStarCollect(ball.combo);

      const val = getPegValue(peg.tier) * ball.shotMult * (propsRef.current.rainbowActive ? 2 : 1);
      propsRef.current.onCollectStar(val);

      simRef.current.particles.push({
        x: peg.x,
        y: peg.y - 12,
        vx: 0,
        vy: -45,
        life: 0,
        maxLife: 0.7,
        color: peg.tier === 2 ? '#AE3EC9' : peg.tier === 1 ? '#1971C2' : '#E67700',
        size: 16,
        text: `+${val}`,
      });

      const burstColor = peg.tier === 2 ? '#F783AC' : peg.tier === 1 ? '#74C0FC' : '#FFD43B';
      spawnBurst(peg.x, peg.y, burstColor, peg.tier === 2 ? 16 : 9);

      // Bunny Ball splits into 2 on first peg hit!
      if (ball.kind === 'bunny' && !ball.hasSplit) {
        ball.hasSplit = true;
        simRef.current.balls.push({
          ...ball,
          vx: -ball.vx * 0.9,
          vy: -Math.abs(ball.vy) * 0.85,
          hasSplit: true,
          radius: 13,
        });
      }

      // Fox Ball explodes nearby pegs in 85px shockwave!
      if (ball.kind === 'fox' && !ball.hasSplit) {
        ball.hasSplit = true;
        simRef.current.particles.push({
          x: peg.x,
          y: peg.y,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 0.4,
          color: '#FF922B',
          size: 88,
          ring: true,
        });
        for (const other of simRef.current.pegs) {
          if (!other.hit && other.tier !== 'bumper' && Math.hypot(other.x - peg.x, other.y - peg.y) <= 88) {
            hitPeg(other, ball);
          }
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;

      const sim = simRef.current;
      const props = propsRef.current;
      const assets = assetsRef.current;
      sim.time += dt;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const groundY = Math.min(h * 0.72, h - 145);
      const baseX = w * 0.5;
      const launcherX = w * 0.5;
      const launcherY = 42;

      if (sim.shootCooldown > 0) sim.shootCooldown -= dt;
      sim.basketPop *= Math.max(0, 1 - dt * 10);
      sim.treeScaleX += (1 - sim.treeScaleX) * Math.min(1, dt * 14);
      sim.treeScaleY += (1 - sim.treeScaleY) * Math.min(1, dt * 14);
      sim.treeShake *= Math.max(0, 1 - dt * 12);

      // Update Aim Angle smoothly toward pointer
      if (pointerRef.current.active) {
        const dx = pointerRef.current.x - launcherX;
        const dy = Math.max(24, pointerRef.current.y - launcherY);
        sim.aimAngle = Math.max(0.24, Math.min(Math.PI - 0.24, Math.atan2(dy, dx)));
      }

      // Moving Wooden Basket at the bottom
      const owlCount = props.buddies.owl || 0;
      const basketWidth = 76 * (1 + Math.min(owlCount, 4) * 0.14);
      const basketY = groundY - 6;
      const travel = Math.max(60, w * 0.34);
      sim.basketX = baseX + Math.sin(sim.time * 1.15) * travel;

      // Update Balls & Peg Collisions
      for (let i = sim.balls.length - 1; i >= 0; i--) {
        const b = sim.balls[i];
        b.vy += 470 * dt; // crisp gravity
        b.rotation += b.vx * 0.015 * dt;

        // Bee Ball gently steers toward nearest unhit Blue/Diamond peg
        if (b.kind === 'bee') {
          let bestPeg: Peg | null = null;
          let minD = 190;
          for (const p of sim.pegs) {
            if (!p.hit && p.tier !== 'bumper') {
              const d = Math.hypot(p.x - b.x, p.y - b.y);
              if (d < minD) {
                minD = d;
                bestPeg = p;
              }
            }
          }
          if (bestPeg) {
            b.vx += ((bestPeg.x - b.x) / minD) * 260 * dt;
          }
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Wall bounces
        if (b.x < b.radius + 10) {
          b.x = b.radius + 10;
          b.vx = Math.abs(b.vx) * 0.9;
        } else if (b.x > w - b.radius - 10) {
          b.x = w - b.radius - 10;
          b.vx = -Math.abs(b.vx) * 0.9;
        }
        if (b.y < b.radius + 8) {
          b.y = b.radius + 8;
          b.vy = Math.abs(b.vy) * 0.8;
        }

        // Anti-stuck check
        if (Math.hypot(b.vx, b.vy) < 40) {
          b.stuckTimer += dt;
          if (b.stuckTimer > 0.45) {
            b.vx += (Math.random() > 0.5 ? 1 : -1) * 140;
            b.vy = -120;
            b.stuckTimer = 0;
          }
        } else {
          b.stuckTimer = 0;
        }

        // Peg collisions
        for (const p of sim.pegs) {
          if (p.hit && p.hitTimer <= 0) continue;
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const dist = Math.hypot(dx, dy);
          const minDist = b.radius + p.radius;
          if (dist < minDist && dist > 0.01) {
            const nx = dx / dist;
            const ny = dy / dist;
            b.x = p.x + nx * minDist;
            b.y = p.y + ny * minDist;

            const dot = b.vx * nx + b.vy * ny;
            const bounce = p.tier === 'bumper' ? 1.18 : 0.84;
            b.vx = (b.vx - 2 * dot * nx) * bounce;
            b.vy = (b.vy - 2 * dot * ny) * bounce;

            // Cap max speed
            const spd = Math.hypot(b.vx, b.vy);
            if (spd > 780) {
              b.vx = (b.vx / spd) * 780;
              b.vy = (b.vy / spd) * 780;
            }

            hitPeg(p, b);
          }
        }

        // Check Moving Basket Catch!
        if (
          b.vy > 0 &&
          Math.abs(b.x - sim.basketX) <= basketWidth * 0.55 &&
          Math.abs(b.y - basketY) <= 28
        ) {
          const jackpot = Math.max(10, (b.combo + 2) * 3 * b.shotMult);
          sound.playBasketLaunch();
          sim.basketPop = 1;
          props.onCollectStar(jackpot);
          spawnBurst(sim.basketX, basketY - 12, '#FFD43B', 22);
          sim.particles.push({
            x: sim.basketX,
            y: basketY - 28,
            vx: 0,
            vy: -55,
            life: 0,
            maxLife: 1.0,
            color: '#D9480F',
            size: 20,
            text: `+${jackpot} ×2`,
          });
          sim.balls.splice(i, 1);
          continue;
        }

        // Ball fell past bottom
        if (b.y > h + 30) {
          sim.balls.splice(i, 1);
          if (sim.balls.length === 0) {
            props.onComboChange(0);
          }
        }
      }

      // Remove hit pegs after flash & check Board Clear Fever!
      let remainingCollectibles = 0;
      for (let i = sim.pegs.length - 1; i >= 0; i--) {
        const p = sim.pegs[i];
        if (p.hitTimer > 0) p.hitTimer -= dt;
        if (p.hit && p.hitTimer <= 0) {
          sim.pegs.splice(i, 1);
        } else if (p.tier !== 'bumper') {
          remainingCollectibles++;
        }
      }

      if (sim.boardInitialized && remainingCollectibles <= 2) {
        // FEVER BOARD CLEAR!
        sound.playLevelUp();
        const clearBonus = 25 + props.treeLevel * 5;
        props.onCollectStar(clearBonus);
        spawnBurst(w * 0.5, h * 0.4, '#FF6B6B', 30);
        sim.particles.push({
          x: w * 0.5,
          y: h * 0.36,
          vx: 0,
          vy: -45,
          life: 0,
          maxLife: 1.2,
          color: '#2F9E44',
          size: 24,
          text: `+${clearBonus} 🌈`,
        });
        generateBoard(w, h);
      }

      // Update Particles
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          sim.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.text && !p.ring) p.vy += 180 * dt;
      }

      // --- RENDER CONTINUOUS COSMIC WORLD + TREE PEGBOARD ---
      sim.visualLevel += (props.treeLevel - sim.visualLevel) * Math.min(1, dt * 3.2);
      const lvl = sim.visualLevel;
      const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
      const spaceMix = clamp01((lvl - 25) / 25);
      const galaxyMix = clamp01((lvl - 100) / 15);
      const solarAlpha = clamp01((lvl - 75) / 12);

      if (assets.bg && spaceMix < 0.99) {
        const scale = Math.max(w / assets.bg.width, h / assets.bg.height);
        const dw = assets.bg.width * scale;
        const dh = assets.bg.height * scale;
        ctx.drawImage(assets.bg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }

      if (spaceMix > 0.01) {
        ctx.save();
        ctx.globalAlpha = spaceMix;
        const spaceGrad = ctx.createLinearGradient(0, 0, 0, h);
        spaceGrad.addColorStop(0, '#0B132B');
        spaceGrad.addColorStop(0.6, '#1C2541');
        spaceGrad.addColorStop(1, '#3A506B');
        ctx.fillStyle = spaceGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#FFF3BF';
        for (let i = 0; i < 34; i++) {
          const sx = (i * 113) % w;
          const sy = (i * 67) % (h * 0.85);
          const r = 1.2 + Math.sin(sim.time * 2.2 + i) * 0.8;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.4, r), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (assets.bgGalaxy && galaxyMix > 0.01) {
        ctx.save();
        ctx.globalAlpha = galaxyMix * 0.9;
        const scale = Math.max(w / assets.bgGalaxy.width, h / assets.bgGalaxy.height);
        const dw = assets.bgGalaxy.width * scale;
        const dh = assets.bgGalaxy.height * scale;
        ctx.drawImage(assets.bgGalaxy, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.restore();
      }

      const cloudAlpha = clamp01(1 - (lvl - 40) / 12);
      if (cloudAlpha > 0.02 && lvl >= 22) {
        ctx.save();
        ctx.globalAlpha = cloudAlpha * clamp01((lvl - 22) / 6);
        const c1x = ((sim.time * 16) % (w + 140)) - 70;
        const c2x = ((sim.time * 11 + w * 0.45) % (w + 140)) - 70;
        drawCloud(ctx, c1x, groundY - 55, 1.3, props.isNight);
        drawCloud(ctx, c2x, groundY - 110, 1.1, props.isNight);
        ctx.restore();
      }

      if (props.isNight && spaceMix < 0.8) {
        ctx.fillStyle = `rgba(18, 28, 56, ${0.56 * (1 - spaceMix * 0.6)})`;
        ctx.fillRect(0, 0, w, h);
      } else if (props.rainbowActive) {
        ctx.fillStyle = 'rgba(255, 224, 240, 0.2)';
        ctx.fillRect(0, 0, w, h);
      }

      if (spaceMix < 0.9) {
        ctx.save();
        ctx.globalAlpha = 1 - spaceMix;
        if (!props.isNight && assets.sun) {
          const sunS = 62;
          ctx.drawImage(assets.sun, w - 52 - sunS / 2, 48 - sunS / 2, sunS, sunS);
        } else {
          drawSunOrMoon(ctx, w - 52, 48, props.isNight, sim.time);
        }
        ctx.restore();
      }

      const solarScale = Math.max(0.4, 1.15 - Math.max(0, lvl - 78) * 0.03);
      if (solarAlpha > 0.02) {
        drawSolarSystemPlanets(ctx, baseX, groundY - 130, solarScale, solarAlpha, sim.time);
        if (assets.sun && assets.saturn) {
          ctx.save();
          ctx.globalAlpha = solarAlpha;
          const sunSize = Math.max(36, 92 * solarScale);
          ctx.drawImage(
            assets.sun,
            baseX - 230 * solarScale - sunSize / 2,
            groundY - 130 - 110 * solarScale - sunSize / 2,
            sunSize,
            sunSize
          );
          const satW = Math.max(46, 110 * solarScale);
          const satH = satW * (assets.saturn.height / assets.saturn.width);
          ctx.drawImage(
            assets.saturn,
            baseX + 220 * solarScale - satW / 2,
            groundY - 130 - 95 * solarScale + Math.sin(sim.time * 0.8) * 6 - satH / 2,
            satW,
            satH
          );
          ctx.restore();
        }
      }

      // Shrinking Earth beneath Tree
      const earthRadius = Math.max(20, 3200 * Math.pow(0.925, lvl - 1));
      const earthTopY = groundY - 4;
      drawContinuousEarth(ctx, baseX, earthTopY, earthRadius, spaceMix, sim.time);

      const treeGrowth =
        lvl <= 30
          ? 0.52 + (lvl - 1) * 0.016
          : 1.0 + Math.log2(1 + (lvl - 30)) * 0.06;
      const cosmicTreeAlpha = clamp01((lvl - 42) / 12);

      const drawTreeImg = (img: HTMLImageElement, alpha: number, isCosmic: boolean) => {
        if (alpha <= 0.01) return;
        const treeH = Math.min(h * 0.54, 300) * treeGrowth;
        const treeW = treeH * (img.width / img.height);
        const rootSink = isCosmic ? Math.min(earthRadius * 0.7, treeH * 0.17) : 12;
        ctx.save();
        ctx.globalAlpha = alpha * 0.88;
        ctx.translate(baseX + Math.sin(sim.treeShake) * 5, earthTopY + rootSink);
        ctx.scale(sim.treeScaleX, sim.treeScaleY);
        ctx.drawImage(img, -treeW / 2, -treeH, treeW, treeH);
        ctx.restore();
      };

      if (assets.tree && cosmicTreeAlpha < 0.99) {
        drawTreeImg(assets.tree, 1 - cosmicTreeAlpha, false);
      }
      if (assets.treeCosmic && cosmicTreeAlpha > 0.01) {
        drawTreeImg(assets.treeCosmic, cosmicTreeAlpha, true);
      }

      // Draw Pegboard Stars & Bumpers
      for (const p of sim.pegs) {
        const pulse = 1 + Math.sin(sim.time * 3 + p.pulseOffset) * 0.06;
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.hit) ctx.globalAlpha = 0.45;
        if (p.tier === 'bumper') {
          const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * pulse);
          grad.addColorStop(0, '#FFF0F6');
          grad.addColorStop(0.6, '#F783AC');
          grad.addColorStop(1, '#AE3EC9');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.font = '900 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.strokeStyle = '#671D78';
          ctx.lineWidth = 3.5;
          ctx.strokeText('×2', 0, 1);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('×2', 0, 1);
        } else {
          const img = p.tier === 2 ? assets.star2 : p.tier === 1 ? assets.star1 : assets.star0;
          const sz = p.radius * 2.2 * pulse;
          if (img) {
            ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
          }
        }
        ctx.restore();
      }

      // Draw Dotted Parabolic Aim Line from Top Launcher
      const speed = 560;
      const vx0 = Math.cos(sim.aimAngle) * speed;
      const vy0 = Math.sin(sim.aimAngle) * speed;
      ctx.save();
      for (let step = 1; step <= 11; step++) {
        const t = step * 0.055;
        const ax = launcherX + vx0 * t;
        const ay = launcherY + vy0 * t + 0.5 * 470 * t * t;
        if (ax < 10 || ax > w - 10 || ay > groundY) break;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.9 - step * 0.07})`;
        ctx.beginPath();
        ctx.arc(ax, ay, Math.max(2.5, 5.5 - step * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Draw Top Launcher Orb with Next Queued Ball!
      const nextKind = getNextBallKind(sim.shotIndex);
      ctx.save();
      ctx.translate(launcherX, launcherY);
      ctx.fillStyle = 'rgba(255, 253, 247, 0.92)';
      ctx.strokeStyle = '#FAB005';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const nextImg =
        nextKind === 'bee'
          ? assets.bee
          : nextKind === 'bunny'
            ? assets.bunny
            : nextKind === 'fox'
              ? assets.fox
              : assets.star0;
      if (nextImg) {
        ctx.drawImage(nextImg, -17, -17, 34, 34);
      }
      ctx.restore();

      // Draw Moving Wooden Basket
      const bScale = 1 + sim.basketPop * 0.25;
      ctx.save();
      ctx.translate(sim.basketX, basketY);
      // Glowing catch zone indicator
      ctx.fillStyle = 'rgba(255, 212, 59, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, -10, basketWidth * 0.52, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      if (assets.basket) {
        const bw = basketWidth * bScale;
        const bh = bw * (assets.basket.height / assets.basket.width) * 0.72;
        ctx.drawImage(assets.basket, -bw / 2, -bh / 2, bw, bh);
      }
      ctx.restore();

      // Draw Owl perched beside the basket if unlocked
      if (owlCount > 0 && assets.owl) {
        ctx.drawImage(assets.owl, sim.basketX + basketWidth * 0.45, basketY - 34, 36, 36);
      }

      // Draw Active Bouncing Balls
      for (const b of sim.balls) {
        const img =
          b.kind === 'bee'
            ? assets.bee
            : b.kind === 'bunny'
              ? assets.bunny
              : b.kind === 'fox'
                ? assets.fox
                : assets.star0;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rotation);
        const sz = b.radius * 2.2;
        if (img) {
          ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.fillStyle = '#FFD43B';
          ctx.beginPath();
          ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Particles
      for (const p of sim.particles) {
        const progress = p.life / p.maxLife;
        const alpha = 1 - progress;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        if (p.ring) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * progress, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.text) {
          ctx.font = '900 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4;
          ctx.strokeText(p.text, p.x, p.y);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, p.x, p.y);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const fireShot = () => {
    const sim = simRef.current;
    const props = propsRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (sim.shootCooldown > 0 || sim.balls.length >= 6) return;

    sim.hasShotOnce = true;
    sim.shootCooldown = 0.25;

    const w = canvas.clientWidth;
    const launcherX = w * 0.5;
    const launcherY = 42;
    const speed = 560;

    const unlocked: BallKind[] = ['star'];
    if ((props.buddies.bee || 0) > 0) unlocked.push('bee');
    if ((props.buddies.bunny || 0) > 0) unlocked.push('bunny');
    if ((props.buddies.fox || 0) > 0) unlocked.push('fox');
    const kind = unlocked[sim.shotIndex % unlocked.length];
    sim.shotIndex += 1;

    const count = props.multiBallActive ? 3 : 1;
    const spread = 0.22;
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i - 1) * spread;
      const angle = sim.aimAngle + offset;
      sim.balls.push({
        x: launcherX,
        y: launcherY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 16,
        kind,
        hasSplit: false,
        shotMult: 1,
        combo: 0,
        stuckTimer: 0,
        rotation: 0,
      });
    }

    sound.playTreeTap();
    props.onShotFired(12);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.active = true;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointerRef.current = { x, y, active: true };

    const w = e.currentTarget.clientWidth;
    const dx = x - w * 0.5;
    const dy = Math.max(24, y - 42);
    simRef.current.aimAngle = Math.max(0.24, Math.min(Math.PI - 0.24, Math.atan2(dy, dx)));
    fireShot();
  };

  return (
    <canvas
      ref={canvasRef}
      className="canvas-stage"
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
    />
  );
};
