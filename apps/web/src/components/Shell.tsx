import {
  Activity,
  ChevronLeft,
  ChevronDown,
  HeartPulse,
  Languages,
  Menu,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import { useState, type ReactNode, type RefObject } from "react";
import { NavLink } from "react-router-dom";
import {
  languageNames,
  locales,
  type Copy,
  type Language,
} from "../../../../packages/localization";
import { SiteFooter, type SitePage } from "./SitePages";

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-emblem" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="38" height="38" fill="none">
          <defs>
            <linearGradient id="aarikaLogoGrad" x1="0" y1="0" x2="40" y2="40">
              <stop offset="0%" stopColor="#0f6e75" />
              <stop offset="100%" stopColor="#0a5056" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="13" fill="url(#aarikaLogoGrad)" />
          <path
            d="M20 30.2s-8.8-5.4-10.7-11.2C8.1 15.2 10.6 11 14.7 11c2.4 0 4.3 1.3 5.3 3.1C21 12.3 22.9 11 25.3 11c4.1 0 6.6 4.2 5.4 8-1.9 5.8-10.7 11.2-10.7 11.2Z"
            fill="#e4f3ef"
            fillOpacity="0.22"
          />
          <path
            d="M8.5 20.5h5.2l2.4-5.4 3.4 9.6 2.8-6.4 1.9 2.2h7.3"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="30.5" cy="10.5" r="3.4" fill="#e07a32" />
        </svg>
      </span>
      <span>
        Aarika<span className="brand-dot">.</span>
      </span>
    </span>
  );
}

export function Shell({
  copy,
  lang,
  panel,
  onboarding,
  sitePage,
  pathname,
  children,
  onLanguage,
  onBack,
  onStartCheck,
  onOpenRoute,
  onEmergency,
  emergencyRef,
}: {
  copy: Copy;
  lang: Language;
  panel: boolean;
  onboarding: boolean;
  sitePage: SitePage;
  pathname: string;
  children: ReactNode;
  onLanguage: () => void;
  onBack: () => void;
  onStartCheck: () => void;
  onOpenRoute: (path: "/history" | "/settings") => void;
  onEmergency: () => void;
  emergencyRef: RefObject<HTMLButtonElement>;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = copy.ui;
  const s = copy.site;
  const navLinks: { page: SitePage; label: string; href: string }[] = [
    { page: "home", label: t.home, href: "#/home" },
    { page: "about", label: s.about, href: "#/about" },
    { page: "services", label: s.services, href: "#/services" },
    { page: "features", label: s.features, href: "#/features" },
    { page: "contact", label: s.contact, href: "#/contact" },
  ];
  const isSitePage = !panel && !onboarding && pathname === "/";
  return (
    <div className={isSitePage ? "site-shell" : "site-shell focused-flow"}>
      {!onboarding && (
        <header className="site-header">
          <div className="header-inner">
            {panel ? (
              <div className="header-left">
                <button
                  className="icon-button"
                  type="button"
                  aria-label={t.back}
                  onClick={onBack}
                >
                  <ChevronLeft />
                </button>
                <Brand />
              </div>
            ) : (
              <a
                href="#/home"
                aria-label="Aarika"
                onClick={() => setMenuOpen(false)}
              >
                <Brand />
              </a>
            )}
            {!panel && (
              <nav className="desktop-nav" aria-label="Primary">
                {navLinks.map((item) => (
                  <a
                    key={item.page}
                    href={item.href}
                    aria-current={
                      isSitePage && sitePage === item.page ? "page" : undefined
                    }
                  >
                    {item.label}
                  </a>
                ))}
                <NavLink to="/history">{t.history}</NavLink>
                <NavLink to="/settings">{t.settings}</NavLink>
              </nav>
            )}
            <div className="header-actions">
              <button
                type="button"
                className="language-button"
                aria-label={t.language + ": " + languageNames[lang]}
                onClick={onLanguage}
              >
                <Languages size={16} />
                <span lang={lang}>{languageNames[lang]}</span>
                <ChevronDown size={14} />
              </button>
              {!panel && (
                <>
                  <button
                    type="button"
                    className="primary header-cta"
                    onClick={() => {
                      setMenuOpen(false);
                      onStartCheck();
                    }}
                  >
                    {s.getStarted}
                  </button>
                  <button
                    type="button"
                    className="icon-button menu-toggle"
                    aria-label={menuOpen ? s.closeMenu : s.menu}
                    aria-expanded={menuOpen}
                    aria-controls="mobile-nav-drawer"
                    onClick={() => setMenuOpen((value) => !value)}
                  >
                    {menuOpen ? <X size={20} /> : <Menu size={20} />}
                  </button>
                </>
              )}
            </div>
          </div>
          {!panel && menuOpen && (
            <nav
              id="mobile-nav-drawer"
              className="mobile-drawer"
              aria-label="Mobile"
            >
              {navLinks.map((item) => (
                <a
                  key={item.page}
                  href={item.href}
                  aria-current={
                    isSitePage && sitePage === item.page ? "page" : undefined
                  }
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                className="drawer-link"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenRoute("/history");
                }}
              >
                {t.history}
              </button>
              <button
                type="button"
                className="drawer-link"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenRoute("/settings");
                }}
              >
                {t.settings}
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setMenuOpen(false);
                  onStartCheck();
                }}
              >
                {s.getStarted}
              </button>
            </nav>
          )}
        </header>
      )}

      <main
        id="main"
        className={
          onboarding
            ? "main-container onboarding-main"
            : isSitePage
              ? "main-container"
              : "main-container narrow-flow"
        }
      >
        {children}
      </main>

      {isSitePage && <SiteFooter copy={copy} onOpenRoute={onOpenRoute} />}

      <button
        ref={emergencyRef}
        type="button"
        className="global-emergency-btn"
        aria-label={t.emergency}
        onClick={onEmergency}
      >
        <Activity size={20} />
        <span>{t.emergency}</span>
      </button>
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
