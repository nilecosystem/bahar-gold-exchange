import { Link } from "@tanstack/react-router";
import { BookOpen, Globe2, Calculator } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { isRedeemGuide } from "@/lib/ecosystem";
import type { ProductExtras } from "@/lib/gift-cards";

/** Trust details under a product: region availability, the public price formula and its redeem guide. */
export function GiftCardInfo({ extras }: { extras: ProductExtras | undefined }) {
  const { t } = useI18n();
  if (!extras) return null;
  return (
    <div className="mt-1 space-y-1 text-xs text-muted-foreground">
      {extras.requires_region && <p className="flex items-center gap-1"><Globe2 className="size-3.5 shrink-0 text-primary" />{t("giftAllRegions")}</p>}
      {extras.price_usd != null && (
        <p className="flex flex-wrap items-center gap-1">
          <Calculator className="size-3.5 shrink-0 text-primary" />{t("priceFormula")} ·{" "}
          <Link to="/rates" className="text-primary underline underline-offset-2">{t("seeRates")}</Link>
        </p>
      )}
      {isRedeemGuide(extras.redeem_guide) && (
        <p className="flex items-center gap-1">
          <BookOpen className="size-3.5 shrink-0 text-primary" />
          <Link to="/ecosystem/$page" params={{ page: extras.redeem_guide }} className="text-primary underline underline-offset-2">{t("redeemHowTo")}</Link>
        </p>
      )}
    </div>
  );
}
