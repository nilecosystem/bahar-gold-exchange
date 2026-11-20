import { supabase } from "@/integrations/supabase/client";

export const SITE_FILES_BUCKET = "site-files";
export type UploadKind = "document" | "logo";

const RULES: Record<UploadKind, { types: string[]; maxBytes: number }> = {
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

/** ~10 years: the storage is private, so published files are shared through a long-lived signed link. */
const LINK_SECONDS = 60 * 60 * 24 * 365 * 10;

/** Admin-only upload (enforced by storage policies). Returns a public https link to the file. */
export async function uploadSiteFile(file: File, folder: string): Promise<string> {
  const path = uploadPath(folder, file.name);
  const { error } = await supabase.storage.from(SITE_FILES_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data, error: signError } = await supabase.storage.from(SITE_FILES_BUCKET).createSignedUrl(path, LINK_SECONDS);
  if (signError || !data?.signedUrl) throw signError ?? new Error("no_link");
  return data.signedUrl;
}
