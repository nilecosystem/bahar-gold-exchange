import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const SITE_FILES_BUCKET = "site-files";
export type UploadKind = "document" | "logo" | "pdf";

const RULES: Record<UploadKind, { types: string[]; maxBytes: number }> = {
  pdf: { types: ["application/pdf"], maxBytes: 25 * 1024 * 1024 },
  document: { types: ["application/pdf", "image/png", "image/jpeg", "image/webp"], maxBytes: 25 * 1024 * 1024 },
  logo: { types: ["image/png", "image/jpeg", "image/webp"], maxBytes: 5 * 1024 * 1024 },
};

/** Returns null when the file may be uploaded, otherwise the reason it was refused. */
export function uploadProblem(file: { type: string; size: number }, kind: UploadKind): "type" | "size" | null {
  const r = RULES[kind];
  if (!r.types.includes(file.type)) return "type";
  if (file.size <= 0 || file.size > r.maxBytes) return "size";
  return null;
}

export const uploadAccept = (kind: UploadKind) => RULES[kind].types.join(",");

/** Safe storage path: folder/timestamp-random-name.ext (ASCII only). */
export function uploadPath(folder: string, name: string, now = Date.now(), rand = Math.random().toString(36).slice(2, 8)) {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) : "bin";
  const base = (dot > 0 ? name.slice(0, dot) : name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "file";
  const dir = folder.replace(/[^a-z0-9_-]/gi, "") || "misc";
  return `${dir}/${now}-${rand}-${base}.${ext || "bin"}`;
}

/** Site link for an uploaded file; it only opens while published content uses the file. */
export const SITE_FILE_PREFIX = "/api/public/file/";
export const siteFileUrl = (path: string) => `${SITE_FILE_PREFIX}${path}`;
const PATH_RE = /^[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+$/;
/** Storage path of a site-file link, or null for any other link. */
export function siteFilePath(url: string | null | undefined): string | null {
  if (!url?.startsWith(SITE_FILE_PREFIX)) return null;
  const path = url.slice(SITE_FILE_PREFIX.length);
  return PATH_RE.test(path) && !path.includes("..") ? path : null;
}
export const isSiteFilePath = (path: string) => PATH_RE.test(path) && !path.includes("..");

/** Admin-only upload (enforced by storage policies). Returns the site link to the file. */
export async function uploadSiteFile(file: File, folder: string): Promise<string> {
  const path = uploadPath(folder, file.name);
  const { error } = await supabase.storage.from(SITE_FILES_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return siteFileUrl(path);
}

/**
 * For admin previews of unpublished content: swaps a site-file link for a one-minute signed link
 * (storage policies only allow admins). Other links, and non-admin callers, keep the given link.
 */
export function useSiteFileSrc(url: string | null | undefined, enabled = true) {
  const [src, setSrc] = useState(url ?? null);
  useEffect(() => {
    setSrc(url ?? null);
    const path = siteFilePath(url);
    if (!enabled || !path) return;
    let live = true;
    let objectUrl: string | null = null;
    // Download with the admin's own session (storage RLS re-checks the role) and preview a local
    // blob, so no reusable storage link is ever issued.
    void supabase.storage.from(SITE_FILES_BUCKET).download(path).then(({ data }) => {
      if (!live || !data) return;
      objectUrl = URL.createObjectURL(data);
      setSrc(objectUrl);
    });
    return () => { live = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [url, enabled]);
  return src;
}
