import { useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/client";
import { useAuth } from "@/design-system/nile-ecosystem-hub-4e3982/lib/auth";
import { normaliseReferralCode, REFERRAL_STORAGE_KEY } from "@/design-system/nile-ecosystem-hub-4e3982/lib/nile";

// Attaches a referral code saved from a /auth?ref=CODE link, once, after sign-in.
export function ReferralAutoClaim() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    const code = normaliseReferralCode(localStorage.getItem(REFERRAL_STORAGE_KEY));
    if (!code) return;
    supabase.rpc("claim_referral", { _code: code }).then(({ error }) => {
      localStorage.removeItem(REFERRAL_STORAGE_KEY);
      if (!error) toast.success("Referral code added to your account");
    });
  }, [user]);
  return null;
}
