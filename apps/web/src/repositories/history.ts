import {
  capabilitiesSchema,
  cardSchema,
  consentState,
  errorSchema,
  historySchema,
  type Card,
} from "../../../../packages/contracts";
export interface HistoryRepository {
  list(): Promise<Card[]>;
  save(card: Card): Promise<void>;
  remove(id: string): Promise<void>;
}
function transact<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("aarika-private-history", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("cards", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Database busy"));
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("cards", mode);
      const action = operation(transaction.objectStore("cards"));
      transaction.oncomplete = () => {
        db.close();
        resolve(action.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}
export const localHistory: HistoryRepository & { clear(): Promise<void> } = {
  async list() {
    return (await transact("readonly", (store) => store.getAll()))
      .flatMap((value) => {
        const result = cardSchema.safeParse(value);
        return result.success ? [result.data] : [];
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async save(card) {
    await transact("readwrite", (store) => store.put(cardSchema.parse(card)));
  },
  async remove(id) {
    await transact("readwrite", (store) => store.delete(id));
  },
  async clear() {
    await transact("readwrite", (store) => store.clear());
  },
};
export class RequestError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}
async function request(
  path: string,
  method = "GET",
  token?: string,
  body?: unknown,
) {
  const res = await fetch("/api/v1" + path, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return;
  const json: unknown = await res.json();
  if (!res.ok) {
    const error = errorSchema.safeParse(json);
    throw new RequestError(
      error.success ? error.data.error.code : "UPSTREAM_UNAVAILABLE",
    );
  }
  return json;
}
export const getCapabilities = async () =>
  capabilitiesSchema.parse(await request("/capabilities"));
export function remoteHistory(
  token: string,
): HistoryRepository & { consent(granted: boolean): Promise<boolean> } {
  return {
    async list() {
      const items: Card[] = [];
      let next: number | null = 0;
      do {
        const page = historySchema.parse(
          await request("/consultations?offset=" + next, "GET", token),
        );
        items.push(...page.items);
        next = page.next;
      } while (next !== null);
      return items;
    },
    async save(card) {
      await request("/consultations", "POST", token, card);
    },
    async remove(id) {
      await request(
        "/consultations/" + encodeURIComponent(id),
        "DELETE",
        token,
      );
    },
    async consent(granted) {
      return consentState.parse(
        await request("/consents/cloud", "PUT", token, { granted }),
      ).granted;
    },
  };
}
