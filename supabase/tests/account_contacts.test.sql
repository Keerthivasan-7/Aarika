begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, auth, extensions;
select plan(9);
insert into auth.users(id) values
 ('00000000-0000-4000-8000-000000000031'),
 ('00000000-0000-4000-8000-000000000032');
insert into public.account_contacts values
 ('00000000-0000-4000-8000-000000000032', '+12025550104', '+12025550105', null);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}',true);
select lives_ok($$insert into public.account_contacts values (auth.uid(), '+12025550101', '+12025550102', null)$$, 'owner can create contact details');
select is((select count(*) from public.account_contacts), 1::bigint, 'owner sees only their own details');
select lives_ok($$update public.account_contacts set emergency_secondary = '+12025550103' where user_id = auth.uid()$$, 'owner can update a number');
with rows as (update public.account_contacts set emergency_secondary = '+12025550106' where user_id = '00000000-0000-4000-8000-000000000032' returning 1)
 select is((select count(*) from rows), 0::bigint, 'other accounts cannot update contact details');
select throws_ok($$update public.account_contacts set user_id = '00000000-0000-4000-8000-000000000032'$$, '42501', null, 'ownership cannot be reassigned');
select throws_ok($$update public.account_contacts set emergency_secondary = '+12025550102'$$, '23514', null, 'duplicate emergency numbers are rejected');
select lives_ok($$delete from public.account_contacts where user_id = auth.uid()$$, 'owner can remove their contact details');
reset role;
set local role anon;
select throws_ok($$select mobile from public.account_contacts$$, '42501', null, 'unauthenticated users cannot read contacts');
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000032","role":"authenticated","is_anonymous":true}',true);
select is((select count(*) from public.account_contacts), 0::bigint, 'anonymous auth sessions cannot read contacts');
select * from finish();
rollback;
