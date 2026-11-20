CREATE POLICY "Admins read site files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'site-files' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins upload site files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'site-files' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update site files" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'site-files' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'site-files' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete site files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'site-files' AND public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.landing_settings ADD COLUMN IF NOT EXISTS site_logo_url text;