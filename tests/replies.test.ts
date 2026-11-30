import { expect, it } from "vitest";
import { initial, transition } from "../packages/domain/conversation";
import { patientReply, plainAnswer } from "../packages/domain/replies";
import { translations } from "../packages/localization";

it("recognizes supported short answers and leaves symptom-bearing replies to the symptom parser", () => {
  for (const [phrase, value] of [
    ["yes", "yes"],
    ["இல்லை", "no"],
    ["తెలియదు", "unsure"],
    ["हाँ", "yes"],
  ])
    expect(plainAnswer(phrase)).toBe(value);
  for (const phrase of [
    "I think so but I also have a cough",
    "No chest pain",
    "No, but my arm feels weak",
  ])
    expect(plainAnswer(phrase)).toBeUndefined();
  expect(
    patientReply("For my mother, she is 65 years old.", translations.en.age),
  ).toEqual({ patient: "mother", age: "older" });
  expect(patientReply("18–59 years", translations.en.age).age).toBe("adult");
  expect(patientReply("నాకు", translations.te.age).patient).toBe("self");
  expect(patientReply("எனக்கு", translations.ta.age).patient).toBe("self");
  expect(patientReply("मेरे लिए", translations.hi.age).patient).toBe("self");
});

it("proposes a symptom correction without overwriting the confirmed list or trusting stale duration", () => {
  let state = transition(initial(), {
    type: "describe",
    text: "I have fever and headache for two days",
  });
  state = transition(state, { type: "patient", patient: "self", age: "adult" });
  state = transition(state, { type: "confirm", codes: ["fever", "headache"] });
  state = transition(state, { type: "answer", value: "no" });
  const revised = transition(state, {
    type: "revise",
    text: "No headache, I also have a cough.",
  });
  expect(revised.stage).toBe("confirmation");
  expect(revised.confirmed).toEqual(["fever", "headache"]);
  expect(revised.findings).toEqual([
    { code: "fever", status: "reported" },
    { code: "headache", status: "negated" },
    { code: "cough_cold", status: "reported" },
  ]);
  expect(revised.symptomDurations).toEqual({});
  expect(
    transition(revised, { type: "confirm", codes: ["fever", "cough_cold"] })
      .answers,
  ).toEqual({});
});

it("interrupts a late reply with emergency guidance and keeps earlier reported context", () => {
  let state = transition(initial(), {
    type: "describe",
    text: "My mother has a cough",
  });
  state = transition(state, {
    type: "patient",
    patient: "mother",
    age: "older",
  });
  state = transition(state, { type: "confirm", codes: ["cough_cold"] });
  const emergency = transition(state, {
    type: "partial",
    text: "I noticed she cannot breathe",
  });
  expect(emergency.patient).toBe("mother");
  expect(emergency.confirmed).toEqual(["cough_cold"]);
  expect(emergency.outcome).toBe("EMERGENCY");
  expect(transition(emergency, { type: "revise", text: "Just a cough" })).toBe(
    emergency,
  );
});
