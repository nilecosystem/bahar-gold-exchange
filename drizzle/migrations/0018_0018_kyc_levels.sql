create table if not exists public.kyc_levels (
  level int primary key check (level between 1 and 9),
  name_fa text not null,
  name_en text not null,
  description_fa text,
  description_en text,
  active boolean not null default true,
  sort int not null default 0
);

insert into public.kyc_levels (level, name_fa, name_en, description_fa, description_en, sort) values
  (1, 'پایه', 'Basic', 'تأیید موبایل و مشخصات اولیه', 'Mobile and basic info verified', 1),
  (2, 'تأییدشده', 'Verified', 'تأیید کارت ملی و کارت بانکی', 'National ID and bank card verified', 2),
  (3, 'کامل', 'Full', 'احراز هویت کامل با مدارک', 'Full document verification', 3)
on conflict (level) do nothing;

alter table public.kyc_levels enable row level security;

create policy "kyc_levels_public_read" on public.kyc_levels for select using (true);
create policy "kyc_levels_admin_all" on public.kyc_levels for all using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

grant select on public.kyc_levels to anon, authenticated;
grant insert, update, delete on public.kyc_levels to authenticated;