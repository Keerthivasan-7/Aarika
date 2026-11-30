import rules from "../rules/v1.json";
export type Symptom = keyof typeof rules.phrases;
export type Duration = { value: number; unit: "hour" | "day" | "week" };
export type Patient =
  | "self"
  | "mother"
  | "father"
  | "child"
  | "other"
  | "unknown";
export type Finding = {
  code: Symptom;
  status: "reported" | "uncertain" | "negated" | "conflict";
};
export const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[\u200c\u200d]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const boundary = "[\\p{L}\\p{M}\\p{N}]";
const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (phrase: string) =>
  "(?<!" + boundary + ")" + escaped(phrase) + "(?!" + boundary + ")";
const any = (values: string[]) => new RegExp(values.map(word).join("|"), "iu");
const negation = any([
  "no",
  "not",
  "don't have",
  "doesn't have",
  "without",
  "denies",
  "nahi",
  "नहीं",
  "இல்லை",
  "లేదు",
  "illa",
  "ledhu",
]);
const uncertainty = any([
  "maybe",
  "might",
  "possibly",
  "not sure",
  "don't know",
  "do not know",
  "could be",
  "shayad",
  "शायद",
  "தெரியவில்லை",
  "తెలియదు",
]);
const definiteNegation = any([
  "no",
  "not",
  "don't",
  "never",
  "without",
  "nahi",
  "नहीं",
  "இல்லை",
  "లేదు",
]);
const clauses =
  /[,.!?;।]|(?<![\p{L}\p{M}])(?:but|however|actually|लेकिन|ஆனால்|కానీ)(?![\p{L}\p{M}])/iu;
const patientAliases: Record<Exclude<Patient, "unknown">, string[]> = {
  mother: [
    "mother",
    "mom",
    "mum",
    "amma",
    "mummy",
    "माँ",
    "मां",
    "அம்மா",
    "అమ్మ",
  ],
  father: ["father", "dad", "appa", "papa", "पापा", "அப்பா", "నాన్న"],
  child: [
    "my child",
    "my son",
    "my daughter",
    "baby",
    "infant",
    "newborn",
    "बच्चा",
    "குழந்தை",
    "పిల్ల",
  ],
  other: ["friend", "sister", "brother", "wife", "husband"],
  self: ["i", "myself", "मेरे", "எனக்கு", "నాకు"],
};
const numbers: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  ek: 1,
  do: 2,
  teen: 3,
  एक: 1,
  दो: 2,
  तीन: 3,
  चार: 4,
  ஒரு: 1,
  இரண்டு: 2,
  மூன்று: 3,
  நான்கு: 4,
  ఒక: 1,
  రెండు: 2,
  మూడు: 3,
  నాలుగు: 4,
  rendu: 2,
};
const units: Record<Duration["unit"], string[]> = {
  hour: [
    "hours",
    "hour",
    "hrs",
    "घंटे",
    "घंटा",
    "மணி",
    "மணிநேரம்",
    "గంటలు",
    "gantalu",
  ],
  day: [
    "days",
    "day",
    "din",
    "दिन",
    "நாட்கள்",
    "நாள்",
    "naal",
    "రోజులు",
    "రోజు",
    "rojulu",
  ],
  week: [
    "weeks",
    "week",
    "हफ्ते",
    "सप्ताह",
    "வாரம்",
    "வாரங்கள்",
    "వారం",
    "వారాలు",
  ],
};
const decimal = (text: string) =>
  text.replace(/[०-९௦-௯౦-౯]/g, (char) => {
    const code = char.charCodeAt(0);
    return String(
      code - (code >= 0x0c66 ? 0x0c66 : code >= 0x0be6 ? 0x0be6 : 0x0966),
    );
  });
export function parseDuration(text: string): Duration | undefined {
  const value = decimal(normalize(text));
  for (const [unit, names] of Object.entries(units)) {
    const match = value.match(
      new RegExp(
        "(?<!" +
          boundary +
          ")([0-9]{1,3}|" +
          Object.keys(numbers).join("|") +
          ")\\s*(" +
          names.join("|") +
          ")(?!" +
          boundary +
          ")",
        "iu",
      ),
    );
    if (match)
      return {
        value: numbers[match[1]] ?? Number(match[1]),
        unit: unit as Duration["unit"],
      };
  }
  if (any(["yesterday", "कल से", "நேற்று", "నిన్న"]).test(value))
    return { value: 1, unit: "day" };
}
export function extract(text: string) {
  const normalized = normalize(text);
  const patientMatches = Object.entries(patientAliases)
    .filter(([, names]) => any(names).test(normalized))
    .map(([patient]) => patient as Patient);
  const namedPatients = patientMatches.filter((patient) => patient !== "self");
  const patient =
    namedPatients.length === 1
      ? namedPatients[0]
      : patientMatches.length === 1
        ? patientMatches[0]
        : "unknown";
  const statuses = new Map<Symptom, Set<Finding["status"]>>();
  const patternGroups = [
    {
      entries: Object.entries(rules.phrases) as [Symptom, string[]][],
      negative: false,
    },
    {
      entries: Object.entries(rules.negativePhrases) as [Symptom, string[]][],
      negative: true,
    },
  ];
  for (const clause of normalized.split(clauses)) {
    const matches = patternGroups
      .flatMap(({ entries, negative }) =>
        entries.flatMap(([code, names]) =>
          [
            ...clause.matchAll(
              new RegExp(
                names
                  .slice()
                  .sort((a, b) => b.length - a.length)
                  .map(word)
                  .join("|"),
                "giu",
              ),
            ),
          ].map((m) => ({
            code,
            start: m.index,
            end: m.index + m[0].length,
            negative,
          })),
        ),
      )
      .sort((a, b) => a.start - b.start || b.end - a.end);
    for (const [index, match] of matches.entries()) {
      if (
        matches.some(
          (other) =>
            other !== match &&
            other.start <= match.start &&
            other.end >= match.end &&
            other.end - other.start > match.end - match.start,
        )
      )
        continue;
      const previous = matches
        .filter((other) => other.end <= match.start)
        .at(-1);
      const next = matches
        .slice(index + 1)
        .find((other) => other.start >= match.end);
      const before = clause.slice(previous?.end ?? 0, match.start);
      const after = clause.slice(match.end, next?.start);
      const uncertain = uncertainty.test(before) || uncertainty.test(after);
      const trailingNegation =
        /^(?:\s|')*(?:is absent| இல்லை|இல்லை|లేదు|नहीं(?: है)?|nahi(?: hai)?|illa|ledhu)[\s.]*$/iu;
      const negative =
        match.negative || negation.test(before) || trailingNegation.test(after);
      const doubleNegative =
        negative &&
        [...before.matchAll(new RegExp(definiteNegation.source, "giu"))]
          .length +
          Number(match.negative) >
          1;
      const status =
        uncertain || doubleNegative
          ? "uncertain"
          : negative
            ? "negated"
            : "reported";
      const set = statuses.get(match.code) ?? new Set<Finding["status"]>();
      set.add(status);
      statuses.set(match.code, set);
    }
  }
  const findings: Finding[] = [...statuses].map(([code, states]) => ({
    code,
    status:
      states.has("negated") && states.size > 1
        ? "conflict"
        : states.has("uncertain")
          ? "uncertain"
          : states.has("reported")
            ? "reported"
            : "negated",
  }));
  const ageInMonths = normalized.match(
    /(?:^|[^\p{L}\p{N}])([0-2])\s*(?:-\s*)?(?:months? old|month-old)(?![\p{L}\p{N}])/iu,
  );
  const reportedAge =
    any([
      "newborn",
      "under three months",
      "नवजात",
      "பிறந்த குழந்தை",
      "నవజాత శిశువు",
    ]).test(normalized) || ageInMonths
      ? ("infant" as const)
      : undefined;
  return {
    findings,
    patient,
    duration: parseDuration(normalized),
    reportedAge,
  };
}
