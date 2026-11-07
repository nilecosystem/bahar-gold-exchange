import type { UIMessage } from "ai";

export type CoinThread = { id: string; title: string; updatedAt: string; messages: UIMessage[] };
const KEY = "bahar-coin-conversations-v1";
export function readThreads(): CoinThread[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter(
          (t): t is CoinThread =>
            typeof t?.id === "string" && typeof t?.title === "string" && Array.isArray(t?.messages),
        )
      : [];
  } catch {
    return [];
  }
}
export function writeThreads(threads: CoinThread[]) {
  localStorage.setItem(KEY, JSON.stringify(threads));
}
export function createThread(): CoinThread {
  return { id: crypto.randomUUID(), title: "", updatedAt: new Date().toISOString(), messages: [] };
}
export function ensureThread(id: string): CoinThread {
  const all = readThreads();
  const found = all.find((t) => t.id === id);
  if (found) return found;
  const thread = { ...createThread(), id };
  writeThreads([thread, ...all]);
  return thread;
}
