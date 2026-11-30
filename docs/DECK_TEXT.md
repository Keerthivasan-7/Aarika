# Four pitch sections

## Problem and solution

Typing and medical vocabulary can prevent people from communicating a concern. Aarika turns a spoken, typed or tapped description into a short guided flow and an English summary that the user can bring to a healthcare professional.

## Target users and potential impact

Start with older adults, caregivers and people who prefer Tamil, Telugu, Hindi or English. Proposed targets include more independent task completion, faster comprehension of the next step, and fewer unanswered handoff details. No measured outcomes are available.

## Technical dependencies and failure handling

The browser runs deterministic, versioned rules. Optional voice uses Wispr Flow or browser recognition with consent. Tap input, fictional scenarios and handoff generation work offline after caching. Optional Supabase saves require authenticated user context and consent. Local checks continue during outages.

## Launch and validation

Recruit a small supervised usability group with community healthcare workers, ASHA workers, Anganwadi staff, primary health centres, clinicians and language reviewers. Measure independent completion, time to understandable guidance, correct extraction by language and accent, recovery after recognition problems, agreement with clinician-reviewed escalation, handoff usefulness and user confidence. Consider a three-district pilot only after the supervised results and safety review support expansion.
