import { useQuery } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n";
import { launchControlsQuery } from "@/lib/launch";
import { approvalsQuery } from "@/lib/presale";
import { CampaignsAdmin } from "./CampaignsAdmin";
import { ApprovalsAdmin } from "./ApprovalsAdmin";
import { PresaleOrdersAdmin } from "./PresaleOrdersAdmin";
import { AllocationsAdmin } from "./AllocationsAdmin";
import { VestingAdmin } from "./VestingAdmin";
import { PresaleSettingsAdmin } from "./PresaleSettingsAdmin";
import { PresaleAuditAdmin } from "./PresaleAuditAdmin";

/** Admin → Token sales: campaigns, phases, approvals, orders, verification, allocations, vesting, settings and change history. */
export function PresaleAdmin() {
  const { t } = useI18n();
  const { data: lc } = useQuery(launchControlsQuery);
  const { data: approvals = [] } = useQuery(approvalsQuery);
  const pending = approvals.filter((a) => a.decision === "pending").length;
  return (
    <div className="space-y-4">
      <p className="flex gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>{t("slIntro")} <b className={lc?.presale_sales_enabled ? "text-primary" : "text-foreground"}>{lc?.presale_sales_enabled ? t("slSalesOn") : t("slSalesOff")}</b></span>
      </p>
      <Tabs defaultValue="campaigns">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="campaigns">{t("slCampaigns")}</TabsTrigger>
          <TabsTrigger value="approvals">{t("slApprovals")}{pending > 0 && ` (${pending})`}</TabsTrigger>
          <TabsTrigger value="orders">{t("slOrders")}</TabsTrigger>
          <TabsTrigger value="allocations">{t("slAllocations")}</TabsTrigger>
          <TabsTrigger value="vesting">{t("slVesting")}</TabsTrigger>
          <TabsTrigger value="settings">{t("slSettings")}</TabsTrigger>
          <TabsTrigger value="audit">{t("slAudit")}</TabsTrigger>
        </TabsList>
        <TabsContent value="campaigns"><CampaignsAdmin /></TabsContent>
        <TabsContent value="approvals"><ApprovalsAdmin /></TabsContent>
        <TabsContent value="orders"><PresaleOrdersAdmin /></TabsContent>
        <TabsContent value="allocations"><AllocationsAdmin /></TabsContent>
        <TabsContent value="vesting"><VestingAdmin /></TabsContent>
        <TabsContent value="settings"><PresaleSettingsAdmin /></TabsContent>
        <TabsContent value="audit"><PresaleAuditAdmin /></TabsContent>
      </Tabs>
    </div>
  );
}
