// FrameX — Studio Orchestrator (Edit Mode + Motion & FX Mode)

import {
  createInitialState,
  createDefaultLayer,
  getAnimatedProp,
  setOrUpdateKeyframe,
  pushHistory,
  formatTime,
  uid,
} from "./state.js";
import { EFFECTS_CATALOG, COLOR_PRESETS } from "./effects.js";
import { renderFrame } from "./renderer.js";
import { drawEasingCurve } from "./curve-editor.js";
import { renderTimeline, bindRulerScrub } from "./timeline.js";
import { exportSnapshotPNG, exportWebMVideo } from "./export.js";
import { getSavedLang, saveLang, t, applyStaticTranslations } from "./i18n.js";
import { MOTION_PRESETS, STUDIO_BACKGROUNDS } from "./presets.js";
import { SFX_LIBRARY, previewSFX, createAudioElement } from "./sfx.js";
import { VoiceoverRecorder, exportThumbnailPNG } from "./tools.js";

const voRecorder = new VoiceoverRecorder();

const state = createInitialState();
state.lang = getSavedLang();
const previewCanvas = document.getElementById("previewCanvas");
const curveCanvas = document.getElementById("curveCanvas");

let rafId = null;
let lastFrameWall = 0;

function init() {
  buildEffectsCatalog();
  buildMotionPresetsAndBackgrounds();
  buildSfxLibrary();
  bindLanguageSwitch();
  bindTopbar();
  bindTabs();
  bindGenerators();
  bindMediaImport();
  bindAutoSequence();
  bindOfflineTools();
  bindTransport();
  bindTimelineControls();
  bindCanvasDrag();
  bindCurveSelector();
  bindKeyboardShortcuts();
  bindRulerScrub(state, () => {
    syncVideoElements();
    updateUI(false);
  });

  setLanguage(state.lang, false);
  updateUI(true);
  showToast(t(state.lang, "toastWelcome"));
}

function bindLanguageSwitch() {
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setLanguage(btn.dataset.lang, true);
    });
  });
}

function setLanguage(lang, notify = true) {
  state.lang = lang === "bn" ? "bn" : "en";
  saveLang(state.lang);
  document.querySelectorAll(".lang-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.lang === state.lang);
  });
  applyStaticTranslations(state.lang);
  buildMotionPresetsAndBackgrounds();
  buildSfxLibrary();
  renderMediaBin();
  renderInspector();
  if (notify) showToast(t(state.lang, "toastLangSwitched"));
}

function getSelectedLayer() {
  return state.layers.find((l) => l.id === state.selectedLayerId) || null;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 2600);
}

/* ---------- Topbar & Mode Switching ---------- */
function bindTopbar() {
  document.getElementById("projectName").addEventListener("input", (e) => {
    state.projectName = e.target.value;
  });

  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      state.mode = mode;
      document.body.classList.toggle("mode-edit", mode === "edit");
      document.body.classList.toggle("mode-motion", mode === "motion");
      document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
      if (mode === "motion") {
        activateTab("effects");
        showToast(t(state.lang, "toastModeMotion"));
      } else {
        activateTab("create");
        showToast(t(state.lang, "toastModeEdit"));
      }
      updateUI(true);
    });
  });

  document.getElementById("presetRes").addEventListener("change", (e) => {
    const [w, h] = e.target.value.split("x").map(Number);
    state.width = w;
    state.height = h;
    document.getElementById("resBadge").textContent = `${w}×${h}`;
    renderFrame(previewCanvas, state, state.currentTime);
  });

  document.getElementById("btnGuides").addEventListener("click", (e) => {
    state.showGuides = !state.showGuides;
    e.currentTarget.classList.toggle("active", state.showGuides);
    renderFrame(previewCanvas, state, state.currentTime);
  });

  document.getElementById("btnLoop").addEventListener("click", (e) => {
    state.loop = !state.loop;
    e.currentTarget.classList.toggle("active", state.loop);
  });

  document.getElementById("btnSnapshot").addEventListener("click", () => {
    const prev = state.showGuides;
    state.showGuides = false;
    renderFrame(previewCanvas, state, state.currentTime);
    exportSnapshotPNG(previewCanvas, state.projectName);
    state.showGuides = prev;
    renderFrame(previewCanvas, state, state.currentTime);
    showToast("Saved PNG snapshot!");
  });

  document.getElementById("btnExport").addEventListener("click", async () => {
    const overlay = document.getElementById("exportOverlay");
    const fill = document.getElementById("exportProgress");
    const status = document.getElementById("exportStatus");
    overlay.classList.remove("hidden");
    fill.style.width = "0%";
    status.textContent = "0%";

    await exportWebMVideo(previewCanvas, state, {
      onProgress: (pct) => {
        fill.style.width = `${pct}%`;
        status.textContent = `${pct}%`;
      },
      onDone: () => {
        overlay.classList.add("hidden");
        showToast("Video exported as WebM!");
      },
      onError: (msg) => {
        overlay.classList.add("hidden");
        showToast(`Export error: ${msg}`);
      },
    });
  });
}

/* ---------- Tabs ---------- */
function bindTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
  });
}

function activateTab(tabName) {
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
}

/* ---------- Procedural Generators ---------- */
function bindGenerators() {
  document.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pushHistory(state);
      const layer = createDefaultLayer(btn.dataset.add, {
        start: Math.min(state.currentTime, state.duration - 1),
        end: state.duration,
      });
      state.layers.push(layer);
      state.selectedLayerId = layer.id;
      showToast(`Added ${layer.name}`);
      updateUI(true);
    });
  });
}

/* ---------- Effects Library & Presets ---------- */
function buildEffectsCatalog() {
  const presetList = document.getElementById("presetList");
  presetList.innerHTML = "";
  COLOR_PRESETS.forEach((preset) => {
    const btn = document.createElement("button");
    btn.className = "preset-btn";
    btn.textContent = preset.name;
    btn.addEventListener("click", () => {
      const layer = getSelectedLayer();
      if (!layer) return showToast(t(state.lang, "toastSelectLayer"));
      pushHistory(state);
      layer.effects = preset.effects.map((fx) => ({
        id: uid("fx"),
        type: fx.type,
        enabled: true,
        params: { ...fx.params },
      }));
      showToast(`Applied preset: ${preset.name}`);
      updateUI(true);
    });
    presetList.appendChild(btn);
  });

  const catalog = document.getElementById("effectsCatalog");
  catalog.innerHTML = "";
  Object.entries(EFFECTS_CATALOG).forEach(([type, def]) => {
    const btn = document.createElement("button");
    btn.className = "effect-add-btn";
    btn.innerHTML = `<div><strong>${def.name}</strong> <small style="color:#64748b">· ${def.category}</small></div><span class="plus">+</span>`;
    btn.addEventListener("click", () => {
      const layer = getSelectedLayer();
      if (!layer) return showToast(t(state.lang, "toastSelectLayer"));
      pushHistory(state);
      layer.effects.push({
        id: uid("fx"),
        type,
        enabled: true,
        params: { ...def.defaults },
      });
      showToast(`Added ${def.name}`);
      updateUI(true);
    });
    catalog.appendChild(btn);
  });
}

/* ---------- Mister Horse-Style Motion Presets & Studio Backgrounds ---------- */
function buildMotionPresetsAndBackgrounds() {
  const mpList = document.getElementById("motionPresetsList");
  if (mpList) {
    mpList.innerHTML = "";
    MOTION_PRESETS.forEach((preset) => {
      const card = document.createElement("button");
      card.className = "motion-preset-card";
      const label = state.lang === "bn" ? preset.nameBn : preset.name;
      card.innerHTML = `<span class="motion-preset-tag">${preset.tag}</span><strong>${label}</strong>`;
      card.addEventListener("click", () => {
        const layer = getSelectedLayer();
        if (!layer) return showToast(t(state.lang, "toastSelectLayer"));
        pushHistory(state);
        preset.apply(layer, state.currentTime);
        showToast(`${label} applied!`);
        updateUI(true);
      });
      mpList.appendChild(card);
    });
  }

  const bgGrid = document.getElementById("studioBgGrid");
  if (bgGrid) {
    bgGrid.innerHTML = "";
    STUDIO_BACKGROUNDS.forEach((bg) => {
      const btn = document.createElement("button");
      btn.className = "bg-swatch";
      btn.style.background = `radial-gradient(circle at 25% 25%, ${bg.colorA}, transparent 68%), radial-gradient(circle at 75% 75%, ${bg.colorB}, transparent 68%), ${bg.colorC}`;
      btn.textContent = bg.name;
      btn.addEventListener("click", () => {
        pushHistory(state);
        const layer = createDefaultLayer("aurora", {
          name: bg.name,
          start: 0,
          end: state.duration,
          params: {
            colorA: bg.colorA,
            colorB: bg.colorB,
            colorC: bg.colorC,
            speed: 0.7,
            waves: bg.waves,
          },
        });
        // Insert at bottom (behind subjects & text)
        state.layers.unshift(layer);
        state.selectedLayerId = layer.id;
        showToast(`Backdrop added: ${bg.name}`);
        updateUI(true);
      });
      bgGrid.appendChild(btn);
    });
  }
}

/* ---------- Sound Effects (SFX) Library & Separate Audio Tracks ---------- */
function buildSfxLibrary() {
  const list = document.getElementById("sfxList");
  if (!list) return;
  list.innerHTML = "";
  SFX_LIBRARY.forEach((sfx) => {
    const label = state.lang === "bn" ? sfx.nameBn : sfx.name;
    const card = document.createElement("div");
    card.className = "sfx-card";
    card.innerHTML = `
      <div class="sfx-info">
        <strong>${label}</strong>
        <small>♪ ${sfx.category} · ${sfx.duration.toFixed(1)}s</small>
      </div>
      <div class="sfx-actions">
        <button class="sfx-btn play" title="Preview sound">▶</button>
        <button class="sfx-btn add" title="Add to timeline">+ Add</button>
      </div>
    `;
    card.querySelector(".play").addEventListener("click", () => {
      previewSFX(sfx.src);
    });
    card.querySelector(".add").addEventListener("click", () => {
      pushHistory(state);
      const start = Math.min(state.currentTime, Math.max(0, state.duration - 0.5));
      const end = Math.min(state.duration, start + sfx.duration);
      const audioEl = createAudioElement(sfx.src, 0.85);
      const layer = createDefaultLayer("audio", {
        name: `♪ ${label}`,
        start,
        end,
        mediaEl: audioEl,
        params: { src: sfx.src, volume: 85 },
      });
      // Place audio tracks neatly at bottom (separate from visual layers)
      state.layers.unshift(layer);
      state.selectedLayerId = layer.id;
      showToast(`Added SFX: ${label}`);
      updateUI(true);
    });
    list.appendChild(card);
  });
}

/* ---------- Local Media Import ---------- */
function bindMediaImport() {
  document.getElementById("mediaInput").addEventListener("change", (e) => {
    const files = [...(e.target.files || [])];
    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      const isVideo = file.type.startsWith("video/");
      const isImage = file.type.startsWith("image/");
      const kind = isVideo ? "video" : isImage ? "image" : "audio";
      const asset = { id: uid("media"), name: file.name, kind, url, el: null, duration: 5 };

      if (isImage) {
        const img = new Image();
        img.onload = () => {
          asset.el = img;
          addMediaToTimeline(asset);
        };
        img.src = url;
      } else if (isVideo) {
        const video = document.createElement("video");
        video.src = url;
        video.muted = true;
        video.playsInline = true;
        video.loop = true;
        video.addEventListener("loadedmetadata", () => {
          asset.duration = Math.max(1, Math.min(120, video.duration || 5));
          asset.el = video;
          addMediaToTimeline(asset);
        });
      }

      state.mediaAssets.push(asset);
    });
    renderMediaBin();
    e.target.value = "";
  });
}

function bindOfflineTools() {
  const voBtn = document.getElementById("btnRecordVO");
  if (voBtn) {
    voBtn.addEventListener("click", () => {
      voRecorder.toggle(
        () => {
          voBtn.classList.add("btn-recording");
          voBtn.textContent = t(state.lang, "stopVO");
          showToast("Recording voiceover… click again to stop.");
        },
        ({ url, duration }) => {
          voBtn.classList.remove("btn-recording");
          voBtn.textContent = t(state.lang, "recordVO");
          pushHistory(state);
          const start = Math.min(state.currentTime, Math.max(0, state.duration - 0.5));
          const end = Math.max(start + 0.5, start + duration);
          if (end > state.duration) {
            state.duration = Math.ceil(end);
            document.getElementById("durationInput").value = state.duration;
          }
          const audioEl = createAudioElement(url, 0.95);
          const layer = createDefaultLayer("audio", {
            name: "● Voiceover",
            start,
            end,
            mediaEl: audioEl,
            params: { src: url, volume: 95 },
          });
          state.layers.unshift(layer);
          state.selectedLayerId = layer.id;
          showToast("Voiceover added to timeline!");
          updateUI(true);
        },
        (msg) => {
          voBtn.classList.remove("btn-recording");
          voBtn.textContent = t(state.lang, "recordVO");
          showToast(`Mic error: ${msg}`);
        }
      );
    });
  }

  const thumbModal = document.getElementById("thumbModal");
  document.getElementById("btnThumb")?.addEventListener("click", () => {
    thumbModal.classList.remove("hidden");
  });
  document.getElementById("btnCloseThumb")?.addEventListener("click", () => {
    thumbModal.classList.add("hidden");
  });
  document.getElementById("btnDownloadThumb")?.addEventListener("click", () => {
    const prev = state.showGuides;
    state.showGuides = false;
    renderFrame(previewCanvas, state, state.currentTime);
    exportThumbnailPNG(previewCanvas, {
      title: document.getElementById("thumbTitleInput").value,
      badge: document.getElementById("thumbBadgeInput").value,
      accent: document.getElementById("thumbAccentInput").value,
      projectName: state.projectName,
    });
    state.showGuides = prev;
    renderFrame(previewCanvas, state, state.currentTime);
    thumbModal.classList.add("hidden");
    showToast("Thumbnail 1280×720 PNG saved!");
  });
}

function bindAutoSequence() {
  const btn = document.getElementById("btnAutoSequence");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const visualAssets = state.mediaAssets.filter((a) => (a.kind === "video" || a.kind === "image") && a.el);
    if (!visualAssets.length) {
      showToast(t(state.lang, "toastAutoSeqEmpty"));
      return;
    }

    pushHistory(state);
    // Keep audio tracks & clear previous auto-merged visual layers for a clean master sequence
    const audioLayers = state.layers.filter((l) => l.type === "audio");
    const newLayers = [];
    let cursor = 0;

    visualAssets.forEach((asset, idx) => {
      const clipDur = Math.max(1, asset.duration || (asset.kind === "image" ? 3 : 5));
      const start = Math.round(cursor * 100) / 100;
      const end = Math.round((cursor + clipDur) * 100) / 100;

      const layer = createDefaultLayer(asset.kind, {
        name: `${idx + 1}. ${asset.name.replace(/\.[^.]+$/, "").slice(0, 18)}`,
        start,
        end,
        mediaEl: asset.el,
        easing: "easeInOut",
        keyframes: {
          opacity: [
            { time: start, value: idx === 0 ? 100 : 0 },
            { time: Math.min(end, start + 0.35), value: 100 },
            { time: Math.max(start, end - 0.35), value: 100 },
            { time: end, value: 0 },
          ],
        },
      });
      newLayers.push(layer);
      cursor = end;
    });

    // Auto-expand timeline duration so all 15-20 clips fit comfortably
    state.duration = Math.max(5, Math.ceil(cursor));
    document.getElementById("durationInput").value = state.duration;
    state.layers = [...audioLayers, ...newLayers];
    state.selectedLayerId = newLayers[0]?.id || null;
    state.currentTime = 0;
    syncVideoElements();
    updateUI(true);
    showToast(t(state.lang, "toastAutoSeqDone"));
  });
}

function renderMediaBin() {
  const bin = document.getElementById("mediaBin");
  if (!state.mediaAssets.length) {
    bin.innerHTML = `<div class="empty-hint">${t(state.lang, "emptyMedia")}</div>`;
    return;
  }
  bin.innerHTML = "";
  state.mediaAssets.forEach((asset) => {
    const row = document.createElement("div");
    row.className = "media-item";
    row.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${asset.name}</span><span class="layer-badge">${asset.kind}</span>`;
    row.addEventListener("click", () => addMediaToTimeline(asset));
    bin.appendChild(row);
  });
}

function addMediaToTimeline(asset) {
  if (asset.kind === "audio") {
    pushHistory(state);
    const audioEl = createAudioElement(asset.url, 0.85);
    audioEl.addEventListener("loadedmetadata", () => {
      layer.end = Math.min(state.duration, layer.start + Math.max(0.5, audioEl.duration || 3));
      renderTimeline(state, timelineCallbacks);
    });
    const layer = createDefaultLayer("audio", {
      name: `♪ ${asset.name.replace(/\.[^.]+$/, "").slice(0, 20)}`,
      start: Math.min(state.currentTime, Math.max(0, state.duration - 0.5)),
      end: Math.min(state.duration, state.currentTime + 4),
      mediaEl: audioEl,
      params: { src: asset.url, volume: 85 },
    });
    state.layers.unshift(layer);
    state.selectedLayerId = layer.id;
    showToast(`Added audio: ${layer.name}`);
    updateUI(true);
    return;
  }
  pushHistory(state);
  const end = Math.max(1, Math.min(120, asset.duration || 5));
  if (end > state.duration) {
    state.duration = Math.ceil(end);
    document.getElementById("durationInput").value = state.duration;
  }
  const layer = createDefaultLayer(asset.kind, {
    name: asset.name.replace(/\.[^.]+$/, "").slice(0, 22),
    start: 0,
    end,
    mediaEl: asset.el,
  });
  state.layers.push(layer);
  state.selectedLayerId = layer.id;
  showToast(`Added ${layer.name} to timeline`);
  updateUI(true);
}

/* ---------- Layer Stack & Inspector ---------- */
function renderLayerList() {
  const list = document.getElementById("layerList");
  if (!list) return;
  list.innerHTML = "";
  [...state.layers].reverse().forEach((layer) => {
    const item = document.createElement("div");
    item.className = `layer-item${layer.id === state.selectedLayerId ? " selected" : ""}`;
    item.innerHTML = `<span>${layer.name}</span><span class="layer-badge">${layer.type}</span>`;
    item.addEventListener("click", () => {
      state.selectedLayerId = layer.id;
      updateUI(true);
    });
    list.appendChild(item);
  });
}

function renderInspector() {
  const body = document.getElementById("inspectorBody");
  const title = document.getElementById("inspectorTitle");
  const badge = document.getElementById("selectedBadge");
  const layer = getSelectedLayer();

  if (!layer) {
    title.textContent = t(state.lang, "inspector");
    badge.textContent = t(state.lang, "noLayer");
    body.innerHTML = `<div class="empty-hint">${t(state.lang, "emptyInspector")}</div>`;
    return;
  }

  title.textContent = layer.name;
  badge.textContent = layer.name;
  document.getElementById("easingSelect").value = layer.easing || "easeInOut";
  drawEasingCurve(curveCanvas, layer.easing || "easeInOut");

  body.innerHTML = "";

  // Layer Name & Blend
  const metaSec = document.createElement("div");
  metaSec.className = "insp-section";
  metaSec.innerHTML = `
    <h4>${t(state.lang, "secLayer")}</h4>
    <div class="prop-row wide"><label>${t(state.lang, "labelName")}</label><input id="inspName" type="text" value="${layer.name}" /></div>
    <div class="prop-row wide">
      <label>${t(state.lang, "labelBlend")}</label>
      <select id="inspBlend">
        ${["source-over", "screen", "lighter", "multiply", "overlay", "difference"]
          .map((m) => `<option value="${m}" ${layer.blendMode === m ? "selected" : ""}>${m === "source-over" ? "Normal" : m}</option>`)
          .join("")}
      </select>
    </div>
  `;
  metaSec.querySelector("#inspName").addEventListener("input", (e) => {
    layer.name = e.target.value;
    renderTimeline(state, timelineCallbacks);
    renderLayerList();
  });
  metaSec.querySelector("#inspBlend").addEventListener("change", (e) => {
    layer.blendMode = e.target.value;
    renderFrame(previewCanvas, state, state.currentTime);
  });
  body.appendChild(metaSec);

  // Transform Section with Keyframe Diamonds
  const tfSec = document.createElement("div");
  tfSec.className = "insp-section";
  tfSec.innerHTML = `<h4>${t(state.lang, "secTransform")}</h4>`;
  const props = [
    { key: "x", label: t(state.lang, "labelPosX"), min: -640, max: 640, step: 1, unit: "px" },
    { key: "y", label: t(state.lang, "labelPosY"), min: -360, max: 360, step: 1, unit: "px" },
    { key: "scale", label: t(state.lang, "labelScale"), min: 10, max: 300, step: 1, unit: "%" },
    { key: "rotation", label: t(state.lang, "labelRotation"), min: -360, max: 360, step: 1, unit: "°" },
    { key: "opacity", label: t(state.lang, "labelOpacity"), min: 0, max: 100, step: 1, unit: "%" },
  ];
  props.forEach((p) => {
    const val = Math.round(getAnimatedProp(layer, p.key, state.currentTime));
    const hasKf = (layer.keyframes?.[p.key]?.length || 0) > 0;
    const row = document.createElement("div");
    row.className = "prop-row";
    row.innerHTML = `
      <label>${p.label}</label>
      <input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${val}" />
      <span class="prop-val">${val}${p.unit}</span>
      <button class="kf-dot ${hasKf ? "active" : ""}" title="Keyframe ${p.label} at playhead">◆</button>
    `;
    const slider = row.querySelector("input");
    const valSpan = row.querySelector(".prop-val");
    slider.addEventListener("input", () => {
      const num = Number(slider.value);
      layer[p.key] = num;
      if (layer.keyframes?.[p.key]?.length) {
        setOrUpdateKeyframe(layer, p.key, state.currentTime, num);
      }
      valSpan.textContent = `${num}${p.unit}`;
      renderFrame(previewCanvas, state, state.currentTime);
    });
    row.querySelector(".kf-dot").addEventListener("click", () => {
      pushHistory(state);
      const num = Number(slider.value);
      setOrUpdateKeyframe(layer, p.key, state.currentTime, num);
      showToast(`Keyframed ${p.label} at ${formatTime(state.currentTime)}`);
      updateUI(true);
    });
    tfSec.appendChild(row);
  });
  body.appendChild(tfSec);

  // Content / Procedural Math Controls
  const paramSec = buildParamSection(layer);
  if (paramSec) body.appendChild(paramSec);

  // Applied Effects Stack
  const fxSec = document.createElement("div");
  fxSec.className = "insp-section";
  fxSec.innerHTML = `<h4>${t(state.lang, "secEffects")} (${layer.effects.length})</h4>`;
  if (!layer.effects.length) {
    fxSec.innerHTML += `<div style="font-size:11px;color:#64748b">${t(state.lang, "noEffectsMsg")}</div>`;
  } else {
    layer.effects.forEach((fx, idx) => {
      const def = EFFECTS_CATALOG[fx.type];
      if (!def) return;
      const card = document.createElement("div");
      card.className = "applied-fx";
      card.innerHTML = `
        <div class="applied-fx-head">
          <span>${def.name}</span>
          <div>
            <button class="fx-mini-btn" data-toggle title="Enable/disable">${fx.enabled ? "ON" : "OFF"}</button>
            <button class="fx-mini-btn" data-del title="Remove">✕</button>
          </div>
        </div>
      `;
      card.querySelector("[data-toggle]").addEventListener("click", () => {
        fx.enabled = !fx.enabled;
        updateUI(true);
      });
      card.querySelector("[data-del]").addEventListener("click", () => {
        pushHistory(state);
        layer.effects.splice(idx, 1);
        updateUI(true);
      });

      def.controls.forEach((c) => {
        const prow = document.createElement("div");
        if (c.type === "color") {
          prow.className = "prop-row wide";
          prow.innerHTML = `<label>${c.label}</label><input type="color" value="${fx.params[c.key]}" />`;
          prow.querySelector("input").addEventListener("input", (e) => {
            fx.params[c.key] = e.target.value;
            renderFrame(previewCanvas, state, state.currentTime);
          });
        } else {
          prow.className = "prop-row";
          prow.innerHTML = `
            <label>${c.label}</label>
            <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${fx.params[c.key]}" />
            <span class="prop-val">${fx.params[c.key]}${c.unit || ""}</span>
            <span></span>
          `;
          const sl = prow.querySelector("input");
          const vs = prow.querySelector(".prop-val");
          sl.addEventListener("input", () => {
            fx.params[c.key] = Number(sl.value);
            vs.textContent = `${sl.value}${c.unit || ""}`;
            renderFrame(previewCanvas, state, state.currentTime);
          });
        }
        card.appendChild(prow);
      });
      fxSec.appendChild(card);
    });
  }
  body.appendChild(fxSec);
}

function buildParamSection(layer) {
  const sec = document.createElement("div");
  sec.className = "insp-section";
  const addText = (label, key) => {
    const r = document.createElement("div");
    r.className = "prop-row wide";
    r.innerHTML = `<label>${label}</label><input type="text" value="${layer.params[key] ?? ""}" />`;
    r.querySelector("input").addEventListener("input", (e) => {
      layer.params[key] = e.target.value;
      renderFrame(previewCanvas, state, state.currentTime);
    });
    sec.appendChild(r);
  };
  const addColor = (label, key) => {
    const r = document.createElement("div");
    r.className = "prop-row wide";
    r.innerHTML = `<label>${label}</label><input type="color" value="${layer.params[key] || "#22d3ee"}" />`;
    r.querySelector("input").addEventListener("input", (e) => {
      layer.params[key] = e.target.value;
      renderFrame(previewCanvas, state, state.currentTime);
    });
    sec.appendChild(r);
  };
  const addRange = (label, key, min, max, step = 1) => {
    const r = document.createElement("div");
    r.className = "prop-row";
    const v = layer.params[key] ?? min;
    r.innerHTML = `<label>${label}</label><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" /><span class="prop-val">${v}</span><span></span>`;
    const sl = r.querySelector("input");
    const vs = r.querySelector(".prop-val");
    sl.addEventListener("input", () => {
      layer.params[key] = Number(sl.value);
      vs.textContent = sl.value;
      renderFrame(previewCanvas, state, state.currentTime);
    });
    sec.appendChild(r);
  };

  if (layer.type === "text") {
    sec.innerHTML = `<h4>Kinetic Text</h4>`;
    addText("Headline", "text");
    addText("Subtitle", "subtitle");
    addRange("Size", "fontSize", 24, 180, 2);
    addColor("Text Color", "color");
    addColor("Accent", "accent");
    const animRow = document.createElement("div");
    animRow.className = "prop-row wide";
    animRow.innerHTML = `<label>Animation</label><select>
      ${["slideUp", "typewriter", "wave", "fade", "none"]
        .map((a) => `<option value="${a}" ${layer.params.anim === a ? "selected" : ""}>${a}</option>`)
        .join("")}
    </select>`;
    animRow.querySelector("select").addEventListener("change", (e) => {
      layer.params.anim = e.target.value;
      renderFrame(previewCanvas, state, state.currentTime);
    });
    sec.appendChild(animRow);
    return sec;
  }

  if (layer.type === "aurora") {
    sec.innerHTML = `<h4>Aurora Math</h4>`;
    addColor("Color A", "colorA");
    addColor("Color B", "colorB");
    addColor("Base BG", "colorC");
    addRange("Speed", "speed", 0.1, 3, 0.1);
    addRange("Waves", "waves", 1, 8, 1);
    return sec;
  }

  if (layer.type === "orbit") {
    sec.innerHTML = `<h4>Harmonic Orbit</h4>`;
    addColor("Primary", "color");
    addColor("Secondary", "color2");
    addRange("Radius", "radius", 80, 340, 5);
    addRange("Rings", "rings", 1, 9, 1);
    addRange("Nodes", "nodes", 6, 48, 2);
    addRange("Speed", "speed", 0.2, 3, 0.1);
    return sec;
  }

  if (layer.type === "grid") {
    sec.innerHTML = `<h4>Cyber Grid</h4>`;
    addColor("Color", "color");
    addRange("Speed", "speed", 0.2, 4, 0.1);
    addRange("Density", "density", 6, 28, 1);
    return sec;
  }

  if (layer.type === "ring") {
    sec.innerHTML = `<h4>Pulse Ring</h4>`;
    addColor("Color", "color");
    addRange("Radius", "radius", 60, 320, 5);
    addRange("Thickness", "thickness", 1, 18, 1);
    addRange("Segments", "segments", 1, 8, 1);
    addRange("Speed", "speed", 0.2, 4, 0.1);
    return sec;
  }

  if (layer.type === "particles") {
    sec.innerHTML = `<h4>Star Field</h4>`;
    addColor("Color", "color");
    addRange("Count", "count", 20, 220, 10);
    addRange("Speed", "speed", 0.1, 3, 0.1);
    addRange("Size", "size", 1, 7, 0.5);
    return sec;
  }

  if (layer.type === "video") {
    sec.innerHTML = `<h4>${t(state.lang, "labelClipSpeed")}</h4>`;
    const speed = layer.clipSpeed ?? 1;
    const r = document.createElement("div");
    r.className = "prop-row";
    r.innerHTML = `<label>Speed</label><input type="range" min="0.25" max="3" step="0.05" value="${speed}" /><span class="prop-val">${speed.toFixed(2)}×</span><span></span>`;
    const sl = r.querySelector("input");
    const vs = r.querySelector(".prop-val");
    const applyRate = (val) => {
      const rate = Math.max(0.25, Math.min(4, Number(val) || 1));
      layer.clipSpeed = rate;
      if (layer.mediaEl) layer.mediaEl.playbackRate = rate;
      sl.value = rate;
      vs.textContent = `${rate.toFixed(2)}×`;
      syncVideoElements();
      renderTimeline(state, timelineCallbacks);
    };
    sl.addEventListener("input", () => applyRate(sl.value));
    sec.appendChild(r);

    const pills = document.createElement("div");
    pills.style.cssText = "display:flex;gap:4px;margin-top:6px;flex-wrap:wrap;";
    [
      { label: "0.25×", val: 0.25 },
      { label: "0.5×", val: 0.5 },
      { label: "0.75×", val: 0.75 },
      { label: "1×", val: 1 },
      { label: "2×", val: 2 },
    ].forEach((p) => {
      const b = document.createElement("button");
      b.className = "sfx-btn";
      b.textContent = p.label;
      b.addEventListener("click", () => {
        applyRate(p.val);
        showToast(p.val < 1 ? `Slow Motion: ${p.label}` : `Speed: ${p.label}`);
      });
      pills.appendChild(b);
    });
    sec.appendChild(pills);
    return sec;
  }

  if (layer.type === "audio") {
    sec.innerHTML = `<h4>${t(state.lang, "groupSfx")}</h4>`;
    const vol = layer.params.volume ?? 85;
    const r = document.createElement("div");
    r.className = "prop-row";
    r.innerHTML = `<label>${t(state.lang, "labelVolume")}</label><input type="range" min="0" max="100" step="1" value="${vol}" /><span class="prop-val">${vol}%</span><span></span>`;
    const sl = r.querySelector("input");
    const vs = r.querySelector(".prop-val");
    sl.addEventListener("input", () => {
      const v = Number(sl.value);
      layer.params.volume = v;
      if (layer.mediaEl) layer.mediaEl.volume = v / 100;
      vs.textContent = `${v}%`;
    });
    sec.appendChild(r);
    const playBtn = document.createElement("button");
    playBtn.className = "btn btn-secondary";
    playBtn.style.width = "100%";
    playBtn.style.marginTop = "6px";
    playBtn.style.justifyContent = "center";
    playBtn.textContent = "▶ Preview SFX";
    playBtn.addEventListener("click", () => {
      if (layer.params.src) previewSFX(layer.params.src, (layer.params.volume ?? 85) / 100);
    });
    sec.appendChild(playBtn);
    return sec;
  }

  return null;
}

/* ---------- Direct Canvas Drag to Move Selected Layer ---------- */
function bindCanvasDrag() {
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let origX = 0;
  let origY = 0;

  previewCanvas.addEventListener("pointerdown", (e) => {
    const layer = getSelectedLayer();
    if (!layer) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    origX = getAnimatedProp(layer, "x", state.currentTime);
    origY = getAnimatedProp(layer, "y", state.currentTime);
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const layer = getSelectedLayer();
    if (!layer) return;
    const rect = previewCanvas.getBoundingClientRect();
    const scaleX = state.width / (rect.width || 1);
    const scaleY = state.height / (rect.height || 1);
    const nx = Math.round(origX + (e.clientX - startX) * scaleX);
    const ny = Math.round(origY + (e.clientY - startY) * scaleY);
    layer.x = nx;
    layer.y = ny;
    if (layer.keyframes?.x?.length) setOrUpdateKeyframe(layer, "x", state.currentTime, nx);
    if (layer.keyframes?.y?.length) setOrUpdateKeyframe(layer, "y", state.currentTime, ny);
    renderFrame(previewCanvas, state, state.currentTime);
  });

  window.addEventListener("pointerup", () => {
    if (dragging) {
      dragging = false;
      renderInspector();
    }
  });
}

/* ---------- Transport & Playback Loop ---------- */
function bindTransport() {
  document.getElementById("btnPlay").addEventListener("click", togglePlay);
  document.getElementById("btnStart").addEventListener("click", () => { state.currentTime = 0; syncVideoElements(); updateUI(false); });
  document.getElementById("btnEnd").addEventListener("click", () => { state.currentTime = state.duration; syncVideoElements(); updateUI(false); });
  document.getElementById("btnBack").addEventListener("click", () => { state.currentTime = Math.max(0, state.currentTime - 1 / state.fps); syncVideoElements(); updateUI(false); });
  document.getElementById("btnFwd").addEventListener("click", () => { state.currentTime = Math.min(state.duration, state.currentTime + 1 / state.fps); syncVideoElements(); updateUI(false); });
  document.getElementById("playSpeed").addEventListener("change", (e) => { state.speed = Number(e.target.value); });
}

function togglePlay() {
  state.playing = !state.playing;
  document.getElementById("btnPlay").textContent = state.playing ? "❚❚" : "▶";
  if (state.playing) {
    lastFrameWall = performance.now();
    loop();
  } else {
    cancelAnimationFrame(rafId);
    pauseVideos();
  }
}

function loop() {
  if (!state.playing) return;
  const now = performance.now();
  const dt = ((now - lastFrameWall) / 1000) * state.speed;
  lastFrameWall = now;
  state.currentTime += dt;

  if (state.currentTime >= state.duration) {
    if (state.loop) {
      state.currentTime = 0;
    } else {
      state.currentTime = state.duration;
      togglePlay();
    }
  }

  syncVideoElements();
  updateUI(false);
  rafId = requestAnimationFrame(loop);
}

function syncVideoElements() {
  for (const layer of state.layers) {
    if ((layer.type !== "video" && layer.type !== "audio") || !layer.mediaEl) continue;
    const media = layer.mediaEl;
    const inRange = layer.visible && state.currentTime >= layer.start && state.currentTime <= layer.end;
    if (inRange) {
      const rate = layer.type === "video" ? Math.max(0.25, Math.min(4, layer.clipSpeed ?? 1)) : 1;
      const offset = layer.type === "video" ? (layer.sourceOffset ?? 0) : 0;
      const effectiveRate = rate * state.speed;
      if (Math.abs(media.playbackRate - effectiveRate) > 0.01) {
        media.playbackRate = Math.max(0.0625, Math.min(4, effectiveRate));
      }
      const local = offset + (state.currentTime - layer.start) * rate;
      if (layer.type === "audio") {
        media.volume = Math.max(0, Math.min(1, (layer.params.volume ?? 85) / 100));
      }
      if (state.playing && media.paused) media.play().catch(() => {});
      if (!state.playing && !media.paused) media.pause();
      const dur = Number.isFinite(media.duration) && media.duration > 0 ? media.duration : null;
      if (Math.abs(media.currentTime - local) > 0.25) {
        if (layer.type === "video" && dur) {
          media.currentTime = local % dur;
        } else if (!dur || local < dur) {
          media.currentTime = local;
        }
      }
    } else if (!media.paused) {
      media.pause();
    }
  }
}

function pauseVideos() {
  for (const layer of state.layers) {
    if ((layer.type === "video" || layer.type === "audio") && layer.mediaEl && !layer.mediaEl.paused) {
      layer.mediaEl.pause();
    }
  }
}

/* ---------- Timeline Toolbar ---------- */
function bindTimelineControls() {
  document.getElementById("btnUndo").addEventListener("click", () => {
    if (!state.history.length) return showToast("Nothing to undo");
    const prev = state.history.pop();
    // Preserve media elements when restoring
    const elMap = new Map(state.layers.map((l) => [l.id, l.mediaEl]));
    state.layers = prev.map((l) => ({ ...l, mediaEl: elMap.get(l.id) }));
    updateUI(true);
    showToast("Undone");
  });

  document.getElementById("btnSplit").addEventListener("click", splitSelectedClip);
  document.getElementById("btnDuplicate").addEventListener("click", duplicateSelectedLayer);
  document.getElementById("btnDelete").addEventListener("click", deleteSelectedLayer);
  document.getElementById("btnAddKF").addEventListener("click", keyframeAllProps);
  document.getElementById("btnKeyframeAll").addEventListener("click", keyframeAllProps);

  document.getElementById("tlZoom").addEventListener("input", (e) => {
    state.zoom = Number(e.target.value);
    renderTimeline(state, timelineCallbacks);
  });

  document.getElementById("durationInput").addEventListener("change", (e) => {
    const val = Math.max(3, Math.min(120, Number(e.target.value) || 10));
    state.duration = val;
    document.getElementById("durationDisplay").textContent = formatTime(val);
    renderTimeline(state, timelineCallbacks);
  });
}

function splitSelectedClip() {
  const layer = getSelectedLayer();
  if (!layer) return showToast("Select a clip to split");
  if (state.currentTime <= layer.start + 0.2 || state.currentTime >= layer.end - 0.2) {
    return showToast("Move playhead inside the clip to split");
  }
  pushHistory(state);
  const rightCopy = JSON.parse(JSON.stringify({ ...layer, mediaEl: undefined }));
  rightCopy.id = uid(layer.type);
  if (layer.type === "video") {
    const rate = layer.clipSpeed ?? 1;
    rightCopy.sourceOffset = (layer.sourceOffset ?? 0) + (state.currentTime - layer.start) * rate;
  }
  rightCopy.start = state.currentTime;
  rightCopy.name = `${layer.name} (2)`;
  if (layer.mediaEl) rightCopy.mediaEl = layer.mediaEl;
  layer.end = state.currentTime;
  state.layers.push(rightCopy);
  state.selectedLayerId = rightCopy.id;
  showToast("Split clip at playhead");
  updateUI(true);
}

function duplicateSelectedLayer() {
  const layer = getSelectedLayer();
  if (!layer) return;
  pushHistory(state);
  const copy = JSON.parse(JSON.stringify({ ...layer, mediaEl: undefined }));
  copy.id = uid(layer.type);
  copy.name = `${layer.name} Copy`;
  copy.x += 30;
  copy.y += 20;
  if (layer.mediaEl) copy.mediaEl = layer.mediaEl;
  state.layers.push(copy);
  state.selectedLayerId = copy.id;
  showToast("Duplicated layer");
  updateUI(true);
}

function deleteSelectedLayer() {
  const idx = state.layers.findIndex((l) => l.id === state.selectedLayerId);
  if (idx === -1) return;
  pushHistory(state);
  state.layers.splice(idx, 1);
  state.selectedLayerId = state.layers.at(-1)?.id || null;
  showToast("Deleted layer");
  updateUI(true);
}

function keyframeAllProps() {
  const layer = getSelectedLayer();
  if (!layer) return showToast("Select a layer first!");
  pushHistory(state);
  ["x", "y", "scale", "rotation", "opacity"].forEach((prop) => {
    const val = getAnimatedProp(layer, prop, state.currentTime);
    setOrUpdateKeyframe(layer, prop, state.currentTime, Math.round(val));
  });
  showToast(`Added keyframes at ${formatTime(state.currentTime)}`);
  updateUI(true);
}

function bindCurveSelector() {
  document.getElementById("easingSelect").addEventListener("change", (e) => {
    const layer = getSelectedLayer();
    if (layer) layer.easing = e.target.value;
    drawEasingCurve(curveCanvas, e.target.value);
    renderFrame(previewCanvas, state, state.currentTime);
  });
}

function bindKeyboardShortcuts() {
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    } else if (e.key.toLowerCase() === "s" && !e.ctrlKey) {
      splitSelectedClip();
    } else if (e.key.toLowerCase() === "k") {
      keyframeAllProps();
    } else if (e.key === "Delete" || e.key === "Backspace") {
      deleteSelectedLayer();
    } else if (e.ctrlKey && e.key.toLowerCase() === "d") {
      e.preventDefault();
      duplicateSelectedLayer();
    } else if (e.ctrlKey && e.key.toLowerCase() === "z") {
      e.preventDefault();
      document.getElementById("btnUndo").click();
    }
  });
}

const timelineCallbacks = {
  onSelect: (id) => {
    state.selectedLayerId = id;
    updateUI(true);
  },
  onChange: () => updateUI(true),
  onScrubRender: () => renderFrame(previewCanvas, state, state.currentTime),
};

function updateUI(rebuildPanels) {
  document.getElementById("timecode").textContent = formatTime(state.currentTime);
  document.getElementById("durationDisplay").textContent = formatTime(state.duration);
  document.getElementById("playhead").style.left = `${state.currentTime * state.zoom}px`;
  renderFrame(previewCanvas, state, state.currentTime);

  if (rebuildPanels) {
    renderTimeline(state, timelineCallbacks);
    renderInspector();
    renderLayerList();
    drawEasingCurve(curveCanvas, getSelectedLayer()?.easing || "easeInOut");
  }
}

init();
