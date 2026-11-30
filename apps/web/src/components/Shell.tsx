import {
  Activity,
  ArrowUpRight,
  ChevronLeft,
  ChevronDown,
  HeartPulse,
  History,
  House,
  Languages,
  Settings,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  languageNames,
  locales,
  type Copy,
  type Language,
} from "../../../../packages/localization";
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-icon">
        <HeartPulse size={21} strokeWidth={2.1} />
      </span>
      <span>
        Aarika<span className="brand-dot">.</span>
      </span>
    </span>
  );
}
export function Shell({
  t,
  lang,
  panel,
  children,
  onLanguage,
  onBack,
  onEmergency,
}: {
  t: Copy["ui"];
  lang: Language;
  panel: boolean;
  children: ReactNode;
  onLanguage: () => void;
  onBack: () => void;
  onEmergency: () => void;
}) {
  return (
    <div className="app-shell">
      <header className="topbar">
        {panel ? (
          <button
            className="icon-button"
            type="button"
            aria-label={t.back}
            onClick={onBack}
          >
            <ChevronLeft />
          </button>
        ) : (
          <NavLink to="/" aria-label="Aarika">
            <Brand />
          </NavLink>
        )}
        <button
          className="language-button"
          aria-label={t.language + ": " + languageNames[lang]}
          onClick={onLanguage}
        >
          <Languages size={16} />
          <span lang={lang}>{languageNames[lang]}</span>
          <ChevronDown size={14} />
        </button>
      </header>
      <main id="main" className={panel ? "main inner" : "main"}>
        {children}
      </main>
      {!panel && (
        <>
          <button className="emergency-strip" onClick={onEmergency}>
            <span>
              <Activity size={17} />
              {t.emergency}
            </span>
            <ArrowUpRight size={17} />
          </button>
          <nav className="nav" aria-label="Aarika">
            <NavLink to="/" end>
              <House size={21} />
              <span>{t.home}</span>
            </NavLink>
            <NavLink to="/history">
              <History size={21} />
              <span>{t.history}</span>
            </NavLink>
            <NavLink to="/settings">
              <Settings size={21} />
              <span>{t.settings}</span>
            </NavLink>
          </nav>
        </>
      )}
    </div>
  );
}
export function Mascot() {
  return (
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
        <Stethoscope size={19} />
      </span>
      <img src="/aarika-mascot.png" alt="" width="278" height="300" />
    </div>
  );
}
export function LanguageChoices({
  selected,
  select,
}: {
  selected: Language;
  select: (language: Language) => void;
}) {
  return (
    <div className="language-grid">
      {(Object.keys(languageNames) as Language[]).map((lang) => (
        <button
          aria-pressed={lang === selected}
          key={lang}
          className="option"
          onClick={() => select(lang)}
          lang={locales[lang]}
        >
          {languageNames[lang]}
        </button>
      ))}
    </div>
  );
}
