import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { sitemapPathForLocation, sitemapStaticPaths, sitemapXML, isSitemapRouteIncluded, type SitemapEntry } from "@/lib/sitemap";
import { ecosystemPages } from "@/lib/ecosystem";

const BASE_URL = "https://www.nileecosystem.com";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));

        // Ecosystem info, legal and redeem-guide pages come from a code registry.
        const ecoId = "/ecosystem/$page";
        if (isSitemapRouteIncluded(router.routesById[ecoId])) {
          for (const page of Object.keys(ecosystemPages)) {
            const location = router.buildLocation({ to: "/ecosystem/$page", params: { page }, search: () => ({}), hash: "" });
            const path = sitemapPathForLocation(router, location, ecoId);
            if (path) entries.push({ path });
          }
        }

        // Public token pages: same filters as the token directory (visible, not draft).
        const tokenId = "/tokens/$symbol";
        if (isSitemapRouteIncluded(router.routesById[tokenId])) {
          const { createClient } = await import("@supabase/supabase-js");
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
          const supabase = createClient(process.env["SUPABASE_URL"]!, key, {
            auth: { persistSession: false, autoRefreshToken: false },
            global: {
              fetch: (input, init) => {
                const headers = new Headers(init?.headers);
                // Opaque sb_ keys are not JWTs; send apikey without the default bearer.
                if (key.startsWith("sb_") && headers.get("Authorization") === "Bearer " + key) headers.delete("Authorization");
                headers.set("apikey", key);
                return fetch(input, { ...init, headers });
              },
            },
          });
          const pageSize = 1000;
          for (let offset = 0; ; ) {
            const { data, error } = await supabase.from("tokens").select("symbol").eq("visible", true).neq("status", "draft")
              .order("id").range(offset, offset + pageSize - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data) {
              const location = router.buildLocation({ to: "/tokens/$symbol", params: { symbol: row.symbol }, search: () => ({}), hash: "" });
              const path = sitemapPathForLocation(router, location, tokenId);
              if (path) entries.push({ path });
            }
            offset += data.length;
          }
        }

        if (entries.length === 0) {
          return new Response(
            'No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting "exclude-subtree" on the root excludes the entire site.',
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
