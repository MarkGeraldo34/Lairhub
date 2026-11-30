"use client";

import { useQueries, useQuery } from "@tanstack/react-query";

export const MIN_PHOTOS = 3;
export const MAX_PHOTOS = 12;
export const MIN_VIDEO_SECONDS = 8;
export const MAX_VIDEO_MB = 95;

export type Media = { photos: string[]; video: string; videoSeconds: number; houseRules?: string; hostName?: string };

/** On-chain listing uri looks like "media:<id>". Anything else (old listings) has no verified media. */
export function mediaId(uri: string): string | null {
  const m = /^media:([a-f0-9-]{36})$/.exec(uri);
  return m ? m[1] : null;
}

async function fetchMedia(id: string): Promise<Media | null> {
  const r = await fetch(`/api/media/m/${id}`);
  return r.ok ? ((await r.json()) as Media) : null;
}

export function useMedia(uri: string) {
  const id = mediaId(uri);
  return useQuery({ queryKey: ["media", id], queryFn: () => fetchMedia(id!), enabled: !!id, staleTime: 5 * 60_000 });
}

/** Resolve many listings at once. `ready` is false until every lookup has settled. */
export function useMediaMap(uris: string[]) {
  const results = useQueries({
    queries: uris.map((u) => {
      const id = mediaId(u);
      return { queryKey: ["media", id], queryFn: () => fetchMedia(id!), enabled: !!id, staleTime: 5 * 60_000 };
    }),
  });
  const map = new Map<string, Media | null>();
  uris.forEach((u, i) => map.set(u, mediaId(u) ? (results[i].data ?? null) : null));
  const ready = results.every((r) => r.isFetched || r.fetchStatus === "idle");
  return { map, ready };
}

/** Shrink a photo to ≤1600px JPEG in the browser so uploads are fast on mobile data. */
export async function compressPhoto(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error(`Can't read ${file.name}. Use a JPG, PNG or WebP photo.`);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.82));
  if (!blob) throw new Error("Could not process the photo");
  return blob;
}

export function videoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(v.duration);
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Can't read this video. Try an MP4 or MOV."));
    };
    v.src = url;
  });
}

/** PUT-style upload with progress (fetch can't report upload progress). */
export function upload(kind: "photo" | "video", body: Blob, onProgress: (p: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/media/upload?kind=${kind}`);
    xhr.setRequestHeader("content-type", body.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      try {
        const j = JSON.parse(xhr.responseText);
        xhr.status < 300 ? resolve(j.key) : reject(new Error(j.error || "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(body);
  });
}

export async function createManifest(
  photos: string[],
  video: string,
  videoSeconds: number,
  houseRules: string,
  hostName: string,
  phone: string,
  tgToken: string,
): Promise<string> {
  const r = await fetch("/api/media/manifest", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ photos, video, videoSeconds, houseRules, hostName, phone, tgToken }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Could not save media");
  return j.id as string;
}
