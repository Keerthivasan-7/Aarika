import { ExternalLink, MapPin, Mic } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  locales,
  type Copy,
  type Language,
} from "../../../../packages/localization";
import { BrowserVoice } from "../../../../packages/voice/browser";
import {
  VoiceManager,
  type VoiceSnapshot,
} from "../../../../packages/voice/manager";

const providers = {
  maps: {
    name: "Google Maps",
    aliases: [
      "maps",
      "google maps",
      "मैप्स",
      "மேப்ஸ்",
      "మ్యాప్స్",
      "മാപ്സ്",
      "ಮ್ಯಾಪ್ಸ್",
    ],
  },
  ors: {
    name: "ORS",
    aliases: [
      "ors",
      "o r s",
      "ओ आर एस",
      "ஓ ஆர் எஸ்",
      "ఓ ఆర్ ఎస్",
      "ഓ ആർ എസ്",
      "ಓ ಆರ್ ಎಸ್",
    ],
  },
  practo: {
    name: "Practo",
    aliases: [
      "practo",
      "प्रैक्टो",
      "பிராக்டோ",
      "ప్రాక్టో",
      "പ്രാക്ടോ",
      "ಪ್ರಾಕ್ಟೋ",
    ],
  },
} as const;
const choices = ["maps", "ors", "practo"] as const;
type Provider = (typeof choices)[number];

function normalize(command: string) {
  return command
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}]/gu, "");
}

function mapsSearch(near: string) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", `hospitals near ${near || "me"}`);
  return url.href;
}

export function CarePage({
  copy,
  language,
  paused,
}: {
  copy: Copy;
  language: Language;
  paused: boolean;
}) {
  const c = copy.care;
  const [area, setArea] = useState("");
  const [near, setNear] = useState("");
  const [location, setLocation] = useState<
    "idle" | "loading" | "ready" | "failed"
  >("idle");
  const locationRequest = useRef(0);
  const [provider, setProvider] = useState<Provider>();
  const [voice, setVoice] = useState<VoiceSnapshot>({ status: "idle" });
  const [voiceFeedback, setVoiceFeedback] = useState<"unknown" | "failed">();
  const manager = useMemo(
    () => new VoiceManager([new BrowserVoice()], setVoice),
    [],
  );
  const listening = ["requesting", "listening", "processing"].includes(
    voice.status,
  );
  useEffect(
    () => () => {
      locationRequest.current++;
      manager.dispose();
    },
    [manager],
  );
  useEffect(() => {
    if (paused) void manager.cancel();
  }, [manager, paused]);

  function locate() {
    const request = ++locationRequest.current;
    setNear("");
    setLocation("loading");
    function failed() {
      if (request === locationRequest.current) setLocation("failed");
    }
    if (!navigator.geolocation) {
      failed();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== locationRequest.current) return;
        setArea("");
        setNear(`${coords.latitude.toFixed(2)},${coords.longitude.toFixed(2)}`);
        setLocation("ready");
      },
      failed,
      { timeout: 8000 },
    );
  }

  function listen() {
    setVoiceFeedback(undefined);
    void manager.start(true, {
      locale: locales[language],
      onPartial: () => undefined,
      onFinal: ({ text, provisional }) => {
        const command = normalize(text);
        const choice =
          !provisional &&
          choices.find((id) =>
            providers[id].aliases.some((alias) => normalize(alias) === command),
          );
        if (choice) setProvider(choice);
        else setVoiceFeedback("unknown");
      },
      onError: () => setVoiceFeedback("failed"),
    });
  }

  const maps = mapsSearch(area.trim() || near);
  const destinations = {
    maps,
    ors: "https://ors.nic.in/",
    practo: "https://www.practo.com/",
  };
  return (
    <div className="site-stack fade-in-panel">
      <div className="page-header">
        <h1 tabIndex={-1}>{c.title}</h1>
        <p className="muted lead-copy">{c.intro}</p>
      </div>
      <div className="care-grid">
        <section className="care-card stack" aria-labelledby="hospital-search">
          <span className="card-badge">
            <MapPin size={22} aria-hidden="true" />
          </span>
          <h2 id="hospital-search">{c.hospitals}</h2>
          <p className="muted">{c.locationPrivacy}</p>
          <button
            type="button"
            className="secondary"
            disabled={location === "loading"}
            onClick={locate}
          >
            {c.useLocation}
          </button>
          <div role="status">
            {location === "loading" && c.locating}
            {location === "ready" && c.locationReady}
            {location === "failed" && c.locationFailed}
          </div>
          <label>
            {c.area}
            <input
              value={area}
              maxLength={100}
              onChange={(event) => {
                locationRequest.current++;
                setLocation("idle");
                setNear("");
                setArea(event.target.value);
              }}
            />
          </label>
          <a className="primary" href={maps} target="_blank" rel="noreferrer">
            {c.searchMaps}
            <ExternalLink size={18} aria-hidden="true" />
          </a>
        </section>
        <section
          className="care-card stack"
          aria-labelledby="appointment-booking"
        >
          <span className="card-badge">
            <Mic size={22} aria-hidden="true" />
          </span>
          <h2 id="appointment-booking">{c.appointments}</h2>
          <p className="muted">{c.bookingHelp}</p>
          <p id="booking-mic-help" className="muted small">
            {c.voiceHelp}
          </p>
          <button
            type="button"
            className="secondary"
            aria-describedby="booking-mic-help"
            disabled={paused}
            onClick={listening ? () => void manager.cancel() : listen}
          >
            <Mic size={18} aria-hidden="true" />
            {listening ? copy.ui.cancel : c.voiceButton}
          </button>
          <div role="status">
            {listening && copy.ui.listening}
            {voiceFeedback === "unknown" && c.voiceUnknown}
            {voiceFeedback === "failed" && c.voiceFailed}
            {voice.status === "confirming" &&
              !voiceFeedback &&
              provider &&
              providers[provider].name}
          </div>
          <fieldset className="care-options stack">
            <legend>{c.choose}</legend>
            {choices.map((id) => (
              <label key={id} className="care-option">
                <input
                  type="radio"
                  name="booking-provider"
                  checked={provider === id}
                  onChange={() => {
                    void manager.cancel();
                    setVoiceFeedback(undefined);
                    setProvider(id);
                  }}
                />
                <span>
                  <strong>{providers[id].name}</strong>
                  <br />
                  <span className="muted">{c[id]}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {provider && (
            <a
              className="primary"
              href={destinations[provider]}
              target="_blank"
              rel="noreferrer"
            >
              {c.open.replace("{provider}", providers[provider].name)}
              <ExternalLink size={18} aria-hidden="true" />
            </a>
          )}
        </section>
      </div>
    </div>
  );
}
