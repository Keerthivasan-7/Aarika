import { FileHeart, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { Card } from "../../../../packages/contracts";
import type { Copy } from "../../../../packages/localization";
import { localHistory, type HistoryRepository } from "../repositories/history";
export function History({
  copy,
  cloud,
  accountToken,
  onOpen,
}: {
  copy: Copy;
  cloud?: HistoryRepository;
  accountToken?: string;
  onOpen: (card: Card) => void;
}) {
  const t = copy.ui;
  const [local, setLocal] = useState<Card[]>([]);
  const [remote, setRemote] = useState<Card[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    void (async () => {
      const [device, account] = await Promise.allSettled([
        localHistory.list(),
        cloud?.list(),
      ]);
      if (!active) return;
      setLocal(device.status === "fulfilled" ? device.value : []);
      setRemote(account.status === "fulfilled" ? (account.value ?? []) : []);
      setNotice(
        account.status === "rejected"
          ? t.cloudOff
          : device.status === "rejected"
            ? t.failed
            : "",
      );
      setBusy(false);
    })();
    return () => {
      active = false;
    };
    // Account token changes represent a new authorization context.
  }, [accountToken, revision, t]);
  const list = (
    cards: Card[],
    repository: HistoryRepository,
    title: string,
  ) => (
    <section className="stack">
      <h2 className="subheading">{title}</h2>
      {!cards.length && <p className="muted">{t.empty}</p>}
      {cards.map((card) => (
        <div key={card.id} className="history-row">
          <button className="history-open" onClick={() => onOpen(card)}>
            <FileHeart size={22} />
            <span>
              <strong>{copy.outcome[card.outcome]}</strong>
              <small>
                {new Date(card.createdAt).toLocaleDateString()}{" "}
                {card.demo ? " · " + t.fiction : ""}
              </small>
            </span>
          </button>
          <button
            className="icon-button"
            aria-label={t.delete}
            onClick={() => {
              if (window.confirm(t.deleteAsk))
                void repository
                  .remove(card.id)
                  .then(() => setRevision((value) => value + 1))
                  .catch(() => setNotice(t.failed));
            }}
          >
            <Trash2 size={19} />
          </button>
        </div>
      ))}
    </section>
  );
  return (
    <div className="stack wide-gap">
      <h1>{t.history}</h1>
      {!busy && list(local, localHistory, t.device)}
      {!busy && cloud && list(remote, cloud, t.account)}
      <p role="status" className="feedback">
        {notice}
      </p>
    </div>
  );
}
