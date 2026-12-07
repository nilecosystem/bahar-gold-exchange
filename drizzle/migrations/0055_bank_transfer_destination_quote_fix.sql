DO $patch$
DECLARE def text; needle text:=$needle$details := m.recipient_card || E'\n' || coalesce(m.recipient_name,'');$needle$;
BEGIN
 SELECT pg_get_functiondef('public.create_payment(uuid,text,text)'::regprocedure) INTO def;
 IF position(needle IN def)=0 THEN RAISE EXCEPTION 'Unexpected bank destination logic'; END IF;
 def:=replace(def,needle,$replacement$details := CASE WHEN m.kind='bank_transfer' THEN m.bank_details ELSE m.recipient_card || E'\n' || coalesce(m.recipient_name,'') END;$replacement$);
 EXECUTE def;
 SELECT pg_get_functiondef('public.guard_crypto_trade()'::regprocedure) INTO def;
 def:=replace(def,'coalesce(NEW.verified_amount,0)<NEW.amount_due','(NEW.verified_amount::text IN (''NaN'',''Infinity'',''-Infinity'') OR coalesce(NEW.verified_amount,0)<NEW.amount_due)');
 def:=replace(def,'coalesce(NEW.verified_amount,0)<NEW.coin_qty','(NEW.verified_amount::text IN (''NaN'',''Infinity'',''-Infinity'') OR coalesce(NEW.verified_amount,0)<NEW.coin_qty)');
 EXECUTE def;
END $patch$;