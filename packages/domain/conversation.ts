import rules from "../rules/v1.json";
import {
  extract,
  type Duration,
  type Finding,
  type Patient,
  type Symptom,
  type SymptomDurations,
} from "./extraction";
export const ruleVersion = rules.version;
export const disclaimer = rules.disclaimer;
export const warningSigns = rules.emergency as Symptom[];
export const supportedSymptoms = rules.supported as Symptom[];
export const ages = [
  "infant",
  "under5",
  "child",
  "adult",
  "older",
  "unknown",
] as const;
export type Age = (typeof ages)[number];
export const outcomes = [
  "HOME_CARE",
  "DOCTOR_FEW_DAYS",
  "DOCTOR_TODAY",
  "EMERGENCY",
] as const;
export type Outcome = (typeof outcomes)[number];
export type Answer = "yes" | "no" | "unsure";
export type Question =
  | "warning"
  | "severe"
  | "worsening"
  | "prolonged"
  | "mood_safety"
  | "mood_impact";
export const baseQuestions: Question[] = [
  "warning",
  "severe",
  "worsening",
  "prolonged",
];
export type Stage =
  | "capture"
  | "patient"
  | "confirmation"
  | "followup"
  | "outcome"
  | "handoff";
export interface Consultation {
  stage: Stage;
  patient: Patient;
  age: Age;
  findings: Finding[];
  confirmed: Symptom[];
  warnings: Symptom[];
  answers: Partial<Record<Question, Answer>>;
  symptomDurations: SymptomDurations;
  outcome?: Outcome;
  questionIndex: number;
  unsupported: boolean;
}
export const initial = (): Consultation => ({
  stage: "capture",
  patient: "unknown",
  age: "unknown",
  findings: [],
  confirmed: [],
  warnings: [],
  answers: {},
  questionIndex: 0,
  unsupported: false,
  symptomDurations: {},
});
export type Event =
  | { type: "describe" | "partial" | "revise"; text: string }
  | { type: "pick"; code: Symptom }
  | { type: "next" }
  | { type: "patient"; patient: Patient; age: Age }
  | { type: "confirm"; codes: Symptom[] }
  | { type: "answer"; value: Answer }
  | { type: "mood_safety"; value: Answer; text: string }
  | { type: "edit" }
  | { type: "handoff" }
  | { type: "back" };
const unsafe = (state: Consultation) => {
  const signs = state.findings
    .filter((f) => f.status !== "negated" && warningSigns.includes(f.code))
    .map((f) => f.code);
  if (
    state.age === "infant" &&
    state.findings.some((f) => f.code === "fever" && f.status !== "negated")
  )
    signs.push("infant_fever");
  return [...new Set(signs)];
};
function safety(state: Consultation) {
  const warnings = unsafe(state);
  return warnings.length
    ? {
        ...state,
        warnings,
        stage: "outcome" as const,
        outcome: "EMERGENCY" as const,
      }
    : state;
}
export function questions(state: Consultation): Question[] {
  const moodOnly =
    state.confirmed.length === 1 && state.confirmed[0] === "low_mood";
  const routine =
    state.confirmed.length > 0 &&
    state.confirmed.every((code) => state.symptomDurations[code])
      ? baseQuestions.filter((q) => q !== "prolonged")
      : baseQuestions;
  const relevant = moodOnly
    ? routine.map((q) => (q === "severe" ? "mood_impact" : q))
    : routine;
  return state.confirmed.includes("low_mood") && !state.answers.mood_safety
    ? ["mood_safety", ...relevant]
    : relevant;
}
export function decide(state: Consultation): Outcome {
  if (
    state.outcome === "EMERGENCY" ||
    unsafe(state).length ||
    state.answers.mood_safety === "yes" ||
    state.answers.warning === "yes"
  )
    return "EMERGENCY";
  if (
    state.answers.warning !== "no" ||
    (state.confirmed.includes("low_mood") &&
      state.answers.mood_safety !== "no") ||
    (state.confirmed.length === 1 && state.confirmed[0] === "low_mood"
      ? state.answers.mood_impact
      : state.answers.severe) !== "no" ||
    state.answers.worsening !== "no" ||
    state.age === "infant"
  )
    return "DOCTOR_TODAY";
  const durations = state.confirmed.map((code) => state.symptomDurations[code]);
  const known = durations.filter(
    (duration): duration is Duration => duration !== undefined,
  );
  const longestDays = Math.max(
    0,
    ...known.map(({ value, unit }) =>
      unit === "hour" ? value / 24 : unit === "week" ? value * 7 : value,
    ),
  );
  if (
    state.confirmed.length === 0 ||
    state.unsupported ||
    state.findings.some(
      (f) =>
        f.status === "conflict" ||
        (f.status === "uncertain" && !state.confirmed.includes(f.code)),
    )
  )
    return "DOCTOR_TODAY";
  if (
    state.age === "unknown" ||
    state.age === "under5" ||
    state.age === "older"
  )
    return "DOCTOR_TODAY";
  if (known.length !== durations.length && state.answers.prolonged !== "no")
    return state.answers.prolonged === "yes"
      ? "DOCTOR_FEW_DAYS"
      : "DOCTOR_TODAY";
  if (
    longestDays >= rules.prolongedDays ||
    state.confirmed.some((s) => s !== "cough_cold") ||
    state.age !== "adult"
  )
    return "DOCTOR_FEW_DAYS";
  return "HOME_CARE";
}
export function transition(state: Consultation, event: Event): Consultation {
  if (event.type === "handoff" && state.stage === "outcome")
    return { ...state, stage: "handoff" };
  if (event.type === "back" && state.stage === "handoff")
    return { ...state, stage: "outcome" };
  if (state.outcome === "EMERGENCY") return state;
  if (
    event.type === "describe" ||
    event.type === "partial" ||
    event.type === "revise"
  ) {
    if (!event.text.trim()) return state;
    const report = extract(event.text);
    const combined = new Map(state.findings.map((f) => [f.code, f]));
    for (const finding of report.findings) combined.set(finding.code, finding);
    const findings =
      state.stage === "capture" ? report.findings : [...combined.values()];
    const result = safety({
      ...state,
      findings,
      patient:
        state.stage === "capture" && report.patient !== "unknown"
          ? report.patient
          : state.patient,
      age: report.reportedAge ?? state.age,
      symptomDurations:
        state.stage === "capture"
          ? report.symptomDurations
          : { ...state.symptomDurations, ...report.symptomDurations },
    });
    if (result.outcome === "EMERGENCY") return result;
    if (event.type === "revise") {
      if (!["patient", "confirmation", "followup"].includes(state.stage))
        return state;
      const revisions = report.findings.filter((f) =>
        supportedSymptoms.includes(f.code),
      );
      const merged = new Map(state.findings.map((f) => [f.code, f]));
      const symptomDurations = { ...state.symptomDurations };
      for (const code of state.confirmed) {
        if (!merged.has(code)) merged.set(code, { code, status: "reported" });
      }
      let changed = false;
      for (const finding of revisions) {
        const previous = merged.get(finding.code);
        const timing = report.symptomDurations[finding.code];
        const priorTiming = symptomDurations[finding.code];
        if (
          timing &&
          (timing.unit !== priorTiming?.unit ||
            timing.value !== priorTiming.value)
        ) {
          symptomDurations[finding.code] = timing;
          changed = true;
        } else if (finding.status !== "reported" && priorTiming) {
          delete symptomDurations[finding.code];
          changed = true;
        }
        if (
          previous?.status === finding.status ||
          (!previous && finding.status === "negated")
        )
          continue;
        merged.set(finding.code, finding);
        changed = true;
      }
      if (!changed) return state;
      return {
        ...state,
        stage: state.stage === "patient" ? "patient" : "confirmation",
        findings: [...merged.values()],
        symptomDurations,
      };
    }
    if (event.type === "partial" || state.stage !== "capture") return state;
    return {
      ...result,
      stage: "patient",
      unsupported: !report.findings.some((f) => f.status !== "negated"),
      confirmed: [],
      answers:
        state.answers.mood_safety && state.patient === result.patient
          ? { mood_safety: state.answers.mood_safety }
          : {},
      questionIndex: 0,
    };
  }
  switch (event.type) {
    case "mood_safety": {
      if (state.stage !== "capture") return state;
      const reported = transition(state, {
        type: "describe",
        text: event.text,
      });
      if (
        reported.outcome === "EMERGENCY" ||
        !reported.findings.some(
          (finding) =>
            finding.code === "low_mood" && finding.status !== "negated",
        )
      )
        return reported;
      const answers = { ...reported.answers, mood_safety: event.value };
      if (event.value === "yes")
        return {
          ...reported,
          answers,
          stage: "outcome",
          outcome: "EMERGENCY",
          warnings: ["self_harm"],
        };
      if (event.value === "unsure")
        return {
          ...reported,
          answers,
          stage: "outcome",
          outcome: "DOCTOR_TODAY",
        };
      return { ...reported, answers, stage: "capture" };
    }
    case "pick": {
      if (state.stage !== "capture") return state;
      const previous = state.findings.find((f) => f.code === event.code);
      const findings: Finding[] = previous
        ? state.findings.filter((f) => f.code !== event.code)
        : [...state.findings, { code: event.code, status: "reported" }];
      return safety({ ...state, findings, unsupported: false });
    }
    case "next":
      return state.stage === "capture"
        ? { ...state, stage: "patient", unsupported: !state.findings.length }
        : state;
    case "patient":
      return state.stage === "patient"
        ? safety({
            ...state,
            patient: event.patient,
            age: event.age,
            stage: "confirmation",
            answers:
              event.patient === state.patient ||
              (state.patient === "unknown" && event.patient === "self")
                ? state.answers
                : {},
          })
        : state;
    case "confirm":
      return state.stage === "confirmation"
        ? {
            ...state,
            stage: "followup",
            findings: state.findings.filter(
              (f) => f.status !== "reported" || event.codes.includes(f.code),
            ),
            confirmed: [
              ...new Set(
                event.codes.filter((code) => supportedSymptoms.includes(code)),
              ),
            ],
            questionIndex: 0,
            answers:
              event.codes.includes("low_mood") && state.answers.mood_safety
                ? { mood_safety: state.answers.mood_safety }
                : {},
          }
        : state;
    case "answer": {
      if (state.stage !== "followup") return state;
      const list = questions(state);
      const question = list[state.questionIndex];
      if (!question) return state;
      const next = {
        ...state,
        answers: { ...state.answers, [question]: event.value },
        questionIndex: state.questionIndex + 1,
      };
      if (question === "warning" && event.value === "yes")
        return { ...next, stage: "outcome", outcome: "EMERGENCY" };
      if (question === "warning" && event.value === "unsure")
        return { ...next, stage: "outcome", outcome: "DOCTOR_TODAY" };
      if (question === "mood_safety") {
        if (event.value === "yes")
          return {
            ...next,
            stage: "outcome",
            outcome: "EMERGENCY",
            warnings: ["self_harm"],
          };
        if (event.value === "unsure")
          return { ...next, stage: "outcome", outcome: "DOCTOR_TODAY" };
        return { ...next, questionIndex: state.questionIndex };
      }
      return next.questionIndex === list.length
        ? { ...next, stage: "outcome", outcome: decide(next) }
        : next;
    }
    case "edit":
      return ["capture", "patient", "confirmation", "followup"].includes(
        state.stage,
      )
        ? {
            ...state,
            stage: "capture",
            findings: [],
            confirmed: [],
            answers: {},
            questionIndex: 0,
            symptomDurations: {},
            unsupported: false,
          }
        : state;
    default:
      return state;
  }
}
