alter table public.payment_methods
  add column if not exists kind text not null default 'gateway',
  add column if not exists wallet_address text,
  add column if not exists network text,
  add column if not exists asset text;

create policy "admin insert" on public.payment_methods
  for insert to authenticated
  with check (has_role(auth.uid(), 'admin'::app_role));

create policy "admin delete" on public.payment_methods
  for delete to authenticated
  using (has_role(auth.uid(), 'admin'::app_role));