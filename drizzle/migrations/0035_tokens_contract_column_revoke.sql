REVOKE SELECT ON public.tokens FROM anon, authenticated;
GRANT SELECT (id,symbol,name,network,standard,decimals,max_supply,status,visible,description_fa,description_en,image_url,contract_public,sort,created_at,updated_at) ON public.tokens TO anon, authenticated;
REVOKE ALL ON FUNCTION public.token_contracts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.token_contracts() TO anon, authenticated;