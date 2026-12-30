// FrameX — Core Project State, Keyframe Engine & Math Easing Library

export const EASINGS = {
  linear: (t) => t,
  easeIn: (t) => t * t,
  easeOut: (t) => 1 - (1 - t) * (1 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  cubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  bounce: (t) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
  elastic: (t) => {
    if (t === 0 || t === 1) return t;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
};

let idCounter = 1;
export function uid(prefix = "layer") {
  return `${prefix}_${idCounter++}`;
}

export function createDefaultLayer(type, overrides = {}) {
  const base = {
    id: uid(type),
    type,
    name: type.charAt(0).toUpperCase() + type.slice(1),
    visible: true,
    start: 0,
    end: 10,
    x: 0,
    y: 0,
    scale: 100,
    rotation: 0,
    opacity: 100,
    clipSpeed: 1,
    blendMode: "source-over",
    easing: "easeInOut",
    keyframes: {}, // { propName: [{ time, value }] }
    effects: [],   // [{ id, type, enabled, params }]
    params: {},
  };

  if (type === "aurora") {
    base.name = "Aurora Mesh";
    base.params = {
      colorA: "#0ea5e9",
      colorB: "#8b5cf6",
      colorC: "#0f172a",
      speed: 1.0,
      waves: 4,
    };
  } else if (type === "orbit") {
    base.name = "Harmonic Orbit";
    base.params = {
      color: "#22d3ee",
      color2: "#a855f7",
      rings: 5,
      nodes: 24,
      speed: 1.0,
      radius: 210,
    };
  } else if (type === "grid") {
    base.name = "Cyber Grid";
    base.params = {
      color: "#ec4899",
      speed: 1.2,
      horizon: 0.48,
      density: 14,
    };
  } else if (type === "ring") {
    base.name = "Pulse Ring";
    base.params = {
      color: "#22d3ee",
      radius: 170,
      thickness: 6,
      speed: 1.4,
      segments: 3,
    };
  } else if (type === "particles") {
    base.name = "Star Field";
    base.params = {
      color: "#e2e8f0",
      count: 90,
      speed: 0.8,
      size: 2.5,
    };
  } else if (type === "text") {
    base.name = "Kinetic Title";
    base.params = {
      text: "FRAMEX STUDIO",
      subtitle: "Edit & Motion Unified",
      fontSize: 82,
      color: "#ffffff",
      accent: "#22d3ee",
      anim: "slideUp",
      fontWeight: 800,
    };
  }

  return { ...base, ...overrides, params: { ...base.params, ...(overrides.params || {}) } };
}

export function createInitialState() {
  // Stunning starter demo composition so FrameX opens alive on Frame 1
  const aurora = createDefaultLayer("aurora", {
    start: 0,
    end: 10,
  });

  const particles = createDefaultLayer("particles", {
    start: 0,
    end: 10,
    opacity: 75,
    blendMode: "screen",
  });

  const orbit = createDefaultLayer("orbit", {
    start: 0.4,
    end: 10,
    opacity: 85,
    blendMode: "screen",
    keyframes: {
      scale: [
        { time: 0.4, value: 65 },
        { time: 2.0, value: 105 },
        { time: 10.0, value: 100 },
      ],
      rotation: [
        { time: 0.4, value: -35 },
        { time: 10.0, value: 90 },
      ],
    },
  });

  const ring = createDefaultLayer("ring", {
    start: 0.8,
    end: 9.5,
    opacity: 70,
    blendMode: "screen",
    params: { radius: 225, thickness: 4, color: "#a855f7", speed: 1.1, segments: 4 },
  });

  const title = createDefaultLayer("text", {
    name: "Hero Title",
    start: 0.5,
    end: 9.5,
    easing: "easeOut",
    keyframes: {
      scale: [
        { time: 0.5, value: 82 },
        { time: 1.6, value: 100 },
      ],
      opacity: [
        { time: 0.5, value: 0 },
        { time: 1.2, value: 100 },
        { time: 8.6, value: 100 },
        { time: 9.5, value: 0 },
      ],
    },
    effects: [
      { id: uid("fx"), type: "glow", enabled: true, params: { amount: 18, color: "#22d3ee" } },
    ],
  });

  return {
    projectName: "Untitled Promo",
    mode: "edit", // "edit" | "motion"
    width: 1280,
    height: 720,
    fps: 30,
    duration: 10,
    currentTime: 1.8,
    playing: false,
    loop: true,
    speed: 1,
    showGuides: false,
    selectedLayerId: title.id,
    mediaAssets: [], // [{ id, name, kind, url, el, duration }]
    layers: [aurora, particles, ring, orbit, title], // bottom -> top draw order
    history: [],
    zoom: 90, // pixels per second on timeline
  };
}

export function cloneLayersSnapshot(layers) {
  return JSON.parse(JSON.stringify(layers.map((l) => {
    const copy = { ...l };
    delete copy.mediaEl;
    return copy;
  })));
}

export function pushHistory(state) {
  state.history.push(cloneLayersSnapshot(state.layers));
  if (state.history.length > 30) state.history.shift();
}

export function getAnimatedProp(layer, prop, time) {
  const list = layer.keyframes?.[prop];
  if (!list || list.length === 0) return layer[prop];
  if (list.length === 1) return list[0].value;

  const sorted = [...list].sort((a, b) => a.time - b.time);
  if (time <= sorted[0].time) return sorted[0].value;
  if (time >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time || 0.0001;
      const rawT = (time - a.time) / span;
      const easeFn = EASINGS[layer.easing] || EASINGS.easeInOut;
      const t = easeFn(rawT);
      return a.value + (b.value - a.value) * t;
    }
  }
  return layer[prop];
}

export function setOrUpdateKeyframe(layer, prop, time, value) {
  if (!layer.keyframes) layer.keyframes = {};
  if (!layer.keyframes[prop]) layer.keyframes[prop] = [];
  const t = Math.round(time * 100) / 100;
  const existing = layer.keyframes[prop].find((k) => Math.abs(k.time - t) < 0.06);
  if (existing) {
    existing.value = value;
  } else {
    layer.keyframes[prop].push({ time: t, value });
    layer.keyframes[prop].sort((a, b) => a.time - b.time);
  }
}

export function getAllKeyframeTimes(layer) {
  const set = new Set();
  Object.values(layer.keyframes || {}).forEach((arr) => {
    arr.forEach((k) => set.add(k.time));
  });
  return [...set].sort((a, b) => a - b);
}

export function formatTime(seconds) {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const hundredths = Math.floor((clamped % 1) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}
