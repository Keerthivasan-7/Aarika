begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, auth, extensions;
select plan(13);
insert into auth.users(id) values('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
insert into public.family_members(id,user_id,display_label,relationship,age_band) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','Synthetic A','mother','adult'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000002','Synthetic B','father','adult');
insert into public.consultations(id,user_id,language,outcome,rule_version) values
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000001','en','DOCTOR_TODAY','1.0.0'),
 ('00000000-0000-4000-8000-000000000022','00000000-0000-4000-8000-000000000002','en','DOCTOR_TODAY','1.0.0');
insert into public.consultation_answers(consultation_id,question_code,structured_answer,confirmation_status) values
 ('00000000-0000-4000-8000-000000000021','warning','"no"','confirmed'),
 ('00000000-0000-4000-8000-000000000022','warning','"no"','confirmed');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select is((select count(*) from public.consultations),1::bigint,'A sees own record only');
select is((select count(*) from public.family_members),1::bigint,'A sees own family only');
select is((select count(*) from public.consultation_answers),1::bigint,'A sees own answers only');
with rows as (delete from public.consultations where id='00000000-0000-4000-8000-000000000022' returning 1) select is((select count(*) from rows),0::bigint,'A cannot delete B');
with rows as (update public.consultations set family_member_id=null where id='00000000-0000-4000-8000-000000000022' returning 1) select is((select count(*) from rows),0::bigint,'A cannot update B');
select throws_ok($$update public.family_members set user_id='00000000-0000-4000-8000-000000000002'$$,'42501',null,'A cannot reassign ownership');
select throws_ok($$insert into public.consultations(user_id,language,outcome,rule_version) values (auth.uid(),'en','DOCTOR_TODAY','1.0.0')$$,'42501',null,'Cloud consent must precede health writes');
select lives_ok($$select public.aarika_set_cloud_consent(true)$$,'A can grant cloud consent');
select throws_ok($$update public.consultations set family_member_id='00000000-0000-4000-8000-000000000012'$$,'23503',null,'A cannot attach B family member');
select lives_ok($$delete from public.consultations where id='00000000-0000-4000-8000-000000000021'$$,'A can delete her own consultation');
select is((select count(*) from public.consultation_answers),0::bigint,'Deletion cascades to child records');
reset role;
set local role anon;
select throws_ok($$select * from public.consultations$$,'42501',null,'Unauthenticated access is denied');
select throws_ok($$select public.aarika_set_cloud_consent(true)$$,'42501',null,'Unauthenticated RPC execution is denied');
select * from finish();
rollback;
