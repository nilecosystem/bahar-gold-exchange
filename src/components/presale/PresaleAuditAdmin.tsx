import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, useI18n } from "@/lib/i18n";
import { PRESALE_AUDIT_ENTITIES, changedFields, downloadCsv, presaleAuditQuery, profilesMapQuery } from "@/lib/presale";
import { Field, card, sel } from "./shared";

export function PresaleAuditAdmin() {
  const { t, lang } = useI18n();
  const { data: rows = [] } = useQuery(presaleAuditQuery);
  const { data: users } = useQuery(profilesMapQuery);
  const [entity, setEntity] = useState("all");
  const list = useMemo(() => rows.filter((r) => entity === "all" || r.entity === entity), [rows, entity]);
  const who = (id: string | null) => (id ? users?.get(id)?.email ?? id.slice(0, 8) : t("slSystem"));
  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">{t("slAudit")}</h2>
      <div className="flex flex-wrap items-end gap-2">
        <Field label={t("slEntity")} htmlFor="au-e"><select id="au-e" className={sel} value={entity} onChange={(e) => setEntity(e.target.value)}><option value="all">{t("slAll")}</option>{PRESALE_AUDIT_ENTITIES.map((e) => <option key={e} value={e}>{e}</option>)}</select></Field>
        <Button variant="outline" disabled={!list.length} onClick={() => downloadCsv(`presale-audit-${new Date().toISOString().slice(0, 10)}.csv`, list.map((r) => ({ at: r.created_at, actor: who(r.actor), entity: r.entity, entity_id: r.entity_id, fields: changedFields(r.changes).join(" "), changes: r.changes })))}><Download />{t("slExport")}</Button>
      </div>
      {list.length === 0 ? <p className="text-sm text-muted-foreground">{t("lcAuditEmpty")}</p> : (
        <ul className="divide-y divide-border text-sm">
          {list.map((r) => (
            <li key={r.id} className="flex flex-wrap gap-x-3 gap-y-1 py-2">
              <span dir="ltr" className="font-mono text-xs">{r.entity}</span>
              <span dir="ltr" className="text-xs text-muted-foreground">{changedFields(r.changes).slice(0, 8).join(", ")}</span>
              <span className="ms-auto text-xs text-muted-foreground">{who(r.actor)} · {formatDate(r.created_at, lang)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
