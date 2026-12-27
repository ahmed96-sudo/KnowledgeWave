import { readVideoMeta } from "@/lib/storage/video-meta";
import { ApiError } from "../errors";
import { http } from "./client";

export type UploadResult = { assetId: string; mimeType: string; durationSec: number; thumbnail?: string };
type Init = { assetId: string; uploadUrl: string; method: string; headers: Record<string, string> };

/** Why an upload failed, in the vocabulary the video field already shows (`type`, `empty`, `size`) plus a generic `failed`. */
export class UploadError extends Error {
  constructor(public reason: "type" | "empty" | "size" | "failed" | "cancelled") { super(reason); }
}

const REASONS = ["type", "empty", "size"] as const;
function toUploadError(err: unknown): UploadError {
  if (err instanceof DOMException && err.name === "AbortError") return new UploadError("cancelled");
  if (err instanceof ApiError && err.code === "validation" && Array.isArray(err.details)) {
    const m = (err.details[0] as { message?: string } | undefined)?.message;
    const reason = REASONS.find((r) => r === m);
    if (reason) return new UploadError(reason);
  }
  return new UploadError("failed");
}

/**
 * Videos can be 500 MB, but Next's rewrite refuses request bodies over 10 MB (it would have to buffer them), so the bytes go straight to
 * the API origin when NEXT_PUBLIC_UPLOAD_ORIGIN is set (e.g. http://localhost:4000, or https://api.example.com). That works because the
 * app and the API share a site, so the SameSite=Lax session cookie is still sent; the API's CORS allows the app's origin with credentials.
 * Without it the PUT uses the rewrite (fine for small files only).
 */
const UPLOAD_ORIGIN = (process.env.NEXT_PUBLIC_UPLOAD_ORIGIN ?? "").replace(/\/+$/, "");
export const uploadTarget = (uploadUrl: string) => (uploadUrl.startsWith("/") ? UPLOAD_ORIGIN + uploadUrl : uploadUrl);

/** Step 2: PUT the raw bytes with XHR (fetch has no upload progress), with the session cookie. */
function putFile(init: Init, file: File, onProgress: (percent: number) => void, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new UploadError("cancelled"));
    const xhr = new XMLHttpRequest();
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.open(init.method, uploadTarget(init.uploadUrl));
    xhr.withCredentials = true;
    for (const [k, v] of Object.entries(init.headers)) xhr.setRequestHeader(k, v);
    xhr.setRequestHeader("X-Requested-With", "fetch"); // CSRF header: the API answers 403 without it
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100))); };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let body: { error?: { code?: string; details?: unknown } } | null = null;
      try { body = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      reject(toUploadError(new ApiError((body?.error?.code as ApiError["code"]) ?? "internal", { details: body?.error?.details, status: xhr.status })));
    };
    xhr.onerror = () => reject(new UploadError("failed"));
    xhr.onabort = () => reject(new UploadError(signal?.aborted ? "cancelled" : "failed"));
    xhr.send(file);
  });
}

/**
 * Upload in 3 steps: ask for an upload slot, PUT the bytes (with progress), tell the server it is done.
 * Duration and the poster frame are read from the file in the browser first (the server has no ffprobe).
 */
export async function httpUploadVideo(file: File, onProgress: (percent: number) => void, signal?: AbortSignal): Promise<UploadResult> {
  const meta = await readVideoMeta(file).catch(() => ({ durationSec: 60, thumbnail: undefined as string | undefined }));
  let init: Init;
  try {
    init = await http<Init>("POST", "/uploads/videos", { fileName: file.name, mimeType: file.type, sizeBytes: file.size }, { signal });
  } catch (err) { throw toUploadError(err); }
  onProgress(0);
  await putFile(init, file, onProgress, signal);
  let done: UploadResult;
  try {
    done = await http<UploadResult>("POST", `/uploads/videos/${encodeURIComponent(init.assetId)}/complete`, { durationSec: meta.durationSec, thumbnail: meta.thumbnail }, { signal });
  } catch (err) { throw toUploadError(err); }
  onProgress(100);
  return { assetId: done.assetId, mimeType: done.mimeType, durationSec: done.durationSec, thumbnail: done.thumbnail ?? meta.thumbnail };
}

/** Where a lesson's uploaded video plays from (Range requests supported; the session cookie decides access). */
export const assetStreamUrl = (assetId: string) => `/api/assets/${encodeURIComponent(assetId)}/stream`;
