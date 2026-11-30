# Database

Supabase is the connected database for explicit saves. Use an isolated local project for testing. Start it with `npx supabase start` and run `npx supabase test db`. Keep the guest setup and database setup independent. Copy the CLI’s API URL and publishable key into `.env` for native Node development. Create synthetic test accounts in local Supabase Auth and use their credentials in Settings.

Existing project users should review migration SQL and apply it only with authorization. [Local development](https://supabase.com/docs/guides/local-development) · [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

| Table | Purpose |
| --- | --- |
| profiles | Optional per-user identity and language preferences |
| family_members | Household roles and age bands |
| consultations | Ownership, outcome and timing |
| consultation_symptoms | Structured fields for future normalized symptom reporting |
| consultation_answers | Structured fields for future normalized follow-up reporting |
| handoff_cards | Canonical structured summary for the current connected experience |
| consent_records | Versioned grant and revocation |
| user_preferences | Optional connected accessibility preferences |

The current API writes consultations, handoffs and consent. Profiles, named family members, normalized child rows and connected preferences define schema extension points. Patient selection and age bands work without naming family members. Keeping one summary avoids duplicating sensitive details.

An invoker RPC atomically writes the consultation and its handoff, with idempotent identical-card retries. Record IDs are UUIDs. Each exposed table has explicit privileges and row policies. The composite family foreign key checks same-owner attachment. Deleting a consultation cascades to its child rows and card. Deleting a family member clears the consultation’s family reference. The consent and save RPCs coordinate concurrent work per caller. No routine API request uses a service role.
