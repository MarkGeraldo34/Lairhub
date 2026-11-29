import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The small slice of the Cloudflare R2 API this app uses. */
export interface R2Obj {
  size: number;
  httpEtag: string;
  httpMetadata?: { contentType?: string };
}
export interface R2ObjBody extends R2Obj {
  body: ReadableStream;
  json<T>(): Promise<T>;
}
export interface R2Bucket {
  head(key: string): Promise<R2Obj | null>;
  get(key: string, opts?: { range?: { offset: number; length: number } }): Promise<R2ObjBody | null>;
  put(key: string, value: ReadableStream | ArrayBuffer | string, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
}

export const MIN_PHOTOS = 3;
export const MAX_PHOTOS = 12;
export const MIN_VIDEO_SECONDS = 8;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
// Cloudflare Workers accept request bodies up to 100 MB on Free/Pro plans.
export const MAX_VIDEO_BYTES = 95 * 1024 * 1024;

export const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };

export const FILE_KEY = /^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm|mov)$/;
export const MANIFEST_ID = /^[a-f0-9-]{36}$/;

export function bucket(): R2Bucket {
  const env = getCloudflareContext().env as unknown as { MEDIA?: R2Bucket };
  if (!env.MEDIA) throw new Error("MEDIA bucket binding is missing");
  return env.MEDIA;
}
