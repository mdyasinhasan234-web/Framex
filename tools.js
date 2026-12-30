// FrameX — 100% Offline Mic Voiceover Recorder & One-Click Thumbnail Maker

export class VoiceoverRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.chunks = [];
    this.stream = null;
    this.recording = false;
    this.startTime = 0;
  }

  async toggle(onStart, onStop, onError) {
    if (this.recording) {
      this.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      onError("Microphone access is not available in this browser.");
      return;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.chunks = [];
      this.mediaRecorder = new MediaRecorder(this.stream);
      this.startTime = performance.now();

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.chunks.push(e.data);
      };

      this.mediaRecorder.onstop = () => {
        const duration = Math.max(0.5, (performance.now() - this.startTime) / 1000);
        const blob = new Blob(this.chunks, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        this.cleanup();
        onStop({ url, blob, duration });
      };

      this.mediaRecorder.start();
      this.recording = true;
      onStart();
    } catch (err) {
      this.cleanup();
      onError(err?.message || "Could not start microphone.");
    }
  }

  stop() {
    if (this.mediaRecorder && this.recording) {
      this.recording = false;
      this.mediaRecorder.stop();
    }
  }

  cleanup() {
    this.recording = false;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }
}

export function exportThumbnailPNG(sourceCanvas, { title, badge, accent, projectName }) {
  const out = document.createElement("canvas");
  out.width = 1280;
  out.height = 720;
  const ctx = out.getContext("2d");

  // Draw current frame scaled cleanly to 1280x720 with punchy contrast
  ctx.filter = "contrast(116%) saturate(122%)";
  ctx.drawImage(sourceCanvas, 0, 0, 1280, 720);
  ctx.filter = "none";

  // Cinematic bottom-to-top dark gradient for crisp headline readability
  const grad = ctx.createLinearGradient(0, 260, 0, 720);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(4,7,15,0.88)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  // Subtle accent frame border
  ctx.strokeStyle = accent || "#22d3ee";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 1270, 710);

  // Badge pill (e.g. "NEW" / "PRO")
  if (badge && badge.trim()) {
    const label = badge.trim().toUpperCase();
    ctx.font = '800 30px "Inter", "Segoe UI", sans-serif';
    const bw = ctx.measureText(label).width + 44;
    ctx.fillStyle = accent || "#22d3ee";
    roundRect(ctx, 64, 442, bw, 54, 12);
    ctx.fill();
    ctx.fillStyle = "#061018";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 86, 470);
  }

  // Bold YouTube-style Thumbnail Headline with stroke + shadow
  const text = (title && title.trim()) || "FRAMEX PRO";
  ctx.font = '900 92px "Inter", "Segoe UI", sans-serif';
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.lineWidth = 14;
  ctx.strokeStyle = "#05070c";
  ctx.shadowColor = "rgba(0,0,0,0.75)";
  ctx.shadowBlur = 24;
  ctx.strokeText(text, 64, 615, 1152);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, 64, 615, 1152);

  // Trigger download
  const link = document.createElement("a");
  const safe = (projectName || "framex").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  link.download = `${safe}-thumbnail.png`;
  link.href = out.toDataURL("image/png");
  link.click();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
