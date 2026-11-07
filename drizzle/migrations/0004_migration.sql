
create sequence public.invoice_seq start 1001;
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict,
  user_id uuid not null,
  number text not null unique default ('NILI-' || to_char(now(),'YYYY') || '-' || nextval('public.invoice_seq')),
  buyer_name text, buyer_national_id text, buyer_mobile text,
  issued_at timestamptz not null default now(),
  issued_by uuid not null default auth.uid()
);
grant select on public.invoices to authenticated;
grant all on public.invoices to service_role;
grant usage on sequence public.invoice_seq to authenticated;
alter table public.invoices enable row level security;
create policy "own or admin read" on public.invoices for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create function public.issue_invoice(_order uuid) returns uuid language plpgsql security definer set search_path to 'public' as $$
declare o orders; p profiles; iid uuid;
begin
  if not has_role(auth.uid(),'admin') then raise exception 'not_allowed'; end if;
  select * into o from orders where id = _order;
  if o.id is null then raise exception 'unknown_order'; end if;
  if o.status not in ('paid','ready','handed_over') then raise exception 'not_paid'; end if;
  select id into iid from invoices where order_id = _order;
  if iid is not null then return iid; end if;
  select * into p from profiles where id = o.user_id;
  insert into invoices (order_id, user_id, buyer_name, buyer_national_id, buyer_mobile)
  values (o.id, o.user_id, p.full_name, p.national_id, p.mobile) returning id into iid;
  return iid;
end $$;
revoke execute on function public.issue_invoice(uuid) from anon, public;
grant execute on function public.issue_invoice(uuid) to authenticated;
