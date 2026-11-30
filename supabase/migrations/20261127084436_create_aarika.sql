create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text check (char_length(display_name) <= 80),
 preferred_language text not null default 'en' check (preferred_language in ('en','ta','te','hi')),
 accessibility_preferences jsonb not null default '{}' check (jsonb_typeof(accessibility_preferences) = 'object'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.family_members (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 display_label text not null check (char_length(display_label) between 1 and 80),
 relationship text not null check (relationship in ('mother','father','child','other')),
 age_band text not null check (age_band in ('infant','under5','child','adult','older','unknown')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(id, user_id)
);
create table public.consultations (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 family_member_id uuid,
 language text not null check (language in ('en','ta','te','hi')),
 status text not null default 'completed' check (status = 'completed'),
 outcome text not null check (outcome in ('HOME_CARE','DOCTOR_FEW_DAYS','DOCTOR_TODAY','EMERGENCY')),
 rule_version text not null check (rule_version ~ '^[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$'),
 created_at timestamptz not null default now(),
 completed_at timestamptz not null default now(),
 foreign key (family_member_id, user_id) references public.family_members(id,user_id) on delete set null (family_member_id)
);
create table public.consultation_symptoms (
 id uuid primary key default gen_random_uuid(),
 consultation_id uuid not null references public.consultations(id) on delete cascade,
 symptom_code text not null check (symptom_code in ('fever','cough_cold','stomach','headache','injury','chest_pain','breathing','face_droop','slurred_speech','one_sided_weakness','bleeding','seizure','unconscious','pregnancy_emergency','infant_fever','snakebite','poisoning')),
 duration_value integer check (duration_value between 0 and 999),
 duration_unit text check (duration_unit in ('hour','day','week')),
 confirmation_status text not null check (confirmation_status in ('confirmed','uncertain','warning')),
 unique(consultation_id,symptom_code),
 check ((duration_value is null) = (duration_unit is null))
);
create table public.consultation_answers (
 id uuid primary key default gen_random_uuid(),
 consultation_id uuid not null references public.consultations(id) on delete cascade,
 question_code text not null check (question_code in ('warning','severe','worsening','prolonged')),
 structured_answer jsonb not null check (structured_answer in ('"yes"','"no"','"unsure"')),
 confirmation_status text not null check (confirmation_status in ('confirmed','uncertain')),
 created_at timestamptz not null default now(),
 unique(consultation_id,question_code)
);
create table public.handoff_cards (
 id uuid primary key default gen_random_uuid(),
 consultation_id uuid not null unique references public.consultations(id) on delete cascade,
 structured_summary jsonb not null check (
 jsonb_typeof(structured_summary) = 'object' and
 structured_summary ?& array['id','createdAt','language','patient','age','symptoms','warningSigns','answers','uncertain','unsupported','outcome','version','demo'] and
 structured_summary - array['id','createdAt','language','patient','age','symptoms','warningSigns','answers','uncertain','unsupported','outcome','version','demo','duration'] = '{}' and
 octet_length(structured_summary::text) <= 4096 and
 (structured_summary->>'id')::uuid = consultation_id and
 structured_summary->>'patient' in ('self','mother','father','child','other','unknown') and
 structured_summary->>'age' in ('infant','under5','child','adult','older','unknown') and
 structured_summary->>'language' in ('en','ta','te','hi') and
 structured_summary->>'outcome' in ('HOME_CARE','DOCTOR_FEW_DAYS','DOCTOR_TODAY','EMERGENCY') and
 structured_summary->>'version' ~ '^[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$' and
 structured_summary->>'createdAt' ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?Z$' and
 jsonb_typeof(structured_summary->'unsupported') = 'boolean' and
 jsonb_typeof(structured_summary->'demo') = 'boolean' and
 jsonb_typeof(structured_summary->'answers') = 'object' and
 (structured_summary->'answers') - array['warning','severe','worsening','prolonged'] = '{}' and
 (
   not (structured_summary ? 'duration') or (
   jsonb_typeof(structured_summary->'duration') = 'object' and
   (structured_summary->'duration') ?& array['value','unit'] and
   (structured_summary->'duration') - array['value','unit'] = '{}' and
   (structured_summary->'duration'->>'value') ~ '^\d{1,3}$' and
   structured_summary->'duration'->>'unit' in ('hour','day','week'))
 )
 ),
 created_at timestamptz not null default now()
);
alter table public.handoff_cards add check (
 jsonb_typeof(structured_summary->'symptoms')='array' and jsonb_typeof(structured_summary->'warningSigns')='array' and jsonb_typeof(structured_summary->'uncertain')='array' and
 (structured_summary->'symptoms') <@ '["fever","cough_cold","stomach","headache","injury","chest_pain","breathing","face_droop","slurred_speech","one_sided_weakness","bleeding","seizure","unconscious","pregnancy_emergency","infant_fever","snakebite","poisoning"]'::jsonb and
 (structured_summary->'warningSigns') <@ '["chest_pain","breathing","face_droop","slurred_speech","one_sided_weakness","bleeding","seizure","unconscious","pregnancy_emergency","infant_fever","snakebite","poisoning"]'::jsonb and
 (structured_summary->'uncertain') <@ '["fever","cough_cold","stomach","headache","injury","chest_pain","breathing","face_droop","slurred_speech","one_sided_weakness","bleeding","seizure","unconscious","pregnancy_emergency","infant_fever","snakebite","poisoning"]'::jsonb and
 coalesce(structured_summary->'answers'->>'warning','unsure') in ('yes','no','unsure') and
 coalesce(structured_summary->'answers'->>'severe','unsure') in ('yes','no','unsure') and
 coalesce(structured_summary->'answers'->>'worsening','unsure') in ('yes','no','unsure') and
 coalesce(structured_summary->'answers'->>'prolonged','unsure') in ('yes','no','unsure')
);
create table public.consent_records (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 consent_type text not null default 'cloud' check (consent_type = 'cloud'),
 consent_version text not null default '1' check (consent_version = '1'),
 granted_at timestamptz not null default now(),
 revoked_at timestamptz check (revoked_at >= granted_at)
);
create table public.user_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 speech_rate numeric(3,2) not null default .85 check (speech_rate between .65 and 1.20),
 text_size text not null default 'standard' check (text_size in ('standard','large')),
 high_contrast boolean not null default false,
 reduced_motion boolean not null default false,
 preferred_language text not null default 'en' check (preferred_language in ('en','ta','te','hi'))
);
create index family_owner_idx on public.family_members(user_id);
create index consultation_owner_date_idx on public.consultations(user_id,created_at desc);
create index consultation_family_idx on public.consultations(family_member_id,user_id);
create index handoff_date_idx on public.handoff_cards(created_at desc,consultation_id);
create index consent_owner_idx on public.consent_records(user_id);
create unique index consent_active_idx on public.consent_records(user_id) where revoked_at is null;

-- Every exposed relation has explicit grants and four operation policies.
do $policies$
declare t text;
declare owner_check text;
declare write_check text;
declare present_user text := '(select auth.uid()) is not null and coalesce((select auth.jwt())->>''is_anonymous'', ''false'') = ''false''';
declare consent_check text := 'exists (select 1 from public.consent_records where user_id=(select auth.uid()) and revoked_at is null)';
begin
 foreach t in array array['profiles','family_members','consultations','consultation_symptoms','consultation_answers','handoff_cards','consent_records','user_preferences'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public, anon, authenticated',t);
   execute format('grant select, insert, delete on public.%I to authenticated',t);
   if t='profiles' then owner_check := 'id = (select auth.uid())';
   elsif t in ('consultation_symptoms','consultation_answers','handoff_cards') then
     owner_check := format('exists (select 1 from public.consultations p where p.id=%I.consultation_id and p.user_id=(select auth.uid()))',t);
   else owner_check := 'user_id = (select auth.uid())';
   end if;
   owner_check := present_user || ' and ' || owner_check;
   write_check := owner_check;
   if t in ('consultations','consultation_symptoms','consultation_answers','handoff_cards') then
     write_check := write_check || ' and ' || consent_check;
   end if;
   execute format('create policy owner_read on public.%I for select to authenticated using (%s)',t,owner_check);
   execute format('create policy owner_insert on public.%I for insert to authenticated with check (%s)',t,write_check);
   execute format('create policy owner_update on public.%I for update to authenticated using (%s) with check (%s)',t,owner_check,write_check);
   execute format('create policy owner_delete on public.%I for delete to authenticated using (%s)',t,owner_check);
 end loop;
end;
$policies$;

-- Ownership columns and parent links receive no UPDATE grant.
grant update (display_name,preferred_language,accessibility_preferences,updated_at) on public.profiles to authenticated;
grant update (display_label,relationship,age_band,updated_at) on public.family_members to authenticated;
grant update (family_member_id) on public.consultations to authenticated;
grant update (duration_value,duration_unit,confirmation_status) on public.consultation_symptoms to authenticated;
grant update (structured_answer,confirmation_status) on public.consultation_answers to authenticated;
grant update (structured_summary) on public.handoff_cards to authenticated;
grant update (revoked_at) on public.consent_records to authenticated;
grant update (speech_rate,text_size,high_contrast,reduced_motion,preferred_language) on public.user_preferences to authenticated;

create function public.aarika_set_cloud_consent(enabled boolean) returns void
language plpgsql security invoker set search_path = ''
as $function$
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text, 0));
 if enabled then
  insert into public.consent_records(user_id) values(auth.uid()) on conflict do nothing;
 else
  update public.consent_records set revoked_at=now() where user_id=auth.uid() and revoked_at is null;
 end if;
end
$function$;

create function public.aarika_save_card(card jsonb) returns void
language plpgsql security invoker set search_path = ''
as $function$
declare cid uuid := (card->>'id')::uuid;
declare card_date timestamptz := (card->>'createdAt')::timestamptz;
declare inserted uuid;
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text, 0));
 if not exists (select 1 from public.consent_records where user_id=auth.uid() and revoked_at is null) then raise insufficient_privilege; end if;
 insert into public.consultations(id,user_id,language,outcome,rule_version,created_at,completed_at)
 values(cid,auth.uid(),card->>'language',card->>'outcome',card->>'version',card_date,card_date)
 on conflict do nothing returning id into inserted;
 if inserted is null then
  if not exists(select 1 from public.handoff_cards where consultation_id=cid and structured_summary=card) then
    raise unique_violation using message='Could not save card';
  end if;
  return;
 end if;
 insert into public.handoff_cards(consultation_id,structured_summary,created_at) values(cid,card,card_date);
end
$function$;

revoke all on function public.aarika_set_cloud_consent(boolean) from public, anon, authenticated;
revoke all on function public.aarika_save_card(jsonb) from public, anon, authenticated;
grant execute on function public.aarika_set_cloud_consent(boolean) to authenticated;
grant execute on function public.aarika_save_card(jsonb) to authenticated;
