export interface FriendSignal {
  user_id: string;
  /** Recommendation conversations shared with this person in the last 30 days. */
  shared_threads: number;
  /** Chat messages exchanged with this person in the last 30 days. */
  messages: number;
  /** I follow them. */
  following: boolean;
  /** They had watch activity in the last 14 days. */
  recently_active: boolean;
  /** When I started following them (ISO), used as a tie-break. */
  followed_at?: string | null;
}

/** Score used to pick the friends shown as quick links. Direct interactions weigh most. */
export function friendScore(s: FriendSignal): number {
  return s.shared_threads * 3 + s.messages + (s.following ? 1 : 0) + (s.following && s.recently_active ? 1 : 0);
}

export function rankFrequentFriends(signals: FriendSignal[], limit = 8): string[] {
  return [...signals]
    .filter((s) => friendScore(s) > 0)
    .sort(
      (a, b) =>
        friendScore(b) - friendScore(a) ||
        (b.followed_at ?? "").localeCompare(a.followed_at ?? ""),
    )
    .slice(0, limit)
    .map((s) => s.user_id);
}
