import { supabase } from "@/integrations/supabase/client";

/** Admin-triggered refresh of a scheduled price job; the route checks the admin's signed-in session. */
export async function adminRefresh(path: "/api/public/refresh-crypto" | "/api/public/refresh-prices") {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return;
  await fetch(path, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
}
