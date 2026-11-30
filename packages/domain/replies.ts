import { ages, type Age, type Answer, type Question } from "./conversation";
import { extract, normalize, parseDuration } from "./extraction";

const responses: Record<Answer, readonly string[]> = {
  yes: [
    "yes",
    "yes that is right",
    "yes that's right",
    "correct",
    "yeah",
    "haan",
    "han",
    "हाँ",
    "हां",
    "जी हाँ",
    "ஆம்",
    "ஆமாம்",
    "சரி",
    "ama",
    "aama",
    "అవును",
    "అవునండి",
    "avunu",
    "അതെ",
    "ഹൗದು",
    "ಹೌದು",
  ],
  no: [
    "no",
    "no it is not",
    "no it isn't",
    "no it hasn't",
    "not at all",
    "nope",
    "nahi",
    "नहीं",
    "नही",
    "இல்லை",
    "illa",
    "కాదు",
    "లేదు",
    "ledhu",
    "kaadu",
    "അല്ല",
    "ഇല്ല",
    "ಇಲ್ಲ",
  ],
  unsure: [
    "unsure",
    "not sure",
    "i don't know",
    "i do not know",
    "maybe",
    "पता नहीं",
    "मालूम नहीं",
    "தெரியவில்லை",
    "theriyala",
    "తెలియదు",
    "teliyadu",
    "ഉറപ്പില്ല",
    "അറിയില്ല",
    "ಖಚಿತವಿಲ್ಲ",
    "ಗೊತ್ತಿಲ್ಲ",
  ],
};
const phrase = (text: string) =>
  normalize(text)
    .replace(/[,.!?;।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
export function plainAnswer(text: string): Answer | undefined {
  const value = phrase(text);
  return (Object.entries(responses) as [Answer, readonly string[]][]).find(
    ([, phrases]) => phrases.includes(value),
  )?.[0];
}
const finishedDescriptions = new Set([
  "that's all",
  "no that's all",
  "that is all",
  "that's everything",
  "i'm done",
  "i am done",
  "done",
  "nothing else",
  "no nothing else",
  "अभी इतना ही",
  "बस इतना ही",
  "और कुछ नहीं",
  "இவ்வளவுதான்",
  "வேறு எதுவும் இல்லை",
  "ఇంతే",
  "ఇంకేమీ లేదు",
  "അത്രയേയുള്ളൂ",
  "വേറെ ഒന്നുമില്ല",
  "ಅಷ್ಟೇ",
  "ಬೇರೆ ಏನೂ ಇಲ್ಲ",
]);
export function finishedDescribing(text: string, askedAnythingElse: boolean) {
  const value = phrase(text);
  return (
    finishedDescriptions.has(value) ||
    (askedAnythingElse && plainAnswer(text) === "no")
  );
}
const specificReplies: Partial<
  Record<Question, Partial<Record<Answer, string[]>>>
> = {
  mood_safety: {
    no: [
      "i am not thinking about suicide",
      "i don't want to hurt myself",
      "i'm not thinking about hurting myself",
    ],
  },
  mood_impact: {
    yes: [
      "i can't sleep",
      "i cannot sleep",
      "i can barely sleep",
      "i'm struggling to eat",
      "i am struggling to eat",
      "i can't get out of bed",
    ],
    no: ["i can still do my daily tasks", "i can still take care of myself"],
  },
  severe: {
    yes: ["the symptoms are severe", "it is severe", "it's severe"],
    no: ["the symptoms are not severe", "it isn't severe", "it's mild"],
  },
  worsening: {
    yes: [
      "it's getting worse",
      "it is getting worse",
      "the symptoms are getting worse",
      "மோசமாகிறது",
      "లక్షణాలు తీవ్రమవుతున్నాయి",
      "लक्षण बढ़ रहे हैं",
    ],
    no: [
      "it's not getting worse",
      "it is not getting worse",
      "it's the same",
      "the symptoms are the same",
      "மோசமாகவில்லை",
      "లక్షణాలు పెరగలేదు",
      "लक्षण नहीं बढ़ रहे हैं",
    ],
  },
  prolonged: {
    no: [
      "it started today",
      "it started this morning",
      "it started yesterday",
      "இன்று தொடங்கியது",
      "ఈ రోజు మొదలైంది",
      "आज शुरू हुआ",
    ],
  },
};
export function questionAnswer(
  question: Question,
  text: string,
): Answer | undefined {
  const value = phrase(text);
  return (
    plainAnswer(text) ??
    (
      Object.entries(specificReplies[question] ?? {}) as [Answer, string[]][]
    ).find(([, phrases]) => phrases.includes(value))?.[0]
  );
}

export function moodSafetyReply(text: string) {
  const answer = questionAnswer("mood_safety", text);
  if (answer) return { answer, detail: "" };
  // Accept a negative answer with a duration only. Other trailing words may change its meaning.
  const detail = normalize(text).match(
    /^no(?:[,.;]\s*|\s+)((?:(?:it has been|it's been|for|about)\s+)*(?:\d{1,3}|one|two|three|four|five|six|seven)\s+(?:hours?|days?|weeks?))[.!?]?$/u,
  )?.[1];
  if (detail && parseDuration(detail)) return { answer: "no" as const, detail };
}
const self =
  /^(?:me|for me|myself|for myself|நான்|எனக்கு|నేను|నాకు|मैं|मेरे लिए|ഞാൻ|എനിക്ക്|ನಾನು|ನನಗೆ)(?:[,.! ]|$)/u;
const yearWords =
  /(?:^|[^\p{N}])(\d{1,3})\s*(?:-?\s*years?\s*old|\s*வயது|\s*ఏళ్లు|\s*साल)/u;
export function patientReply(text: string, labels: Record<Age, string>) {
  const value = normalize(text).replace(/[.!?।]$/u, "");
  const report = extract(value);
  const match =
    value.match(yearWords) ??
    value.match(/^(?:i am |i'm |she is |he is )?(\d{1,3})$/u);
  const years = match ? Number(match[1]) : undefined;
  const age =
    report.reportedAge ??
    ages.find((code) => normalize(labels[code]) === value) ??
    (years === undefined || years < 1 || years > 120
      ? undefined
      : years < 5
        ? "under5"
        : years < 18
          ? "child"
          : years < 60
            ? "adult"
            : "older");
  return {
    patient: self.test(value) ? ("self" as const) : report.patient,
    age,
  };
}
