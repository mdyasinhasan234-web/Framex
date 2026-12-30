// FrameX — Math-Driven Procedural Motion Generators

export function drawAurora(ctx, w, h, t, p) {
  const speed = p.speed ?? 1;
  const waves = p.waves ?? 4;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, p.colorC || "#0f172a");
  bg.addColorStop(1, "#05070d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Flowing radial blobs driven by sine/cosine Lissajous paths
  for (let i = 0; i < 3; i++) {
    const phase = t * speed * (0.45 + i * 0.17) + i * 2.1;
    const cx = w * (0.5 + 0.32 * Math.sin(phase));
    const cy = h * (0.5 + 0.28 * Math.cos(phase * 1.25));
    const rad = Math.max(w, h) * (0.42 + 0.08 * Math.sin(phase * 0.8));
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const col = i % 2 === 0 ? p.colorA || "#0ea5e9" : p.colorB || "#8b5cf6";
    g.addColorStop(0, hexToRgba(col, 0.42));
    g.addColorStop(1, hexToRgba(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Smooth harmonic ribbons
  ctx.save();
  ctx.lineWidth = 2;
  for (let k = 0; k < waves; k++) {
    ctx.beginPath();
    const baseY = h * (0.28 + k * 0.13);
    for (let x = 0; x <= w; x += 24) {
      const y =
        baseY +
        Math.sin(x * 0.005 + t * speed * 1.1 + k * 0.9) * 34 +
        Math.cos(x * 0.009 - t * speed * 0.7 + k) * 16;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = hexToRgba(k % 2 === 0 ? p.colorA || "#0ea5e9" : p.colorB || "#8b5cf6", 0.22);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHarmonicOrbit(ctx, w, h, t, p) {
  const cx = w / 2;
  const cy = h / 2;
  const rings = Math.max(1, p.rings ?? 5);
  const nodes = Math.max(6, p.nodes ?? 24);
  const speed = p.speed ?? 1;
  const baseRadius = p.radius ?? 210;

  ctx.save();
  ctx.translate(cx, cy);

  for (let r = 1; r <= rings; r++) {
    const frac = r / rings;
    const rad = baseRadius * frac * (0.94 + 0.06 * Math.sin(t * speed * 1.6 + r));
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.strokeStyle = hexToRgba(r % 2 === 0 ? p.color2 || "#a855f7" : p.color || "#22d3ee", 0.22 + frac * 0.15);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    for (let n = 0; n < nodes; n++) {
      const angle = (n / nodes) * Math.PI * 2 + t * speed * (r % 2 === 0 ? 0.35 : -0.28);
      const pulse = 1 + 0.12 * Math.sin(angle * 3 + t * speed * 2);
      const px = Math.cos(angle) * rad * pulse;
      const py = Math.sin(angle) * rad * pulse;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 + (r === rings ? 1.6 : 0), 0, Math.PI * 2);
      ctx.fillStyle = r % 2 === 0 ? p.color2 || "#a855f7" : p.color || "#22d3ee";
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCyberGrid(ctx, w, h, t, p) {
  const color = p.color || "#ec4899";
  const horizonY = h * (p.horizon ?? 0.48);
  const density = Math.max(6, p.density ?? 14);
  const speed = p.speed ?? 1.2;

  ctx.save();
  ctx.strokeStyle = hexToRgba(color, 0.55);
  ctx.lineWidth = 1.5;

  // Horizon glow
  const hg = ctx.createLinearGradient(0, horizonY - 30, 0, horizonY + 80);
  hg.addColorStop(0, "rgba(0,0,0,0)");
  hg.addColorStop(0.35, hexToRgba(color, 0.35));
  hg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, horizonY - 30, w, 110);

  // Horizontal perspective lines moving toward viewer
  const offset = (t * speed * 0.65) % 1;
  for (let i = 0; i < density; i++) {
    const progress = (i + offset) / density;
    const y = horizonY + Math.pow(progress, 2.2) * (h - horizonY + 20);
    ctx.globalAlpha = 0.2 + progress * 0.7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Vertical converging rays
  ctx.globalAlpha = 0.45;
  const cols = 16;
  for (let c = -cols / 2; c <= cols / 2; c++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + c * (w * 0.015), horizonY);
    ctx.lineTo(w / 2 + c * (w * 0.14), h);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPulseRing(ctx, w, h, t, p) {
  const cx = w / 2;
  const cy = h / 2;
  const radius = (p.radius ?? 170) * (0.96 + 0.04 * Math.sin(t * (p.speed ?? 1.4) * 2.2));
  const thickness = p.thickness ?? 6;
  const segments = Math.max(1, p.segments ?? 3);
  const color = p.color || "#22d3ee";

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * (p.speed ?? 1.4) * 0.65);
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.lineCap = "round";

  const span = (Math.PI * 2) / segments;
  for (let i = 0; i < segments; i++) {
    const startA = i * span + 0.18;
    const endA = (i + 1) * span - 0.35;
    ctx.beginPath();
    ctx.arc(0, 0, radius, startA, endA);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawParticles(ctx, w, h, t, p) {
  const count = Math.min(240, Math.max(10, p.count ?? 90));
  const speed = p.speed ?? 0.8;
  const size = p.size ?? 2.5;
  const color = p.color || "#e2e8f0";

  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    // Deterministic pseudo-random seed per particle
    const sx = Math.sin(i * 12.9898) * 43758.5453;
    const sy = Math.sin(i * 78.233) * 43758.5453;
    const rx = sx - Math.floor(sx);
    const ry = sy - Math.floor(sy);
    const x = ((rx + t * speed * (0.015 + (i % 5) * 0.006)) % 1) * w;
    const y = (ry + Math.sin(t * 0.8 + i) * 0.018 + 1) % 1 * h;
    const alpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.3 + i * 0.7));
    ctx.globalAlpha = alpha;
    const rad = size * (0.4 + 0.6 * ((i % 4) / 3));
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawKineticText(ctx, w, h, localT, p) {
  const text = p.text ?? "FRAMEX";
  const subtitle = p.subtitle ?? "";
  const fontSize = p.fontSize ?? 78;
  const fontWeight = p.fontWeight ?? 800;
  const color = p.color || "#ffffff";
  const accent = p.accent || "#22d3ee";
  const anim = p.anim || "slideUp";

  let displayText = text;
  let offsetY = 0;
  let alpha = 1;

  if (anim === "slideUp") {
    const k = Math.min(1, localT / 0.7);
    const ease = 1 - Math.pow(1 - k, 3);
    offsetY = (1 - ease) * 42;
    alpha = ease;
  } else if (anim === "typewriter") {
    const count = Math.floor(Math.min(1, localT / 1.4) * text.length);
    displayText = text.slice(0, Math.max(1, count));
  } else if (anim === "wave") {
    offsetY = Math.sin(localT * 3.2) * 10;
  } else if (anim === "fade") {
    alpha = Math.min(1, localT / 0.8);
  }

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${fontWeight} ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.fillText(displayText, w / 2, h / 2 + offsetY - (subtitle ? fontSize * 0.2 : 0));

  if (subtitle) {
    ctx.font = `600 ${Math.round(fontSize * 0.28)}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = accent;
    ctx.letterSpacing = "4px";
    ctx.fillText(subtitle.toUpperCase(), w / 2, h / 2 + offsetY + fontSize * 0.56);
  }
  ctx.restore();
}

function hexToRgba(hex, alpha) {
  const clean = (hex || "#22d3ee").replace("#", "");
  if (clean.length !== 6) return `rgba(34,211,238,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
