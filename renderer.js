// FrameX — Real-Time Canvas 2D Compositor & Renderer

import { getAnimatedProp } from "./state.js";
import { buildLayerFilterString, applyPostEffects } from "./effects.js";
import {
  drawAurora,
  drawHarmonicOrbit,
  drawCyberGrid,
  drawPulseRing,
  drawParticles,
  drawKineticText,
} from "./generators.js";

const offscreen = document.createElement("canvas");
const offCtx = offscreen.getContext("2d");

export function renderFrame(canvas, state, time) {
  const w = state.width;
  const h = state.height;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  if (offscreen.width !== w || offscreen.height !== h) {
    offscreen.width = w;
    offscreen.height = h;
  }

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#06080d";
  ctx.fillRect(0, 0, w, h);

  // Render layers bottom -> top
  for (const layer of state.layers) {
    if (!layer.visible || layer.type === "audio") continue;
    if (time < layer.start || time > layer.end) continue;

    const localT = Math.max(0, time - layer.start);
    const x = getAnimatedProp(layer, "x", time);
    const y = getAnimatedProp(layer, "y", time);
    const scale = getAnimatedProp(layer, "scale", time) / 100;
    const rot = (getAnimatedProp(layer, "rotation", time) * Math.PI) / 180;
    const opacity = Math.max(0, Math.min(1, getAnimatedProp(layer, "opacity", time) / 100));

    // Render layer content to offscreen canvas for clean isolated effects/blending
    offCtx.save();
    offCtx.clearRect(0, 0, w, h);
    offCtx.filter = buildLayerFilterString(layer.effects);

    // Apply glow shadow if enabled
    const glowFx = layer.effects?.find((fx) => fx.enabled && fx.type === "glow");
    if (glowFx) {
      offCtx.shadowBlur = glowFx.params.amount ?? 18;
      offCtx.shadowColor = glowFx.params.color || "#22d3ee";
    }

    drawLayerSource(offCtx, layer, w, h, time, localT);
    offCtx.restore();

    // Post-processing pixel/overlay effects on that layer
    if (layer.effects?.some((fx) => fx.enabled && ["vignette", "scanlines", "rgbSplit", "beautySmooth", "chromaKey", "bgBokeh"].includes(fx.type))) {
      applyPostEffects(offCtx, w, h, layer.effects);
    }

    // Composite onto main stage with transform & blend mode
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = layer.blendMode || "source-over";
    ctx.translate(w / 2 + x, h / 2 + y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.drawImage(offscreen, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // Optional guides (rule-of-thirds & center crosshair)
  if (state.showGuides) {
    drawGuides(ctx, w, h);
  }
}

function drawLayerSource(ctx, layer, w, h, time, localT) {
  switch (layer.type) {
    case "aurora":
      drawAurora(ctx, w, h, time, layer.params);
      break;
    case "orbit":
      drawHarmonicOrbit(ctx, w, h, localT, layer.params);
      break;
    case "grid":
      drawCyberGrid(ctx, w, h, time, layer.params);
      break;
    case "ring":
      drawPulseRing(ctx, w, h, localT, layer.params);
      break;
    case "particles":
      drawParticles(ctx, w, h, time, layer.params);
      break;
    case "text":
      drawKineticText(ctx, w, h, localT, layer.params);
      break;
    case "image":
      if (layer.mediaEl && layer.mediaEl.complete) {
        drawContained(ctx, layer.mediaEl, layer.mediaEl.naturalWidth, layer.mediaEl.naturalHeight, w, h);
      }
      break;
    case "video":
      if (layer.mediaEl && layer.mediaEl.readyState >= 2) {
        drawContained(ctx, layer.mediaEl, layer.mediaEl.videoWidth, layer.mediaEl.videoHeight, w, h);
      }
      break;
    default:
      break;
  }
}

function drawContained(ctx, el, srcW, srcH, dstW, dstH) {
  if (!srcW || !srcH) return;
  const ratio = Math.min(dstW / srcW, dstH / srcH);
  const drawW = srcW * ratio;
  const drawH = srcH * ratio;
  ctx.drawImage(el, (dstW - drawW) / 2, (dstH - drawH) / 2, drawW, drawH);
}

function drawGuides(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 6]);

  // Rule of thirds
  [1 / 3, 2 / 3].forEach((f) => {
    ctx.beginPath();
    ctx.moveTo(w * f, 0);
    ctx.lineTo(w * f, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, h * f);
    ctx.lineTo(w, h * f);
    ctx.stroke();
  });

  // Safe area box (85%)
  const padX = w * 0.075;
  const padY = h * 0.075;
  ctx.strokeRect(padX, padY, w - padX * 2, h - padY * 2);

  // Center crosshair
  ctx.setLineDash([]);
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.moveTo(w / 2 - 14, h / 2);
  ctx.lineTo(w / 2 + 14, h / 2);
  ctx.moveTo(w / 2, h / 2 - 14);
  ctx.lineTo(w / 2, h / 2 + 14);
  ctx.stroke();
  ctx.restore();
}
