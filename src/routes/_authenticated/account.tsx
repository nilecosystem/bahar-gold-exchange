import { createFileRoute } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KycLadder } from "@/components/KycLadder";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { errorText, useI18n, type DictKey } from "@/lib/i18n";
import { isValidCard, isValidMobile, isValidNationalId, normalizeDigits } from "@/lib/validators";

export const Route = createFileRoute("/_authenticated/account")({
  staticData: { sitemap: false },
  head: () => storePageHead("Account & Verification", "Your NILE Ecosystem account details and identity verification for buying digital products."),
  component: Account,
});

function Account() {
  const { t } = useI18n();
  const { user } = Route.useRouteContext();
  const [f, setF] = useState({ full_name: "", mobile: "", national_id: "", card_number: "" });
  const [status, setStatus] = useState<string>("none");
  const [note, setNote] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("*").eq("id", user.id).single().then(({ data }) => {
      if (!data) return;
      setF({ full_name: data.full_name ?? "", mobile: data.mobile ?? "", national_id: data.national_id ?? "", card_number: data.card_number ?? "" });
      setStatus(data.kyc_status);
      setLevel(data.kyc_level);
      setNote(data.kyc_note);
    });
  }, [user.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = { ...f, mobile: normalizeDigits(f.mobile), national_id: normalizeDigits(f.national_id), card_number: normalizeDigits(f.card_number) };
    if (!v.full_name.trim()) { toast.error(t("invalid_name")); return; }
    if (!isValidMobile(v.mobile)) { toast.error(t("invalid_mobile")); return; }
    if (!isValidNationalId(v.national_id)) { toast.error(t("invalid_national_id")); return; }
    if (!isValidCard(v.card_number)) { toast.error(t("invalid_card")); return; }
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ ...v, kyc_status: "pending" }).eq("id", user.id);
    setBusy(false);
    if (error) { toast.error(errorText(error.message, t)); return; }
    setStatus("pending");
    toast.success(t("saved"));
  };

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <div className="mb-2 flex items-center gap-3">
        <h1 className="text-2xl font-bold">{t("kycTitle")}</h1>
        <Badge variant={status === "approved" ? "default" : "secondary"}>{t(`kyc_${status}` as DictKey)}</Badge>
      </div>
      <p className="mb-2 text-sm text-muted-foreground">{t("kycHelp")}</p>
      <div className="mb-6 space-y-2"><p className="text-sm font-semibold">{t("yourLevelNow")}: {level}</p><KycLadder current={level} /></div>
      {note && status === "rejected" && <p className="mb-4 rounded-md border border-destructive p-3 text-sm">{note}</p>}
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div className="space-y-1"><Label htmlFor="fn">{t("fullName")}</Label><Input id="fn" value={f.full_name} onChange={set("full_name")} /></div>
        <div className="space-y-1"><Label htmlFor="mo">{t("mobile")}</Label><Input id="mo" dir="ltr" inputMode="numeric" placeholder="09xxxxxxxxx" value={f.mobile} onChange={set("mobile")} /></div>
        <div className="space-y-1"><Label htmlFor="ni">{t("nationalId")}</Label><Input id="ni" dir="ltr" inputMode="numeric" maxLength={10} value={f.national_id} onChange={set("national_id")} /></div>
        <div className="space-y-1"><Label htmlFor="cn">{t("cardNumber")}</Label><Input id="cn" dir="ltr" inputMode="numeric" maxLength={19} value={f.card_number} onChange={set("card_number")} /></div>
        <Button variant="gold" className="w-full" disabled={busy || status === "pending"}>{status === "pending" ? t("kyc_pending") : t("submitKyc")}</Button>
      </form>
    </main>
  );
}
