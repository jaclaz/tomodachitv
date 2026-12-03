import { describe, expect, it } from "vitest";
import { groupConversations } from "./conversations";
import type { ThreadSummary } from "./recommend.functions";

const p = (id: string) => ({ id, username: id, display_name: null, avatar_url: null });
const t = (id: string, people: string[], at: string): ThreadSummary => ({
  id, media_type: "movie", tmdb_id: 1, title: id, poster_path: null, created_by: "me",
  last_message_at: at, participants: people.map(p), last_message: null, unread: 0, me: "me",
});

describe("groupConversations", () => {
  it("puts every title shared with the same person in one chat, newest first", () => {
    const res = groupConversations([t("a", ["x"], "2026-01-01"), t("b", ["x"], "2026-02-01"), t("c", ["x", "y"], "2026-01-15")]);
    expect(res.map((c) => c.key)).toEqual(["x", "x,y"]);
    expect(res[0].threads.map((th) => th.id)).toEqual(["b", "a"]);
  });
});
