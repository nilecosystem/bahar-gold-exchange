import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Swaps the page's app manifest (e.g. to the admin app) while mounted and offers an install button. */
export function InstallApp({ manifest, icon }: { manifest?: string; icon?: string }) {
  const { t } = useI18n();
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const apple = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    const prev = link?.href, prevIcon = apple?.href;
    if (manifest && link) link.href = manifest;
    if (icon && apple) apple.href = icon;
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as PromptEvent); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      if (manifest && link && prev) link.href = prev;
      if (icon && apple && prevIcon) apple.href = prevIcon;
    };
  }, [manifest, icon]);
  if (installed) return null;
  if (evt) return <Button size="sm" variant="gold" onClick={async () => { await evt.prompt(); setEvt(null); }}><Download className="size-4" />{t("installApp")}</Button>;
  return <p className="text-xs text-muted-foreground">{ios ? t("installIos") : t("installHint")}</p>;
}
