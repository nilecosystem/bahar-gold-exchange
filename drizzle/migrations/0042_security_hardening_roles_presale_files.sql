-- 1) No automatic admin for the first sign-up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
begin
  insert into public.profiles (id, email, full_name) values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end $function$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 2) has_role only answers about the calling user
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  select _user_id is not null
     and _user_id = auth.uid()
     and exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$function$;

-- 3) Internal presale aggregates are not callable by clients
REVOKE EXECUTE ON FUNCTION public.presale_phase_used(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.presale_phase_sold(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.presale_phase_used(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.presale_phase_sold(uuid) TO service_role;

-- 4) Products: active rows, own-order rows, or admin
DROP POLICY IF EXISTS "public read" ON public.products;
CREATE POLICY "active or own or admin read" ON public.products FOR SELECT TO anon, authenticated
USING (
  active
  OR public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.orders o WHERE o.sku = products.sku AND o.user_id = auth.uid())
);

-- 5) KYC levels: active rows or admin
DROP POLICY IF EXISTS "kyc_levels_public_read" ON public.kyc_levels;
CREATE POLICY "kyc_levels_active_read" ON public.kyc_levels FOR SELECT TO anon, authenticated
USING (active OR public.has_role(auth.uid(), 'admin'));

-- 6) Uploaded files are served through /api/public/file/<path> while referenced by published content
ALTER TABLE public.token_documents DROP CONSTRAINT IF EXISTS token_documents_url_check;
ALTER TABLE public.token_documents ADD CONSTRAINT token_documents_url_check
  CHECK (url IS NULL OR url ~ '^https://' OR url ~ '^/api/public/file/[A-Za-z0-9_-]+/[A-Za-z0-9._-]+$');
ALTER TABLE public.presale_campaigns DROP CONSTRAINT IF EXISTS presale_campaigns_image_url_check;
ALTER TABLE public.presale_campaigns ADD CONSTRAINT presale_campaigns_image_url_check
  CHECK (image_url IS NULL OR image_url ~ '^https://' OR image_url ~ '^/api/public/file/[A-Za-z0-9_-]+/[A-Za-z0-9._-]+$');

CREATE OR REPLACE FUNCTION public.site_file_is_public(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  WITH u AS (SELECT '/api/public/file/' || _path AS url)
  SELECT _path ~ '^[A-Za-z0-9_-]+/[A-Za-z0-9._-]+$' AND (
       EXISTS (SELECT 1 FROM public.tokens t, u WHERE t.visible AND t.image_url = u.url)
    OR EXISTS (SELECT 1 FROM public.token_documents d LEFT JOIN public.tokens t ON t.id = d.token_id, u
               WHERE d.published AND d.url = u.url AND (d.token_id IS NULL OR t.visible))
    OR EXISTS (SELECT 1 FROM public.landing_settings s, u WHERE s.token_image_url = u.url OR s.site_logo_url = u.url)
    OR EXISTS (SELECT 1 FROM public.menu_items m, u WHERE m.visible AND m.href = u.url)
    OR EXISTS (SELECT 1 FROM public.presale_campaigns c JOIN public.tokens t ON t.id = c.token_id, u
               WHERE c.visible AND NOT c.sandbox AND t.visible AND c.image_url = u.url)
    OR EXISTS (SELECT 1 FROM public.landing_items li, u WHERE li.visible AND li.image_url = u.url)
    OR EXISTS (SELECT 1 FROM public.products p, u WHERE p.active AND p.image_url = u.url)
    OR EXISTS (SELECT 1 FROM public.categories c2, u WHERE c2.active AND c2.image_url = u.url)
  )
$function$;
REVOKE EXECUTE ON FUNCTION public.site_file_is_public(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.site_file_is_public(text) TO service_role;