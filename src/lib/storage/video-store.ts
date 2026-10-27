import { del, get, keys, set } from "idb-keyval";

/**
 * Mock file storage for instructor-uploaded videos: blobs live in IndexedDB (localStorage is far too small).
 * A lesson's `{ type: "upload", assetId }` points at an entry here. Express + S3/R2 will replace this;
 * the player only needs a playable URL either way.
 */
const key = (assetId: string) => `kw-video:${assetId}`;

export const saveVideoBlob = (assetId: string, blob: Blob) => set(key(assetId), blob);
export const getVideoBlob = (assetId: string) => get<Blob>(key(assetId));
export const deleteVideoBlob = (assetId: string) => del(key(assetId));
export const listVideoAssets = async () => (await keys()).map(String).filter((k) => k.startsWith("kw-video:")).map((k) => k.slice(9));
