import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { rankFrequentFriends, type FriendSignal } from "./frequent-friends";

export interface MiniProfile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
}

export interface FriendGroup {
  id: string;
  name: string;
  member_ids: string[];
}

export interface ThreadSummary {
  id: string;
  media_type: "movie" | "tv";
  tmdb_id: number;
  title: string;
  poster_path: string | null;
  created_by: string;
  last_message_at: string;
  participants: MiniProfile[];
  last_message: { body: string; sender_id: string; created_at: string } | null;
  unread: number;
  /** Signed-in user's id, so the chat can tell own messages apart. */
  me: string;
}

export interface ThreadMessage {
  id: string;
  thread_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

type Sb = import("@supabase/supabase-js").SupabaseClient;

async function loadProfiles(sb: Sb, ids: string[]): Promise<MiniProfile[]> {
  if (ids.length === 0) return [];
  const { data } = await sb
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .in("id", ids)
    .not("username", "is", null);
  return (data ?? []) as MiniProfile[];
}

/** People I follow or who follow me. */
async function connectionIds(sb: Sb, me: string): Promise<{ ids: string[]; followingAt: Map<string, string> }> {
  const [{ data: following }, { data: followers }] = await Promise.all([
    sb.from("follows").select("following_id, created_at").eq("follower_id", me),
    sb.rpc("get_follower_ids", { _user_id: me }),
  ]);
  const followingAt = new Map<string, string>();
  for (const f of following ?? []) followingAt.set(f.following_id, f.created_at);
  const ids = new Set<string>(followingAt.keys());
  for (const r of (followers ?? []) as { user_id: string }[]) ids.add(r.user_id);
  ids.delete(me);
  return { ids: [...ids], followingAt };
}

export const getRecommendTargets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ friends: MiniProfile[]; groups: FriendGroup[] }> => {
    const { supabase, userId } = context;
    const { ids } = await connectionIds(supabase, userId);
    const [friends, { data: groups }] = await Promise.all([
      loadProfiles(supabase, ids),
      supabase
        .from("friend_groups")
        .select("id, name, friend_group_members(user_id)")
        .eq("owner_id", userId)
        .order("created_at", { ascending: false }),
    ]);
    const allowed = new Set(ids);
    return {
      friends: friends.sort((a, b) => (a.display_name ?? a.username).localeCompare(b.display_name ?? b.username)),
      groups: (groups ?? []).map((g) => ({
        id: g.id,
        name: g.name,
        member_ids: ((g.friend_group_members ?? []) as { user_id: string }[])
          .map((m) => m.user_id)
          .filter((id) => allowed.has(id)),
      })),
    };
  });

export const createFriendGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ name: z.string().trim().min(1).max(60), member_ids: z.array(z.string().uuid()).min(1).max(50) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { ids } = await connectionIds(supabase, userId);
    const allowed = new Set(ids);
    const members = data.member_ids.filter((id) => allowed.has(id));
    if (members.length === 0) throw new Error("Pick at least one friend");
    const { data: group, error } = await supabase
      .from("friend_groups")
      .insert({ owner_id: userId, name: data.name })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    const { error: mErr } = await supabase
      .from("friend_group_members")
      .insert(members.map((user_id) => ({ group_id: group.id, user_id })));
    if (mErr) throw new Error(mErr.message);
    return { id: group.id };
  });

export const deleteFriendGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("friend_groups").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const sendRecommendation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        media_type: z.enum(["movie", "tv"]),
        tmdb_id: z.number().int().positive(),
        title: z.string().min(1).max(300),
        poster_path: z.string().max(300).nullable().optional(),
        recipient_ids: z.array(z.string().uuid()).min(1).max(50),
        message: z.string().trim().max(2000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }): Promise<{ thread_id: string }> => {
    const { supabase, userId } = context;
    const { ids } = await connectionIds(supabase, userId);
    const allowed = new Set(ids);
    const recipients = [...new Set(data.recipient_ids)].filter((id) => allowed.has(id));
    if (recipients.length === 0) throw new Error("You can only recommend to people you follow or who follow you");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const participants = [userId, ...recipients].sort();
    const key = participants.join(",");

    const { data: thread, error: tErr } = await supabaseAdmin
      .from("recommendation_threads")
      .upsert(
        {
          created_by: userId,
          media_type: data.media_type,
          tmdb_id: data.tmdb_id,
          title: data.title,
          poster_path: data.poster_path ?? null,
          participant_key: key,
        },
        { onConflict: "media_type,tmdb_id,participant_key", ignoreDuplicates: false },
      )
      .select("id")
      .single();
    if (tErr) throw new Error(tErr.message);

    await supabaseAdmin
      .from("recommendation_participants")
      .upsert(
        participants.map((user_id) => ({ thread_id: thread.id, user_id })),
        { onConflict: "thread_id,user_id", ignoreDuplicates: true },
      );

    const { data: msg, error: mErr } = await supabaseAdmin
      .from("recommendation_messages")
      .insert({ thread_id: thread.id, sender_id: userId, body: data.message || "🍙 Check this out!" })
      .select("id")
      .single();
    if (mErr) throw new Error(mErr.message);

    const [{ data: me }, { data: prefs }] = await Promise.all([
      supabaseAdmin.from("profiles").select("display_name, username").eq("id", userId).maybeSingle(),
      supabaseAdmin.from("notification_preferences").select("user_id, recommendations").in("user_id", recipients),
    ]);
    const muted = new Set((prefs ?? []).filter((p) => p.recommendations === false).map((p) => p.user_id));
    const name = me?.display_name ?? (me?.username ? `@${me.username}` : "A friend");
    const link = `/${data.media_type === "movie" ? "movie" : "serie"}/${data.tmdb_id}`;
    const toNotify = recipients.filter((id) => !muted.has(id));
    if (toNotify.length) {
      await supabaseAdmin.from("notifications").insert(
        toNotify.map((user_id) => ({
          user_id,
          type: "recommendation",
          title: `${name} recommended ${data.title} to you`,
          body: data.message || null,
          link,
          read: false,
          dedupe_key: `rec:${msg.id}:${user_id}`,
        })),
      );
    }
    return { thread_id: thread.id };
  });

async function summarize(sb: Sb, me: string, threadIds: string[]): Promise<ThreadSummary[]> {
  if (threadIds.length === 0) return [];
  const [{ data: threads }, { data: parts }, { data: msgs }] = await Promise.all([
    sb
      .from("recommendation_threads")
      .select("id, media_type, tmdb_id, title, poster_path, created_by, last_message_at")
      .in("id", threadIds)
      .order("last_message_at", { ascending: false }),
    sb.from("recommendation_participants").select("thread_id, user_id, last_read_at, hidden_at").in("thread_id", threadIds),
    sb
      .from("recommendation_messages")
      .select("thread_id, sender_id, body, created_at")
      .in("thread_id", threadIds)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);
  const profiles = await loadProfiles(sb, [...new Set((parts ?? []).map((p) => p.user_id))]);
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const visible = (threads ?? []).filter((t) => {
    const mine = (parts ?? []).find((p) => p.thread_id === t.id && p.user_id === me);
    return !mine?.hidden_at || t.last_message_at > mine.hidden_at;
  });
  return visible.map((t) => {
    const tp = (parts ?? []).filter((p) => p.thread_id === t.id);
    const myRead = tp.find((p) => p.user_id === me)?.last_read_at ?? "";
    const tm = (msgs ?? []).filter((m) => m.thread_id === t.id);
    return {
      ...(t as Omit<ThreadSummary, "participants" | "last_message" | "unread" | "me">),
      me,
      participants: tp.filter((p) => p.user_id !== me).map((p) => byId.get(p.user_id)).filter(Boolean) as MiniProfile[],
      last_message: tm[0] ?? null,
      unread: tm.filter((m) => m.sender_id !== me && m.created_at > myRead).length,
    };
  });
}

export const listMyThreads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ThreadSummary[]> => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("recommendation_participants")
      .select("thread_id")
      .eq("user_id", userId)
      .limit(100);
    return summarize(supabase, userId, (data ?? []).map((r) => r.thread_id));
  });

export const getThreadsForTitle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ media_type: z.enum(["movie", "tv"]), tmdb_id: z.number().int() }).parse(d),
  )
  .handler(async ({ context, data }): Promise<ThreadSummary[]> => {
    const { supabase, userId } = context;
    // RLS only returns threads I'm part of.
    const { data: rows } = await supabase
      .from("recommendation_threads")
      .select("id")
      .eq("media_type", data.media_type)
      .eq("tmdb_id", data.tmdb_id);
    return summarize(supabase, userId, (rows ?? []).map((r) => r.id));
  });

export const getThreadMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ thread_id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }): Promise<ThreadMessage[]> => {
    const { data: rows, error } = await context.supabase
      .from("recommendation_messages")
      .select("id, thread_id, sender_id, body, created_at")
      .eq("thread_id", data.thread_id)
      .order("created_at", { ascending: true })
      .limit(300);
    if (error) throw new Error(error.message);
    return (rows ?? []) as ThreadMessage[];
  });

export const postThreadMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ thread_id: z.string().uuid(), body: z.string().trim().min(1).max(2000) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("recommendation_messages")
      .insert({ thread_id: data.thread_id, sender_id: context.userId, body: data.body });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const markThreadRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ thread_id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await context.supabase
      .from("recommendation_participants")
      .update({ last_read_at: new Date().toISOString() })
      .eq("thread_id", data.thread_id)
      .eq("user_id", context.userId);
    return { ok: true };
  });

// Hides a shared-title chat for the caller only; a newer message brings it back.
export const hideThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ thread_id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("recommendation_participants")
      .update({ hidden_at: new Date().toISOString() })
      .eq("thread_id", data.thread_id)
      .eq("user_id", context.userId);
    if (error) throw new Error("Could not remove chat");
    return { ok: true };
  });

export const getFrequentFriends = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MiniProfile[]> => {
    const { supabase, userId } = context;
    const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const since14 = new Date(Date.now() - 14 * 86_400_000).toISOString();
    const { ids, followingAt } = await connectionIds(supabase, userId);
    if (ids.length === 0) return [];

    const { data: myParts } = await supabase
      .from("recommendation_participants")
      .select("thread_id")
      .eq("user_id", userId);
    const threadIds = (myParts ?? []).map((p) => p.thread_id);
    const [{ data: parts }, { data: msgs }, { data: eps }, { data: movies }] = await Promise.all([
      threadIds.length
        ? supabase.from("recommendation_participants").select("thread_id, user_id").in("thread_id", threadIds)
        : Promise.resolve({ data: [] as { thread_id: string; user_id: string }[] }),
      threadIds.length
        ? supabase
            .from("recommendation_messages")
            .select("thread_id, sender_id")
            .in("thread_id", threadIds)
            .gte("created_at", since30)
            .limit(1000)
        : Promise.resolve({ data: [] as { thread_id: string; sender_id: string }[] }),
      supabase.from("watched_episodes").select("user_id").in("user_id", [...followingAt.keys()]).gte("watched_at", since14).limit(500),
      supabase.from("watched_movies").select("user_id").in("user_id", [...followingAt.keys()]).gte("watched_at", since14).limit(500),
    ]);
    const active = new Set([...(eps ?? []), ...(movies ?? [])].map((r) => r.user_id));
    const activeThreads = new Set((msgs ?? []).map((m) => m.thread_id));
    const signals = new Map<string, FriendSignal>(
      ids.map((id) => [
        id,
        {
          user_id: id,
          shared_threads: 0,
          messages: 0,
          following: followingAt.has(id),
          recently_active: active.has(id),
          followed_at: followingAt.get(id) ?? null,
        },
      ]),
    );
    for (const p of parts ?? []) {
      const s = signals.get(p.user_id);
      if (s && activeThreads.has(p.thread_id)) s.shared_threads += 1;
    }
    const membersByThread = new Map<string, string[]>();
    for (const p of parts ?? []) membersByThread.set(p.thread_id, [...(membersByThread.get(p.thread_id) ?? []), p.user_id]);
    for (const m of msgs ?? []) {
      if (m.sender_id === userId) {
        for (const u of membersByThread.get(m.thread_id) ?? []) {
          const s = signals.get(u);
          if (s) s.messages += 1;
        }
      } else {
        const s = signals.get(m.sender_id);
        if (s) s.messages += 1;
      }
    }
    const ranked = rankFrequentFriends([...signals.values()]);
    const profiles = await loadProfiles(supabase, ranked);
    const byId = new Map(profiles.map((p) => [p.id, p]));
    return ranked.map((id) => byId.get(id)).filter(Boolean) as MiniProfile[];
  });

export type FriendTitleStatus = "watched" | "watching" | "in_library";

/** What each friend has done with a title. Hidden for friends-only profiles the viewer can't see (RLS). */
export const getFriendsTitleStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ media_type: z.enum(["movie", "tv"]), tmdb_id: z.number().int(), user_ids: z.array(z.string().uuid()).max(500) }).parse(d),
  )
  .handler(async ({ context, data }): Promise<Record<string, FriendTitleStatus>> => {
    const sb = context.supabase;
    const out: Record<string, FriendTitleStatus> = {};
    if (data.user_ids.length === 0) return out;
    const { data: lib } = await sb
      .from("watchlist")
      .select("user_id, status")
      .eq("tmdb_id", data.tmdb_id)
      .eq("media_type", data.media_type)
      .in("user_id", data.user_ids);
    for (const r of lib ?? []) {
      out[r.user_id] = r.status === "completed" ? "watched" : r.status === "watching" ? "watching" : "in_library";
    }
    if (data.media_type === "movie") {
      const { data: rows } = await sb.from("watched_movies").select("user_id").eq("tmdb_id", data.tmdb_id).in("user_id", data.user_ids);
      for (const r of rows ?? []) out[r.user_id] = "watched";
    } else {
      const { data: rows } = await sb
        .from("watched_episodes")
        .select("user_id")
        .eq("tmdb_id", data.tmdb_id)
        .in("user_id", data.user_ids)
        .limit(2000);
      for (const r of rows ?? []) if (out[r.user_id] !== "watched") out[r.user_id] = "watching";
    }
    return out;
  });

export interface ChatGroupInfo {
  participant_key: string;
  name: string | null;
  avatar_url: string | null;
}

export const getChatGroups = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ChatGroupInfo[]> => {
    const { data } = await context.supabase.from("chat_groups").select("participant_key, name, avatar_url");
    return (data ?? []) as ChatGroupInfo[];
  });

export const updateChatGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        participant_key: z.string().min(1).max(2000),
        name: z.string().trim().max(60).nullable().optional(),
        avatar_url: z.string().url().max(2000).nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const ids = data.participant_key.split(",");
    if (!ids.includes(context.userId) || ids.length < 3) throw new Error("Not a group chat you're in");
    if (data.avatar_url) {
      const base = process.env.SUPABASE_URL;
      if (!base || !data.avatar_url.startsWith(`${base}/storage/v1/`)) throw new Error("Invalid image URL");
      // The new photo must be a group photo the caller uploaded into their own folder.
      const p = groupPhotoPath(data.avatar_url);
      if (!p || p.split("/")[0] !== context.userId) throw new Error("Invalid image URL");
    }
    const row: Record<string, unknown> = { participant_key: data.participant_key, updated_by: context.userId, updated_at: new Date().toISOString() };
    if (data.name !== undefined) row.name = data.name || null;
    if (data.avatar_url !== undefined) row.avatar_url = data.avatar_url;
    const { data: prev } = await context.supabase
      .from("chat_groups")
      .select("avatar_url")
      .eq("participant_key", data.participant_key)
      .maybeSingle();
    const { error } = await context.supabase.from("chat_groups").upsert(row as never, { onConflict: "participant_key" });
    if (error) throw new Error("Could not update the group");
    // Delete the replaced group photo so its long-lived link stops working.
    // Only ever delete a group photo file that lives in a current member's folder.
    const oldPath = prev?.avatar_url ? groupPhotoPath(prev.avatar_url) : null;
    if (data.avatar_url !== undefined && prev?.avatar_url && prev.avatar_url !== data.avatar_url && oldPath && ids.includes(oldPath.split("/")[0])) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.storage.from("avatars").remove([oldPath]);
    }
    return { ok: true };
  });

function groupPhotoPath(url: string): string | null {
  const raw = url.match(/\/storage\/v1\/object\/(?:sign|public)\/avatars\/([^?#]+)/)?.[1];
  if (!raw) return null;
  let path: string;
  try { path = decodeURIComponent(raw); } catch { return null; }
  return /^[0-9a-f-]{36}\/group-\d+\.[A-Za-z0-9]{1,5}$/i.test(path) ? path : null;
}
