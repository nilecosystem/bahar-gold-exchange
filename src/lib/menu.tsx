import { PdfDocumentLink } from "@/components/PdfDocumentLink";
import { siteFilePath } from "@/lib/uploads";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export type MenuItem = { id: string; location: string; footer_group: string; label_fa: string; label_en: string; href: string; sort: number; visible: boolean };

export const useMenu = (location: "header" | "footer") =>
  useQuery({
    queryKey: ["menu", location],
    queryFn: async () => ((await supabase.from("menu_items").select("*").eq("location", location).eq("visible", true).order("sort")).data ?? []) as MenuItem[],
  }).data ?? [];

/** Admin-defined link: internal paths use client navigation, external URLs open normally. */
export function MenuLink({ item, className, activeClassName }: { item: MenuItem; className: string; activeClassName?: string }) {
  const { lang } = useI18n();
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  // Uploaded files (/api/public/file/…) are served by the server, so they open like external links.
  const contact = /^(mailto|tel):/.test(item.href);
  const external = /^https?:\/\//.test(item.href) || item.href.startsWith("/api/");
  const active = !external && !contact && (item.href === "/" ? path === "/" : path.startsWith(item.href));
  if (siteFilePath(item.href)?.toLowerCase().endsWith(".pdf")) return <PdfDocumentLink url={item.href} title={lang === "fa" ? item.label_fa : item.label_en} className={className}>{lang === "fa" ? item.label_fa : item.label_en}</PdfDocumentLink>;
  return (
    <a
      href={item.href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={active && activeClassName ? activeClassName : className}
      onClick={(e) => { if (!external && !contact && !e.metaKey && !e.ctrlKey) { e.preventDefault(); router.history.push(item.href); } }}
    >
      {lang === "fa" ? item.label_fa : item.label_en}
    </a>
  );
}
