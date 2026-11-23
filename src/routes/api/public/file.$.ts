import { createFileRoute } from "@tanstack/react-router";
import { isSiteFilePath, SITE_FILES_BUCKET } from "@/lib/uploads";

/**
 * Serves an uploaded site file only while published content (visible token, published document,
 * visible menu link, site logo, public campaign…) uses it. Each visit gets a 10-minute signed link,
 * so unpublishing or replacing a file stops it opening.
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
        const { data } = await supabaseAdmin.storage.from(SITE_FILES_BUCKET).createSignedUrl(path, 600);
        if (!data?.signedUrl) return notFound();
        return new Response(null, { status: 302, headers: { Location: data.signedUrl, "Cache-Control": "private, max-age=300" } });
      },
    },
  },
});
