// FrameX — Multi-Track Timeline UI (Scrub, Drag Clip, Trim Edges, Keyframe Diamonds)

import { getAllKeyframeTimes, pushHistory } from "./state.js";

export function renderTimeline(state, callbacks) {
  const trackHeaderList = document.getElementById("trackHeaderList");
  const trackRows = document.getElementById("trackRows");
  const trackArea = document.getElementById("timelineTrackArea");
  const ruler = document.getElementById("rulerCanvas");
  const playhead = document.getElementById("playhead");

  const pps = state.zoom;
  const totalWidth = Math.max(820, Math.ceil(state.duration * pps) + 120);
  trackArea.style.width = `${totalWidth}px`;
  ruler.width = totalWidth;
  ruler.height = 28;

  drawRuler(ruler, state.duration, pps);
  playhead.style.left = `${state.currentTime * pps}px`;

  // Display top-most layer first in timeline (standard NLE / AE stack order)
  const displayLayers = [...state.layers].reverse();

  trackHeaderList.innerHTML = "";
  trackRows.innerHTML = "";

  displayLayers.forEach((layer) => {
    const isSelected = layer.id === state.selectedLayerId;

    // Header row
    const header = document.createElement("div");
    header.className = `track-header${isSelected ? " selected" : ""}`;
    header.innerHTML = `
      <button class="vis-btn ${layer.visible ? "on" : ""}" title="Toggle visibility">${layer.visible ? "◉" : "○"}</button>
      <span class="track-header-name" title="${escapeHtml(layer.name)}">${escapeHtml(layer.name)}</span>
    `;
    header.querySelector(".vis-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      layer.visible = !layer.visible;
      callbacks.onChange();
    });
    header.addEventListener("click", () => callbacks.onSelect(layer.id));
    trackHeaderList.appendChild(header);

    // Clip track row
    const row = document.createElement("div");
    row.className = "track-row";

    const clip = document.createElement("div");
    clip.className = `clip clip-${layer.type}${isSelected ? " selected" : ""}`;
    clip.style.left = `${layer.start * pps}px`;
    clip.style.width = `${Math.max(18, (layer.end - layer.start) * pps)}px`;

    const kfTimes = getAllKeyframeTimes(layer);
    const kfHtml = kfTimes
      .filter((t) => t >= layer.start && t <= layer.end)
      .map((t) => `<span class="kf-diamond" style="left:${(t - layer.start) * pps}px"></span>`)
      .join("");

    const speedBadge = layer.type === "video" && Math.abs((layer.clipSpeed ?? 1) - 1) > 0.02
      ? ` <small style="opacity:.9;background:rgba(0,0,0,.35);padding:1px 4px;border-radius:4px;margin-left:4px;">${Number(layer.clipSpeed).toFixed(2)}×</small>`
      : "";

    clip.innerHTML = `
      <div class="clip-handle left"></div>
      <span class="clip-label">${escapeHtml(layer.name)}${speedBadge}</span>
      ${kfHtml}
      <div class="clip-handle right"></div>
    `;

    // Clip drag / trim
    clip.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      callbacks.onSelect(layer.id);
      const isLeft = e.target.classList.contains("left");
      const isRight = e.target.classList.contains("right");
      const startX = e.clientX;
      const origStart = layer.start;
      const origEnd = layer.end;
      const origDuration = origEnd - origStart;
      let pushed = false;

      const onMove = (ev) => {
        const dt = (ev.clientX - startX) / pps;
        if (!pushed && Math.abs(dt) > 0.01) {
          pushHistory(state);
          pushed = true;
        }
        if (isLeft) {
          layer.start = clamp(origStart + dt, 0, origEnd - 0.25);
        } else if (isRight) {
          layer.end = clamp(origEnd + dt, origStart + 0.25, state.duration);
        } else {
          const newStart = clamp(origStart + dt, 0, state.duration - origDuration);
          layer.start = newStart;
          layer.end = newStart + origDuration;
        }
        callbacks.onScrubRender();
        clip.style.left = `${layer.start * pps}px`;
        clip.style.width = `${Math.max(18, (layer.end - layer.start) * pps)}px`;
      };

      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        callbacks.onChange();
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });

    row.appendChild(clip);
    trackRows.appendChild(row);
  });
}

function drawRuler(canvas, duration, pps) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = "#344056";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "10px ui-monospace, monospace";

  const step = pps >= 120 ? 0.5 : 1;
  for (let t = 0; t <= duration; t += step) {
    const x = t * pps;
    const isMajor = Math.abs(t % 1) < 0.01;
    ctx.beginPath();
    ctx.moveTo(x, isMajor ? h - 14 : h - 7);
    ctx.lineTo(x, h);
    ctx.stroke();
    if (isMajor) {
      ctx.fillText(`${t}s`, x + 4, 12);
    }
  }
}

export function bindRulerScrub(state, onScrub) {
  const ruler = document.getElementById("rulerCanvas");
  const seekFromEvent = (e) => {
    const rect = ruler.getBoundingClientRect();
    const x = Math.max(0, e.clientX - rect.left);
    state.currentTime = clamp(x / state.zoom, 0, state.duration);
    onScrub();
  };

  ruler.addEventListener("pointerdown", (e) => {
    seekFromEvent(e);
    const onMove = (ev) => seekFromEvent(ev);
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  });
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
}
