// FrameX — Built-in Sound Effects (SFX) Library
// TIP: Drop more .wav / .mp3 files into assets/sfx/ and list them here!

export const SFX_LIBRARY = [
  {
    id: "magic-chime",
    name: "Magic Chime",
    nameBn: "ম্যাজিক চাইম",
    category: "Reveal",
    src: "assets/sfx/magic-chime.wav",
    duration: 2.3,
  },
  {
    id: "glitch-zap",
    name: "Glitch Zap",
    nameBn: "গ্লিচ জ্যাপ",
    category: "Transition",
    src: "assets/sfx/glitch-zap.wav",
    duration: 1.5,
  },
  {
    id: "glitch-impact",
    name: "Glitch Impact",
    nameBn: "গ্লিচ ইমপ্যাক্ট",
    category: "Impact",
    src: "assets/sfx/glitch-impact.wav",
    duration: 1.8,
  },
  {
    id: "short-click",
    name: "Short Click",
    nameBn: "শর্ট ক্লিক",
    category: "UI / Pop",
    src: "assets/sfx/short-click.wav",
    duration: 0.9,
  },
  {
    id: "static-burst",
    name: "Static Burst",
    nameBn: "স্ট্যাটিক বার্স্ট",
    category: "Glitch",
    src: "assets/sfx/static-burst.wav",
    duration: 2.0,
  },
];

let previewAudio = null;

export function previewSFX(src, volume = 0.85) {
  try {
    if (previewAudio) {
      previewAudio.pause();
      previewAudio.currentTime = 0;
    }
    previewAudio = new Audio(src);
    previewAudio.volume = Math.max(0, Math.min(1, volume));
    previewAudio.play().catch(() => {});
  } catch {
    // ignore autoplay restrictions
  }
}

export function createAudioElement(src, volume = 0.85) {
  const el = new Audio(src);
  el.preload = "auto";
  el.volume = Math.max(0, Math.min(1, volume));
  return el;
}
