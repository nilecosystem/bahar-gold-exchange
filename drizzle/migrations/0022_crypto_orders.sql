CREATE TABLE public.crypto_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  symbol text NOT NULL,
  amount_usd numeric NOT NULL CHECK (amount_usd > 0),
  price_usd numeric NOT NULL,
  coin_qty numeric NOT NULL,
  method_id text NOT NULL,
  receive_wallet text NOT NULL,
  tx_hash text,
  status text NOT NULL DEFAULT 'pending_payment',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.crypto_orders TO authenticated;
GRANT ALL ON public.crypto_orders TO service_role;
ALTER TABLE public.crypto_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.crypto_orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.crypto_orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.place_crypto_order(_symbol text, _amount_usd numeric, _method_id text, _receive_wallet text)
RETURNS public.crypto_orders LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p numeric; m public.payment_methods; lvl int; r public.crypto_orders;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF _amount_usd IS NULL OR _amount_usd < 1 THEN RAISE EXCEPTION 'bad_amount'; END IF;
  IF length(coalesce(trim(_receive_wallet),'')) < 10 THEN RAISE EXCEPTION 'bad_wallet'; END IF;
  SELECT price_usd INTO p FROM crypto_assets WHERE symbol = _symbol AND enabled AND price_usd > 0;
  IF p IS NULL THEN RAISE EXCEPTION 'no_price'; END IF;
  SELECT * INTO m FROM payment_methods WHERE id = _method_id AND enabled AND kind = 'crypto';
  IF m.id IS NULL THEN RAISE EXCEPTION 'bad_method'; END IF;
  SELECT kyc_level INTO lvl FROM profiles WHERE id = auth.uid();
  IF coalesce(lvl,0) < m.min_kyc_level THEN RAISE EXCEPTION 'kyc_required'; END IF;
  INSERT INTO crypto_orders(user_id, symbol, amount_usd, price_usd, coin_qty, method_id, receive_wallet)
  VALUES (auth.uid(), _symbol, _amount_usd, p, _amount_usd / p, _method_id, trim(_receive_wallet)) RETURNING * INTO r;
  RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.place_crypto_order(text,numeric,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_crypto_order(text,numeric,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_crypto_tx(_id uuid, _tx text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE crypto_orders SET tx_hash = left(trim(_tx), 200), status = 'awaiting_review'
  WHERE id = _id AND user_id = auth.uid() AND status = 'pending_payment';
$$;
REVOKE ALL ON FUNCTION public.submit_crypto_tx(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_crypto_tx(uuid,text) TO authenticated;