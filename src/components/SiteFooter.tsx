import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import emblem from "@/assets/nili-emblem.webp";

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-12 border-t border-primary/25 bg-card/80">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-bold text-primary"><img src={emblem} alt="" width={28} height={28} loading="lazy" className="size-7 rounded-md" />{t("brand")}</div>
          <p className="text-muted-foreground">{t("footerAbout")}</p>
        </div>
        <nav className="flex flex-col gap-1">
          <Link to="/shop" className="text-muted-foreground hover:text-foreground">{t("navShop")}</Link>
          <Link to="/gold" className="text-muted-foreground hover:text-foreground">{t("navGold")}</Link>
          <Link to="/rates" className="text-muted-foreground hover:text-foreground">{t("navRates")}</Link>
          <Link to="/rules" className="text-muted-foreground hover:text-foreground">{t("navRules")}</Link>
        </nav>
        <div className="space-y-2 text-muted-foreground">
          <p>{t("footerContact")}</p>
          <p className="text-xs">{t("footerCopyright")}</p>
        </div>
      </div>
    </footer>
  );
}
