# Aarika — Healthcare That Listens

> Every voice deserves to be heard, understood and guided toward care.

**Project:** Aarika (formerly HealthVoice)  
**Competition:** India Runs on Voice — Scaler × Wispr Flow, 2026  
**Track:** Healthcare  
**Status:** Proposed hackathon prototype; not a clinically validated medical device.  
**Prepared:** 27 November 2026

## 1. Executive summary

Aarika is a multilingual, voice-first healthcare navigation companion designed for people who struggle to access conventional digital healthcare systems. Elderly adults, rural communities, people with limited literacy and family caregivers can describe health concerns in everyday language, receive understandable guidance about seeking professional care, read documented prescription instructions aloud and manage medication reminders without typing.

Its central innovation is not another AI doctor. It is an accessible interface between people and appropriate healthcare services. Wispr Flow is intended to support the voice-driven development workflow and, subject to verified API access, the product's speech transcription pipeline. Aarika combines contextual language understanding, a separate safety layer and spoken responses to turn a conversation into an actionable next step.

## 2. Hackathon context

India Runs on Voice is a nationwide Scaler and Wispr Flow competition encouraging voice-native solutions for India, created using voice-driven development. Its five tracks are civic services, healthcare, education, small business and everyday access. Aarika belongs to healthcare and also addresses everyday accessibility.

| Item | Details |
|---|---|
| Organizers | Scaler and Wispr Flow |
| Eligibility | Students and working professionals in India, aged 18+ |
| Team | Solo or up to three members; locked after first submission |
| Entry | Free |
| Round 1 | Online warm-up: Idea (5 Nov), Prompt (13 Nov), Impact (20 Nov); closes 26 Nov |
| Round 2 | Common problem statement released 27 Nov; submission 29 Nov; shortlist 2 Dec |
| Round 3 | In-person finale, 13 Dec, Scaler campus, Bengaluru |
| Prize pool | ₹30 lakh across 15 teams |
| Prizes | First ₹7 lakh; second ₹5 lakh; third ₹3 lakh; fourth–fifteenth ₹1.25 lakh each |
| Flow benefits | One month Pro for Round 1 builders; 12 months per winning team member, as advertised |
| Registration | Official main page lists 27 Nov, 11:59 pm IST; another surfaced version lists 29 Nov. Verify dashboard immediately. |

### Critical competition constraint

Round 2 uses a common problem statement. Aarika's suitability for that exact brief is not yet verified. Read the live dashboard before committing the build. Exact deliverables and evaluation criteria are released per round. The following warm-up limits come from the supplied submission notes, not independently verified official rubric: Idea 50–500 words; Prompt 80–800 words; Impact 50–500 words.

Official portal: https://hackos.scaler.com/wispr/  
Dashboard: https://hackos.scaler.com/wispr/dashboard.html  
Support: wispr.support@scaler.com

## 3. Detailed problem statement

Healthcare accessibility is often discussed in terms of doctors, hospitals and medicines. Yet a significant barrier exists before a patient reaches a professional: understanding what is happening and deciding where and when to seek care.

Digital health platforms typically assume that a person can read small text, type accurately, navigate screens, understand medical terminology and evaluate the reliability of information. These assumptions exclude many intended beneficiaries.

### 3.1 Digital exclusion

An elderly person may have a smartphone but not the confidence to search for symptoms, manage passwords or interpret complex menus. A rural user may have limited connectivity or difficulty typing in a regional script. Family members may need to interrupt their work to help someone perform a basic health-related task. Accessibility must therefore address interaction design as well as connectivity.

### 3.2 Language and communication

People describe symptoms in ordinary speech, with regional accents, mixed languages, pauses, corrections and incomplete sentences. For example, a Tamil speaker might say, “Amma-ku morning lendhu chest heavy-ah irukku, romba sweating aagudhu.” Requiring that person to translate their concern into English or choose an unfamiliar medical term introduces avoidable friction. Language support must preserve clinically meaningful negations, numbers, timing and uncertainty, not merely produce polished prose.

### 3.3 Uncertainty and delayed care

People may ask neighbours, search online or wait because they do not understand the urgency of symptoms. Search results can be contradictory or overwhelming. The practical need is often a clear next step rather than a list of possible diseases. A system that falsely reassures someone can make this problem worse, so safety must be a primary design constraint.

### 3.4 Prescription comprehension and medication management

Written prescriptions can contain unfamiliar abbreviations, unclear handwriting and complex schedules. Patients may struggle to follow instructions and caregivers may manage several schedules at once. Reminder apps requiring manual data entry introduce further friction. Medicine packaging alone does not establish the prescribed dose or regimen.

### 3.5 Consolidated problem statement

People with limited literacy, digital confidence or access to understandable health information face barriers when communicating symptoms, understanding documented treatment instructions and navigating professional care. Existing interfaces depend heavily on reading and typing. Aarika addresses this gap through accessible multilingual conversations that prioritize safety, clarity and appropriate referral rather than autonomous diagnosis.

## 4. Target users

- Elderly adults managing recurring health needs.
- Rural and semi-literate users who prefer speaking to typing.
- First-time smartphone users and people with visual or motor accessibility needs.
- Family caregivers managing appointments and documented medication schedules.
- Community health workers who could eventually use confirmed intake summaries.

Initial language targets are Tamil, Telugu, Hindi and English, including code-mixed speech. These are targets, not verified recognition capabilities. Prioritize one thoroughly tested regional language plus English if time is limited.

## 5. Proposed solution and user experience

Aarika replaces complicated healthcare navigation with a conversational interface. Users select or speak their preferred language, hear a short AI disclaimer, and describe their concern using one prominent microphone control. The assistant confirms significant details, escalates warning signs immediately and asks only necessary follow-up questions. A concise spoken response and large visual card explain what to do next. Users can repeat the response or switch to simple touch controls.

### Core experience

1. Select language and obtain informed consent for voice processing.
2. Capture natural speech, with a visible recording state and stop control.
3. Transcribe and confirm medically important details without silently changing their meaning.
4. Check potential emergency signs before routine questions.
5. Ask one relevant question at a time where appropriate.
6. Provide safety-bounded guidance and a clear professional care pathway.
7. Offer a user-confirmed summary for sharing with a clinician.

### Illustrative scenario

Muthu, a fictional 62-year-old farmer in Tamil Nadu, describes his wife's chest heaviness and sweating. Aarika recognizes a potential emergency, stops routine questioning and advises immediate emergency assistance via 108 or 112. It does not diagnose a heart attack or recommend waiting. This is a synthetic demonstration scenario, not a patient case or validated clinical result.

## 6. Functional requirements

| Feature | Requirement | Priority |
|---|---|---|
| Voice intake | Speak naturally; display transcript and confirm critical entities | P0 |
| Language | Tamil and English first; expand to Hindi and Telugu after testing | P0 |
| Emergency escalation | Interrupt conversation for potential red flags; provide emergency contact | P0 |
| Spoken guidance | Short, accessible responses with repeat option | P0 |
| Fallback | Large touch controls and explicit uncertainty when recognition fails | P0 |
| Clinician summary | Confirmed symptoms, timing, relevant context and unknowns | P0 |
| Prescription reader | Extract only legible documented instructions; require confirmation | P1 |
| Reminders | Create and confirm explicitly requested schedules | P1 |
| Family profiles | Consent-controlled separation of individual records | P2 |
| Care directory | Verified facilities and contact details; no fabricated distances | P2 |
| IVR/WhatsApp | Future channels, subject to access and privacy review | P3 |

### Prescription reader

Camera-based text extraction can read an existing prescription aloud. Highlight uncertain or unreadable text. Never infer dosage from the appearance of tablets or packaging, and never prescribe or alter treatment. Require pharmacist or clinician confirmation where instructions are ambiguous.

### Medication reminders

Users dictate a schedule already prescribed to them. Read it back before saving. Acknowledge reminders by voice or touch. Missed confirmations are not proof of missed doses; do not recommend doubling medication. Family notifications require explicit consent. Background delivery depends on platform permissions and must be tested.

## 7. Technical architecture

```mermaid
flowchart TD
    U[User speech or touch] --> V[Voice adapter]
    V --> T[Transcript and confirmation]
    T --> R[Safety and red-flag checks]
    T --> E[Structured language understanding]
    E --> R
    R -->|Potential emergency| X[Emergency guidance]
    R -->|Otherwise| Q[Clarification or professional care guidance]
    Q --> S[Spoken and visual response]
    X --> S
    S --> C[Optional confirmed clinician summary]
```

### Proposed stack

- Next.js or React with TypeScript, Tailwind CSS and mobile-first PWA design.
- Wispr Flow for voice-driven development and runtime transcription if API access permits.
- Server-side provider adapter for speech services; never expose permanent API keys.
- Structured LLM output for language understanding, with strict schema validation.
- Deterministic, versioned safety rules reviewed by healthcare professionals before real-world use.
- Browser TTS or a tested multilingual speech synthesis provider; browser speech availability varies.
- Optional Supabase/PostgreSQL for consent-controlled persistence; prefer synthetic data and minimal local state for the demo.
- Optional vision model for prescription OCR, with uncertain text highlighted.

### Data contract

The extraction layer returns language, subject, reported symptoms, negations, onset, duration, severity as reported, unknown fields and evidence spans from the transcript. Missing details remain unknown. The language model cannot override emergency rules or independently prescribe treatment.

## 8. Wispr Flow integration strategy

Aarika should demonstrate two distinct uses of voice technology.

**Building by voice:** Dictate product requirements, implementation prompts, design changes, debugging requests and documentation into development tools using Wispr Flow. Preserve authentic evidence of this workflow, such as usage screenshots or a brief recording, if requested by the competition.

**Using the product by voice:** Evaluate the Wispr Voice API for capturing symptom descriptions, follow-up answers, reminder requests and navigation commands. Confirm the current API authentication, audio format, streaming options, privacy terms, language support and account entitlement using https://api-docs.wisprflow.ai/ before implementation. Do not assume Flow Pro includes API access.

Keep transcription behind a provider interface. If runtime access is unavailable, use a clearly labeled alternative or touch fallback, and accurately report which engine is in use. Do not label simulated transcripts as live Wispr output. A fallback does not remove any competition-specific integration obligation.

## 9. Safety and privacy

Aarika is not a doctor and is not a clinically validated triage service. The hackathon build should use synthetic patient scenarios and demonstrate navigation rather than issue unvalidated low-risk assurances to real patients.

- Potential emergencies override routine flows; never delay escalation to complete a questionnaire.
- Preserve negations, timing and quantities, and confirm uncertain transcriptions where doing so will not delay urgent help.
- Do not diagnose, prescribe or modify medication.
- Avoid definitive claims that home care is safe; real triage requires clinical validation.
- Provide emergency access even when cloud services fail, where the app is already available offline.
- Use explicit consent, data minimization, access controls and retention limits; avoid storing raw audio by default.
- Review applicable Indian health and data protection requirements, including the DPDP framework, before deployment.
- Test dialects, noise, contradictory statements and language switching. Report false negatives and false positives separately.

## 10. MVP execution plan — 27–29 November

| Window | Deliverable |
|---|---|
| First 3 hours | Verify Round 2 brief, rules and API entitlement; define synthetic scenarios and scope |
| Next 6 hours | Accessible interface, voice capture, language selection and voice-driven build evidence |
| Next 8 hours | Structured symptom extraction, confirmation, safety interception and spoken guidance |
| Next 6 hours | Clinician summary, fallback controls and optional reminder or prescription demonstration |
| Next 6 hours | Test regional speech, failure modes, accessibility and deployment |
| Remaining time | Record demo, prepare README, verify submissions and submit before portal deadline |

Suggested division for a three-person team: frontend/accessibility; voice/backend; safety testing, product and submission. If solo, defer all P1/P2 features until P0 is stable.

## 11. Demonstration plan

A three-minute suggested demo (verify official video limit):

- 0:00–0:30: Show the literacy and language barrier through the fictional Muthu scenario.
- 0:30–1:15: Speak a Tamil-English symptom story; show actual transcription and immediate emergency escalation.
- 1:15–2:00: Demonstrate a non-emergency synthetic intake with clarification and confirmed clinician summary.
- 2:00–2:30: Demonstrate a recognition failure and accessible fallback, or a confirmed medication reminder.
- 2:30–3:00: Show genuine Wispr development evidence and explain safety boundaries and impact.

## 12. Evaluation and expected impact

Proposed pilot measures, not achieved results:

| Metric | Illustrative target |
|---|---|
| Independent first-time task completion | 80% |
| Correct extraction of medically relevant speech | 90% per tested language |
| Follow-through on care guidance | 70% within the advised timeframe |
| Medication adherence improvement | 20 percentage points against baseline |
| Missed red flags | Zero in the predefined test suite; not a guarantee in practice |

Start with a small consented usability study using synthetic cases. Any clinical pilot requires clinician oversight, ethical and regulatory review as applicable, and baseline measurements. A longer-term district-level rollout is an aspiration, not a committed partnership or proven market size.

## 13. Hackathon submission positioning

### Idea

Aarika addresses the gap between experiencing a health concern and knowing how to seek appropriate help. Its users speak in familiar languages instead of navigating forms or interpreting medical jargon. It captures health concerns, confirms significant details, flags potential emergencies and offers clear spoken next steps. Supporting features include reading documented prescriptions aloud and voice-created reminders. The product is designed for elderly adults, people with limited literacy, rural households and caregivers. Voice is essential because removing it recreates the very barriers the product is intended to overcome.

### Prompt — implementation brief

Build Aarika as an accessible mobile-first voice healthcare navigation prototype. Use large controls and high-contrast text. Prioritize Tamil and English and support additional languages after testing. Integrate Wispr Flow into the development process and use its runtime voice API if verified and permitted. Show recording state, transcription and the actual active engine. Confirm medically significant details; use structured extraction and a separate safety layer. Interrupt the flow for potential emergencies. Provide short spoken responses, a repeat action and touch fallback. Use synthetic cases, never autonomous diagnoses or invented medication instructions. Add a confirmed clinician summary and, only after the core experience works, a prescription reader and reminders. Label live, mocked and unavailable features clearly. Test language mixing, negation, silence, noisy input and network failures. Keep secrets server-side and avoid collecting real health data in the demo.

### Impact

Aarika aims to make healthcare navigation more independent for people who cannot comfortably use conventional apps. Spoken interaction can reduce the effort required to communicate a concern, understand existing instructions and seek help. Family caregivers may benefit from clearer organization of documented care information. The project measures accessibility through independent task completion, language-specific extraction accuracy, care-seeking follow-through and safety testing. Its greatest risk is incorrect guidance due to misunderstood speech. Conservative escalation, explicit confirmation, clinician oversight and clear limits address that risk without claiming to eliminate it.

## 14. Long-term roadmap

After the hackathon, conduct accessibility research with target users, obtain clinical input and validate transcription across dialects. Expand into consent-controlled family support and verified care directories. Explore community healthcare worker workflows and telephone-based access only after safety and privacy requirements are met. A sustainable business model could involve institutional licensing or healthcare accessibility partnerships, but demand and willingness to pay remain unvalidated.

## 15. Sources and open decisions

- User-supplied HealthVoice Idea, Prompt and Impact preparation notes (Pasted text(3).txt).
- Official competition information: https://hackos.scaler.com/wispr/
- Official FAQ: https://hackos.scaler.com/wispr/dashboard.html
- Organizer press release, 18 Nov 2026: https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html
- Voice API documentation to verify: https://api-docs.wisprflow.ai/

Open items: exact Round 2 brief, submission format, current registration deadline discrepancy, runtime API credentials and entitlement, tested language coverage, clinical reviewer, team membership, deployment and trademark/domain availability for Aarika. Architecture, MVP priorities, tagline and metrics are proposed design decisions, not confirmed implementation or results.

**Aarika — Healthcare begins with a conversation.**
