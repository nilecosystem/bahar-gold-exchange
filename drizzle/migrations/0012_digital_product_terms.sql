ALTER TABLE public.products
  ADD COLUMN validity text CHECK (validity IS NULL OR validity IN ('1m','3m','6m','1y','lifetime','credit','payg')),
  ADD COLUMN delivery_method text CHECK (delivery_method IS NULL OR delivery_method IN ('code','license','own_account','panel','download','email','supplier')),
  ADD COLUMN restrictions_fa text,
  ADD COLUMN restrictions_en text,
  ADD COLUMN refund_fa text,
  ADD COLUMN refund_en text;
ALTER TABLE public.tickets
  ADD COLUMN kind text NOT NULL DEFAULT 'general' CHECK (kind IN ('general','activation','refund','replacement')),
  ADD COLUMN order_id uuid;