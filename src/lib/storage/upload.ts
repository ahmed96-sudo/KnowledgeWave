import { saveVideoBlob } from "./video-store";

export type UploadResult = { assetId: string; mimeType: string; durationSec: number; thumbnail?: string };

const CHUNK = 4 * 1024 * 1024;

/** Duration and a poster frame from the file itself. Handles recorder files that report an infinite duration. */
export async function readVideoMeta(file: Blob): Promise<{ durationSec: number; thumbnail?: string }> {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    const once = (ev: string, ms = 8000) => new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`timeout ${ev}`)), ms);
      video.addEventListener(ev, () => { clearTimeout(t); resolve(); }, { once: true });
      video.addEventListener("error", () => { clearTimeout(t); reject(new Error("video error")); }, { once: true });
    });
    video.src = url;
    await once("loadedmetadata");

    let duration = video.duration;
    if (!Number.isFinite(duration)) {
      // MediaRecorder/WebM files have no duration header; seeking far forward makes the browser compute it.
      video.currentTime = 1e7;
      await once("durationchange").catch(() => undefined);
      duration = Number.isFinite(video.duration) ? video.duration : 0;
    }

    let thumbnail: string | undefined;
    try {
      video.currentTime = Math.min(1, Math.max(0, duration / 2));
      await once("seeked");
      const canvas = document.createElement("canvas");
      canvas.width = 480; canvas.height = 270;
      const ctx = canvas.getContext("2d");
      if (ctx && video.videoWidth) {
        // "cover" fit into 16:9
        const scale = Math.max(480 / video.videoWidth, 270 / video.videoHeight);
        const w = video.videoWidth * scale, h = video.videoHeight * scale;
        ctx.drawImage(video, (480 - w) / 2, (270 - h) / 2, w, h);
        thumbnail = canvas.toDataURL("image/jpeg", 0.7);
      }
    } catch { /* no poster frame: the course falls back to a placeholder */ }
    return { durationSec: Math.max(1, Math.round(duration)), thumbnail };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Mock upload: reads the file in slices (so progress is real work), stores it in IndexedDB, then extracts metadata.
 * With Express this becomes a presigned-URL upload; the caller only needs progress and the result.
 */
export async function uploadVideo(file: File, onProgress: (percent: number) => void): Promise<UploadResult> {
  const assetId = `asset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  let read = 0;
  for (let offset = 0; offset < file.size; offset += CHUNK) {
    await file.slice(offset, offset + CHUNK).arrayBuffer();
    read = Math.min(file.size, offset + CHUNK);
    onProgress(Math.round((read / file.size) * 70));
  }
  await saveVideoBlob(assetId, file);
  onProgress(85);
  const meta = await readVideoMeta(file).catch(() => ({ durationSec: 60, thumbnail: undefined as string | undefined }));
  onProgress(100);
  return { assetId, mimeType: file.type, ...meta };
}
