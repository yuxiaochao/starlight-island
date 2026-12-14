import React, { useEffect, useRef } from 'react';
import { BUDDIES, type BuddyId } from '../data/gameData';
import { sound } from '../utils/sound';
import {
  drawBasket,
  drawCloud,
  drawContinuousEarth,
  drawGiftBubble,
  drawSolarSystemPlanets,
  drawSunOrMoon,
} from '../utils/canvasArt';

interface CanvasStageProps {
  treeLevel: number;
  magicLevel: number;
  buddies: Record<string, number>;
  captains: Record<string, number>;
  isNight: boolean;
  rainbowActive: boolean;
  magnetActive: boolean;
  celebrateTrigger: number;
  onCollectStar: (amount: number) => void;
  onTreeTap: (chargeBonus?: number) => void;
  onComboChange: (combo: number) => void;
  onShootStarCaught: () => void;
}

interface StarDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tier: 0 | 1 | 2;
  radius: number;
  age: number;
  magnetized: boolean;
  toBasket: boolean;
  activeCatch: boolean;
  rotation: number;
  vr: number;
}

interface TreeFruit {
  rx: number; // relative offset from tree center
  ry: number;
  scale: number;
  tier: 1 | 2;
}

interface StormCloud {
  x: number;
  y: number;
  vx: number;
  hp: number;
  hitFlash: number;
  active: boolean;
}

interface Bubble {
  x: number;
  y: number;
  vy: number;
  vx: number;
  radius: number;
  wobble: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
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

interface LiveBuddy {
  id: BuddyId;
  isCaptain: boolean;
  x: number;
  y: number;
  vx: number;
  phase: number;
  actionTimer: number;
  intervalSec: number;
  starsPerAction: number;
  jumpOffset: number;
  happyTimer: number;
}

type AssetKey =
  | 'bg'
  | 'bgEarth'
  | 'bgSolar'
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
  | 'bubble'
  | 'sun'
  | 'saturn'
  | 'crown';

export const CanvasStage: React.FC<CanvasStageProps> = ({
  treeLevel,
  magicLevel,
  buddies,
  captains,
  isNight,
  rainbowActive,
  magnetActive,
  celebrateTrigger,
  onCollectStar,
  onTreeTap,
  onComboChange,
  onShootStarCaught,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const assetsRef = useRef<Partial<Record<AssetKey, HTMLImageElement>>>({});
  const pointerRef = useRef<{ x: number; y: number; active: boolean; isDown: boolean }>({
    x: -999,
    y: -999,
    active: false,
    isDown: false,
  });

  const simRef = useRef({
    stars: [] as StarDrop[],
    treeFruits: [] as TreeFruit[],
    bubbles: [] as Bubble[],
    particles: [] as Particle[],
    liveBuddies: [] as LiveBuddy[],
    shootingStar: { x: 0, y: 0, vx: 0, vy: 0, active: false } as ShootingStar,
    stormCloud: { x: 0, y: 0, vx: 0, hp: 3, hitFlash: 0, active: false } as StormCloud,
    treeScaleX: 1,
    treeScaleY: 1,
    treeShake: 0,
    holdingTree: false,
    chargeTime: 0,
    chargeTickTimer: 0,
    swipeTreeCooldown: 0,
    basketCount: 0,
    basketValue: 0,
    basketPop: 0,
    combo: 0,
    comboTimer: 0,
    bubbleTimer: 6,
    stormTimer: 16,
    shootTimer: 7,
    rainTimer: 0,
    hasTappedOnce: false,
    time: 0,
    trailTimer: 0,
    visualLevel: treeLevel,
  });

  const propsRef = useRef({
    treeLevel,
    magicLevel,
    buddies,
    captains,
    isNight,
    rainbowActive,
    magnetActive,
    onCollectStar,
    onTreeTap,
    onComboChange,
    onShootStarCaught,
  });
  propsRef.current = {
    treeLevel,
    magicLevel,
    buddies,
    captains,
    isNight,
    rainbowActive,
    magnetActive,
    onCollectStar,
    onTreeTap,
    onComboChange,
    onShootStarCaught,
  };

  useEffect(() => {
    const manifest: Record<AssetKey, string> = {
      bg: './assets/bg-day.png',
      bgEarth: './assets/bg-earth.png',
      bgSolar: './assets/bg-solar.png',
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
      bubble: './assets/prop-gift-bubble.png',
      sun: './assets/planet-sun.png',
      saturn: './assets/planet-saturn.png',
      crown: './assets/icon-crown.png',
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
    const sim = simRef.current;
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 600;
    const h = canvas ? canvas.clientHeight : 450;
    const groundY = Math.min(h * 0.72, h - 132);

    const desired: LiveBuddy[] = [];
    for (const def of BUDDIES) {
      const capCount = Math.min(captains[def.id] || 0, 3);
      const normCount = Math.min(buddies[def.id] || 0, 4);
      const existingCaps = sim.liveBuddies.filter((b) => b.id === def.id && b.isCaptain);
      const existingNorms = sim.liveBuddies.filter((b) => b.id === def.id && !b.isCaptain);

      const pushBuddy = (existing: LiveBuddy | undefined, isCap: boolean) => {
        if (existing) {
          desired.push(existing);
          return;
        }
        const startY =
          def.id === 'bee'
            ? h * 0.34 + Math.random() * h * 0.18
            : def.id === 'owl'
              ? h * 0.28 + Math.random() * 20
              : groundY + Math.random() * 8;
        desired.push({
          id: def.id,
          isCaptain: isCap,
          x: w * 0.18 + Math.random() * w * 0.64,
          y: startY,
          vx: (Math.random() > 0.5 ? 1 : -1) * (def.id === 'fox' ? 88 : 56),
          phase: Math.random() * Math.PI * 2,
          actionTimer: Math.random() * def.intervalSec,
          intervalSec: def.intervalSec,
          starsPerAction: def.starsPerAction,
          jumpOffset: 0,
          happyTimer: 0,
        });
      };

      for (let i = 0; i < capCount; i++) pushBuddy(existingCaps[i], true);
      for (let i = 0; i < normCount; i++) pushBuddy(existingNorms[i], false);
    }
    sim.liveBuddies = desired;
  }, [buddies, captains]);

  useEffect(() => {
    if (celebrateTrigger <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const colors = ['#FFD43B', '#FF6B6B', '#51CF66', '#339AF0', '#CC5DE8'];
    for (let i = 0; i < 42; i++) {
      const angle = (Math.PI * 2 * i) / 42;
      const speed = 100 + Math.random() * 200;
      simRef.current.particles.push({
        x: w * 0.5,
        y: h * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0,
        maxLife: 1.15,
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

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const getTierValue = (tier: 0 | 1 | 2) => {
      const base = tier === 2 ? 25 : tier === 1 ? 5 : 1;
      const magicMult = 1 + propsRef.current.magicLevel * 0.5;
      const owlCount = (propsRef.current.buddies.owl || 0) + (propsRef.current.captains.owl || 0) * 3;
      const nightBoost = propsRef.current.isNight && owlCount > 0 ? 2 : 1;
      return Math.max(1, Math.round(base * magicMult * nightBoost));
    };

    const spawnStar = (
      x: number,
      y: number,
      tier: 0 | 1 | 2,
      vx?: number,
      vy?: number
    ) => {
      const radius = tier === 2 ? 21 : tier === 1 ? 17 : 13;
      simRef.current.stars.push({
        x,
        y,
        vx: vx ?? (Math.random() - 0.5) * 210,
        vy: vy ?? -(165 + Math.random() * 140),
        tier,
        radius,
        age: 0,
        magnetized: false,
        toBasket: false,
        activeCatch: false,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 6,
      });
    };

    const spawnFireworkAt = (fx: number, fy: number, count = 24) => {
      const colors = ['#FFD43B', '#FF6B6B', '#51CF66', '#339AF0', '#CC5DE8'];
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        const spd = 80 + Math.random() * 140;
        simRef.current.particles.push({
          x: fx,
          y: fy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 40,
          life: 0,
          maxLife: 0.9,
          color: colors[i % colors.length],
          size: 5 + Math.random() * 3,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sim = simRef.current;
      const props = propsRef.current;
      const assets = assetsRef.current;
      sim.time += dt;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const groundY = Math.min(h * 0.72, h - 132);
      const baseX = w * 0.5;
      const basketX = baseX - 92;
      const basketY = groundY + 4;

      if (sim.combo > 0) {
        sim.comboTimer -= dt;
        if (sim.comboTimer <= 0) {
          sim.combo = 0;
          props.onComboChange(0);
        }
      }

      // Hold-to-charge tree animation & sound
      if (sim.holdingTree) {
        sim.chargeTime = Math.min(1.0, sim.chargeTime + dt * 1.05);
        sim.treeScaleX = 1 + sim.chargeTime * 0.16;
        sim.treeScaleY = 1 - sim.chargeTime * 0.16;
        sim.treeShake = sim.chargeTime * 2.5;
        sim.chargeTickTimer -= dt;
        if (sim.chargeTickTimer <= 0) {
          sim.chargeTickTimer = 0.16;
          sound.playChargeTick(sim.chargeTime);
        }
      } else {
        sim.treeScaleX += (1 - sim.treeScaleX) * Math.min(1, dt * 14);
        sim.treeScaleY += (1 - sim.treeScaleY) * Math.min(1, dt * 14);
        sim.treeShake *= Math.max(0, 1 - dt * 12);
      }

      sim.basketPop *= Math.max(0, 1 - dt * 10);
      if (sim.swipeTreeCooldown > 0) sim.swipeTreeCooldown -= dt;

      sim.bubbleTimer -= dt;
      if (sim.bubbleTimer <= 0) {
        sim.bubbleTimer = 10 + Math.random() * 6;
        sim.bubbles.push({
          x: w * 0.15 + Math.random() * w * 0.7,
          y: h * 0.72,
          vy: -(32 + Math.random() * 18),
          vx: (Math.random() - 0.5) * 18,
          radius: 28,
          wobble: Math.random() * Math.PI * 2,
        });
      }

      // Mischievous Storm Cloud event (only in atmospheric eras)
      sim.visualLevel += (props.treeLevel - sim.visualLevel) * Math.min(1, dt * 3.2);
      const lvl = sim.visualLevel;
      const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
      const spaceMix = clamp01((lvl - 25) / 25);

      if (!sim.stormCloud.active && spaceMix < 0.75) {
        sim.stormTimer -= dt;
        if (sim.stormTimer <= 0) {
          sim.stormTimer = 22 + Math.random() * 12;
          const fromLeft = Math.random() > 0.5;
          sim.stormCloud = {
            x: fromLeft ? -50 : w + 50,
            y: groundY - 190 - Math.random() * 50,
            vx: fromLeft ? 34 : -34,
            hp: 3,
            hitFlash: 0,
            active: true,
          };
        }
      }
      if (sim.stormCloud.active) {
        sim.stormCloud.x += sim.stormCloud.vx * dt;
        sim.stormCloud.hitFlash = Math.max(0, sim.stormCloud.hitFlash - dt * 5);
        if (
          (sim.stormCloud.vx > 0 && sim.stormCloud.x > w + 70) ||
          (sim.stormCloud.vx < 0 && sim.stormCloud.x < -70)
        ) {
          sim.stormCloud.active = false;
        }
      }

      if (props.isNight && !sim.shootingStar.active) {
        sim.shootTimer -= dt;
        if (sim.shootTimer <= 0) {
          sim.shootTimer = 9 + Math.random() * 6;
          sim.shootingStar = {
            x: -30,
            y: 45 + Math.random() * 90,
            vx: 240,
            vy: 42,
            active: true,
          };
        }
      }
      if (sim.shootingStar.active) {
        sim.shootingStar.x += sim.shootingStar.vx * dt;
        sim.shootingStar.y += sim.shootingStar.vy * dt;
        if (sim.shootingStar.x > w + 50) {
          sim.shootingStar.active = false;
        }
      }

      if (props.rainbowActive) {
        sim.rainTimer -= dt;
        if (sim.rainTimer <= 0) {
          sim.rainTimer = 0.2;
          const tier: 0 | 1 | 2 = props.magicLevel >= 3 ? 1 : 0;
          spawnStar(
            w * 0.1 + Math.random() * w * 0.8,
            -10,
            tier,
            (Math.random() - 0.5) * 60,
            70
          );
        }
      }

      // Live Buddy Synergy AI
      for (const b of sim.liveBuddies) {
        b.phase += dt * 3;
        b.jumpOffset *= Math.max(0, 1 - dt * 8);
        if (b.happyTimer > 0) b.happyTimer -= dt;

        const happyMult = b.happyTimer > 0 ? 2 : 1;
        const capMult = b.isCaptain ? 2.5 : 1;
        const speedMult = happyMult * (b.isCaptain ? 1.3 : 1);

        if (b.id === 'bee') {
          b.x += b.vx * speedMult * dt;
          b.y += Math.sin(b.phase) * 30 * dt;
          if (b.x < 40 || b.x > w - 40) b.vx *= -1;
        } else if (b.id === 'bunny') {
          let targetStar: StarDrop | null = null;
          let minD = 9999;
          for (const s of sim.stars) {
            if (!s.magnetized && s.y > groundY - 30) {
              const d = Math.abs(s.x - b.x);
              if (d < minD) {
                minD = d;
                targetStar = s;
              }
            }
          }
          if (targetStar) {
            const dir = targetStar.x > b.x ? 1 : -1;
            b.vx = dir * 112;
            b.x += b.vx * speedMult * dt;
            if (Math.abs(targetStar.x - b.x) < 28) {
              targetStar.magnetized = true;
              targetStar.toBasket = spaceMix < 0.85;
              b.jumpOffset = -14;
            }
          } else {
            b.x += b.vx * speedMult * dt;
            if (b.x < 45 || b.x > w - 45) b.vx *= -1;
          }
          b.y = groundY + 6 - Math.abs(Math.sin(b.phase * 1.4)) * 16;
        } else if (b.id === 'fox') {
          b.x += b.vx * speedMult * dt;
          if (b.x < 45 || b.x > w - 45) b.vx *= -1;
          b.y = groundY + 6 - Math.abs(Math.sin(b.phase * 1.2)) * 8;
        } else if (b.id === 'owl') {
          if (props.isNight) {
            b.x = w * 0.5 + Math.sin(b.phase * 0.45) * 68;
          }
        }

        const owlCanAct = b.id !== 'owl' || props.isNight;
        if (owlCanAct) {
          b.actionTimer += dt * happyMult;
          if (b.actionTimer >= b.intervalSec) {
            b.actionTimer = 0;
            const spawnTier: 0 | 1 | 2 =
              b.isCaptain || props.magicLevel >= 2 ? 1 : 0;

            if (b.id === 'bee' && sim.treeFruits.length < 6) {
              // Bee grows a glowing blue star-fruit directly on the tree canopy!
              sim.treeFruits.push({
                rx: (Math.random() - 0.5) * 110,
                ry: -105 - Math.random() * 85,
                scale: 0.2,
                tier: b.isCaptain ? 2 : 1,
              });
            } else if (b.id === 'fox') {
              // Fox bonks the tree: drops stars AND shakes down all hanging bee fruits!
              sim.treeScaleX = 1.09;
              sim.treeScaleY = 0.92;
              sim.treeShake = 3.5;
              spawnStar(baseX, groundY - 120, spawnTier);
              if (b.isCaptain) spawnStar(baseX, groundY - 120, spawnTier);
              for (const fruit of sim.treeFruits) {
                spawnStar(
                  baseX + fruit.rx,
                  groundY + fruit.ry,
                  fruit.tier,
                  (Math.random() - 0.5) * 180,
                  -90
                );
              }
              sim.treeFruits = [];
            } else {
              const count = Math.max(1, Math.round(capMult * 0.6));
              for (let k = 0; k < count; k++) {
                spawnStar(b.x, b.y - 12, spawnTier, (Math.random() - 0.5) * 90, -140);
              }
            }
            b.jumpOffset = -12;
          }
        }
      }

      // Grow tree fruits smoothly
      for (const fruit of sim.treeFruits) {
        fruit.scale = Math.min(1, fruit.scale + dt * 2.5);
      }

      // Physical 3-in-1 Star Chain Merge
      for (let tier = 0 as 0 | 1; tier <= 1; tier = (tier + 1) as 0 | 1) {
        const candidates = sim.stars.filter(
          (s) => s.tier === tier && !s.magnetized && s.age > 0.25
        );
        if (candidates.length >= 3) {
          const anchor = candidates[0];
          const nearby = candidates.filter(
            (s) => Math.hypot(s.x - anchor.x, s.y - anchor.y) < 58
          );
          if (nearby.length >= 3) {
            const toRemove = new Set(nearby.slice(0, 3));
            sim.stars = sim.stars.filter((s) => !toRemove.has(s));
            const nextTier = (tier + 1) as 1 | 2;
            spawnStar(anchor.x, anchor.y - 12, nextTier, 0, -150);
            sound.playMerge(nextTier);
            sim.particles.push({
              x: anchor.x,
              y: anchor.y,
              vx: 0,
              vy: 0,
              life: 0,
              maxLife: 0.45,
              color: nextTier === 2 ? '#CC5DE8' : '#339AF0',
              size: 46,
              ring: true,
            });
            break;
          }
        }
      }

      for (let i = sim.bubbles.length - 1; i >= 0; i--) {
        const bub = sim.bubbles[i];
        bub.wobble += dt * 3;
        bub.x += (bub.vx + Math.sin(bub.wobble) * 14) * dt;
        bub.y += bub.vy * dt;
        if (bub.y < -40) sim.bubbles.splice(i, 1);
      }

      // Swipe Halo active interactions when dragging
      const ptr = pointerRef.current;
      if (ptr.isDown && !sim.holdingTree) {
        // 1. Swipe over tree canopy shakes loose stars continuously!
        if (
          sim.swipeTreeCooldown <= 0 &&
          Math.abs(ptr.x - baseX) <= 125 &&
          ptr.y >= groundY - 260 &&
          ptr.y <= groundY - 40
        ) {
          sim.swipeTreeCooldown = 0.26;
          sim.treeScaleX = 1.07;
          sim.treeScaleY = 0.94;
          sim.treeShake = 2.5;
          sound.playTreeTap();
          props.onTreeTap(6);
          const tier: 0 | 1 | 2 = props.magicLevel >= 3 ? 2 : props.magicLevel >= 1 ? 1 : 0;
          spawnStar(ptr.x, ptr.y, tier);
        }

        // 2. Swipe over hanging bee fruits harvests them!
        for (let f = sim.treeFruits.length - 1; f >= 0; f--) {
          const fruit = sim.treeFruits[f];
          const fx = baseX + fruit.rx;
          const fy = groundY + fruit.ry;
          if (Math.hypot(ptr.x - fx, ptr.y - fy) < 42) {
            sim.treeFruits.splice(f, 1);
            sound.playBubblePop();
            spawnStar(fx, fy, fruit.tier, (Math.random() - 0.5) * 120, -140);
          }
        }

        // 3. Swipe over storm cloud swats it away!
        if (
          sim.stormCloud.active &&
          sim.stormCloud.hitFlash <= 0 &&
          Math.hypot(ptr.x - sim.stormCloud.x, ptr.y - sim.stormCloud.y) < 55
        ) {
          sim.stormCloud.hp -= 1;
          sim.stormCloud.hitFlash = 1;
          sound.playBubblePop();
          if (sim.stormCloud.hp <= 0) {
            sim.stormCloud.active = false;
            sound.playLevelUp();
            spawnFireworkAt(sim.stormCloud.x, sim.stormCloud.y, 18);
            spawnStar(sim.stormCloud.x, sim.stormCloud.y, 2, 0, -120);
          }
        }
      }

      // Update stars & Basket / Jar collection
      const jarX = w * 0.5;
      const jarY = 10;
      const magnetRadius = ptr.isDown ? 72 : 54;

      for (let i = sim.stars.length - 1; i >= 0; i--) {
        const s = sim.stars[i];
        s.age += dt;
        s.rotation += s.vr * dt;

        if (props.magnetActive && !s.magnetized) {
          s.magnetized = true;
          s.activeCatch = true;
          s.toBasket = false;
        }

        const distPtr = Math.hypot(ptr.x - s.x, ptr.y - s.y);
        if (!s.magnetized && distPtr < magnetRadius && s.age > 0.12) {
          s.magnetized = true;
          s.activeCatch = s.age < 2.2;
          s.toBasket = false;
        }

        if (!s.magnetized && s.age > 5.5) {
          s.magnetized = true;
          s.activeCatch = false;
          s.toBasket = spaceMix < 0.85;
        }

        if (s.magnetized) {
          const targetX = s.toBasket ? basketX : jarX;
          const targetY = s.toBasket ? basketY : jarY;
          const dx = targetX - s.x;
          const dy = targetY - s.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 28) {
            let val = getTierValue(s.tier);
            if (s.toBasket) {
              // Deliver into Wooden Basket (at 10/10, launches ×2 firework burst!)
              sim.basketCount += 1;
              sim.basketValue += val;
              sim.basketPop = 1;
              sound.playStarCollect(sim.basketCount);
              if (sim.basketCount >= 10) {
                const bonusTotal = sim.basketValue * 2;
                sim.basketCount = 0;
                sim.basketValue = 0;
                sound.playBasketLaunch();
                spawnFireworkAt(basketX, basketY - 30, 28);
                props.onCollectStar(bonusTotal);
                sim.particles.push({
                  x: basketX,
                  y: basketY - 36,
                  vx: 0,
                  vy: -55,
                  life: 0,
                  maxLife: 1.05,
                  color: '#D9480F',
                  size: 22,
                  text: `+${bonusTotal} ×2`,
                });
              }
            } else {
              if (s.activeCatch) {
                val *= 2;
                sim.combo += 1;
                sim.comboTimer = 1.6;
                props.onComboChange(sim.combo);
                if (sim.combo % 5 === 0) val *= 2;
              }
              sound.playStarCollect(sim.combo);
              props.onCollectStar(val);
              sim.particles.push({
                x: s.x,
                y: s.y + 18,
                vx: 0,
                vy: -45,
                life: 0,
                maxLife: 0.7,
                color: s.activeCatch ? '#E67700' : '#495057',
                size: 16,
                text: `+${val}`,
              });
            }
            sim.stars.splice(i, 1);
            continue;
          }
          const pullSpeed = 720;
          s.x += (dx / dist) * pullSpeed * dt;
          s.y += (dy / dist) * pullSpeed * dt;
        } else {
          s.vy += 480 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;

          if (s.x < 24) {
            s.x = 24;
            s.vx = Math.abs(s.vx);
          } else if (s.x > w - 24) {
            s.x = w - 24;
            s.vx = -Math.abs(s.vx);
          }

          if (s.y > groundY + 6) {
            s.y = groundY + 6;
            s.vy = -Math.abs(s.vy) * 0.5;
            s.vx *= 0.78;
          }
        }
      }

      if (ptr.active) {
        sim.trailTimer -= dt;
        if (sim.trailTimer <= 0) {
          sim.trailTimer = 0.032;
          const trailColors = ['#FFD43B', '#FF8787', '#74C0FC', '#B197FC'];
          sim.particles.push({
            x: ptr.x,
            y: ptr.y,
            vx: (Math.random() - 0.5) * 20,
            vy: (Math.random() - 0.5) * 20,
            life: 0,
            maxLife: 0.4,
            color: trailColors[Math.floor(Math.random() * trailColors.length)],
            size: ptr.isDown ? 6.5 : 4.5,
          });
        }
      }

      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          sim.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.text && !p.ring && p.maxLife > 0.5) {
          p.vy += 200 * dt;
        }
      }

      // --- RENDER CONTINUOUS ZOOM-OUT WORLD ---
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
        ctx.fillStyle = 'rgba(255, 224, 240, 0.22)';
        ctx.fillRect(0, 0, w, h);
        const rainbowColors = ['#FF6B6B', '#FFA94D', '#FFE066', '#69DB7C', '#4DABF7', '#B197FC'];
        rainbowColors.forEach((c, idx) => {
          ctx.beginPath();
          ctx.arc(w * 0.5, groundY, Math.min(w, h) * 0.45 - idx * 9, Math.PI, 0);
          ctx.strokeStyle = c;
          ctx.globalAlpha = 0.48;
          ctx.lineWidth = 9;
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }

      if (spaceMix < 0.9) {
        ctx.save();
        ctx.globalAlpha = 1 - spaceMix;
        if (!props.isNight && assets.sun) {
          const sunS = 68;
          ctx.drawImage(assets.sun, w - 58 - sunS / 2, 56 - sunS / 2, sunS, sunS);
        } else {
          drawSunOrMoon(ctx, w - 58, 56, props.isNight, sim.time);
        }
        ctx.restore();
      }

      if (sim.shootingStar.active && assets.star1) {
        const sz = 42;
        ctx.save();
        ctx.translate(sim.shootingStar.x, sim.shootingStar.y);
        ctx.rotate(sim.time * 6);
        ctx.drawImage(assets.star1, -sz / 2, -sz / 2, sz, sz);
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

      const earthRadius = Math.max(20, 3200 * Math.pow(0.925, lvl - 1));
      const earthTopY = groundY - 4;
      drawContinuousEarth(ctx, baseX, earthTopY, earthRadius, spaceMix, sim.time);

      const treeGrowth =
        lvl <= 30
          ? 0.50 + (lvl - 1) * 0.017
          : 1.0 + Math.log2(1 + (lvl - 30)) * 0.06;
      const cosmicTreeAlpha = clamp01((lvl - 42) / 12);

      const drawTreeImg = (img: HTMLImageElement, alpha: number, isCosmic: boolean) => {
        if (alpha <= 0.01) return;
        const treeH = Math.min(h * 0.54, 300) * treeGrowth;
        const treeW = treeH * (img.width / img.height);
        const rootSink = isCosmic ? Math.min(earthRadius * 0.7, treeH * 0.17) : 12;
        ctx.save();
        ctx.globalAlpha = alpha;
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

      // Draw Hold-to-Charge Golden Ring around Tree
      if (sim.holdingTree && sim.chargeTime > 0.1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 212, 59, 0.9)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(
          baseX,
          groundY - 95,
          54,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * sim.chargeTime
        );
        ctx.stroke();
        ctx.restore();
      }

      // Hanging Bee Star-Fruits on Tree Canopy
      for (const fruit of sim.treeFruits) {
        const starImg = fruit.tier === 2 ? assets.star2 : assets.star1;
        if (starImg) {
          const sz = 28 * fruit.scale;
          const fx = baseX + fruit.rx;
          const fy = groundY + fruit.ry + Math.sin(sim.time * 4 + fruit.rx) * 3;
          ctx.save();
          ctx.drawImage(starImg, fx - sz / 2, fy - sz / 2, sz, sz);
          ctx.restore();
        }
      }

      // Wooden Basket with 0..10 Fill Ring & Bounce
      if (spaceMix < 0.85) {
        ctx.save();
        ctx.globalAlpha = 1 - spaceMix;
        const bScale = 1 + sim.basketPop * 0.22;
        if (assets.basket) {
          const bw = 54 * bScale;
          const bh = bw * (assets.basket.height / assets.basket.width);
          ctx.drawImage(assets.basket, basketX - bw / 2, basketY + 6 - bh / 2, bw, bh);
        } else {
          drawBasket(ctx, basketX, basketY + 6);
        }
        // Progress arc around basket (0/10 -> 10/10)
        if (sim.basketCount > 0) {
          ctx.strokeStyle = '#FAB005';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(
            basketX,
            basketY + 6,
            32,
            -Math.PI / 2,
            -Math.PI / 2 + (Math.PI * 2 * sim.basketCount) / 10
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      if (!sim.hasTappedOnce) {
        const pulse = 1 + Math.sin(sim.time * 5) * 0.22;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(baseX, groundY - 85, 30 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 224, 102, 0.55)';
        ctx.beginPath();
        ctx.arc(baseX, groundY - 85, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Live Hand-Painted Animal Sprites
      for (const b of sim.liveBuddies) {
        const img = assets[b.id];
        const bx = b.x;
        const by = b.y + b.jumpOffset;
        const size = b.isCaptain ? 76 : 56;

        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.beginPath();
        ctx.ellipse(bx, by + size * 0.42, size * 0.34, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (img) {
          const aspect = img.width / img.height;
          const drawH = size;
          const drawW = drawH * aspect;
          ctx.save();
          ctx.translate(bx, by);
          if (b.vx < 0 && b.id !== 'owl') ctx.scale(-1, 1);
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();
        }

        if (b.isCaptain && assets.crown) {
          const cw = 26;
          const ch = cw * (assets.crown.height / assets.crown.width);
          ctx.drawImage(assets.crown, bx - cw / 2, by - size * 0.56 - ch / 2, cw, ch);
        }

        if (b.happyTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 107, 107, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(bx, by, size * 0.56, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Mischievous Storm Cloud (soft gradient gouache style)
      if (sim.stormCloud.active) {
        const sc = sim.stormCloud;
        ctx.save();
        ctx.translate(sc.x, sc.y);
        const cg = ctx.createLinearGradient(0, -28, 0, 22);
        cg.addColorStop(0, sc.hitFlash > 0 ? '#FFC9C9' : '#748CAB');
        cg.addColorStop(1, sc.hitFlash > 0 ? '#FFA8A8' : '#3E5C76');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#1D2D44';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-20, 6, 18, 0, Math.PI * 2);
        ctx.arc(0, -4, 24, 0, Math.PI * 2);
        ctx.arc(22, 6, 17, 0, Math.PI * 2);
        ctx.roundRect(-24, 2, 48, 18, 9);
        ctx.fill();
        ctx.stroke();
        // Cute grumpy eyes
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.arc(-7, 2, 3, 0, Math.PI * 2);
        ctx.arc(7, 2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Gift Bubbles
      for (const bub of sim.bubbles) {
        if (assets.bubble) {
          const d = bub.radius * 2.15;
          ctx.drawImage(assets.bubble, bub.x - d / 2, bub.y - d / 2, d, d);
        } else {
          drawGiftBubble(ctx, bub.x, bub.y, bub.radius, sim.time);
        }
      }

      // Glowing Hand-Painted Stars
      for (const s of sim.stars) {
        const starImg = s.tier === 2 ? assets.star2 : s.tier === 1 ? assets.star1 : assets.star0;
        const isActive = s.age < 2.2 || s.magnetized;
        if (starImg) {
          ctx.save();
          ctx.translate(s.x, s.y);
          if (isActive) {
            const pulse = 1 + Math.sin(sim.time * 8) * 0.14;
            const grad = ctx.createRadialGradient(0, 0, s.radius * 0.4, 0, 0, s.radius * 1.75 * pulse);
            grad.addColorStop(
              0,
              s.tier === 2
                ? 'rgba(240,101,149,0.5)'
                : s.tier === 1
                  ? 'rgba(77,171,247,0.5)'
                  : 'rgba(255,212,59,0.55)'
            );
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, s.radius * 1.75 * pulse, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.globalAlpha = 0.8;
          }
          ctx.rotate(s.rotation);
          const sz = s.radius * 2.25;
          ctx.drawImage(starImg, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        }
      }

      // Swipe Collecting Halo when dragging
      if (ptr.isDown && !sim.holdingTree) {
        ctx.save();
        const halo = ctx.createRadialGradient(ptr.x, ptr.y, 12, ptr.x, ptr.y, 68);
        halo.addColorStop(0, 'rgba(116, 192, 252, 0.28)');
        halo.addColorStop(1, 'rgba(116, 192, 252, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles & Rings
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

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.active = true;
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    pointerRef.current.isDown = false;
    pointerRef.current.x = -999;
    pointerRef.current.y = -999;
    simRef.current.holdingTree = false;
    simRef.current.chargeTime = 0;
  };

  const handlePointerUp = () => {
    pointerRef.current.isDown = false;
    const sim = simRef.current;
    const props = propsRef.current;
    const canvas = canvasRef.current;
    if (!sim.holdingTree || !canvas) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const groundY = Math.min(h * 0.72, h - 132);
    const treeCenterX = w * 0.5;
    const charge = sim.chargeTime;

    sim.holdingTree = false;
    sim.chargeTime = 0;

    if (charge >= 0.45) {
      // Fountain Burst!
      sound.playFountainBurst();
      sim.treeScaleX = 0.86;
      sim.treeScaleY = 1.22;
      props.onTreeTap(25);
      const count = Math.round(4 + charge * 7);
      const baseTier: 0 | 1 | 2 = props.magicLevel >= 3 ? 2 : props.magicLevel >= 1 ? 1 : 0;
      for (let i = 0; i < count; i++) {
        const tier: 0 | 1 | 2 = i === 0 && baseTier < 2 ? ((baseTier + 1) as 1 | 2) : baseTier;
        sim.stars.push({
          x: treeCenterX + (Math.random() - 0.5) * 45,
          y: groundY - 135,
          vx: (Math.random() - 0.5) * 300,
          vy: -(210 + Math.random() * 160),
          tier,
          radius: tier === 2 ? 21 : tier === 1 ? 17 : 13,
          age: 0,
          magnetized: false,
          toBasket: false,
          activeCatch: false,
          rotation: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 8,
        });
      }
    } else {
      // Crisp normal tap
      sound.playTreeTap();
      sim.treeScaleX = 1.13;
      sim.treeScaleY = 0.88;
      sim.treeShake = 4.5;
      props.onTreeTap(10);

      for (let l = 0; l < 2; l++) {
        sim.particles.push({
          x: treeCenterX + (Math.random() - 0.5) * 90,
          y: groundY - 120,
          vx: (Math.random() - 0.5) * 70,
          vy: 30 + Math.random() * 40,
          life: 0,
          maxLife: 0.9,
          color: '#51CF66',
          size: 6,
        });
      }

      const dropCount = Math.min(6, 1 + Math.floor(props.treeLevel / 10));
      const tier: 0 | 1 | 2 = props.magicLevel >= 3 ? 2 : props.magicLevel >= 1 ? 1 : 0;
      for (let i = 0; i < dropCount; i++) {
        sim.stars.push({
          x: treeCenterX + (Math.random() - 0.5) * 55,
          y: groundY - 130,
          vx: (Math.random() - 0.5) * 230,
          vy: -(165 + Math.random() * 135),
          tier,
          radius: tier === 2 ? 21 : tier === 1 ? 17 : 13,
          age: 0,
          magnetized: false,
          toBasket: false,
          activeCatch: false,
          rotation: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 7,
        });
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointerRef.current = { x, y, active: true, isDown: true };

    const sim = simRef.current;
    const props = propsRef.current;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const groundY = Math.min(h * 0.72, h - 132);
    sim.hasTappedOnce = true;

    // 1. Storm Cloud tap
    if (
      sim.stormCloud.active &&
      Math.hypot(x - sim.stormCloud.x, y - sim.stormCloud.y) <= 46
    ) {
      sim.stormCloud.hp -= 1;
      sim.stormCloud.hitFlash = 1;
      sound.playBubblePop();
      if (sim.stormCloud.hp <= 0) {
        sim.stormCloud.active = false;
        sound.playLevelUp();
        sim.stars.push({
          x: sim.stormCloud.x,
          y: sim.stormCloud.y,
          vx: 0,
          vy: -120,
          tier: 2,
          radius: 21,
          age: 0,
          magnetized: false,
          toBasket: false,
          activeCatch: false,
          rotation: 0,
          vr: 6,
        });
      }
      return;
    }

    // 2. Night Shooting Star
    if (
      sim.shootingStar.active &&
      Math.hypot(x - sim.shootingStar.x, y - sim.shootingStar.y) <= 40
    ) {
      sim.shootingStar.active = false;
      sound.playLevelUp();
      props.onShootStarCaught();
      for (let k = 0; k < 6; k++) {
        sim.stars.push({
          x: sim.shootingStar.x,
          y: sim.shootingStar.y,
          vx: (Math.random() - 0.5) * 260,
          vy: -(80 + Math.random() * 140),
          tier: 1,
          radius: 17,
          age: 0,
          magnetized: false,
          toBasket: false,
          activeCatch: false,
          rotation: 0,
          vr: 6,
        });
      }
      return;
    }

    // 3. Prize Bubble
    for (let i = sim.bubbles.length - 1; i >= 0; i--) {
      const bub = sim.bubbles[i];
      if (Math.hypot(x - bub.x, y - bub.y) <= bub.radius + 16) {
        sim.bubbles.splice(i, 1);
        sound.playBubblePop();
        const tier: 0 | 1 | 2 = props.magicLevel >= 2 ? 1 : 0;
        for (let k = 0; k < 5; k++) {
          sim.stars.push({
            x: bub.x,
            y: bub.y,
            vx: (Math.random() - 0.5) * 240,
            vy: -(110 + Math.random() * 150),
            tier,
            radius: tier === 1 ? 17 : 13,
            age: 0,
            magnetized: false,
            toBasket: false,
            activeCatch: false,
            rotation: 0,
            vr: (Math.random() - 0.5) * 8,
          });
        }
        return;
      }
    }

    // 4. Sun / Moon
    if (Math.hypot(x - (w - 58), y - 56) <= 38) {
      sound.playBubblePop();
      sim.stars.push({
        x: w - 58,
        y: 80,
        vx: -80,
        vy: 40,
        tier: props.isNight ? 1 : 0,
        radius: props.isNight ? 17 : 13,
        age: 0,
        magnetized: false,
        toBasket: false,
        activeCatch: false,
        rotation: 0,
        vr: 5,
      });
      return;
    }

    // 5. Pet Live Buddy
    for (const b of sim.liveBuddies) {
      if (Math.hypot(x - b.x, y - (b.y + b.jumpOffset)) <= 38) {
        sound.playPetHeart();
        b.jumpOffset = -22;
        b.happyTimer = 5;
        sim.particles.push({
          x: b.x,
          y: b.y - 30,
          vx: 0,
          vy: -40,
          life: 0,
          maxLife: 0.85,
          color: '#FF6B6B',
          size: 18,
          text: '♥ ×2',
        });
        sim.stars.push({
          x: b.x,
          y: b.y - 12,
          vx: (Math.random() - 0.5) * 90,
          vy: -160,
          tier: b.isCaptain ? 1 : 0,
          radius: b.isCaptain ? 17 : 13,
          age: 0,
          magnetized: false,
          toBasket: false,
          activeCatch: false,
          rotation: 0,
          vr: 5,
        });
        return;
      }
    }

    // 6. Start Holding Tree (tap or charge-up!)
    const treeCenterX = w * 0.5;
    if (
      Math.abs(x - treeCenterX) <= 145 &&
      y >= groundY - 280 &&
      y <= groundY + 25
    ) {
      sim.holdingTree = true;
      sim.chargeTime = 0;
      sim.chargeTickTimer = 0.12;
    } else if (y > groundY) {
      sim.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.5,
        color: '#FF8787',
        size: 16,
        ring: true,
      });
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className="canvas-stage"
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
    />
  );
};
