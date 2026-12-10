import { createFileRoute } from "@tanstack/react-router";
import { isSiteFilePath, SITE_FILES_BUCKET } from "@/lib/uploads";

/**
 * Serves an uploaded site file only while published content (visible token, published document,
 * visible menu link, site logo, public campaign…) uses it. The file is streamed through this route
 * on every request (no signed link), so unpublishing stops it opening immediately.
 */
export const Route = createFileRoute("/api/public/file/$")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = (params as { _splat?: string })._splat ?? "";
        const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
        if (!isSiteFilePath(path)) return notFound();
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: allowed, error } = await supabaseAdmin.rpc("site_file_is_public", { _path: path });
        if (error || allowed !== true) return notFound();
        const { data: blob, error: dlError } = await supabaseAdmin.storage.from(SITE_FILES_BUCKET).download(path);
        if (dlError || !blob) return notFound();
        // Streamed through this route on every request, so the publication check always applies.
        return new Response(blob, {
          status: 200,
          headers: {
            "Content-Type": blob.type || "application/octet-stream",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
