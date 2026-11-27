/** Payment receipt files: private bucket, stored under the uploader's own folder (enforced by storage RLS). */
import { supabase } from "@/integrations/supabase/client";

export const RECEIPT_BUCKET = "payment-receipts";
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;

/** Validates type/size; returns an error key or null. */
export function receiptFileError(file: { type: string; size: number }): "receiptType" | "receiptSize" | null {
  if (!(RECEIPT_TYPES as readonly string[]).includes(file.type)) return "receiptType";
  if (file.size <= 0 || file.size > RECEIPT_MAX_BYTES) return "receiptSize";
  return null;
}

/** Uploads to <uid>/<random>.<ext> and returns the storage path. */
export async function uploadReceipt(file: File): Promise<string> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("not_signed_in");
  const ext = file.type === "application/pdf" ? "pdf" : file.type.split("/")[1] ?? "jpg";
  const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(RECEIPT_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

export async function receiptUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(RECEIPT_BUCKET).createSignedUrl(path, 300);
  return data?.signedUrl ?? null;
}
