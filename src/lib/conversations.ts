import type { MiniProfile, ThreadSummary } from "./recommend.functions";

export interface Conversation {
  key: string;
  people: MiniProfile[];
  /** Newest first. */
  threads: ThreadSummary[];
}

/** One chat per person (or group of people): all titles shared between the same people. */
export function groupConversations(threads: ThreadSummary[]): Conversation[] {
  const map = new Map<string, Conversation>();
  for (const t of threads) {
    const key = t.participants.map((p) => p.id).sort().join(",");
    if (!key) continue;
    const c = map.get(key) ?? { key, people: t.participants, threads: [] };
    c.threads.push(t);
    map.set(key, c);
  }
  const list = [...map.values()];
  for (const c of list) c.threads.sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  return list.sort((a, b) => b.threads[0].last_message_at.localeCompare(a.threads[0].last_message_at));
}
