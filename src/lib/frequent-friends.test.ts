import { describe, expect, it } from "vitest";
import { rankFrequentFriends } from "./frequent-friends";

const base = { shared_threads: 0, messages: 0, following: false, recently_active: false };

describe("rankFrequentFriends", () => {
  it("ranks direct interactions above plain follows", () => {
    const ids = rankFrequentFriends([
      { ...base, user_id: "follow", following: true, recently_active: true },
      { ...base, user_id: "chat", shared_threads: 1 },
    ]);
    expect(ids).toEqual(["chat", "follow"]);
  });
  it("falls back to most recently followed", () => {
    const ids = rankFrequentFriends([
      { ...base, user_id: "old", following: true, followed_at: "2026-01-01" },
      { ...base, user_id: "new", following: true, followed_at: "2026-06-01" },
    ]);
    expect(ids).toEqual(["new", "old"]);
  });
  it("caps at the limit and drops people with no link", () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ ...base, user_id: `u${i}`, following: true }));
    expect(rankFrequentFriends([...many, { ...base, user_id: "none" }])).toHaveLength(8);
  });
});
