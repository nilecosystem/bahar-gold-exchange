import { createClient } from "@supabase/supabase-js";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** True when the bearer token belongs to a signed-in administrator (checked as that user, not with admin rights). */
export async function isAdminRequest(request: Request) {
  const token = /^Bearer ([^\s,]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!token || !key || !url) return false;
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data: auth } = await db.auth.getUser(token);
  if (!auth.user) return false;
  const { data } = await db.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
  return data === true;
}

/** Scheduled job or signed-in admin; returns a 401 Response for anyone else. */
export async function requireCronOrAdmin(request: Request): Promise<Response | null> {
  const cronFailure = await authenticateCronRequest(request);
  if (!cronFailure) return null;
  return (await isAdminRequest(request)) ? null : new Response("Unauthorized", { status: 401 });
}
