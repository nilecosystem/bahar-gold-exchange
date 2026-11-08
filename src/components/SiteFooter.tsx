import { MenuLink, useMenu } from "@/lib/menu";
import { useI18n } from "@/lib/i18n";
import emblem from "@/assets/nile-logo.jpg.asset.json";

export function SiteFooter() {
  const { t } = useI18n();
  const menu = useMenu("footer");
  return (
    <footer className="mt-12 border-t border-primary/25 bg-card/80">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-bold text-primary"><img src={emblem.url} alt="" width={28} height={28} loading="lazy" className="size-7 rounded-md" />{t("brand")}</div>
          <p className="text-muted-foreground">{t("footerAbout")}</p>
        </div>
        <nav className="flex flex-col gap-1">
          {menu.map((m) => <MenuLink key={m.id} item={m} className="text-muted-foreground hover:text-foreground" />)}
        </nav>
        <div className="space-y-2 text-muted-foreground">
          <p>{t("footerContact")}</p>
          <p className="text-xs">{t("footerCopyright")}</p>
        </div>
      </div>
    </footer>
  );
}
