CREATE TABLE public.crypto_sells (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  symbol text NOT NULL,
  network text NOT NULL,
  coin_qty numeric NOT NULL CHECK (coin_qty > 0),
  price_usd numeric NOT NULL,
  payout_toman numeric NOT NULL,
  sheba text NOT NULL,
  deposit_address text,
  tx_hash text,
  bank_ref text,
  admin_note text,
  status text NOT NULL DEFAULT 'requested',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.crypto_sells TO authenticated;
GRANT ALL ON public.crypto_sells TO service_role;
ALTER TABLE public.crypto_sells ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.crypto_sells FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.crypto_sells FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.place_crypto_sell(_symbol text, _network text, _qty numeric, _sheba text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p numeric; r numeric; s text; new_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF _qty IS NULL OR _qty <= 0 THEN RAISE EXCEPTION 'bad_amount'; END IF;
  s := upper(replace(replace(coalesce(_sheba,''),' ',''),'-',''));
  IF s !~ '^IR[0-9]{24}$' THEN RAISE EXCEPTION 'bad_sheba'; END IF;
  IF length(coalesce(trim(_network),'')) < 2 THEN RAISE EXCEPTION 'bad_network'; END IF;
  SELECT price_usd INTO p FROM crypto_assets WHERE symbol = _symbol AND enabled AND price_usd > 0;
  IF p IS NULL THEN RAISE EXCEPTION 'no_price'; END IF;
  SELECT usd_rate INTO r FROM market WHERE id = 1;
  INSERT INTO crypto_sells(user_id, symbol, network, coin_qty, price_usd, payout_toman, sheba)
  VALUES (auth.uid(), _symbol, left(trim(_network),40), _qty, p, round(_qty * p * r / 1000) * 1000, s) RETURNING id INTO new_id;
  RETURN new_id;
END $$;
REVOKE ALL ON FUNCTION public.place_crypto_sell(text,text,numeric,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_crypto_sell(text,text,numeric,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_sell_tx(_id uuid, _tx text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF length(trim(coalesce(_tx,''))) < 10 THEN RAISE EXCEPTION 'bad_tx'; END IF;
  IF EXISTS (SELECT 1 FROM crypto_sells WHERE tx_hash = trim(_tx) AND id <> _id) THEN RAISE EXCEPTION 'tx_used'; END IF;
  UPDATE crypto_sells SET tx_hash = left(trim(_tx),200), status = 'deposited', updated_at = now()
  WHERE id = _id AND user_id = auth.uid() AND status = 'accepted';
  IF NOT FOUND THEN RAISE EXCEPTION 'bad_state'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.submit_sell_tx(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_sell_tx(uuid,text) TO authenticated;