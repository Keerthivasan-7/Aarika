import rules from "../rules/v1.json";
export type Symptom = keyof typeof rules.phrases;
export type Duration = { value: number; unit: "hour" | "day" | "week" };
export type SymptomDurations = Partial<Record<Symptom, Duration>>;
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
  "ഇല്ല",
  "ಇಲ್ಲ",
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
    "അമ്മ",
    "അമ്മയുടെ",
    "ಅಮ್ಮ",
    "ಅಮ್ಮನಿಗೆ",
  ],
  father: [
    "father",
    "dad",
    "appa",
    "papa",
    "पापा",
    "அப்பா",
    "నాన్న",
    "അച്ഛൻ",
    "ತಂದೆ",
  ],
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
    "കുട്ടി",
    "ಮಗು",
  ],
  other: ["friend", "sister", "brother", "wife", "husband"],
  self: ["i", "myself", "मेरे", "எனக்கு", "నాకు", "എനിക്ക്", "ನನಗೆ"],
};
const numbers: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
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
  ഒരു: 1,
  രണ്ട്: 2,
  മൂന്ന്: 3,
  ಒಂದು: 1,
  ಎರಡು: 2,
  ಮೂರು: 3,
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
    "മണിക്കൂർ",
    "ಗಂಟೆ",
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
    "ദിവസം",
    "ദിവസമായി",
    "ದಿನ",
    "ದಿನದಿಂದ",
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
    "ആഴ്ച",
    "ವಾರ",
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
  if (
    /\b(?:\d{1,3}|one|two|three|four|five|six|seven)(?:\s*[-–]\s*|\s+(?:or|to)\s+)(?:\d{1,3}|one|two|three|four|five|six|seven)\b/u.test(
      value,
    )
  )
    return;
  const durations = new Map<string, Duration>();
  const add = (duration: Duration) =>
    durations.set(durationText(duration), duration);
  for (const [unit, names] of Object.entries(units)) {
    const matches = value.matchAll(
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
        "giu",
      ),
    );
    for (const match of matches)
      add({
        value: numbers[match[1]] ?? Number(match[1]),
        unit: unit as Duration["unit"],
      });
  }
  if (
    any([
      "yesterday",
      "last night",
      "कल से",
      "कल रात",
      "நேற்று",
      "நேற்று இரவு",
      "నిన్న",
      "నిన్న రాత్రి",
    ]).test(value)
  )
    add({ value: 1, unit: "day" });
  if (
    any([
      "today",
      "this morning",
      "tonight",
      "आज",
      "आज सुबह",
      "இன்று",
      "இன்று காலை",
      "ఈ రోజు",
      "ఈ రోజు ఉదయం",
    ]).test(value)
  )
    add({ value: 0, unit: "day" });
  if (durations.size === 1) return [...durations.values()][0];
}

const correctionMarker =
  /^(?:actually|correction|i meant|असल में|सुधार|உண்மையில்|திருத்தம்|నిజానికి|సవరణ)(?:\s|$)/iu;
const durationText = (value: Duration) => `${value.value}/${value.unit}`;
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
  const timings = new Map<Symptom, Map<string, Duration>>();
  const unassigned = new Map<string, Duration>();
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
  let correcting = false;
  const parts = normalized.split(new RegExp(`(${clauses.source})`, "iu"));
  for (const [position, part] of parts.entries()) {
    const clause = part.trim();
    if (!clause) continue;
    const marker = correctionMarker.exec(clause)?.[0];
    if (marker) correcting = true;
    if (position % 2 !== 0 || marker === clause) continue;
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
    let earlierTiming = false;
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
      if (status !== "reported") continue;
      const timing = parseDuration(after);
      if (!timing) continue;
      // A bare duration after a list can refer to the entire list.
      if (
        previous &&
        !earlierTiming &&
        !any([
          "started",
          "began",
          "since",
          "शुरू हुआ",
          "तब से",
          "தொடங்கியது",
          "ஆரம்பித்தது",
          "మొదలైంది",
        ]).test(after)
      )
        continue;
      earlierTiming = true;
      const values = correcting
        ? new Map<string, Duration>()
        : (timings.get(match.code) ?? new Map<string, Duration>());
      values.set(durationText(timing), timing);
      timings.set(match.code, values);
    }
    if (!matches.length) {
      const timing = parseDuration(clause);
      if (timing) unassigned.set(durationText(timing), timing);
    }
    correcting = false;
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
  const active = findings.filter((finding) => finding.status !== "negated");
  const symptomDurations: SymptomDurations = {};
  for (const finding of active) {
    if (finding.status !== "reported") continue;
    const values =
      timings.get(finding.code) ??
      (active.length === 1 ? unassigned : undefined);
    if (values?.size === 1)
      symptomDurations[finding.code] = [...values.values()][0];
  }
  const ageInMonths = normalized.match(
    /(?:^|[^\p{L}\p{N}])([0-2])\s*(?:-\s*)?(?:months? old|month-old)(?![\p{L}\p{N}])/iu,
  );
  const olderBabyMonths = normalized.match(
    /(?:^|[^\p{L}\p{N}])([3-9]|1[0-1])\s*(?:-\s*)?(?:months? old|month-old)(?![\p{L}\p{N}])/iu,
  );
  const explicitYearMatch =
    normalized.match(
      /(?:^|[^\p{L}\p{N}])(\d{1,3})\s*(?:-?\s*years?\s*old|\s*yrs?\s*old|\s*year-old|\s*வயது|\s*ఏళ్లు|\s*साल)(?![\p{L}\p{N}])/iu,
    ) ??
    normalized.match(
      /(?:^|[^\p{L}\p{N}])(?:aged?|age\s+is|i\s+am|i'm|she\s+is|she's|he\s+is|he's|(?:mother|father|mom|dad|son|daughter|child|wife|husband|brother|sister|friend)\s+is)\s+(\d{1,3})(?=\s*(?:[,.;!?]|and\b|with\b|$))/iu,
    );
  const ageYears = explicitYearMatch ? Number(explicitYearMatch[1]) : undefined;
  const reportedAge =
    any([
      "newborn",
      "under three months",
      "नवजात",
      "பிறந்த குழந்தை",
      "నవజాత శిశువు",
    ]).test(normalized) || ageInMonths
      ? ("infant" as const)
      : olderBabyMonths
        ? ("under5" as const)
        : ageYears !== undefined && ageYears >= 1 && ageYears <= 120
          ? ageYears < 5
            ? ("under5" as const)
            : ageYears < 18
              ? ("child" as const)
              : ageYears < 60
                ? ("adult" as const)
                : ("older" as const)
          : undefined;
  return {
    findings,
    patient,
    duration:
      active.length === 1 ? symptomDurations[active[0].code] : undefined,
    symptomDurations,
    reportedAge,
  };
}
