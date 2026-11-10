CREATE OR REPLACE FUNCTION public.guard_payment_method_config() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.kind='crypto' AND (NEW.enabled OR NEW.invest_enabled) THEN
 IF nullif(trim(NEW.wallet_address),'') IS NULL OR NOT ((NEW.asset='USDT' AND NEW.network IN ('TRC20','BEP20','ERC20')) OR (NEW.asset='USDC' AND NEW.network IN ('ERC20','BEP20','Polygon','Solana')) OR (NEW.asset='EURT' AND NEW.network='ERC20') OR (NEW.asset='BTC' AND NEW.network='Bitcoin') OR (NEW.asset='TRX' AND NEW.network='TRC20') OR (NEW.asset='XRP' AND NEW.network='XRP') OR (NEW.asset='ETH' AND NEW.network='ERC20') OR (NEW.asset='BNB' AND NEW.network='BEP20') OR (NEW.asset='SOL' AND NEW.network='Solana')) THEN RAISE EXCEPTION 'Explicit supported asset/network and wallet required'; END IF;
END IF;
IF NEW.kind='card' AND NEW.enabled AND (NEW.recipient_card IS DISTINCT FROM OLD.recipient_card OR NEW.recipient_name IS DISTINCT FROM OLD.recipient_name OR TG_OP='INSERT') THEN
 IF NEW.recipient_card !~ '^[0-9]{16}$' OR nullif(trim(NEW.recipient_name),'') IS NULL THEN RAISE EXCEPTION 'Iranian recipient card and account holder required'; END IF;
END IF;
RETURN NEW; END $$;
CREATE TRIGGER payment_method_config_guard BEFORE INSERT OR UPDATE ON public.payment_methods FOR EACH ROW EXECUTE FUNCTION public.guard_payment_method_config();
CREATE OR REPLACE FUNCTION public.guard_invest_eligibility() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ DECLARE m public.payment_methods; p public.profiles; BEGIN
IF NEW.payment_method_id IS NOT NULL AND NEW.payment_status IN ('awaiting','verified') THEN
 SELECT * INTO m FROM public.payment_methods WHERE id=NEW.payment_method_id;
 SELECT * INTO p FROM public.profiles WHERE id=NEW.user_id;
 IF p.kyc_status IS DISTINCT FROM 'approved' OR coalesce(p.kyc_level,0)<m.min_kyc_level THEN RAISE EXCEPTION 'Approved identity verification level required'; END IF;
 IF NEW.payment_status='verified' AND (NEW.paid_asset IS DISTINCT FROM coalesce(m.asset,m.currency) OR (m.kind='crypto' AND NEW.paid_network IS DISTINCT FROM m.network)) THEN RAISE EXCEPTION 'Receipt asset and network must match selected method'; END IF;
END IF;
RETURN NEW; END $$;
CREATE TRIGGER invest_eligibility_guard BEFORE INSERT OR UPDATE ON public.invest_requests FOR EACH ROW EXECUTE FUNCTION public.guard_invest_eligibility();