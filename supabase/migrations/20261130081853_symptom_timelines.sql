create schema if not exists aarika_private;
revoke all on schema aarika_private from public;
grant usage on schema aarika_private to authenticated;

create function aarika_private.valid_symptom_durations(summary jsonb)
returns boolean
language sql
immutable
security invoker
set search_path = ''
as $$
  select case when jsonb_typeof(summary->'symptomDurations') = 'object' then
    not exists (
      select from jsonb_each(summary->'symptomDurations') as timing(code, duration)
      where not coalesce(
        ((summary->'symptoms') ? code or (summary->'warningSigns') ? code)
        and case when jsonb_typeof(duration) = 'object' then
          duration ?& array['value','unit']
          and duration - array['value','unit'] = '{}'::jsonb
          and jsonb_typeof(duration->'value') = 'number'
          and duration->>'value' ~ '^[0-9]{1,3}$'
          and duration->>'unit' in ('hour','day','week')
        else false end,
        false
      )
    )
  else false end;
$$;
revoke execute on function aarika_private.valid_symptom_durations(jsonb) from public;
grant execute on function aarika_private.valid_symptom_durations(jsonb) to authenticated, service_role;

alter table public.handoff_cards
 drop constraint handoff_cards_structured_summary_check,
 drop constraint handoff_cards_check,
 add constraint handoff_cards_summary_shape check (
 jsonb_typeof(structured_summary) = 'object' and
 structured_summary ?& array['id','createdAt','language','patient','age','symptoms','warningSigns','answers','uncertain','unsupported','outcome','version','demo'] and
 structured_summary - array['id','createdAt','language','patient','age','symptoms','warningSigns','answers','uncertain','unsupported','outcome','version','demo','duration','symptomDurations'] = '{}' and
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
 (structured_summary->'answers') - array['warning','severe','worsening','prolonged','mood_safety','mood_impact'] = '{}' and
 (
   not (structured_summary ? 'symptomDurations') or
   (not (structured_summary ? 'duration') and aarika_private.valid_symptom_durations(structured_summary))
 ) and
 (
   not (structured_summary ? 'duration') or (
   jsonb_typeof(structured_summary->'duration') = 'object' and
   (structured_summary->'duration') ?& array['value','unit'] and
   (structured_summary->'duration') - array['value','unit'] = '{}' and
   (structured_summary->'duration'->>'value') ~ '^\d{1,3}$' and
   structured_summary->'duration'->>'unit' in ('hour','day','week'))
 )
 ),
 add constraint handoff_cards_summary_values check (
 jsonb_typeof(structured_summary->'symptoms')='array' and jsonb_typeof(structured_summary->'warningSigns')='array' and jsonb_typeof(structured_summary->'uncertain')='array' and
 (structured_summary->'symptoms') <@ '["fever","cough_cold","stomach","headache","injury","low_mood","chest_pain","breathing","face_droop","slurred_speech","one_sided_weakness","bleeding","seizure","unconscious","pregnancy_emergency","infant_fever","snakebite","poisoning","self_harm"]'::jsonb and
 (structured_summary->'warningSigns') <@ '["chest_pain","breathing","face_droop","slurred_speech","one_sided_weakness","bleeding","seizure","unconscious","pregnancy_emergency","infant_fever","snakebite","poisoning","self_harm"]'::jsonb and
 (structured_summary->'uncertain') <@ '["fever","cough_cold","stomach","headache","injury","low_mood","chest_pain","breathing","face_droop","slurred_speech","one_sided_weakness","bleeding","seizure","unconscious","pregnancy_emergency","infant_fever","snakebite","poisoning","self_harm"]'::jsonb and
 coalesce(structured_summary->'answers'->>'warning','unsure') in ('yes','no','unsure') and
 coalesce(structured_summary->'answers'->>'severe','unsure') in ('yes','no','unsure') and
 coalesce(structured_summary->'answers'->>'worsening','unsure') in ('yes','no','unsure') and
 coalesce(structured_summary->'answers'->>'prolonged','unsure') in ('yes','no','unsure') and
 coalesce(structured_summary->'answers'->>'mood_safety','unsure') in ('yes','no','unsure') and
 coalesce(structured_summary->'answers'->>'mood_impact','unsure') in ('yes','no','unsure')
 );
