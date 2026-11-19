DROP POLICY "public read" ON public.launch_controls;
REVOKE SELECT ON public.launch_controls FROM anon;
CREATE POLICY "admin read" ON public.launch_controls FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

DROP POLICY "public read" ON public.waitlist_regions;
REVOKE SELECT ON public.waitlist_regions FROM anon;
CREATE POLICY "admin read" ON public.waitlist_regions FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.waitlist_region_list() RETURNS TABLE(key text, name_fa text, name_en text, open boolean, sort int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT r.key, r.name_fa, r.name_en, r.open, r.sort FROM public.waitlist_regions r ORDER BY r.sort, r.key
$$;
REVOKE ALL ON FUNCTION public.waitlist_region_list() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.waitlist_region_list() TO anon, authenticated;