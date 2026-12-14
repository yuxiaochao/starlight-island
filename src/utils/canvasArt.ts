import { type BuddyId } from '../data/gameData';

export function drawGlowingStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rot: number,
  tier: 0 | 1 | 2,
  isActiveWindow: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft outer aura when in golden active-catch window
  if (isActiveWindow) {
    const pulse = 1 + Math.sin(time * 8) * 0.14;
    const grad = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.8 * pulse);
    grad.addColorStop(
      0,
      tier === 2
        ? 'rgba(240, 101, 149, 0.5)'
        : tier === 1
          ? 'rgba(77, 171, 247, 0.5)'
          : 'rgba(255, 212, 59, 0.55)'
    );
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.8 * pulse, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.globalAlpha = 0.78;
  }

  ctx.rotate(rot);

  if (tier === 2) {
    // Faceted Rainbow Diamond
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#FF8787');
    grad.addColorStop(0.5, '#F783AC');
    grad.addColorStop(1, '#9775FA');
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.1);
    ctx.lineTo(r * 0.85, 0);
    ctx.lineTo(0, r * 1.1);
    ctx.lineTo(-r * 0.85, 0);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#862E9C';
    ctx.stroke();

    // Inner facet highlight
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.75);
    ctx.lineTo(r * 0.35, -r * 0.05);
    ctx.lineTo(0, r * 0.15);
    ctx.lineTo(-r * 0.35, -r * 0.05);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
  } else {
    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    if (tier === 1) {
      grad.addColorStop(0, '#E7F5FF');
      grad.addColorStop(0.45, '#74C0FC');
      grad.addColorStop(1, '#228BE6');
    } else {
      grad.addColorStop(0, '#FFF9DB');
      grad.addColorStop(0.45, '#FFE066');
      grad.addColorStop(1, '#F59F00');
    }

    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.48;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = tier === 1 ? '#1864AB' : '#D9480F';
    ctx.stroke();

    // Specular shine dot
    ctx.beginPath();
    ctx.arc(-r * 0.18, -r * 0.2, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fill();
  }

  ctx.restore();
}

export function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  isNight: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = isNight ? 'rgba(200, 218, 240, 0.38)' : 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(-22, 6, 18, 0, Math.PI * 2);
  ctx.arc(0, -4, 24, 0, Math.PI * 2);
  ctx.arc(24, 6, 17, 0, Math.PI * 2);
  ctx.roundRect(-24, 2, 48, 20, 10);
  ctx.fill();

  // Soft bottom tint
  ctx.fillStyle = isNight ? 'rgba(130, 155, 190, 0.2)' : 'rgba(210, 238, 255, 0.65)';
  ctx.beginPath();
  ctx.roundRect(-26, 13, 52, 9, 5);
  ctx.fill();

  ctx.restore();
}

export function drawSunOrMoon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isNight: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Outer glow halo
  const halo = ctx.createRadialGradient(0, 0, 18, 0, 0, 56);
  halo.addColorStop(0, isNight ? 'rgba(255, 243, 191, 0.45)' : 'rgba(255, 212, 59, 0.5)');
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();

  if (!isNight) {
    // Rotating sun rays
    ctx.save();
    ctx.rotate(time * 0.25);
    ctx.strokeStyle = '#FCC419';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 31, Math.sin(a) * 31);
      ctx.lineTo(Math.cos(a) * 38, Math.sin(a) * 38);
      ctx.stroke();
    }
    ctx.restore();

    const sunGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 26);
    sunGrad.addColorStop(0, '#FFF9DB');
    sunGrad.addColorStop(0.55, '#FFD43B');
    sunGrad.addColorStop(1, '#F59F00');
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = sunGrad;
    ctx.fill();

    // Cute face
    ctx.fillStyle = '#8F5C00';
    ctx.beginPath();
    ctx.arc(-8, -2, 2.6, 0, Math.PI * 2);
    ctx.arc(8, -2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 3, 5, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = '#8F5C00';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // Clean Glowing Crescent Moon (no dark overlapping circle)
    ctx.fillStyle = '#FFF3BF';
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0.35 * Math.PI, 1.65 * Math.PI, false);
    ctx.arc(10, -4, 19, 1.5 * Math.PI, 0.5 * Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawBasket(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Woven basket body
  ctx.fillStyle = '#D08C60';
  ctx.strokeStyle = '#8C5A32';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-18, -4);
  ctx.lineTo(18, -4);
  ctx.lineTo(13, 13);
  ctx.lineTo(-13, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim
  ctx.fillStyle = '#E6B89C';
  ctx.beginPath();
  ctx.roundRect(-20, -8, 40, 6, 3);
  ctx.fill();
  ctx.stroke();

  // Handle
  ctx.beginPath();
  ctx.arc(0, -8, 13, Math.PI, 0);
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.restore();
}

export function drawGiftBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Translucent bubble sphere
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
  grad.addColorStop(0.7, 'rgba(165, 216, 255, 0.35)');
  grad.addColorStop(1, 'rgba(116, 192, 252, 0.65)');
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.stroke();

  // Inner tiny gift box
  const tilt = Math.sin(time * 4) * 0.12;
  ctx.rotate(tilt);
  ctx.fillStyle = '#FF6B6B';
  ctx.strokeStyle = '#C92A2A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-10, -8, 20, 17, 4);
  ctx.fill();
  ctx.stroke();

  // Ribbon
  ctx.fillStyle = '#FFE066';
  ctx.fillRect(-2.5, -8, 5, 17);
  ctx.fillRect(-10, -2, 20, 4.5);

  // Bubble specular highlight
  ctx.rotate(-tilt);
  ctx.beginPath();
  ctx.arc(-r * 0.38, -r * 0.38, r * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();

  ctx.restore();
}

export function drawVectorBuddy(
  ctx: CanvasRenderingContext2D,
  id: BuddyId,
  x: number,
  y: number,
  facingLeft: boolean,
  isCaptain: boolean,
  isNight: boolean,
  happy: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Soft ground/ambient shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.beginPath();
  ctx.ellipse(0, 18, isCaptain ? 20 : 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const scale = isCaptain ? 1.32 : 1;
  ctx.scale(facingLeft && id !== 'owl' ? -scale : scale, scale);

  if (id === 'bee') {
    // Fluttering wings
    const wingY = -10 + Math.sin(time * 28) * 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.strokeStyle = '#74C0FC';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-4, wingY, 8, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(4, wingY, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fuzzy yellow body
    ctx.fillStyle = '#FFD43B';
    ctx.strokeStyle = '#E67700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stripes
    ctx.fillStyle = '#493628';
    ctx.fillRect(-5, -9, 4, 18);
    ctx.fillRect(2, -8, 3.5, 16);

    // Eye & blush
    ctx.fillStyle = '#2B2D42';
    ctx.beginPath();
    ctx.arc(8, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF8787';
    ctx.beginPath();
    ctx.arc(7, 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'bunny') {
    // Floppy ears
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#CED4DA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-5, -18, 4.5, 11, -0.15, 0, Math.PI * 2);
    ctx.ellipse(4, -18, 4.5, 11, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFC9DE';
    ctx.beginPath();
    ctx.ellipse(-5, -18, 2.2, 7, -0.15, 0, Math.PI * 2);
    ctx.ellipse(4, -18, 2.2, 7, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy tail
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-13, 6, 5, 0, Math.PI * 2);
    ctx.fill();

    // Plump body & head
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#CED4DA';
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face
    ctx.fillStyle = '#2B2D42';
    ctx.beginPath();
    ctx.arc(6, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF8787';
    ctx.beginPath();
    ctx.arc(10, 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'fox') {
    // Fluffy tail with white tip
    ctx.fillStyle = '#FF922B';
    ctx.beginPath();
    ctx.ellipse(-15, 4, 10, 6, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9DB';
    ctx.beginPath();
    ctx.arc(-22, 1, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#E8590C';
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-10, -20);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -8);
    ctx.lineTo(10, -20);
    ctx.lineTo(12, -8);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = '#FF922B';
    ctx.strokeStyle = '#D9480F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White cheek
    ctx.fillStyle = '#FFF9DB';
    ctx.beginPath();
    ctx.ellipse(5, 5, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye & nose
    ctx.fillStyle = '#2B2D42';
    ctx.beginPath();
    ctx.arc(6, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(13, 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'owl') {
    // Plump lavender owl
    ctx.fillStyle = '#9775FA';
    ctx.strokeStyle = '#6741D9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly
    ctx.fillStyle = '#F3D9FA';
    ctx.beginPath();
    ctx.ellipse(0, 5, 9, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (sleep during day, glowing gold at night)
    if (isNight) {
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(-5, -4, 4.5, 0, Math.PI * 2);
      ctx.arc(5, -4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B2D42';
      ctx.beginPath();
      ctx.arc(-5, -4, 2, 0, Math.PI * 2);
      ctx.arc(5, -4, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#3B2854';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-5, -3, 3.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5, -3, 3.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    // Beak
    ctx.fillStyle = '#FCC419';
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(3, 0);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Crown for evolved Captain
  if (isCaptain) {
    ctx.fillStyle = '#FFD43B';
    ctx.strokeStyle = '#E67700';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.lineTo(-10, -25);
    ctx.lineTo(-4, -20);
    ctx.lineTo(0, -27);
    ctx.lineTo(4, -20);
    ctx.lineTo(10, -25);
    ctx.lineTo(8, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Happy boost sparkle ring
  if (happy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 107, 107, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawContinuousEarth(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  radius: number,
  atmosphereAlpha: number,
  time: number
) {
  const cy = topY + radius;

  ctx.save();

  // Soft blue atmospheric halo visible as Earth curves into space
  if (atmosphereAlpha > 0.02 && radius < 900) {
    const halo = ctx.createRadialGradient(cx, cy, radius * 0.94, cx, cy, radius * 1.18);
    halo.addColorStop(0, `rgba(116, 192, 252, ${0.48 * atmosphereAlpha})`);
    halo.addColorStop(1, 'rgba(116, 192, 252, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clip to Earth sphere
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // Base ocean/meadow gradient: lush green when close, deep ocean blue as we zoom out
  const oceanBlend = Math.min(1, Math.max(0, (600 - radius) / 480));
  const topColor = oceanBlend < 0.5 ? '#74DF7E' : '#339AF0';
  const bodyColor = oceanBlend < 0.5 ? '#40C057' : '#1C7ED6';

  const earthGrad = ctx.createRadialGradient(
    cx - radius * 0.25,
    cy - radius * 0.35,
    radius * 0.1,
    cx,
    cy,
    radius
  );
  earthGrad.addColorStop(0, topColor);
  earthGrad.addColorStop(1, bodyColor);
  ctx.fillStyle = earthGrad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Green meadow cap / continents on the globe
  ctx.fillStyle = '#51CF66';
  ctx.beginPath();
  ctx.ellipse(cx, topY + radius * 0.14, radius * 0.72, radius * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  if (radius < 700) {
    ctx.fillStyle = '#69DB7C';
    ctx.beginPath();
    ctx.ellipse(cx - radius * 0.38, cy + radius * 0.1, radius * 0.26, radius * 0.18, 0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + radius * 0.35, cy - radius * 0.05, radius * 0.22, radius * 0.24, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Soft drifting cloud wisps on Earth
    const drift = Math.sin(time * 0.3) * radius * 0.06;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx - radius * 0.2 + drift, cy - radius * 0.28, radius * 0.25, radius * 0.07, 0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + radius * 0.24 - drift, cy + radius * 0.22, radius * 0.2, radius * 0.06, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rim shading for 3D spherical feel
  const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius);
  rimGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  rimGrad.addColorStop(1, 'rgba(10, 30, 70, 0.28)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  ctx.restore();
}

export function drawSolarSystemPlanets(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scaleFactor: number,
  alpha: number,
  time: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Warm Glowing Sun on the left
  const sunX = cx - 230 * scaleFactor;
  const sunY = cy - 110 * scaleFactor;
  const sunR = Math.max(12, 42 * scaleFactor);
  const sunHalo = ctx.createRadialGradient(sunX, sunY, sunR * 0.5, sunX, sunY, sunR * 2.2);
  sunHalo.addColorStop(0, 'rgba(255, 212, 59, 0.65)');
  sunHalo.addColorStop(1, 'rgba(255, 146, 43, 0)');
  ctx.fillStyle = sunHalo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.2, 0, Math.PI * 2);
  ctx.fill();

  const sunBody = ctx.createRadialGradient(sunX - sunR * 0.3, sunY - sunR * 0.3, 2, sunX, sunY, sunR);
  sunBody.addColorStop(0, '#FFF9DB');
  sunBody.addColorStop(0.6, '#FFD43B');
  sunBody.addColorStop(1, '#F76707');
  ctx.fillStyle = sunBody;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Ringed Saturn on the right
  const satX = cx + 220 * scaleFactor;
  const satY = cy - 95 * scaleFactor + Math.sin(time * 0.8) * 6;
  const satR = Math.max(10, 26 * scaleFactor);
  ctx.save();
  ctx.translate(satX, satY);
  ctx.fillStyle = '#FFE066';
  ctx.beginPath();
  ctx.arc(0, 0, satR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 192, 120, 0.85)';
  ctx.lineWidth = Math.max(2, 5 * scaleFactor);
  ctx.beginPath();
  ctx.ellipse(0, 0, satR * 1.85, satR * 0.52, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Mars & Ice Giant
  const marsX = cx + 150 * scaleFactor;
  const marsY = cy + 35 * scaleFactor;
  ctx.fillStyle = '#FF6B6B';
  ctx.beginPath();
  ctx.arc(marsX, marsY, Math.max(6, 14 * scaleFactor), 0, Math.PI * 2);
  ctx.fill();

  const nepX = cx - 170 * scaleFactor;
  const nepY = cy + 40 * scaleFactor;
  ctx.fillStyle = '#74C0FC';
  ctx.beginPath();
  ctx.arc(nepX, nepY, Math.max(7, 17 * scaleFactor), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
