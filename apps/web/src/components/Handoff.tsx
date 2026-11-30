import { Clipboard, Printer, Share2, Smartphone, Cloud } from "lucide-react";
import { useState } from "react";
import type { Card } from "../../../../packages/contracts";
import {
  cardText,
  handoffDisclaimer,
  sections,
} from "../../../../packages/domain/handoff";
import type { Copy } from "../../../../packages/localization";
export function Handoff({
  card,
  t,
  save,
  cloudSave,
}: {
  card: Card;
  t: Copy["ui"];
  save?: () => Promise<void>;
  cloudSave?: () => Promise<void>;
}) {
  const [notice, setNotice] = useState("");
  async function action(callback: () => Promise<void>, success: string) {
    try {
      await callback();
      setNotice(success);
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setNotice(t.failed);
    }
  }
  return (
    <div className="handoff">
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
          <button className="secondary" onClick={() => window.print()}>
            <Printer size={19} />
            {t.print}
          </button>
          <button
            className="secondary"
            onClick={() =>
              void action(
                () => navigator.clipboard.writeText(cardText(card)),
                t.copied,
              )
            }
          >
            <Clipboard size={19} />
            {t.copy}
          </button>
        </div>
        {typeof navigator.share === "function" && (
          <button
            className="secondary"
            onClick={() => {
              if (window.confirm(t.shareWarning))
                void action(
                  () =>
                    navigator.share({
                      title: "Aarika / Doctor handoff card",
                      text: cardText(card),
                    }),
                  "",
                );
            }}
          >
            <Share2 size={19} />
            {t.share}
          </button>
        )}
        {save && (
          <button
            className="secondary"
            onClick={() => {
              if (window.confirm(t.saveConfirm)) void action(save, t.saved);
            }}
          >
            <Smartphone size={19} />
            {t.save}
          </button>
        )}
        {cloudSave && (
          <button
            className="secondary"
            onClick={() => {
              if (window.confirm(t.cloudAsk)) void action(cloudSave, t.saved);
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
    </div>
  );
}
