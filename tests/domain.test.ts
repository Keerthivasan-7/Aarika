import { describe, it, expect } from "vitest";
import {
  initial,
  transition,
  questions,
  ruleVersion,
  warningSigns,
  type Answer,
  type Consultation,
  type Age,
} from "../packages/domain/conversation";
import { extract, parseDuration } from "../packages/domain/extraction";
import { buildCard, cardText } from "../packages/domain/handoff";
import { cardSchema } from "../packages/contracts";
import multilingual from "./fixtures/extraction.json";
import demos from "../packages/localization/demo.json";
describe("extraction", () => {
  for (const [text, code, status] of multilingual)
    it(text, () =>
      expect(extract(text).findings).toContainEqual({ code, status }),
    );
  it.each(["two days", "दो दिन", "௨ நாட்கள்", "రెండు రోజులు", "2 naal"])(
    "reads %s",
    (text) => expect(parseDuration(text)).toEqual({ value: 2, unit: "day" }),
  );
  it("extracts several symptoms and patient attribution", () => {
    const result = extract("My mother has fever and headache for two days");
    expect(result.patient).toBe("mother");
    expect(result.findings.map((f) => f.code)).toEqual(["fever", "headache"]);
  });
});
function assess(
  text: string,
  age: Age = "adult",
  answers: Answer[] = ["no", "no", "no", "no"],
) {
  let state = transition(initial(), { type: "describe", text });
  state = transition(state, { type: "patient", patient: "self", age });
  state = transition(state, {
    type: "confirm",
    codes: state.findings
      .filter((f) => f.status === "reported")
      .map((f) => f.code),
  });
  for (const value of answers)
    state = transition(state, { type: "answer", value });
  return state;
}
describe("versioned navigation", () => {
  it("checks safety for a confirmed low-mood concern before routine questions", () => {
    const pending = assess("I feel depressed for one week", "adult", []);
    expect(questions(pending)[0]).toBe("mood_safety");
    const continued = transition(pending, { type: "answer", value: "no" });
    expect(questions(continued)[continued.questionIndex]).toBe("warning");
    expect(assess("I feel depressed for one week").outcome).toBe(
      "DOCTOR_FEW_DAYS",
    );
    expect(assess("I feel depressed", "adult", ["unsure"]).outcome).toBe(
      "DOCTOR_TODAY",
    );
  });
  it("runs self-harm phrase checks on interim speech without treating depression alone as an emergency", () => {
    const pending = transition(initial(), {
      type: "partial",
      text: "I feel depressed",
    });
    expect(pending.outcome).toBeUndefined();
    const emergency = transition(pending, {
      type: "partial",
      text: "I feel depressed. I want to die",
    });
    expect(emergency.outcome).toBe("EMERGENCY");
    expect(emergency.warnings).toContain("self_harm");
    const negated = transition(initial(), {
      type: "partial",
      text: "I don't want to die",
    });
    expect(negated.outcome).toBeUndefined();
  });

  it.each(warningSigns)("emergency %s takes precedence", (code) => {
    const state = transition(initial(), { type: "pick", code });
    expect(state.outcome).toBe("EMERGENCY");
    expect(transition(state, { type: "describe", text: "no emergency" })).toBe(
      state,
    );
  });
  it.each(Object.entries(demos))(
    "%s fictional chest heaviness is detected",
    (_lang, scenario) => {
      const state = transition(initial(), {
        type: "partial",
        text: scenario.emergency,
      });
      expect(state.outcome).toBe("EMERGENCY");
    },
  );
  it.each(Object.entries(demos))(
    "%s fictional cold reaches monitoring",
    (_lang, scenario) => {
      expect(assess(scenario.cold).outcome).toBe("HOME_CARE");
    },
  );
  it("recognizes infant fever with given age, language hint or numeric age", () => {
    expect(assess("fever", "infant").outcome).toBe("EMERGENCY");
    expect(assess("2-month-old baby has fever").outcome).toBe("EMERGENCY");
    expect(assess("newborn fever").outcome).toBe("EMERGENCY");
  });
  it("keeps uncertainty, contradictions and unknown age from turning into reassurance", () => {
    expect(assess("runny nose", "unknown").outcome).toBe("DOCTOR_TODAY");
    expect(assess("runny nose", "older").outcome).toBe("DOCTOR_TODAY");
    expect(assess("runny nose", "under5").outcome).toBe("DOCTOR_TODAY");
    expect(assess("no cough, but cough", "adult").outcome).toBe("DOCTOR_TODAY");
    expect(assess("dizziness").outcome).toBe("DOCTOR_TODAY");
    expect(
      assess("runny nose", "adult", ["no", "unsure", "no", "no"]).outcome,
    ).toBe("DOCTOR_TODAY");
    expect(assess("maybe chest pain").outcome).toBe("EMERGENCY");
  });
  it("evaluates supported symptoms and conservative non-emergency outcomes", () => {
    for (const text of ["fever", "headache", "stomach pain", "injury"])
      expect(assess(text).outcome).toBe("DOCTOR_FEW_DAYS");
    expect(assess("runny nose for two weeks").outcome).toBe("DOCTOR_FEW_DAYS");
    expect(
      assess("runny nose", "adult", ["no", "no", "yes", "no"]).outcome,
    ).toBe("DOCTOR_TODAY");
    expect(assess("runny nose", "adult", ["yes"]).outcome).toBe("EMERGENCY");
    expect(assess("runny nose", "adult", ["unsure"]).outcome).toBe(
      "DOCTOR_TODAY",
    );
    expect(questions(initial()).length).toBeLessThanOrEqual(5);
  });
  it("stores a structured handoff with its rule version and no source text", () => {
    const state: Consultation = assess("My headache for one day");
    const card = cardSchema.parse(
      buildCard(
        state,
        crypto.randomUUID(),
        new Date().toISOString(),
        "en",
        true,
      ),
    );
    expect(card.version).toBe(ruleVersion);
    expect(cardText(card)).toContain("Not a diagnosis.");
    expect(JSON.stringify(card)).not.toContain("My headache");
  });
});
