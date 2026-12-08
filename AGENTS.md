<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Trending is computed from `trend_events` (filled by DB triggers on library actions, tagged with the user profile country) via `get_trending_scores`; TMDB regional discover is only a fallback when local data is thin. Why: TMDB trending endpoints are global and ignore country.
- Recommendations use the weighted hybrid score in `recommendations.server.ts` (`recommendationScore`); co-watch peers come from the `get_cowatch_scores` RPC. Why: one tested scoring function keeps weights consistent.
- Profile content reads go through `can_view_profile(owner)` RLS: owner, or `profiles.visibility = 'everyone'`, or the owner follows the viewer; never based on the viewer following. Writes remain owner-only. Why: visibility is the owner's choice, following is only for updates.
- Friend activity grouping is a pure presentation helper with range tests; profile and title links are separate siblings. Why: episode bursts stay compact without nested links or changes to underlying watch records.
- Recommendation threads/participants are created only server-side with the admin client after checking recipients follow or are followed by the sender; clients may only read their threads (via `user_thread_ids()`), post messages and update their own read state. Why: participant lists can't be forged from the browser.
- Ratings are 0–5 in half steps, normalized by `normalizeRating` in `src/lib/rating.ts`; `null` means unrated. Why: 0 is a real score.
- Tomodachi chats group recommendation threads by participant set via `groupConversations` (`src/lib/conversations.ts`). Why: one chat per person/group, with each shared title as its own thread.
- Group chat name/photo live in `chat_groups` keyed by the full sorted participant list (same as thread `participant_key`); any member may edit. Why: settings are shared by the whole chat, not owned by one user.
- Tomodachi Bento (yearly recap) data comes from `getBento` in `src/lib/bento.functions.ts`; time breakdown/comparisons are pure helpers in `src/lib/bento.ts` with tests. Why: keeps the story UI dumb and the maths testable.
- Bento visuals use `src/components/bento-grid.tsx` (BentoGrid/BentoCell/StatCell/Onigiri) and `--bento-*` tokens in `src/styles.css`; spec in `.lovable/bento-identity.md`. Why: one hero per grid, max 3 accents, Anton only for numbers.
- Bento calendars present the existing filtered daily history through pure calendar helpers; rewatch durations aggregate with their grouped collection. Why: presentation stays consistent with recap totals without extra history queries.
- Bento release availability uses one pure helper in the picker, entry cards, default edition and server validation, with UTC boundaries. Why: unavailable editions cannot be selected or requested directly.
- Personal score icons and the Bento mascot share `OnigiriMark`, with monochrome full/half/empty states for scores. Why: the same silhouette stays recognizable across the app without changing rating values.

- Public pages (/welcome, /auth) use `useRedirectWhenSignedIn` to enter the app once a session exists. Why: after the Google round-trip the guard can run before the session is stored and park the user on the landing.
- Collections (sagas, people, curated universes) resolve live from TMDB in `src/lib/collections.server.ts`; progress uses the pure `collectionProgress` (`src/lib/collections.ts`, tested), counting only released titles. Curated universes are `curated_collections` rows matched by `company_ids` (studios) or else TMDB keyword; items carry a category (movie/series/extra) and `collection_follows.categories` (null = all) filters progress and notifications via `filterByCategories`. Why: no hand-maintained title lists to go stale.
- MCU released Movies are refined using movie-detail runtime and theatrical release records through `marvelMovieCategory`; fetch details in batches of six. Why: discover filters can include short TV specials, and all progress/notification readers need the same categories.
