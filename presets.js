// FrameX — Mister Horse-Style One-Click Motion Presets & Studio Background Pack

import { setOrUpdateKeyframe } from "./state.js";

export const MOTION_PRESETS = [
  {
    id: "bouncePop",
    name: "Bounce Pop",
    nameBn: "বাউন্স পপ",
    tag: "In",
    easing: "bounce",
    apply(layer, t) {
      layer.easing = "bounce";
      setOrUpdateKeyframe(layer, "scale", t, 0);
      setOrUpdateKeyframe(layer, "scale", t + 0.65, 100);
      setOrUpdateKeyframe(layer, "opacity", t, 0);
      setOrUpdateKeyframe(layer, "opacity", t + 0.25, 100);
    },
  },
  {
    id: "elasticPop",
    name: "Elastic Overshoot",
    nameBn: "ইলাস্টিক ওভারশুট",
    tag: "In",
    easing: "elastic",
    apply(layer, t) {
      layer.easing = "elastic";
      setOrUpdateKeyframe(layer, "scale", t, 35);
      setOrUpdateKeyframe(layer, "scale", t + 0.85, 100);
      setOrUpdateKeyframe(layer, "opacity", t, 0);
      setOrUpdateKeyframe(layer, "opacity", t + 0.2, 100);
    },
  },
  {
    id: "slideUp",
    name: "Slide Up Smooth",
    nameBn: "স্মুথ স্লাইড আপ",
    tag: "In",
    easing: "cubic",
    apply(layer, t) {
      layer.easing = "cubic";
      setOrUpdateKeyframe(layer, "y", t, 140);
      setOrUpdateKeyframe(layer, "y", t + 0.65, 0);
      setOrUpdateKeyframe(layer, "opacity", t, 0);
      setOrUpdateKeyframe(layer, "opacity", t + 0.45, 100);
    },
  },
  {
    id: "whipLeft",
    name: "Whip Slide Left",
    nameBn: "হুইপ স্লাইড বাম",
    tag: "In",
    easing: "easeOut",
    apply(layer, t) {
      layer.easing = "easeOut";
      setOrUpdateKeyframe(layer, "x", t, 360);
      setOrUpdateKeyframe(layer, "x", t + 0.5, 0);
      setOrUpdateKeyframe(layer, "opacity", t, 0);
      setOrUpdateKeyframe(layer, "opacity", t + 0.25, 100);
    },
  },
  {
    id: "whipRight",
    name: "Whip Slide Right",
    nameBn: "হুইপ স্লাইড ডান",
    tag: "In",
    easing: "easeOut",
    apply(layer, t) {
      layer.easing = "easeOut";
      setOrUpdateKeyframe(layer, "x", t, -360);
      setOrUpdateKeyframe(layer, "x", t + 0.5, 0);
      setOrUpdateKeyframe(layer, "opacity", t, 0);
      setOrUpdateKeyframe(layer, "opacity", t + 0.25, 100);
    },
  },
  {
    id: "zoomPunch",
    name: "Zoom Punch",
    nameBn: "জুম পাঞ্চ",
    tag: "Impact",
    easing: "easeOut",
    apply(layer, t) {
      layer.easing = "easeOut";
      setOrUpdateKeyframe(layer, "scale", t, 165);
      setOrUpdateKeyframe(layer, "scale", t + 0.45, 100);
      setOrUpdateKeyframe(layer, "opacity", t, 0);
      setOrUpdateKeyframe(layer, "opacity", t + 0.2, 100);
    },
  },
  {
    id: "spinReveal",
    name: "Spin Reveal",
    nameBn: "স্পিন রিভিল",
    tag: "In",
    easing: "cubic",
    apply(layer, t) {
      layer.easing = "cubic";
      setOrUpdateKeyframe(layer, "rotation", t, -180);
      setOrUpdateKeyframe(layer, "rotation", t + 0.7, 0);
      setOrUpdateKeyframe(layer, "scale", t, 20);
      setOrUpdateKeyframe(layer, "scale", t + 0.7, 100);
    },
  },
  {
    id: "cinematicDrift",
    name: "Cinematic Drift",
    nameBn: "সিনেমাটিক ড্রিফট",
    tag: "Loop",
    easing: "linear",
    apply(layer, t) {
      layer.easing = "linear";
      const end = Math.max(t + 1.5, layer.end);
      setOrUpdateKeyframe(layer, "scale", t, 100);
      setOrUpdateKeyframe(layer, "scale", end, 114);
    },
  },
  {
    id: "floatBreathe",
    name: "Float Breathe",
    nameBn: "ফ্লোট ব্রিদ",
    tag: "Loop",
    easing: "easeInOut",
    apply(layer, t) {
      layer.easing = "easeInOut";
      setOrUpdateKeyframe(layer, "y", t, 0);
      setOrUpdateKeyframe(layer, "y", t + 1.2, -18);
      setOrUpdateKeyframe(layer, "y", t + 2.4, 0);
      setOrUpdateKeyframe(layer, "y", t + 3.6, -18);
      setOrUpdateKeyframe(layer, "y", t + 4.8, 0);
    },
  },
  {
    id: "fadeOut",
    name: "Smooth Fade Out",
    nameBn: "ফেড আউট",
    tag: "Out",
    easing: "easeInOut",
    apply(layer, t) {
      layer.easing = "easeInOut";
      const startOut = Math.max(layer.start, layer.end - 0.7);
      setOrUpdateKeyframe(layer, "opacity", startOut, 100);
      setOrUpdateKeyframe(layer, "opacity", layer.end, 0);
    },
  },
];

// Curated Studio, Nature, Bokeh & Cinematic Backdrops (100% offline procedural scenes)
export const STUDIO_BACKGROUNDS = [
  { name: "Midnight Studio", colorA: "#1e3a8a", colorB: "#581c87", colorC: "#05070e", waves: 2 },
  { name: "Cyan Neon", colorA: "#06b6d4", colorB: "#6366f1", colorC: "#040814", waves: 4 },
  { name: "Sunset Ridge", colorA: "#f97316", colorB: "#ec4899", colorC: "#1e1026", waves: 3 },
  { name: "Golden Bokeh", colorA: "#f59e0b", colorB: "#fbbf24", colorC: "#1c1208", waves: 2 },
  { name: "Emerald Forest", colorA: "#10b981", colorB: "#0f766e", colorC: "#041410", waves: 3 },
  { name: "Royal Velvet", colorA: "#9333ea", colorB: "#db2777", colorC: "#11061c", waves: 3 },
  { name: "Ocean Horizon", colorA: "#0ea5e9", colorB: "#14b8a6", colorC: "#041222", waves: 5 },
  { name: "Arctic Dawn", colorA: "#7dd3fc", colorB: "#a5b4fc", colorC: "#0f172a", waves: 2 },
  { name: "Crimson Glow", colorA: "#ef4444", colorB: "#9333ea", colorC: "#140609", waves: 3 },
  { name: "Rose Quartz", colorA: "#f472b6", colorB: "#c084fc", colorC: "#1b0d1f", waves: 2 },
  { name: "Amber Studio", colorA: "#d97706", colorB: "#b45309", colorC: "#120c05", waves: 2 },
  { name: "Cyber Teal", colorA: "#2dd4bf", colorB: "#38bdf8", colorC: "#031015", waves: 5 },
  { name: "Aurora Borealis", colorA: "#22c55e", colorB: "#38bdf8", colorC: "#050b16", waves: 6 },
  { name: "Deep Space", colorA: "#312e81", colorB: "#0f172a", colorC: "#020308", waves: 1 },
  { name: "Warm Coffee", colorA: "#a16207", colorB: "#78350f", colorC: "#140c06", waves: 2 },
  { name: "Mint Breeze", colorA: "#34d399", colorB: "#60a5fa", colorC: "#071a1a", waves: 3 },
  { name: "Lava Flow", colorA: "#dc2626", colorB: "#f97316", colorC: "#170505", waves: 4 },
  { name: "Silver Minimal", colorA: "#94a3b8", colorB: "#64748b", colorC: "#0f172a", waves: 1 },
];
