// FrameX — Real PNG Snapshot & WebM Video Export

import { renderFrame } from "./renderer.js";

export function exportSnapshotPNG(canvas, projectName) {
  const link = document.createElement("a");
  const safe = (projectName || "framex").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  link.download = `${safe}-frame.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export async function exportWebMVideo(canvas, state, { onProgress, onDone, onError }) {
  if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
    onError("Video recording is not supported in this browser.");
    return;
  }

  try {
    const fps = state.fps || 30;
    const stream = canvas.captureStream(fps);
    const mimeCandidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 6_000_000 } : undefined);
    const chunks = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = resolve;
    });

    const prevTime = state.currentTime;
    const prevGuides = state.showGuides;
    state.playing = false;
    state.showGuides = false;

    recorder.start();
    const totalMs = state.duration * 1000;
    const startWall = performance.now();

    await new Promise((resolve) => {
      function tick() {
        const elapsed = performance.now() - startWall;
        const t = Math.min(state.duration, elapsed / 1000);
        syncVideos(state, t);
        renderFrame(canvas, state, t);
        onProgress(Math.min(100, Math.round((elapsed / totalMs) * 100)));
        if (elapsed < totalMs) {
          requestAnimationFrame(tick);
        } else {
          resolve();
        }
      }
      requestAnimationFrame(tick);
    });

    recorder.stop();
    await donePromise;

    state.currentTime = prevTime;
    state.showGuides = prevGuides;
    renderFrame(canvas, state, prevTime);

    const blob = new Blob(chunks, { type: mimeType || "video/webm" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safe = (state.projectName || "framex").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.download = `${safe}.webm`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    onDone();
  } catch (err) {
    onError(err?.message || "Export failed.");
  }
}

function syncVideos(state, time) {
  for (const layer of state.layers) {
    if (layer.type === "video" && layer.mediaEl) {
      const rate = Math.max(0.25, Math.min(4, layer.clipSpeed ?? 1));
      const offset = layer.sourceOffset ?? 0;
      layer.mediaEl.playbackRate = rate;
      const local = Math.max(0, offset + (time - layer.start) * rate);
      if (Math.abs(layer.mediaEl.currentTime - local) > 0.25) {
        layer.mediaEl.currentTime = local % (layer.mediaEl.duration || 1);
      }
    }
  }
}
