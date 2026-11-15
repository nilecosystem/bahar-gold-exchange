REVOKE SELECT ON public.landing_settings FROM anon, authenticated;
GRANT SELECT (id, token_image_url, youtube_url, presale_open, updated_at, contract_network, contract_public) ON public.landing_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.landing_settings TO authenticated;
GRANT ALL ON public.landing_settings TO service_role;

CREATE OR REPLACE FUNCTION public.public_token_contract()
RETURNS TABLE(address text, network text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT contract_address, contract_network FROM public.landing_settings
  WHERE id = 1 AND contract_public AND contract_address IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.public_token_contract() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_token_contract() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_token_contract()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT contract_address FROM public.landing_settings
  WHERE id = 1 AND public.has_role(auth.uid(), 'admin')
$$;
REVOKE ALL ON FUNCTION public.admin_token_contract() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_token_contract() TO authenticated;