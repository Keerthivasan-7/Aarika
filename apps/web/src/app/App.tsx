import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronRight,
  CircleHelp,
  ClipboardPlus,
  Hand,
  HeartPulse,
  Keyboard,
  LogIn,
  Mic,
  Phone,
  Play,
  ShieldCheck,
  Square,
  TriangleAlert,
  Volume2,
  X,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { answerSchema } from "../../../../packages/contracts";
import type {
  Card,
  RepairInteraction,
  RepairStyle,
} from "../../../../packages/contracts";
import {
  initial,
  questions,
  supportedSymptoms,
  transition,
  warningSigns,
  type Age,
  type Answer,
  type Event,
} from "../../../../packages/domain/conversation";
import type {
  Duration,
  Patient,
  Symptom,
  SymptomDurations,
} from "../../../../packages/domain/extraction";
import { buildCard } from "../../../../packages/domain/handoff";
import {
  patientReply,
  plainAnswer,
  moodSafetyReply,
  questionAnswer,
  finishedDescribing,
} from "../../../../packages/domain/replies";
import { extract, parseDuration } from "../../../../packages/domain/extraction";
import {
  languageNames,
  locales,
  translations,
  type Copy,
  type Language,
} from "../../../../packages/localization";
import demos from "../../../../packages/localization/demo.json";
import {
  BrowserVoice,
  speak,
  stopLocalSpeech,
} from "../../../../packages/voice/browser";
import {
  VoiceManager,
  type VoiceSnapshot,
} from "../../../../packages/voice/manager";
import {
  playGuidePrompt,
  playRecordedIntro,
} from "../../../../packages/voice/natural";
import {
  guidePrompt,
  type GuidePrompt,
} from "../../../../packages/voice/prompts";
import { WisprVoice } from "../../../../packages/voice/wispr";
import { Shell, LanguageChoices } from "../components/Shell";
import {
  AboutPage,
  ContactPage,
  FeaturesPage,
  HomePage,
  OnboardingLanguage,
  OnboardingWelcome,
  ServicesPage,
  type SitePage,
} from "../components/SitePages";
import { Handoff } from "../components/Handoff";
import { CarePage } from "../components/CarePage";
import { History } from "../components/History";
import { Settings } from "../components/Settings";
import { SignInForm } from "../components/SignInForm";
import { useCloud } from "../hooks/useCloud";
import { usePreferences } from "../hooks/usePreferences";
import { localHistory } from "../repositories/history";
import { clarificationStyle } from "../services/conversationHelp";

type Panel = "home" | "signIn" | "consent" | "check" | "demo";
type Modal = "language" | "emergency" | undefined;
type Demo = keyof typeof demos.en;
const demoOrder: Demo[] = ["emergency", "fever", "cold", "failure", "mixed"];
const patientOptions: Patient[] = [
  "self",
  "mother",
  "father",
  "child",
  "other",
];
const answerOptions = answerSchema.options;
const outcomePrompt: Record<
  "HOME_CARE" | "DOCTOR_FEW_DAYS" | "DOCTOR_TODAY" | "EMERGENCY",
  GuidePrompt
> = {
  HOME_CARE: "outcome_home",
  DOCTOR_FEW_DAYS: "outcome_few_days",
  DOCTOR_TODAY: "outcome_today",
  EMERGENCY: "outcome_emergency",
};
const stepFor = {
  capture: 0,
  patient: 1,
  confirmation: 2,
  followup: 3,
  outcome: 4,
  handoff: 4,
};
const EMERGENCY_CONFIG: { number: string; fallbackNumber: string } = {
  number: "108",
  fallbackNumber: "112",
};
function parseSiteHash(hash: string): SitePage {
  switch (hash.replace(/^#\/?/, "").toLowerCase()) {
    case "about":
      return "about";
    case "services":
      return "services";
    case "care":
      return "care";
    case "features":
      return "features";
    case "contact":
      return "contact";
    default:
      return "home";
  }
}
function Dialog({
  title,
  close,
  label,
  returnFocusRef,
  children,
}: {
  title: string;
  close: () => void;
  label: string;
  returnFocusRef?: RefObject<HTMLElement>;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      returnFocusRef?.current?.focus();
    };
  }, [returnFocusRef]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="dialog-content stack">
        <header>
          <h2 id="dialog-title">{title}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label={label}
            onClick={close}
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
function Calls({ t, s }: { t: Copy["ui"]; s: Copy["site"] }) {
  if (!EMERGENCY_CONFIG.number)
    return <p className="feedback">{s.emergencyGeneric}</p>;
  return (
    <div className="stack">
      <a
        className="primary danger-button"
        href={"tel:" + EMERGENCY_CONFIG.number}
      >
        <Phone size={20} />
        {t.call}
      </a>
      {EMERGENCY_CONFIG.fallbackNumber && (
        <a
          className="text-button"
          href={"tel:" + EMERGENCY_CONFIG.fallbackNumber}
        >
          {t.alsoCall}
        </a>
      )}
    </div>
  );
}
export function App() {
  const [preferences, setPreferences, languageSaved, markLanguageSaved] =
    usePreferences();
  const language = preferences.language;
  const copy = translations[language],
    t = copy.ui;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const cloud = useCloud();
  const [panel, setPanel] = useState<Panel>("home");
  const [sitePage, setSitePage] = useState<SitePage>(() =>
    parseSiteHash(window.location.hash),
  );
  const [onboardingStep, setOnboardingStep] = useState<"welcome" | "language">(
    "welcome",
  );
  const [pendingLang, setPendingLang] = useState<Language>();
  const [modal, setModal] = useState<Modal>();
  const emergencyTriggerRef = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState(initial);
  const stateRef = useRef(state);
  const [draft, setDraft] = useState("");
  const [intake, setIntake] = useState<{
    text: string;
    question:
      | "onset"
      | "more"
      | "moreDetail"
      | "clarify"
      | "dep"
      | "moodSafety"
      | "moodOnset";
    heardDuration?: Duration;
    heardTimings?: SymptomDurations;
    turn: number;
  }>();
  const [consent, setConsent] = useState(false);
  const [input, setInput] = useState(false);
  const [demo, setDemo] = useState<Demo>();
  const [demoFailure, setDemoFailure] = useState(0);
  const [voice, setVoice] = useState<VoiceSnapshot>({ status: "idle" });
  const [voiceMessage, setVoiceMessage] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [voiceTurns, setVoiceTurns] = useState(false);
  const [naturalPrompts, setNaturalPrompts] = useState(true);
  const [retryPrompt, setRetryPrompt] = useState(0);
  const [retryStyle, setRetryStyle] = useState<RepairStyle>("repeat");
  const [patient, setPatient] = useState<Patient>("unknown");
  const [age, setAge] = useState<Age>("unknown");
  const [ageInput, setAgeInput] = useState("");
  const [confirmed, setConfirmed] = useState<Symptom[]>([]);
  const [card, setCard] = useState<Card>();
  const [past, setPast] = useState<Card>();
  const [reportSaved, setReportSaved] = useState(false);
  const configured = useRef(false);
  const intakeRef = useRef(intake);
  intakeRef.current = intake;
  const speechTurn = useRef(0);
  const remotePlayback = useRef<AbortController>();
  const naturalVoiceFailed = useRef(false);
  const listenLatest = useRef<() => void>(() => undefined);
  const firstFocus = useRef(true);
  const manager = useMemo(
    () =>
      new VoiceManager(
        [new WisprVoice(() => configured.current), new BrowserVoice()],
        setVoice,
      ),
    [],
  );
  const idleVoice = !["requesting", "listening", "processing"].includes(
    voice.status,
  );
  const activePanel = pathname === "/" && panel !== "home";
  const setConsult = (value: ReturnType<typeof initial>) => {
    stateRef.current = value;
    setState(value);
  };
  useEffect(() => {
    configured.current = Boolean(cloud.capabilities?.wispr);
  }, [cloud.capabilities]);
  useEffect(
    () => () => {
      manager.dispose();
      stopLocalSpeech();
    },
    [manager],
  );
  useEffect(() => {
    const onHashChange = () => {
      setSitePage(parseSiteHash(window.location.hash));
      setPast(undefined);
      setPanel("home");
      if (pathname !== "/") navigate("/");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [navigate, pathname]);
  useEffect(() => {
    if (firstFocus.current) {
      firstFocus.current = false;
      return;
    }
    document
      .querySelector<HTMLElement>("#main h1")
      ?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname, panel, sitePage, state.stage, past]);
  const stopSpeech = () => {
    speechTurn.current++;
    remotePlayback.current?.abort();
    stopLocalSpeech();
    setSpeaking(false);
  };
  function dispatch(event: Event) {
    const before = stateRef.current;
    const after = transition(before, event);
    if (after === before) return;
    setConsult(after);
    if (after.stage === "patient") {
      setPatient(after.patient);
      setAge(after.age);
    }
    if (after.stage === "confirmation")
      setConfirmed(
        after.findings
          .filter(
            (f) =>
              f.status === "reported" && supportedSymptoms.includes(f.code),
          )
          .map((f) => f.code),
      );
    if (after.stage === "outcome" && before.stage !== "handoff") {
      setDraft("");
      stopSpeech();
      void manager.cancel();
      setReportSaved(false);
      setCard(
        buildCard(
          after,
          crypto.randomUUID(),
          new Date().toISOString(),
          language,
          Boolean(demo),
        ),
      );
    }
  }
  function reset() {
    naturalVoiceFailed.current = false;
    void manager.cancel();
    stopSpeech();
    setPast(undefined);
    setPanel("home");
    setConsult(initial());
    setCard(undefined);
    setReportSaved(false);
    setPatient("unknown");
    setAge("unknown");
    setAgeInput("");
    setConfirmed([]);
    setDraft("");
    setIntake(undefined);
    setDemo(undefined);
    setDemoFailure(0);
    setConsent(false);
    setInput(false);
    setVoiceMessage("");
    setVoiceTurns(false);
    setRetryPrompt(0);
  }
  function goHome() {
    reset();
    navigate("/");
  }
  function open(next: Panel) {
    reset();
    navigate("/");
    setPanel(next);
  }
  function startCheck() {
    open(cloud.session ? "consent" : "signIn");
  }
  function speakPresetOrDevice(
    lang: Language,
    text: string,
    preset: GuidePrompt | undefined,
    allowOnlineBrowser: boolean,
    notifyMissing: boolean,
  ) {
    const generation = ++speechTurn.current;
    const controller = new AbortController();
    remotePlayback.current = controller;
    setSpeaking(true);
    setVoiceMessage("");
    const finish = () => {
      if (generation !== speechTurn.current) return;
      setSpeaking(false);
    };
    const playBrowser = () => {
      if (generation !== speechTurn.current) return;
      if (
        !speak(
          text,
          locales[lang],
          preferences.rate,
          finish,
          allowOnlineBrowser,
        )
      ) {
        finish();
        if (notifyMissing) setVoiceMessage(t.noVoice);
      }
    };
    if (
      preset &&
      cloud.capabilities?.naturalVoice &&
      naturalPrompts &&
      !naturalVoiceFailed.current
    ) {
      void playGuidePrompt(
        lang,
        preset,
        preferences.rate,
        controller.signal,
      ).then((played) => {
        if (generation !== speechTurn.current) return;
        if (played) finish();
        else playBrowser();
      });
      return;
    }
    playBrowser();
  }
  function selectLanguage(lang: Language) {
    setVoiceTurns(false);
    stopSpeech();
    void manager.cancel();
    markLanguageSaved();
    naturalVoiceFailed.current = false;
    setPreferences((value) => ({ ...value, language: lang }));
    setModal(undefined);
    if (
      speak(
        languageNames[lang],
        locales[lang],
        preferences.rate,
        () => setSpeaking(false),
        true,
      )
    ) {
      setSpeaking(true);
      return;
    }
    if (cloud.capabilities?.naturalVoice && naturalPrompts) {
      const generation = ++speechTurn.current;
      const controller = new AbortController();
      remotePlayback.current = controller;
      setSpeaking(true);
      void playGuidePrompt(
        lang,
        "lang",
        preferences.rate,
        controller.signal,
      ).then(() => {
        if (generation === speechTurn.current) setSpeaking(false);
      });
    }
  }
  function read(text: string, preset?: GuidePrompt) {
    if (speaking) {
      stopSpeech();
      return;
    }
    void manager.cancel();
    speakPresetOrDevice(
      language,
      text,
      preset,
      Boolean(preset) || consent,
      true,
    );
  }
  function chooseDemo(value: Demo) {
    setDemo(value);
    setPanel("check");
    setDraft(demos[language][value]);
    setDemoFailure(value === "failure" ? 1 : 0);
    setInput(true);
  }
  function listen() {
    stopSpeech();
    setVoiceMessage("");
    void manager.start(consent, {
      locale: locales[language],
      waitForPause: stateRef.current.stage === "capture",
      shouldFinish: (text) =>
        Boolean(
          intakeRef.current &&
          finishedDescribing(
            text,
            intakeRef.current.question === "more" ||
              intakeRef.current.question === "moreDetail",
          ),
        ),
      onPartial: ({ text }) => {
        setDraft(text);
        dispatch({ type: "partial", text: joinIntake(text) });
      },
      onFinal: ({ text, confidence, provisional }) => {
        dispatch({ type: "partial", text: joinIntake(text) });
        if (stateRef.current.outcome === "EMERGENCY") return;
        setDraft(text);
        if (
          provisional ||
          (confidence !== undefined && confidence > 0 && confidence < 0.6)
        ) {
          setVoiceTurns(false);
          setVoiceMessage(t.heard);
          setInput(true);
          return;
        }
        acceptReply(text);
      },
      onError: (error) => {
        setVoiceTurns(false);
        if (error !== "silence") setInput(true);
      },
    });
  }
  function startVoice() {
    if (demo) return;
    if (!consent) {
      setPanel("consent");
      return;
    }
    if (voiceTurns) listen();
    else {
      setVoiceTurns(true);
      setRetryPrompt(0);
    }
  }
  function joinIntake(text: string) {
    if (stateRef.current.stage !== "capture" || !intake) return text;
    return [intake.text, text.trim()]
      .filter(Boolean)
      .join(/[.!?।]$/u.test(intake.text) ? " " : ". ");
  }
  function finishIntake(extra = "") {
    const text = joinIntake(extra).trim();
    if (!text) return;
    stopSpeech();
    void manager.cancel();
    setIntake(undefined);
    setDraft("");
    setVoiceMessage("");
    dispatch({ type: "describe", text });
  }
  function confirmDepression(answer: "yes" | "no") {
    if (intake?.question !== "dep") return;
    if (draft.trim()) dispatch({ type: "partial", text: joinIntake(draft) });
    if (stateRef.current.outcome === "EMERGENCY") return;
    stopSpeech();
    void manager.cancel();
    setDraft("");
    setVoiceMessage("");
    if (answer === "yes") {
      setIntake({
        text: copy.symptom.low_mood,
        question: "moodSafety",
        turn: intake.turn + 1,
      });
    } else {
      setIntake(undefined);
    }
  }
  function answerMoodSafety(value: Answer, detail = "") {
    if (intake?.question !== "moodSafety") return;
    if (draft.trim()) dispatch({ type: "partial", text: joinIntake(draft) });
    if (stateRef.current.outcome === "EMERGENCY") return;
    stopSpeech();
    void manager.cancel();
    setDraft("");
    const text = joinIntake(detail);
    dispatch({ type: "mood_safety", text, value });
    if (stateRef.current.stage === "capture") {
      const duration = extract(text).duration;
      setIntake({
        text,
        question: duration ? "more" : "moodOnset",
        heardDuration: duration,
        turn: intake.turn + 1,
      });
      setVoiceMessage("");
    }
  }
  function acceptReply(text: string) {
    dispatch({ type: "partial", text: joinIntake(text) });
    const current = stateRef.current;
    if (current.outcome === "EMERGENCY") return;
    const clearText = () => {
      setDraft("");
      setVoiceMessage("");
      setRetryPrompt(0);
    };
    if (current.stage === "capture") {
      const replyAnswer = plainAnswer(text);
      if (
        intake?.question === "dep" &&
        (replyAnswer === "yes" || replyAnswer === "no")
      ) {
        confirmDepression(replyAnswer);
        return;
      }
      if (intake?.question === "moodSafety") {
        const reply = moodSafetyReply(text);
        if (reply) answerMoodSafety(reply.answer, reply.detail);
        else {
          stopSpeech();
          void manager.cancel();
          setVoiceTurns(false);
          setVoiceMessage(t.intakeMoodSafetyRetry);
        }
        return;
      }
      if (
        intake &&
        finishedDescribing(
          text,
          intake.question === "more" || intake.question === "moreDetail",
        )
      ) {
        finishIntake();
        return;
      }
      const turn = (intake?.turn ?? 0) + 1;
      if (intake?.question === "more" && replyAnswer === "yes") {
        clearText();
        setIntake({ text: intake.text, question: "moreDetail", turn });
        return;
      }
      const combined = intake && replyAnswer ? intake.text : joinIntake(text);
      const report = extract(combined);
      const replyReport = extract(text);
      const replyDuration = parseDuration(text);
      const before = intake ? extract(intake.text) : undefined;
      const timingsChanged = Object.entries(report.symptomDurations).some(
        ([code, value]) => {
          const prior = before?.symptomDurations[code as Symptom];
          return value.value !== prior?.value || value.unit !== prior.unit;
        },
      );
      const mood = report.findings.some(
        (f) => f.code === "low_mood" && f.status !== "negated",
      );
      clearText();
      if (mood && !current.answers.mood_safety) {
        setIntake({ text: combined, question: "moodSafety", turn });
        return;
      }
      if (
        (intake?.question === "onset" || intake?.question === "moodOnset") &&
        replyAnswer === "unsure"
      ) {
        setIntake({ text: intake.text, question: "more", turn });
        return;
      }
      const understoodIntakeTurn =
        !intake ||
        replyReport.findings.length > 0 ||
        Boolean(replyDuration) ||
        timingsChanged;
      if (
        (!mood && !report.findings.some((f) => f.status === "reported")) ||
        (intake && !understoodIntakeTurn)
      ) {
        if (/^dep[.!?\s]*$/i.test(text) && intake?.question !== "dep") {
          setIntake({ text: combined, question: "dep", turn });
        } else if (
          intake?.question === "dep" ||
          intake?.question === "clarify"
        ) {
          setVoiceTurns(false);
          setInput(true);
          setIntake(undefined);
          setDraft(intake?.question === "clarify" ? intake.text : combined);
          setVoiceMessage(t.intakeCouldNotUnderstand);
        } else {
          const preservedText = intake ? intake.text : combined;
          const generation = speechTurn.current;
          void clarificationStyle(
            "open_reply",
            Boolean(cloud.capabilities?.conversationHelp),
          ).then((style) => {
            if (generation !== speechTurn.current) return;
            setRetryStyle(style);
            setIntake({ text: preservedText, question: "clarify", turn });
          });
        }
        return;
      }
      setIntake({
        text: combined,
        question:
          (!intake ||
            intake.question === "clarify" ||
            intake.question === "dep") &&
          !Object.keys(report.symptomDurations).length
            ? "onset"
            : "more",
        heardDuration:
          report.duration && timingsChanged ? report.duration : undefined,
        heardTimings:
          !report.duration && timingsChanged
            ? report.symptomDurations
            : undefined,
        turn,
      });
      return;
    }
    if (current.stage === "patient") {
      const response = patientReply(text, copy.age);
      const who = response.patient === "unknown" ? patient : response.patient;
      dispatch({ type: "revise", text });
      if (response.age !== undefined) {
        clearText();
        dispatch({ type: "patient", patient: who, age: response.age });
        return;
      }
      if (
        patient !== "unknown" &&
        age !== "unknown" &&
        plainAnswer(text) === "yes"
      ) {
        clearText();
        dispatch({ type: "patient", patient, age });
        return;
      }
      if (who !== "unknown" && who !== patient) {
        clearText();
        setPatient(who);
        return;
      }
    }
    if (current.stage === "confirmation" || current.stage === "followup") {
      dispatch({ type: "revise", text });
      if (stateRef.current !== current) {
        clearText();
        return;
      }
      const activeQuestion =
        current.stage === "followup"
          ? questions(current)[current.questionIndex]
          : undefined;
      const value = activeQuestion
        ? questionAnswer(activeQuestion, text)
        : plainAnswer(text);
      if (
        current.stage === "confirmation" &&
        value === "yes" &&
        confirmed.length &&
        !current.findings.some(
          (f) => f.status === "conflict" || f.status === "uncertain",
        )
      ) {
        clearText();
        dispatch({ type: "confirm", codes: confirmed });
        return;
      }
      if (current.stage === "followup" && value) {
        clearText();
        dispatch({ type: "answer", value });
        return;
      }
    }
    setVoiceMessage(t.turnRetry);
    if (retryPrompt === 0 && voiceTurns) {
      const generation = speechTurn.current;
      const interaction: RepairInteraction =
        current.stage === "followup"
          ? "choice"
          : current.stage === "confirmation"
            ? "confirmation"
            : "open_reply";
      void clarificationStyle(
        interaction,
        Boolean(cloud.capabilities?.conversationHelp),
      ).then((style) => {
        if (generation !== speechTurn.current) return;
        setRetryStyle(style);
        setRetryPrompt(1);
      });
    } else {
      setVoiceTurns(false);
      setInput(true);
    }
  }
  function beginEmergency() {
    stopSpeech();
    void manager.cancel();
    setModal("emergency");
  }
  const toggle = (items: Symptom[], code: Symptom) =>
    items.includes(code)
      ? items.filter((value) => value !== code)
      : [...items, code];
  const voiceLabel =
    voice.provider === "Wispr Flow"
      ? "Voice by Wispr Flow"
      : voice.provider === "Browser"
        ? t.browser
        : t.tapOnly;
  const notice =
    voice.error === "silence"
      ? t.silence
      : voice.error
        ? t.voiceError
        : voiceMessage;
  const questionList = questions(state);
  const question = questionList[state.questionIndex];
  const spokenSymptoms = confirmed.map((code) => copy.symptom[code]).join(", ");
  const formatDuration = ({ value, unit }: Duration) =>
    value === 0 && unit === "day"
      ? new Intl.RelativeTimeFormat(locales[language], {
          numeric: "auto",
        }).format(0, "day")
      : new Intl.NumberFormat(locales[language], {
          style: "unit",
          unit,
          unitDisplay: "long",
        }).format(value);
  const formatTimings = (codes: Symptom[], timings: SymptomDurations) =>
    new Intl.ListFormat(locales[language]).format(
      codes.map((code) => {
        const time = timings[code];
        return time
          ? `${copy.symptom[code]} (${formatDuration(time)})`
          : copy.symptom[code];
      }),
    );
  const symptomReadback = formatTimings(confirmed, state.symptomDurations);
  const missingDuration = confirmed.filter(
    (code) => !state.symptomDurations[code],
  );
  const durationQuestion =
    state.stage === "followup" &&
    question === "prolonged" &&
    confirmed.length > 1 &&
    missingDuration.length === 1
      ? t.askMissingDuration.replace(
          "{symptom}",
          copy.symptom[missingDuration[0]],
        )
      : undefined;
  const followupContext =
    question === "worsening" && spokenSymptoms
      ? t.turnFocus.replace("{symptoms}", spokenSymptoms)
      : "";
  let standardCue: GuidePrompt | undefined;
  if (state.stage === "capture" && !intake) standardCue = "intro";
  if (state.stage === "patient")
    standardCue =
      patient === "unknown" ? "patient" : age === "unknown" ? "age" : undefined;
  if (state.stage === "confirmation" && !spokenSymptoms)
    standardCue = "correct";
  if (
    state.stage === "followup" &&
    question !== "mood_safety" &&
    question !== "mood_impact" &&
    !durationQuestion
  )
    standardCue = question;
  if (state.stage === "followup" && question === "mood_safety")
    standardCue = "mood_safety";
  if (state.stage === "followup" && question === "mood_impact")
    standardCue = "mood_impact";
  if (state.stage === "outcome" && state.outcome)
    standardCue = outcomePrompt[state.outcome];
  const intakeQuestionCode =
    state.stage === "capture" ? intake?.question : undefined;
  const intakeCue: GuidePrompt | undefined =
    intakeQuestionCode === "onset"
      ? "intake_onset"
      : intakeQuestionCode === "more" &&
          !intake?.heardDuration &&
          !intake?.heardTimings
        ? "intake_more"
        : intakeQuestionCode === "moreDetail"
          ? "intake_more_detail"
          : intakeQuestionCode === "dep"
            ? "intake_dep"
            : intakeQuestionCode === "moodSafety"
              ? extract(intake!.text).patient === "self" ||
                extract(intake!.text).patient === "unknown"
                ? "intake_mood_safety"
                : "intake_mood_safety_other"
              : intakeQuestionCode === "moodOnset"
                ? extract(intake!.text).patient === "self" ||
                  extract(intake!.text).patient === "unknown"
                  ? "intake_mood_onset"
                  : "intake_onset"
                : undefined;
  if (intakeCue) standardCue = intakeCue;
  let turnPrompt = standardCue ? guidePrompt(language, standardCue) : "";
  if (state.stage === "patient" && patient !== "unknown" && age !== "unknown")
    turnPrompt = t.turnPatientConfirm
      .replace("{patient}", copy.patient[patient])
      .replace("{age}", copy.age[age]);
  if (durationQuestion) turnPrompt = durationQuestion;
  const repairPrompt =
    retryStyle === "one_detail"
      ? t.turnOneDetail
      : retryStyle === "use_choices"
        ? t.turnUseChoices
        : t.turnRetry;
  const reportedPatient = intake ? extract(intake.text).patient : "unknown";
  const heardDuration = intake?.heardDuration;
  const heardTimings = intake?.heardTimings;
  const timingReadback = heardDuration
    ? formatDuration(heardDuration)
    : heardTimings
      ? formatTimings(Object.keys(heardTimings) as Symptom[], heardTimings)
      : "";
  const morePrompt = timingReadback
    ? t.intakeDuration.replace("{duration}", timingReadback)
    : t.intakeMore;
  const intakeQuestion = {
    onset: t.intakeOnset,
    more: morePrompt,
    moreDetail: t.intakeMoreDetail,
    clarify: repairPrompt,
    dep: t.intakeDep,
    moodSafety:
      reportedPatient === "self" || reportedPatient === "unknown"
        ? t.intakeMoodSafety
        : t.intakeMoodSafetyOther,
    moodOnset:
      reportedPatient === "self" || reportedPatient === "unknown"
        ? t.intakeMoodOnset
        : t.intakeOnset,
  }[intake?.question ?? "more"];
  const intakeTurn = state.stage === "capture" ? intake?.turn : undefined;
  if (intakeTurn) turnPrompt = intakeQuestion;
  if (followupContext) turnPrompt = followupContext + " " + turnPrompt;
  if (state.stage === "confirmation" && spokenSymptoms)
    turnPrompt = t.turnReadback.replace("{symptoms}", symptomReadback);
  if (state.stage === "outcome" && state.outcome)
    turnPrompt =
      copy.outcome[state.outcome] + ". " + copy.detail[state.outcome];
  const naturalCue =
    cloud.capabilities?.naturalVoice &&
    naturalPrompts &&
    !retryPrompt &&
    !followupContext
      ? standardCue
      : undefined;
  useEffect(() => {
    listenLatest.current = listen;
  });
  useEffect(() => {
    if (
      !voiceTurns ||
      !consent ||
      demo ||
      modal ||
      panel !== "check" ||
      pathname !== "/" ||
      !turnPrompt
    )
      return;
    void manager.cancel();
    const generation = ++speechTurn.current;
    const controller = new AbortController();
    remotePlayback.current = controller;
    const done = () => {
      if (generation !== speechTurn.current) return;
      setSpeaking(false);
      if (state.stage !== "outcome") listenLatest.current();
    };
    setSpeaking(true);
    const playLocally = () => {
      if (generation !== speechTurn.current) return;
      if (
        !speak(
          (retryPrompt ? repairPrompt + " " : "") + turnPrompt,
          locales[language],
          preferences.rate,
          done,
          Boolean(standardCue) || consent,
        )
      ) {
        done();
        if (state.stage !== "outcome") setVoiceMessage(t.noVoice);
      }
    };
    const playFallback = () => {
      if (generation !== speechTurn.current) return;
      if (standardCue === "intro" && !retryPrompt) {
        void playRecordedIntro(
          language,
          preferences.rate,
          controller.signal,
        ).then((played) => {
          if (played) done();
          else playLocally();
        });
      } else playLocally();
    };
    if (naturalCue && !naturalVoiceFailed.current) {
      void playGuidePrompt(
        language,
        naturalCue,
        preferences.rate,
        controller.signal,
      ).then((played) => {
        if (generation !== speechTurn.current) return;
        if (played) done();
        else {
          naturalVoiceFailed.current = true;
          playFallback();
        }
      });
    } else playFallback();
    return () => {
      speechTurn.current++;
      controller.abort();
      stopLocalSpeech();
    };
  }, [
    voiceTurns,
    consent,
    demo,
    modal,
    panel,
    pathname,
    turnPrompt,
    state.stage,
    language,
    preferences.rate,
    t.noVoice,
    repairPrompt,
    retryPrompt,
    naturalCue,
    standardCue,
    intakeTurn,
    manager,
  ]);
  const useManualInput = () => {
    setVoiceTurns(false);
    stopSpeech();
    void manager.cancel();
    setInput(true);
  };
  const choice = (
    options: readonly Symptom[],
    selected: Symptom[],
    onSelect: (code: Symptom) => void,
  ) => (
    <div className="choice-grid">
      {options.map((code) => (
        <button
          type="button"
          key={code}
          className="option"
          aria-pressed={selected.includes(code)}
          onClick={() => onSelect(code)}
        >
          <span>{copy.symptom[code]}</span>
          {selected.includes(code) && <Check size={16} />}
        </button>
      ))}
    </div>
  );
  const warningList = (allowPick: boolean) => (
    <details className="warning-details">
      <summary>{t.warningList}</summary>
      {allowPick ? (
        choice(warningSigns, [], (code) => dispatch({ type: "pick", code }))
      ) : (
        <ul>
          {warningSigns.map((code) => (
            <li key={code}>{copy.symptom[code]}</li>
          ))}
        </ul>
      )}
    </details>
  );
  const header = (title: string, hint?: string) => (
    <div className="screen-heading">
      <h1 tabIndex={-1}>{title}</h1>
      {hint && <p className="muted">{hint}</p>}
    </div>
  );
  const voiceControls = (compact = false) => {
    const listening = voice.status === "listening";
    const busyVoice =
      voice.status === "requesting" || voice.status === "processing";
    return (
      <div
        className={
          compact
            ? `voice-block compact${listening ? " is-listening" : ""}`
            : `voice-block${listening ? " is-listening" : ""}`
        }
      >
        <span className="provider">
          <i />
          {voiceLabel}
        </span>
        <div
          className={`mic-stage${listening ? " active" : ""}${busyVoice ? " busy" : ""}`}
        >
          {listening && (
            <>
              <span className="mic-ripple ripple-one" aria-hidden="true" />
              <span className="mic-ripple ripple-two" aria-hidden="true" />
            </>
          )}
          {speaking ? (
            <button
              className="mic-button"
              type="button"
              aria-label={t.stop}
              onClick={useManualInput}
            >
              <Square size={24} />
            </button>
          ) : idleVoice ? (
            <button
              className="mic-button"
              type="button"
              aria-label={t.mic}
              onClick={startVoice}
            >
              <Mic size={compact ? 24 : 37} />
            </button>
          ) : (
            <button
              className="mic-button recording"
              type="button"
              aria-label={t.stop}
              onClick={() => void manager.stop()}
              disabled={!listening}
            >
              <Square fill="currentColor" size={24} />
            </button>
          )}
        </div>
        {listening && (
          <div
            className={voice.waveform ? "waveform" : "waveform waveform-live"}
            aria-hidden="true"
          >
            {(voice.waveform ?? [0.4, 0.75, 0.55, 0.9, 0.6, 0.8, 0.45]).map(
              (level, index) => (
                <i
                  key={index}
                  style={
                    voice.waveform
                      ? { height: Math.max(4, Math.min(28, level * 64)) }
                      : { animationDelay: `${index * 95}ms` }
                  }
                />
              ),
            )}
          </div>
        )}
        <span role="status" className="voice-caption">
          {speaking
            ? t.turnSpeaking
            : listening
              ? t.listening
              : !idleVoice
                ? t.processing
                : t.mic}
        </span>
        {speaking && voiceTurns && (
          <button type="button" className="text-button" onClick={listen}>
            {t.answerNow}
          </button>
        )}
        {!idleVoice && (
          <button
            className="text-button"
            onClick={() => {
              useManualInput();
              setDraft("");
            }}
          >
            {t.cancel}
          </button>
        )}
        {voiceTurns && (
          <button className="text-button" onClick={useManualInput}>
            {t.tap}
          </button>
        )}
      </div>
    );
  };
  const readButton = (text: string, preset?: GuidePrompt) => (
    <button className="text-button" onClick={() => read(text, preset)}>
      {speaking ? <Square size={16} /> : <Volume2 size={19} />}{" "}
      {speaking ? t.stop : t.repeat}
    </button>
  );
  const replyText = () =>
    input &&
    !demo && (
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          useManualInput();
          if (draft.trim()) acceptReply(draft);
        }}
      >
        <label className="text-label">
          <Keyboard size={18} />
          {t.turnReply}
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={2}
            maxLength={1200}
          />
        </label>
        <button className="secondary" disabled={!draft.trim()}>
          {t.turnSend}
        </button>
      </form>
    );
  const turnNotice = () =>
    notice && (
      <p className="feedback" role="status">
        {notice}
      </p>
    );
  const turnOptions = () =>
    !demo && (
      <>
        {consent && voiceControls(true)}
        {!input && !voiceTurns && (
          <button className="text-button" onClick={useManualInput}>
            <Keyboard size={18} />
            {t.tap}
          </button>
        )}
        {replyText()}
        {turnNotice()}
      </>
    );
  const back = () => {
    if (past) {
      setPast(undefined);
      return;
    }
    if (state.stage === "handoff") {
      dispatch({ type: "back" });
      return;
    }
    if (
      panel === "check" &&
      state.stage !== "capture" &&
      state.stage !== "outcome"
    ) {
      useManualInput();
      dispatch({ type: "edit" });
      return;
    }
    goHome();
  };
  function answer(value: Answer) {
    if (draft.trim()) dispatch({ type: "partial", text: draft });
    if (stateRef.current.outcome === "EMERGENCY") return;
    void manager.cancel();
    stopSpeech();
    dispatch({ type: "answer", value });
    setDraft("");
    setVoiceMessage("");
  }
  const confirmLeaveReport = () =>
    !(state.stage === "handoff" && card && !card.demo && !reportSaved) ||
    window.confirm(copy.report.unsavedConfirm);
  const showOnboarding = pathname === "/" && panel === "home" && !languageSaved;
  let content: ReactNode;
  if (past)
    content = (
      <Handoff
        key={past.id}
        card={past}
        copy={copy}
        onBackHome={() => {
          setPast(undefined);
          navigate("/");
        }}
      />
    );
  else if (pathname === "/settings")
    content = (
      <Settings
        copy={copy}
        preferences={preferences}
        set={setPreferences}
        cloud={cloud}
        onLanguage={selectLanguage}
        onDemo={() => open("demo")}
        onStartCheck={() => open("consent")}
        voice={voiceLabel}
      />
    );
  else if (pathname === "/history")
    content = (
      <History
        copy={copy}
        cloud={cloud.repository}
        accountToken={cloud.session?.access_token}
        onOpen={setPast}
      />
    );
  else if (showOnboarding)
    content =
      onboardingStep === "welcome" ? (
        <OnboardingWelcome
          copy={copy}
          onStart={() => setOnboardingStep("language")}
        />
      ) : (
        <OnboardingLanguage
          copy={translations[pendingLang ?? language]}
          selected={pendingLang}
          onSelect={(lang) => {
            setPendingLang(lang);
            if (
              speak(
                languageNames[lang],
                locales[lang],
                preferences.rate,
                () => setSpeaking(false),
                true,
              )
            )
              setSpeaking(true);
          }}
          onContinue={() => {
            if (!pendingLang) return;
            selectLanguage(pendingLang);
          }}
        />
      );
  else if (panel === "home")
    content =
      sitePage === "about" ? (
        <AboutPage copy={copy} onStartCheck={startCheck} />
      ) : sitePage === "services" ? (
        <ServicesPage copy={copy} onStartCheck={startCheck} />
      ) : sitePage === "care" ? (
        <CarePage
          key={language}
          copy={copy}
          language={language}
          paused={Boolean(modal)}
        />
      ) : sitePage === "features" ? (
        <FeaturesPage
          copy={copy}
          onStartCheck={startCheck}
          onDemo={() => open("demo")}
        />
      ) : sitePage === "contact" ? (
        <ContactPage copy={copy} />
      ) : (
        <HomePage
          copy={copy}
          accountLabel={
            cloud.client ? (cloud.session ? t.cloud : t.signIn) : undefined
          }
          onStartCheck={startCheck}
          onDemo={() => open("demo")}
        />
      );
  else if (panel === "signIn")
    content = (
      <div className="stack wide-gap">
        <span className="screen-icon">
          <LogIn size={28} aria-hidden="true" />
        </span>
        {header(t.signIn)}
        {cloud.loading ? (
          <p role="status" className="muted">
            {t.cloudLoading}
          </p>
        ) : cloud.session ? (
          <button
            type="button"
            className="primary"
            onClick={() => open("consent")}
          >
            {t.start}
          </button>
        ) : cloud.client ? (
          <SignInForm
            client={cloud.client}
            t={t}
            onSignedIn={() => navigate("/settings")}
          />
        ) : (
          <p className="muted">{t.cloudOff}</p>
        )}
        {!cloud.session && (
          <button
            type="button"
            className={cloud.client ? "secondary" : "primary"}
            onClick={() => open("consent")}
          >
            {t.continueGuest}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    );
  else if (panel === "consent")
    content = (
      <div className="stack wide-gap">
        <span className="screen-icon">
          <ShieldCheck size={30} />
        </span>
        {header(t.consentTitle, t.consentBody)}
        {readButton(t.consentBody + " " + t.voicePrivacy, "consent")}
        {notice && (
          <p role="status" className="feedback">
            {notice}
          </p>
        )}
        <label className="consent-card">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />
          <span>
            <strong>{t.voiceConsent}</strong>
            <small>{t.voicePrivacy}</small>
          </span>
        </label>
        {cloud.capabilities?.naturalVoice && (
          <label className="consent-card">
            <input
              type="checkbox"
              checked={naturalPrompts}
              onChange={(event) => setNaturalPrompts(event.target.checked)}
            />
            <span>
              <strong>{t.naturalVoice}</strong>
              <small>{t.naturalPrivacy}</small>
            </span>
          </label>
        )}
        <button
          className="primary"
          onClick={() => {
            stopSpeech();
            setInput(!consent);
            setPanel("check");
          }}
        >
          {t.next}
          <ArrowRight size={19} />
        </button>
      </div>
    );
  else if (panel === "demo")
    content = (
      <div className="stack wide-gap">
        <span className="screen-icon">
          <Play size={27} />
        </span>
        {header(t.pickDemo, t.fiction)}
        <div className="stack">
          {demoOrder.map((value) => (
            <button
              key={value}
              className="option demo-row"
              onClick={() => chooseDemo(value)}
            >
              {value === "emergency" ? (
                <TriangleAlert size={22} />
              ) : (
                <AudioLines size={22} />
              )}
              <span>{copy.demo[value]}</span>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      </div>
    );
  else {
    let step: ReactNode;
    if (state.stage === "capture")
      step = (
        <>
          {header(
            t.capture,
            intake ? intakeQuestion : voiceTurns ? t.turnIntro : t.captureHint,
          )}
          {demo ? (
            <label className="transcript-note">
              {t.simVoice}
              <blockquote>{demos[language][demo]}</blockquote>
            </label>
          ) : (
            voiceControls()
          )}
          {notice && (
            <p className="feedback" role="status">
              {notice}
            </p>
          )}
          {intake && (
            <div className="transcript-note">
              <strong>{t.intakeShared}</strong>
              <p>{intake.text}</p>
              {!input &&
                (intake.question === "more" ||
                  intake.question === "moreDetail") && (
                  <button
                    className="text-button"
                    onClick={() => {
                      const description = joinIntake(draft);
                      dispatch({ type: "partial", text: description });
                      if (stateRef.current.outcome === "EMERGENCY") return;
                      useManualInput();
                      dispatch({ type: "edit" });
                      setIntake(undefined);
                      setDraft(description);
                    }}
                  >
                    {t.intakeEdit}
                  </button>
                )}
            </div>
          )}
          {intake?.question === "moodSafety" && (
            <div className="stack">
              {(["yes", "no", "unsure"] as const).map((value) => (
                <button
                  key={value}
                  className="secondary"
                  onClick={() => answerMoodSafety(value)}
                >
                  {t[value]}
                </button>
              ))}
            </div>
          )}
          {intake?.question === "dep" && (
            <div className="stack">
              {(["yes", "no"] as const).map((value) => (
                <button
                  key={value}
                  className="secondary"
                  onClick={() => confirmDepression(value)}
                >
                  {t[value]}
                </button>
              ))}
            </div>
          )}
          {intake && intake.question !== "moodSafety" && !input && (
            <div className="stack">
              <p className="muted">{t.intakeFinishHint}</p>
              <button className="secondary" onClick={() => finishIntake(draft)}>
                {t.intakeDone}
                <ArrowRight size={19} />
              </button>
            </div>
          )}
          {demo === "failure" && demoFailure < 3 ? (
            <div className="stack">
              <p className="muted">{demoFailure === 1 ? t.heard : t.silence}</p>
              <button
                className="primary"
                onClick={() => {
                  setDemoFailure((value) => value + 1);
                  if (demoFailure === 2) setDraft("");
                }}
              >
                {demoFailure === 1 ? t.retry : t.tapOnly}
              </button>
            </div>
          ) : (
            <>
              {!input && idleVoice && !voiceTurns && (
                <button className="secondary" onClick={() => setInput(true)}>
                  <Hand size={18} />
                  {t.tap}
                </button>
              )}
              {!input && draft && (
                <p className="transcript-note" role="status">
                  {draft}
                </p>
              )}
              {input && (
                <div className="stack">
                  <label className="text-label">
                    <Keyboard size={18} />
                    {t.describe}
                    <textarea
                      disabled={!idleVoice}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      rows={3}
                      maxLength={1200}
                    />
                  </label>
                  <h2 className="subheading">{t.chooseSymptoms}</h2>
                  {choice(
                    supportedSymptoms,
                    state.findings.map((f) => f.code),
                    (code) => {
                      setDraft("");
                      dispatch({ type: "pick", code });
                    },
                  )}
                  {warningList(true)}
                  <button
                    className="primary"
                    disabled={
                      !idleVoice ||
                      (!intake && !draft.trim() && !state.findings.length)
                    }
                    onClick={() => {
                      if (
                        intake?.question === "moodSafety" ||
                        intake?.question === "dep"
                      ) {
                        if (draft.trim()) acceptReply(draft);
                        return;
                      }
                      if (intake) finishIntake(draft);
                      else if (draft.trim()) {
                        dispatch({ type: "describe", text: draft });
                        if (
                          stateRef.current.stage === "patient" &&
                          demo &&
                          demo !== "failure"
                        ) {
                          setAge("adult");
                          setAgeInput("32");
                          if (stateRef.current.patient === "unknown")
                            setPatient("self");
                        }
                      } else dispatch({ type: "next" });
                      setVoiceMessage("");
                    }}
                  >
                    {t.next}
                    <ArrowRight size={19} />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      );
    else if (state.stage === "patient")
      step = (
        <>
          {header(t.patient, voiceTurns ? turnPrompt : undefined)}
          <div className="choice-grid">
            {patientOptions.map((value) => (
              <button
                className="option"
                key={value}
                aria-pressed={patient === value}
                onClick={() => setPatient(value)}
              >
                {copy.patient[value]}
              </button>
            ))}
          </div>
          <div className="stack">
            <label className="stack">
              <strong>{t.age}</strong>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={120}
                step={1}
                placeholder={t.agePlaceholder}
                value={ageInput}
                onChange={(event) => {
                  const raw = event.target.value;
                  setAgeInput(raw);
                  const trimmed = raw.trim();
                  if (!trimmed) {
                    setAge("unknown");
                    return;
                  }
                  const years = Number(trimmed);
                  if (!Number.isFinite(years) || years < 0 || years > 120) {
                    setAge("unknown");
                    return;
                  }
                  const nextAge: Age =
                    years < 5
                      ? years === 0 && age === "infant"
                        ? "infant"
                        : "under5"
                      : years < 18
                        ? "child"
                        : years < 60
                          ? "adult"
                          : "older";
                  setAge(nextAge);
                }}
              />
            </label>
            {ageInput.trim() === "0" && (
              <label className="consent-card">
                <input
                  type="checkbox"
                  checked={age === "infant"}
                  onChange={(event) => {
                    const nextAge: Age = event.target.checked
                      ? "infant"
                      : "under5";
                    setAge(nextAge);
                    if (
                      nextAge === "infant" &&
                      state.findings.some(
                        (f) => f.code === "fever" && f.status !== "negated",
                      )
                    )
                      dispatch({ type: "patient", patient, age: nextAge });
                  }}
                />
                <span>
                  <strong>{t.ageUnder3Months}</strong>
                </span>
              </label>
            )}
            {age !== "unknown" && (
              <span className="age-group-pill">{copy.age[age]}</span>
            )}
          </div>
          <button
            className="primary"
            onClick={() => {
              stopSpeech();
              void manager.cancel();
              setDraft("");
              dispatch({ type: "patient", patient, age });
            }}
          >
            {t.next}
            <ArrowRight size={19} />
          </button>
          {turnOptions()}
        </>
      );
    else if (state.stage === "confirmation")
      step = (
        <>
          {header(t.confirm, state.unsupported ? t.unsupported : t.confirmHint)}
          {voiceTurns && <p className="transcript-note">{turnPrompt}</p>}
          {!voiceTurns &&
            confirmed.some((code) => state.symptomDurations[code]) && (
              <p className="transcript-note">{symptomReadback}</p>
            )}
          {state.findings.some(
            (f) => f.status === "uncertain" || f.status === "conflict",
          ) && (
            <p className="transcript-note">
              {t.uncertain} ·{" "}
              {state.findings
                .filter(
                  (f) => f.status === "uncertain" || f.status === "conflict",
                )
                .map((f) => copy.symptom[f.code])
                .join(", ")}
            </p>
          )}
          {choice(supportedSymptoms, confirmed, (code) => {
            if (voiceTurns) useManualInput();
            setConfirmed((value) => toggle(value, code));
          })}
          {readButton([t.confirm, symptomReadback].join(". "))}
          <button
            className="primary"
            onClick={() => {
              stopSpeech();
              void manager.cancel();
              setDraft("");
              dispatch({ type: "confirm", codes: confirmed });
            }}
          >
            {t.next}
            <ArrowRight size={19} />
          </button>
          <button
            className="secondary"
            onClick={() => {
              useManualInput();
              dispatch({ type: "edit" });
            }}
          >
            {t.edit}
          </button>
          {turnOptions()}
        </>
      );
    else if (state.stage === "followup")
      step = (
        <>
          <p className="counter">
            {state.questionIndex + 1} / {questionList.length}
          </p>
          {header(
            durationQuestion ?? copy.question[question],
            voiceTurns ? followupContext : undefined,
          )}
          {readButton(
            durationQuestion ?? copy.question[question],
            durationQuestion ? undefined : question,
          )}
          {question === "warning" && warningList(false)}
          <div className="choice-grid">
            {answerOptions.map((value) => (
              <button
                className="option"
                disabled={!idleVoice}
                key={value}
                onClick={() => answer(value)}
              >
                {t[value]}
              </button>
            ))}
          </div>
          {draft && !input && (
            <p className="transcript-note" role="status">
              {draft} · {t.heard}
            </p>
          )}
          {turnOptions()}
        </>
      );
    else if (state.stage === "outcome" && state.outcome) {
      const outcome = state.outcome;
      const ResultIcon =
        outcome === "EMERGENCY"
          ? TriangleAlert
          : outcome === "DOCTOR_TODAY"
            ? HeartPulse
            : outcome === "DOCTOR_FEW_DAYS"
              ? ClipboardPlus
              : ShieldCheck;
      step = (
        <>
          <section
            className={"result " + outcome}
            aria-live={outcome === "EMERGENCY" ? "assertive" : "polite"}
          >
            <span className="result-icon">
              <ResultIcon size={29} />
            </span>
            <p className="counter">{t.guidance}</p>
            {header(copy.outcome[outcome], copy.detail[outcome])}
            {state.warnings.length > 0 && (
              <ul>
                {state.warnings.map((code) => (
                  <li key={code}>{copy.symptom[code]}</li>
                ))}
              </ul>
            )}
          </section>
          {outcome === "EMERGENCY" && <Calls t={t} s={copy.site} />}
          {readButton(
            copy.outcome[outcome] + ". " + copy.detail[outcome],
            outcomePrompt[outcome],
          )}
          <button
            className={outcome === "EMERGENCY" ? "secondary" : "primary"}
            onClick={() => {
              stopSpeech();
              dispatch({ type: "handoff" });
            }}
          >
            <ClipboardPlus size={21} />
            {t.handoff}
          </button>
          {notice && (
            <p role="status" className="feedback">
              {notice}
            </p>
          )}
          <p className="muted small">{t.prototype}</p>
        </>
      );
    } else if (state.stage === "handoff" && card)
      step = (
        <Handoff
          key={card.id}
          card={card}
          copy={copy}
          save={() => localHistory.save(card)}
          cloudSave={
            cloud.repository && !card.demo
              ? async () => {
                  await cloud.repository!.consent(true);
                  await cloud.repository!.save(card);
                }
              : undefined
          }
          onExportOrSave={() => setReportSaved(true)}
          onStartNew={() => {
            if (confirmLeaveReport()) open("consent");
          }}
          onBackHome={() => {
            if (confirmLeaveReport()) goHome();
          }}
        />
      );
    content = (
      <div className="stack wide-gap">
        {demo && (
          <span className="demo-badge">
            <CircleHelp size={15} />
            {t.fiction} · {copy.demo[demo]}
          </span>
        )}
        {state.stage !== "handoff" && (
          <div className="stepbar" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <i key={index} data-active={index <= stepFor[state.stage]} />
            ))}
          </div>
        )}
        {step}
      </div>
    );
  }
  return (
    <>
      <a className="skip-link" href="#main">
        {t.next}
      </a>
      <Shell
        copy={copy}
        lang={language}
        panel={activePanel || Boolean(past)}
        onboarding={showOnboarding}
        sitePage={sitePage}
        pathname={pathname}
        onBack={back}
        onStartCheck={startCheck}
        onOpenRoute={(route) => {
          reset();
          navigate(route);
        }}
        onLanguage={() => {
          setVoiceTurns(false);
          stopSpeech();
          void manager.cancel();
          setModal("language");
        }}
        onEmergency={beginEmergency}
        emergencyRef={emergencyTriggerRef}
      >
        {content}
      </Shell>
      {modal === "language" && (
        <Dialog
          title={t.language}
          close={() => setModal(undefined)}
          label={t.close}
        >
          <LanguageChoices selected={language} select={selectLanguage} />
        </Dialog>
      )}
      {modal === "emergency" && (
        <Dialog
          title={copy.site.emergencyTitle}
          close={() => setModal(undefined)}
          label={t.close}
          returnFocusRef={emergencyTriggerRef}
        >
          <p>{t.warningCall}</p>
          <ol className="emergency-steps">
            <li>{copy.site.emergencyStep1}</li>
            <li>{copy.site.emergencyStep2}</li>
            <li>{copy.site.emergencyStep3}</li>
          </ol>
          <Calls t={t} s={copy.site} />
        </Dialog>
      )}
    </>
  );
}
