import { isHttpMode } from "@/lib/api";
import { httpUploadVideo } from "@/lib/api/http/upload";
import { saveVideoBlob } from "./video-store";
import { readVideoMeta } from "./video-meta";

export { readVideoMeta };
import { UploadError } from "@/lib/api/http/upload";
export { UploadError };

export type UploadResult = { assetId: string; mimeType: string; durationSec: number; thumbnail?: string };

const CHUNK = 4 * 1024 * 1024;

/**
 * Mock upload: reads the file in slices (so progress is real work), stores it in IndexedDB, then extracts metadata.
 * With Express this becomes a presigned-URL upload; the caller only needs progress and the result.
 */
async function mockUploadVideo(file: File, onProgress: (percent: number) => void, signal?: AbortSignal): Promise<UploadResult> {
  const assetId = `asset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  let read = 0;
  for (let offset = 0; offset < file.size; offset += CHUNK) {
    if (signal?.aborted) throw new UploadError("cancelled");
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

/** Mock mode stores the file in IndexedDB; http mode uploads it to the backend (3 steps, real progress). Same signature either way. */
export const uploadVideo: (file: File, onProgress: (percent: number) => void, signal?: AbortSignal) => Promise<UploadResult> = isHttpMode ? httpUploadVideo : mockUploadVideo;
