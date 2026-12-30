// FrameX — Math Easing Curve Visualizer (Motion & FX Graph Editor)

import { EASINGS } from "./state.js";

export function drawEasingCurve(canvas, easingName = "easeInOut") {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const pad = 18;
  const pw = w - pad * 2;
  const ph = h - pad * 2;

  ctx.clearRect(0, 0, w, h);

  // Background grid
  ctx.strokeStyle = "rgba(100, 116, 139, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const x = pad + (pw * i) / 4;
    const y = pad + (ph * i) / 4;
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, h - pad);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();
  }

  // Diagonal linear reference
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pad, h - pad);
  ctx.lineTo(w - pad, pad);
  ctx.stroke();
  ctx.restore();

  // Easing curve
  const fn = EASINGS[easingName] || EASINGS.easeInOut;
  const grad = ctx.createLinearGradient(pad, 0, w - pad, 0);
  grad.addColorStop(0, "#22d3ee");
  grad.addColorStop(1, "#8b5cf6");

  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const v = fn(t);
    const x = pad + t * pw;
    const y = h - pad - v * ph;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Start & end control dots
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.arc(pad, h - pad, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#8b5cf6";
  ctx.beginPath();
  ctx.arc(w - pad, pad, 4, 0, Math.PI * 2);
  ctx.fill();

  // Formula label
  ctx.fillStyle = "rgba(148, 163, 184, 0.8)";
  ctx.font = "10px ui-monospace, monospace";
  ctx.fillText(`f(t) = ${easingName}`, pad + 4, pad - 5);
}
