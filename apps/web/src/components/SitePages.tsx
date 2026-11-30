import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Globe2,
  HeartPulse,
  Languages,
  LockKeyhole,
  Mail,
  MapPin,
  Mic,
  Phone,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  languageNames,
  locales,
  type Copy,
  type Language,
} from "../../../../packages/localization";
import { Brand } from "./Shell";

export type SitePage =
  | "home"
  | "about"
  | "services"
  | "care"
  | "features"
  | "contact";

export function WelcomeIllustration() {
  return (
    <svg
      className="hero-svg"
      viewBox="0 0 360 260"
      role="img"
      aria-label="Aarika calm healthcare illustration"
    >
      <defs>
        <linearGradient id="aarikaMint" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#e4f3ef" />
          <stop offset="100%" stopColor="#cce8e2" />
        </linearGradient>
        <linearGradient id="aarikaTeal" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#0f6e75" />
          <stop offset="100%" stopColor="#0a5056" />
        </linearGradient>
      </defs>
      <rect
        x="18"
        y="18"
        width="324"
        height="224"
        rx="34"
        fill="url(#aarikaMint)"
      />
      <circle cx="96" cy="84" r="44" fill="#ffffff" opacity="0.7" />
      <circle cx="274" cy="178" r="50" fill="#ffffff" opacity="0.55" />
      <rect
        x="78"
        y="62"
        width="204"
        height="136"
        rx="26"
        fill="#ffffff"
        stroke="#c3dfd9"
        strokeWidth="2"
      />
      <rect
        x="102"
        y="88"
        width="64"
        height="64"
        rx="20"
        fill="url(#aarikaTeal)"
      />
      <path
        d="M134 104v32M118 120h32"
        stroke="#ffffff"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <rect
        x="182"
        y="92"
        width="76"
        height="12"
        rx="6"
        fill="#0f6e75"
        opacity="0.22"
      />
      <rect
        x="182"
        y="114"
        width="60"
        height="10"
        rx="5"
        fill="#0f6e75"
        opacity="0.14"
      />
      <rect
        x="182"
        y="134"
        width="68"
        height="10"
        rx="5"
        fill="#e07a32"
        opacity="0.35"
      />
      <rect x="102" y="166" width="156" height="14" rx="7" fill="#e4f3ef" />
      <circle cx="282" cy="64" r="18" fill="#e07a32" />
      <path
        d="M275 64l5 5 10-10"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function OnboardingWelcome({
  copy,
  onStart,
}: {
  copy: Copy;
  onStart: () => void;
}) {
  const s = copy.site;
  return (
    <section className="onboarding-card fade-in-panel">
      <div className="onboarding-top">
        <Brand />
      </div>
      <div className="onboarding-grid">
        <div className="stack wide-gap">
          <p className="eyebrow">{copy.ui.tagline}</p>
          <h1 tabIndex={-1}>{s.welcomeTitle}</h1>
          <p className="muted lead-copy">{s.welcomeDesc}</p>
          <div className="cta-row">
            <button type="button" className="primary cta-lg" onClick={onStart}>
              {s.letsStart}
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
        <div className="illustration-wrap">
          <WelcomeIllustration />
        </div>
      </div>
    </section>
  );
}

export function OnboardingLanguage({
  copy,
  selected,
  onSelect,
  onContinue,
}: {
  copy: Copy;
  selected?: Language;
  onSelect: (lang: Language) => void;
  onContinue: () => void;
}) {
  const s = copy.site;
  return (
    <section className="onboarding-card fade-in-panel">
      <div className="onboarding-top">
        <Brand />
      </div>
      <div className="stack wide-gap">
        <span className="screen-icon">
          <Languages size={28} />
        </span>
        <div className="screen-heading">
          <h1 tabIndex={-1}>{s.langTitle}</h1>
          <p className="muted lead-copy">{s.langSub}</p>
        </div>
        <div className="language-grid onboarding-langs">
          {(Object.keys(languageNames) as Language[]).map((lang) => (
            <button
              type="button"
              key={lang}
              className="option lang-card"
              aria-pressed={lang === selected}
              onClick={() => onSelect(lang)}
              lang={locales[lang]}
            >
              <span>{languageNames[lang]}</span>
              {lang === selected && <CheckCircle2 size={20} />}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="primary cta-lg"
          disabled={!selected}
          onClick={onContinue}
        >
          {copy.ui.next}
          <ArrowRight size={20} />
        </button>
      </div>
    </section>
  );
}

export function HomePage({
  copy,
  accountLabel,
  onStartCheck,
  onDemo,
}: {
  copy: Copy;
  accountLabel?: string;
  onStartCheck: () => void;
  onDemo: () => void;
}) {
  const s = copy.site;
  const t = copy.ui;
  return (
    <div className="site-stack fade-in-panel">
      <section className="hero-section">
        <div className="hero-copy stack wide-gap">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            {t.tagline}
          </p>
          <h1 tabIndex={-1}>{s.heroTitle}</h1>
          <p className="muted lead-copy">{s.heroDesc}</p>
          <div className="cta-row">
            <button
              type="button"
              className="primary cta-lg"
              onClick={onStartCheck}
            >
              <Mic size={20} />
              {s.getStarted}
              <ArrowRight size={19} />
            </button>
            <a className="secondary cta-lg" href="#/care">
              {copy.care.title}
            </a>
            <a className="text-button" href="#/about">
              {s.learnMore}
            </a>
            <button type="button" className="text-button" onClick={onDemo}>
              {t.demo}
            </button>
            {accountLabel && (
              <Link className="text-button" to="/settings">
                {accountLabel}
              </Link>
            )}
          </div>
        </div>
        <div className="hero-art">
          <div className="mascot-scene" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <span className="mascot-icon mascot-heart">
              <HeartPulse size={24} />
            </span>
            <span className="mascot-icon mascot-spark">
              <Sparkles size={21} />
            </span>
            <span className="mascot-icon mascot-care">
              <ClipboardCheck size={19} />
            </span>
            <img src="/aarika-mascot.png" alt="" width="278" height="300" />
          </div>
        </div>
      </section>

      <section className="cards-grid" aria-label={s.featuresTitle}>
        <article className="info-card">
          <span className="card-badge">
            <Mic size={22} />
          </span>
          <h2>{s.feat1Title}</h2>
          <p className="muted">{s.feat1Desc}</p>
        </article>
        <article className="info-card">
          <span className="card-badge accent">
            <ShieldAlert size={22} />
          </span>
          <h2>{s.feat2Title}</h2>
          <p className="muted">{s.feat2Desc}</p>
        </article>
        <article className="info-card">
          <span className="card-badge">
            <ClipboardCheck size={22} />
          </span>
          <h2>{s.feat3Title}</h2>
          <p className="muted">{s.feat3Desc}</p>
        </article>
      </section>

      <section className="trust-strip" aria-label={t.private}>
        <span>
          <LockKeyhole size={16} />
          {t.private}
        </span>
        <span>
          <ShieldCheck size={16} />
          {t.noAccount}
        </span>
        <span>
          <Globe2 size={16} />
          {s.ftr1Title}
        </span>
      </section>

      <section className="cta-banner">
        <div className="stack">
          <h2>{s.ctaTitle}</h2>
          <p className="muted">{s.ctaDesc}</p>
        </div>
        <div className="cta-row">
          <button
            type="button"
            className="primary cta-lg"
            onClick={onStartCheck}
          >
            {t.start}
            <ArrowRight size={19} />
          </button>
          <button type="button" className="secondary cta-lg" onClick={onDemo}>
            {t.demo}
          </button>
        </div>
      </section>
    </div>
  );
}

export function AboutPage({
  copy,
  onStartCheck,
}: {
  copy: Copy;
  onStartCheck: () => void;
}) {
  const s = copy.site;
  return (
    <div className="site-stack fade-in-panel">
      <div className="page-header">
        <h1 tabIndex={-1}>{s.aboutTitle}</h1>
        <p className="muted lead-copy">{s.aboutIntro}</p>
      </div>
      <section className="about-split">
        <div className="illustration-wrap">
          <WelcomeIllustration />
        </div>
        <div className="stack wide-gap">
          <h2>{s.aboutMissionTitle}</h2>
          <p className="muted">{s.aboutMissionBody}</p>
          <p className="muted">{s.aboutCareBody}</p>
          <div className="cta-row">
            <button
              type="button"
              className="primary cta-lg"
              onClick={onStartCheck}
            >
              {s.getStarted}
              <ArrowRight size={19} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ServicesPage({
  copy,
  onStartCheck,
}: {
  copy: Copy;
  onStartCheck: () => void;
}) {
  const s = copy.site;
  return (
    <div className="site-stack fade-in-panel">
      <div className="page-header">
        <h1 tabIndex={-1}>{s.servicesTitle}</h1>
        <p className="muted lead-copy">{s.servicesIntro}</p>
      </div>
      <section className="cards-grid">
        <article className="info-card">
          <span className="card-badge">
            <Mic size={22} />
          </span>
          <h2>{s.srv1Title}</h2>
          <p className="muted">{s.srv1Desc}</p>
        </article>
        <article className="info-card">
          <span className="card-badge accent">
            <ShieldAlert size={22} />
          </span>
          <h2>{s.srv2Title}</h2>
          <p className="muted">{s.srv2Desc}</p>
        </article>
        <article className="info-card">
          <span className="card-badge">
            <ClipboardCheck size={22} />
          </span>
          <h2>{s.srv3Title}</h2>
          <p className="muted">{s.srv3Desc}</p>
        </article>
      </section>
      <div className="cta-row">
        <button type="button" className="primary cta-lg" onClick={onStartCheck}>
          {copy.ui.start}
          <ArrowRight size={19} />
        </button>
        <a className="secondary cta-lg" href="#/care">
          {copy.care.title}
        </a>
      </div>
    </div>
  );
}

export function FeaturesPage({
  copy,
  onStartCheck,
  onDemo,
}: {
  copy: Copy;
  onStartCheck: () => void;
  onDemo: () => void;
}) {
  const s = copy.site;
  return (
    <div className="site-stack fade-in-panel">
      <div className="page-header">
        <h1 tabIndex={-1}>{s.featuresTitle}</h1>
        <p className="muted lead-copy">{s.featuresIntro}</p>
      </div>
      <section className="cards-grid">
        <article className="info-card">
          <span className="card-badge">
            <Languages size={22} />
          </span>
          <h2>{s.ftr1Title}</h2>
          <p className="muted">{s.ftr1Desc}</p>
        </article>
        <article className="info-card">
          <span className="card-badge">
            <LockKeyhole size={22} />
          </span>
          <h2>{s.ftr2Title}</h2>
          <p className="muted">{s.ftr2Desc}</p>
        </article>
        <article className="info-card">
          <span className="card-badge accent">
            <SlidersHorizontal size={22} />
          </span>
          <h2>{s.ftr3Title}</h2>
          <p className="muted">{s.ftr3Desc}</p>
        </article>
      </section>
      <div className="cta-row">
        <button type="button" className="primary cta-lg" onClick={onStartCheck}>
          {s.getStarted}
          <ArrowRight size={19} />
        </button>
        <button type="button" className="secondary cta-lg" onClick={onDemo}>
          {copy.ui.demo}
        </button>
      </div>
    </div>
  );
}

export function ContactPage({ copy }: { copy: Copy }) {
  const s = copy.site;
  return (
    <div className="site-stack fade-in-panel">
      <div className="page-header">
        <h1 tabIndex={-1}>{s.contactTitle}</h1>
        <p className="muted lead-copy">{s.contactIntro}</p>
      </div>
      <section className="cards-grid">
        <article className="info-card">
          <span className="card-badge">
            <Mail size={22} />
          </span>
          <h2>{s.contactEmailLabel}</h2>
          <p className="muted">{s.contactEmailValue}</p>
        </article>
        <article className="info-card">
          <span className="card-badge accent">
            <Phone size={22} />
          </span>
          <h2>{s.contactPhoneLabel}</h2>
          <p className="muted">{s.contactPhoneValue}</p>
        </article>
        <article className="info-card">
          <span className="card-badge">
            <MapPin size={22} />
          </span>
          <h2>{s.contactLocLabel}</h2>
          <p className="muted">{s.contactLocValue}</p>
        </article>
      </section>
    </div>
  );
}

export function SiteFooter({
  copy,
  onOpenRoute,
}: {
  copy: Copy;
  onOpenRoute: (path: "/history" | "/settings") => void;
}) {
  const s = copy.site;
  const t = copy.ui;
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="stack">
            <Brand />
            <p className="muted small">{t.tagline}</p>
          </div>
          <nav className="footer-links" aria-label={t.home}>
            <a href="#/home">{t.home}</a>
            <a href="#/about">{s.about}</a>
            <a href="#/services">{s.services}</a>
            <a href="#/care">{copy.care.title}</a>
            <a href="#/features">{s.features}</a>
            <a href="#/contact">{s.contact}</a>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => onOpenRoute("/history")}
            >
              {t.history}
            </button>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => onOpenRoute("/settings")}
            >
              {t.settings}
            </button>
          </nav>
          <div className="stack small muted">
            <span>{s.contactEmailValue}</span>
            <span>{s.contactPhoneValue}</span>
            <span>{s.contactLocValue}</span>
          </div>
        </div>
        <div className="footer-meta">
          <p className="muted small">{s.footerDisclaimer}</p>
          <p className="muted small">{s.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
