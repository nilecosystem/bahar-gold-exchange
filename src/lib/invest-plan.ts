export type PlanDraft = { asset: string; name_fa: string; name_en: string; apy: string; lock: string; min: string; sort: string };

export function isValidPlanDraft(draft: PlanDraft) {
  return !!draft.asset.trim() && !!draft.name_fa.trim() && !!draft.name_en.trim()
    && (draft.apy === "" || (Number.isFinite(Number(draft.apy)) && Number(draft.apy) >= 0))
    && Number.isInteger(Number(draft.lock)) && Number(draft.lock) >= 0
    && (draft.min === "" || (Number.isFinite(Number(draft.min)) && Number(draft.min) >= 0))
    && Number.isInteger(Number(draft.sort));
}