create table public.account_contacts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  mobile text not null check (mobile ~ '^\+[1-9][0-9]{7,14}$'),
  emergency_primary text not null check (emergency_primary ~ '^\+[1-9][0-9]{7,14}$'),
  emergency_secondary text check (emergency_secondary ~ '^\+[1-9][0-9]{7,14}$'),
  constraint account_contact_numbers_distinct check (
    mobile <> emergency_primary and
    (emergency_secondary is null or
      (emergency_secondary <> mobile and emergency_secondary <> emergency_primary))
  )
);

alter table public.account_contacts enable row level security;
revoke all on public.account_contacts from public, anon, authenticated;
grant select, insert, delete on public.account_contacts to authenticated;
grant update (mobile, emergency_primary, emergency_secondary) on public.account_contacts to authenticated;

create policy owner_contacts on public.account_contacts
  for all to authenticated
  using (
    user_id = (select auth.uid()) and
    coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false'
  )
  with check (
    user_id = (select auth.uid()) and
    coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false'
  );
