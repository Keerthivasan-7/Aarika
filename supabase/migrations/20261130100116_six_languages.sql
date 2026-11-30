alter table public.profiles
 drop constraint if exists profiles_preferred_language_check,
 add constraint profiles_preferred_language_check
   check (preferred_language in ('en','ta','te','hi','ml','kn'));

alter table public.consultations
 drop constraint if exists consultations_language_check,
 add constraint consultations_language_check
   check (language in ('en','ta','te','hi','ml','kn'));

alter table public.handoff_cards
 drop constraint handoff_cards_summary_shape,
 add constraint handoff_cards_summary_shape check (
 jsonb_typeof(structured_summary) = 'object' and
 structured_summary ?& array['id','createdAt','language','patient','age','symptoms','warningSigns','answers','uncertain','unsupported','outcome','version','demo'] and
 structured_summary - array['id','createdAt','language','patient','age','symptoms','warningSigns','answers','uncertain','unsupported','outcome','version','demo','duration','symptomDurations'] = '{}' and
 octet_length(structured_summary::text) <= 4096 and
 (structured_summary->>'id')::uuid = consultation_id and
 structured_summary->>'patient' in ('self','mother','father','child','other','unknown') and
 structured_summary->>'age' in ('infant','under5','child','adult','older','unknown') and
 structured_summary->>'language' in ('en','ta','te','hi','ml','kn') and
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
 );
