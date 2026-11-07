import { createFileRoute } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/support")({
  head: () => storePageHead("پشتیبانی", "ارسال درخواست و پیگیری پاسخ پشتیبانی فروشگاه سکه بهار."),
  component: Support,
});

function Support() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const { data } = useQuery({
    queryKey: ["my-tickets", user.id],
    queryFn: async () => (await supabase.from("tickets").select("*").eq("user_id", user.id).order("created_at", { ascending: false })).data ?? [],
  });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("tickets").insert({ subject: subject.trim(), message: message.trim(), user_id: user.id });
    if (error) { toast.error(t("genericError")); return; }
    setSubject(""); setMessage("");
    toast.success(t("saved"));
    qc.invalidateQueries({ queryKey: ["my-tickets"] });
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold">{t("navSupport")}</h1>
      <form onSubmit={send} className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="space-y-1"><Label htmlFor="s">{t("subject")}</Label><Input id="s" maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} required /></div>
        <div className="space-y-1"><Label htmlFor="m">{t("message")}</Label><Textarea id="m" maxLength={4000} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} required /></div>
        <Button variant="gold">{t("send")}</Button>
      </form>
      <div className="mt-6 space-y-3">
        {data?.length === 0 && <p className="text-muted-foreground">{t("noTickets")}</p>}
        {data?.map((tk) => (
          <article key={tk.id} className="rounded-xl border border-border bg-card p-4">
            <h2 className="font-semibold">{tk.subject}</h2>
            <p className="text-xs text-muted-foreground">{formatDate(tk.created_at, lang)}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{tk.message}</p>
            {tk.reply && <p className="mt-3 rounded-md bg-muted p-3 text-sm"><b>{t("reply")}:</b> {tk.reply}</p>}
          </article>
        ))}
      </div>
    </main>
  );
}
