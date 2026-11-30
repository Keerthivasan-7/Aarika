import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  Clipboard,
  ClipboardList,
  ClipboardPlus,
  Cloud,
  Download,
  HeartHandshake,
  Home,
  Phone,
  Pill,
  Printer,
  Share2,
  Smartphone,
  Sparkles,
  Stethoscope,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Card } from "../../../../packages/contracts";
import type { Duration } from "../../../../packages/domain/extraction";
import {
  cardText,
  handoffDisclaimer,
  sections,
} from "../../../../packages/domain/handoff";
import { locales, type Copy } from "../../../../packages/localization";

type SectionKey =
  | "patient"
  | "symptoms"
  | "assessment"
  | "conditions"
  | "recommendations"
  | "medication"
  | "consultation"
  | "warnings";

const allSections: SectionKey[] = [
  "patient",
  "symptoms",
  "assessment",
  "conditions",
  "recommendations",
  "medication",
  "consultation",
  "warnings",
];

function formatDurationLocal(value: Duration, locale: string): string {
  if (value.value === 0 && value.unit === "day") {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
      0,
      "day",
    );
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: value.unit,
    unitDisplay: "long",
  }).format(value.value);
}

export function Handoff({
  card,
  copy,
  loading = false,
  error,
  save,
  cloudSave,
  onExportOrSave,
  onStartNew,
  onBackHome,
}: {
  card?: Card;
  copy: Copy;
  loading?: boolean;
  error?: string;
  save?: () => Promise<void>;
  cloudSave?: () => Promise<void>;
  onExportOrSave?: () => void;
  onStartNew?: () => void;
  onBackHome?: () => void;
}) {
  const t = copy.ui;
  const r = copy.report;
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>(
    () =>
      Object.fromEntries(allSections.map((key) => [key, true])) as Record<
        SectionKey,
        boolean
      >,
  );

  if (loading) {
    return (
      <div className="report-state" role="status">
        <p className="muted">{r.loading}</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="report-state" role="alert">
        <p className="feedback">{error}</p>
        {onBackHome && (
          <button type="button" className="secondary" onClick={onBackHome}>
            <Home size={18} />
            {r.backHome}
          </button>
        )}
      </div>
    );
  }
  if (!card) {
    return (
      <div className="report-state">
        <h2>{r.emptyTitle}</h2>
        <p className="muted">{r.emptyBody}</p>
        {onStartNew && (
          <button type="button" className="primary" onClick={onStartNew}>
            {r.startNew}
            <ArrowRight size={18} />
          </button>
        )}
      </div>
    );
  }

  async function action(
    callback: () => Promise<void>,
    success: string,
    marksSaved = false,
  ) {
    setBusy(true);
    try {
      await callback();
      if (marksSaved) onExportOrSave?.();
      setNotice(success);
    } catch (err) {
      if (!(err instanceof Error && err.name === "AbortError"))
        setNotice(t.failed);
    } finally {
      setBusy(false);
    }
  }

  function downloadPdf() {
    onExportOrSave?.();
    window.print();
  }

  const allOpen = allSections.every((key) => openSections[key]);
  const toggleAll = () => {
    const next = !allOpen;
    setOpenSections(
      Object.fromEntries(allSections.map((key) => [key, next])) as Record<
        SectionKey,
        boolean
      >,
    );
  };
  const toggleSection = (key: SectionKey) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const locale = locales[card.language];
  const formattedDate =
    new Date(card.createdAt).toLocaleString(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }) + " IST";

  const recommendations: Record<Card["outcome"], string[]> = {
    HOME_CARE: [r.recHome1, r.recHome2, r.recHome3],
    DOCTOR_FEW_DAYS: [r.recFewDays1, r.recFewDays2, r.recFewDays3],
    DOCTOR_TODAY: [r.recToday1, r.recToday2, r.recToday3],
    EMERGENCY: [r.recEmergency1, r.recEmergency2, r.recEmergency3],
  };

  const renderSection = (
    key: SectionKey,
    title: string,
    icon: ReactNode,
    body: ReactNode,
    tone: "default" | "warning" | "urgent" = "default",
  ) => {
    const isOpen = openSections[key];
    const panelId = `report-panel-${key}`;
    return (
      <section
        key={key}
        className={`report-section ${tone !== "default" ? tone : ""}`}
      >
        <button
          type="button"
          className="report-section-trigger"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => toggleSection(key)}
        >
          <span className="report-section-title">
            <span className="report-section-icon">{icon}</span>
            <span>{title}</span>
          </span>
          <ChevronDown
            size={19}
            className={isOpen ? "accordion-chevron open" : "accordion-chevron"}
          />
        </button>
        <div
          id={panelId}
          className={
            isOpen ? "report-section-body open" : "report-section-body"
          }
        >
          <div className="report-section-inner">{body}</div>
        </div>
      </section>
    );
  };

  const hasUrgentWarnings =
    card.warningSigns.length > 0 ||
    card.answers.warning === "yes" ||
    card.outcome === "EMERGENCY";

  return (
    <div className="handoff">
      <section
        className="assessment-report"
        aria-labelledby="assessment-report-title"
      >
        <div className="report-hero">
          <div className="report-hero-top">
            <span className="screen-icon">
              <ClipboardPlus size={28} />
            </span>
            <span className={"outcome-pill " + card.outcome}>
              {copy.outcome[card.outcome]}
            </span>
          </div>
          <div className="screen-heading">
            <h2 id="assessment-report-title" className="report-heading">
              {r.title}
            </h2>
            <p className="muted">{r.subtitle}</p>
          </div>
          <div className="report-toolbar">
            <button
              type="button"
              className="primary"
              onClick={downloadPdf}
              disabled={busy}
            >
              <Download size={18} />
              {r.download}
            </button>
            <button type="button" className="secondary" onClick={toggleAll}>
              {allOpen ? r.collapseAll : r.expandAll}
            </button>
          </div>
        </div>

        <div className="report-sections">
          {renderSection(
            "patient",
            r.patientSec,
            <UserRound size={19} />,
            <dl className="report-kv">
              <div>
                <dt>{r.patientLabel}</dt>
                <dd>{copy.patient[card.patient]}</dd>
              </div>
              <div>
                <dt>{r.ageLabel}</dt>
                <dd>{copy.age[card.age]}</dd>
              </div>
              <div>
                <dt>{r.dateLabel}</dt>
                <dd>{formattedDate}</dd>
              </div>
              <div>
                <dt>{r.idLabel}</dt>
                <dd className="mono-id">{card.id}</dd>
              </div>
            </dl>,
          )}

          {renderSection(
            "symptoms",
            r.symptomsSec,
            <Stethoscope size={19} />,
            <div className="stack">
              {card.symptoms.length > 0 ? (
                <ul className="report-list">
                  {card.symptoms.map((code) => {
                    const specific = card.symptomDurations?.[code];
                    const single =
                      !card.symptomDurations && card.symptoms.length === 1
                        ? card.duration
                        : undefined;
                    const timing = specific ?? single;
                    return (
                      <li key={code}>
                        <strong>{copy.symptom[code]}</strong>
                        {timing && (
                          <span className="muted">
                            {" "}
                            · {formatDurationLocal(timing, locale)}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="muted">{r.symptomsEmpty}</p>
              )}
              {card.uncertain.length > 0 && (
                <p className="muted small">
                  {r.unresolvedLabel}:{" "}
                  {card.uncertain.map((code) => copy.symptom[code]).join(", ")}
                </p>
              )}
            </div>,
          )}

          {renderSection(
            "assessment",
            r.assessmentSec,
            <Sparkles size={19} />,
            <div className="stack">
              <p>
                {card.symptoms.length > 0 && !card.unsupported
                  ? r.assessmentBody.replace(
                      "{count}",
                      String(card.symptoms.length),
                    )
                  : r.assessmentEmpty}
              </p>
              {Object.keys(card.answers).length > 0 && (
                <ul className="report-list">
                  {Object.entries(card.answers).map(([q, a]) => (
                    <li key={q}>
                      <span>
                        {copy.question[q as keyof typeof copy.question]}
                      </span>{" "}
                      <strong>{t[a]}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>,
          )}

          {renderSection(
            "conditions",
            r.conditionsSec,
            <ClipboardList size={19} />,
            <p className="muted">{r.conditionsBody}</p>,
          )}

          {renderSection(
            "recommendations",
            r.recommendationsSec,
            <HeartHandshake size={19} />,
            <ul className="report-list">
              {recommendations[card.outcome].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>,
          )}

          {renderSection(
            "medication",
            r.medicationSec,
            <Pill size={19} />,
            <p className="muted">{r.medicationBody}</p>,
          )}

          {renderSection(
            "consultation",
            r.consultationSec,
            <CalendarClock size={19} />,
            <div className="stack">
              <p>
                <strong>{copy.outcome[card.outcome]}</strong>
              </p>
              <p className="muted">{copy.detail[card.outcome]}</p>
            </div>,
            card.outcome === "EMERGENCY" ? "urgent" : "default",
          )}

          {renderSection(
            "warnings",
            r.warningsSec,
            <TriangleAlert size={19} />,
            hasUrgentWarnings ? (
              <div className="stack">
                <p>
                  <strong>{r.warningsDetected}</strong>
                </p>
                {card.warningSigns.length > 0 && (
                  <ul className="report-list">
                    {card.warningSigns.map((code) => (
                      <li key={code}>{copy.symptom[code]}</li>
                    ))}
                  </ul>
                )}
                <a className="primary danger-button" href="tel:108">
                  <Phone size={18} />
                  {t.call}
                </a>
              </div>
            ) : (
              <p className="muted">{r.warningsWatch}</p>
            ),
            hasUrgentWarnings ? "warning" : "default",
          )}
        </div>

        <aside className="report-disclaimer" aria-label={t.prototype}>
          <p>{r.disclaimer}</p>
        </aside>
      </section>

      <article
        className="card-sheet"
        lang="en-IN"
        aria-label="Doctor handoff card"
      >
        <div className="document-brand">
          Aarika ·{" "}
          {card.demo ? "Fictional demo" : "Patient-reported information"}
        </div>
        <h1>Doctor handoff card</h1>
        <dl>
          {sections(card).map(([title, value]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>{handoffDisclaimer}</p>
      </article>

      <div className="stack handoff-actions">
        <div className="action-grid">
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={downloadPdf}
          >
            <Printer size={19} />
            {t.print}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() =>
              void action(
                () => navigator.clipboard.writeText(cardText(card)),
                t.copied,
                true,
              )
            }
          >
            <Clipboard size={19} />
            {t.copy}
          </button>
        </div>
        {typeof navigator.share === "function" && (
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => {
              if (window.confirm(t.shareWarning))
                void action(
                  () =>
                    navigator.share({
                      title: "Aarika / Doctor handoff card",
                      text: cardText(card),
                    }),
                  "",
                  true,
                );
            }}
          >
            <Share2 size={19} />
            {t.share}
          </button>
        )}
        {save && (
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => {
              if (window.confirm(t.saveConfirm))
                void action(save, t.saved, true);
            }}
          >
            <Smartphone size={19} />
            {t.save}
          </button>
        )}
        {cloudSave && (
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => {
              if (window.confirm(t.cloudAsk))
                void action(cloudSave, t.saved, true);
            }}
          >
            <Cloud size={19} />
            {t.cloudSave}
          </button>
        )}
        <div className="feedback" role="status">
          {notice}
        </div>
      </div>

      {(onStartNew || onBackHome) && (
        <nav className="report-nav" aria-label={r.title}>
          <p className="report-closing">{r.closing}</p>
          <div className="report-nav-actions">
            {onStartNew && (
              <button
                type="button"
                className="primary cta-lg"
                onClick={onStartNew}
              >
                {r.startNew}
                <ArrowRight size={19} />
              </button>
            )}
            {onBackHome && (
              <button
                type="button"
                className="secondary cta-lg"
                onClick={onBackHome}
              >
                <Home size={18} />
                {r.backHome}
              </button>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
