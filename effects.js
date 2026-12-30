// FrameX — Extensible Effects & Color Grading Registry
// TIP: Add your own custom effects here! Every entry shows up automatically in the Effects Library.

export const EFFECTS_CATALOG = {
  brightness: {
    name: "Brightness",
    category: "Color",
    kind: "filter",
    defaults: { value: 120 },
    controls: [{ key: "value", label: "Level", min: 20, max: 220, step: 1, unit: "%" }],
    toFilter: (p) => `brightness(${p.value}%)`,
  },
  contrast: {
    name: "Contrast",
    category: "Color",
    kind: "filter",
    defaults: { value: 130 },
    controls: [{ key: "value", label: "Level", min: 30, max: 250, step: 1, unit: "%" }],
    toFilter: (p) => `contrast(${p.value}%)`,
  },
  saturate: {
    name: "Saturation",
    category: "Color",
    kind: "filter",
    defaults: { value: 150 },
    controls: [{ key: "value", label: "Amount", min: 0, max: 300, step: 1, unit: "%" }],
    toFilter: (p) => `saturate(${p.value}%)`,
  },
  hueRotate: {
    name: "Hue Shift",
    category: "Color",
    kind: "filter",
    defaults: { angle: 45 },
    controls: [{ key: "angle", label: "Angle", min: -180, max: 180, step: 1, unit: "°" }],
    toFilter: (p) => `hue-rotate(${p.angle}deg)`,
  },
  blur: {
    name: "Gaussian Blur",
    category: "Blur",
    kind: "filter",
    defaults: { radius: 4 },
    controls: [{ key: "radius", label: "Radius", min: 0, max: 30, step: 0.5, unit: "px" }],
    toFilter: (p) => `blur(${p.radius}px)`,
  },
  glow: {
    name: "Neon Glow",
    category: "Stylize",
    kind: "shadow",
    defaults: { amount: 22, color: "#22d3ee" },
    controls: [
      { key: "amount", label: "Radius", min: 0, max: 60, step: 1, unit: "px" },
      { key: "color", label: "Color", type: "color" },
    ],
  },
  vignette: {
    name: "Vignette",
    category: "Lens",
    kind: "post",
    defaults: { strength: 55 },
    controls: [{ key: "strength", label: "Strength", min: 0, max: 100, step: 1, unit: "%" }],
  },
  scanlines: {
    name: "CRT Scanlines",
    category: "Stylize",
    kind: "post",
    defaults: { opacity: 28, spacing: 4 },
    controls: [
      { key: "opacity", label: "Opacity", min: 5, max: 80, step: 1, unit: "%" },
      { key: "spacing", label: "Spacing", min: 2, max: 12, step: 1, unit: "px" },
    ],
  },
  rgbSplit: {
    name: "RGB Chromatic Split",
    category: "Glitch",
    kind: "post",
    defaults: { shift: 6 },
    controls: [{ key: "shift", label: "Shift", min: 1, max: 24, step: 1, unit: "px" }],
  },
  sepia: {
    name: "Vintage Warmth",
    category: "Color",
    kind: "filter",
    defaults: { value: 65 },
    controls: [{ key: "value", label: "Amount", min: 0, max: 100, step: 1, unit: "%" }],
    toFilter: (p) => `sepia(${p.value}%)`,
  },
  beautySmooth: {
    name: "Face Soft Retouch",
    category: "Portrait",
    kind: "post",
    defaults: { strength: 45, brightness: 108 },
    controls: [
      { key: "strength", label: "Smooth", min: 0, max: 100, step: 1, unit: "%" },
      { key: "brightness", label: "Glow", min: 95, max: 130, step: 1, unit: "%" },
    ],
  },
  chromaKey: {
    name: "Remove Green Screen",
    category: "Background",
    kind: "post",
    defaults: { threshold: 95, softness: 45 },
    controls: [
      { key: "threshold", label: "Strength", min: 40, max: 180, step: 1, unit: "" },
      { key: "softness", label: "Soft Edge", min: 10, max: 100, step: 1, unit: "" },
    ],
  },
  bgBokeh: {
    name: "Portrait Background Blur",
    category: "Background",
    kind: "post",
    defaults: { radius: 8, focusSize: 42 },
    controls: [
      { key: "radius", label: "Blur", min: 1, max: 24, step: 1, unit: "px" },
      { key: "focusSize", label: "Focus", min: 20, max: 80, step: 1, unit: "%" },
    ],
  },
};

export const COLOR_PRESETS = [
  {
    name: "Clean Pro",
    effects: [
      { type: "contrast", params: { value: 112 } },
      { type: "saturate", params: { value: 118 } },
    ],
  },
  {
    name: "Cyberpunk",
    effects: [
      { type: "contrast", params: { value: 138 } },
      { type: "saturate", params: { value: 175 } },
      { type: "hueRotate", params: { angle: -18 } },
      { type: "glow", params: { amount: 24, color: "#ec4899" } },
    ],
  },
  {
    name: "Film Noir",
    effects: [
      { type: "saturate", params: { value: 0 } },
      { type: "contrast", params: { value: 145 } },
      { type: "vignette", params: { strength: 65 } },
    ],
  },
  {
    name: "Golden Hour",
    effects: [
      { type: "sepia", params: { value: 42 } },
      { type: "brightness", params: { value: 110 } },
      { type: "saturate", params: { value: 135 } },
    ],
  },
  {
    name: "Dreamy Soft",
    effects: [
      { type: "brightness", params: { value: 114 } },
      { type: "contrast", params: { value: 92 } },
      { type: "blur", params: { radius: 1.5 } },
    ],
  },
  {
    name: "Retro Glitch",
    effects: [
      { type: "rgbSplit", params: { shift: 6 } },
      { type: "scanlines", params: { opacity: 25, spacing: 4 } },
    ],
  },
];

export function buildLayerFilterString(effects = []) {
  const parts = [];
  for (const fx of effects) {
    if (!fx.enabled) continue;
    const def = EFFECTS_CATALOG[fx.type];
    if (def?.kind === "filter" && def.toFilter) {
      parts.push(def.toFilter(fx.params));
    }
  }
  return parts.length ? parts.join(" ") : "none";
}

export function applyPostEffects(ctx, width, height, effects = []) {
  for (const fx of effects) {
    if (!fx.enabled) continue;

    if (fx.type === "vignette") {
      const alpha = (fx.params.strength ?? 50) / 100;
      const g = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.25,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.7
      );
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${alpha})`);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    if (fx.type === "scanlines") {
      const alpha = (fx.params.opacity ?? 25) / 100;
      const spacing = Math.max(2, fx.params.spacing ?? 4);
      ctx.save();
      ctx.fillStyle = `rgba(0,0,0,${alpha})`;
      for (let y = 0; y < height; y += spacing) {
        ctx.fillRect(0, y, width, 1);
      }
      ctx.restore();
    }

    if (fx.type === "rgbSplit") {
      const shift = fx.params.shift ?? 6;
      const snap = ctx.getImageData(0, 0, width, height);
      const data = snap.data;
      const out = new Uint8ClampedArray(data);
      const stride = width * 4;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = y * stride + x * 4;
          const xr = Math.min(width - 1, x + shift);
          const xb = Math.max(0, x - shift);
          out[i] = data[y * stride + xr * 4];
          out[i + 2] = data[y * stride + xb * 4 + 2];
        }
      }
      ctx.putImageData(new ImageData(out, width, height), 0, 0);
    }

    if (fx.type === "beautySmooth") {
      // Soft skin/blemish smoothing via subtle screen/blur blend
      const alpha = Math.max(0, Math.min(0.85, (fx.params.strength ?? 45) / 130));
      const bri = fx.params.brightness ?? 108;
      const copy = document.createElement("canvas");
      copy.width = width;
      copy.height = height;
      const cctx = copy.getContext("2d");
      cctx.filter = `blur(3.2px) brightness(${bri}%)`;
      cctx.drawImage(ctx.canvas, 0, 0);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(copy, 0, 0);
      ctx.restore();
    }

    if (fx.type === "chromaKey") {
      // Real green-screen removal so users can drop any studio background behind them!
      const thresh = fx.params.threshold ?? 95;
      const soft = Math.max(1, fx.params.softness ?? 45);
      const snap = ctx.getImageData(0, 0, width, height);
      const d = snap.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        const greenDiff = g - Math.max(r, b);
        if (g > 70 && greenDiff > thresh * 0.45) {
          const k = Math.max(0, Math.min(1, 1 - (greenDiff - thresh * 0.45) / soft));
          d[i + 3] = Math.round(d[i + 3] * k);
        }
      }
      ctx.putImageData(snap, 0, 0);
    }

    if (fx.type === "bgBokeh") {
      // Radial edge bokeh blur keeping center subject crisp
      const radius = fx.params.radius ?? 8;
      const focus = (fx.params.focusSize ?? 42) / 100;
      const blurCanvas = document.createElement("canvas");
      blurCanvas.width = width;
      blurCanvas.height = height;
      const bctx = blurCanvas.getContext("2d");
      bctx.filter = `blur(${radius}px)`;
      bctx.drawImage(ctx.canvas, 0, 0);

      // Inverse radial mask: transparent center, opaque blurred edges
      bctx.globalCompositeOperation = "destination-out";
      bctx.filter = "none";
      const mg = bctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * focus * 0.45,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.72
      );
      mg.addColorStop(0, "rgba(0,0,0,1)");
      mg.addColorStop(1, "rgba(0,0,0,0)");
      bctx.fillStyle = mg;
      bctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.drawImage(blurCanvas, 0, 0);
      ctx.restore();
    }
  }
}
