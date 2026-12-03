import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { MessageCircle, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  getThreadMessages,
  getThreadsForTitle,
  markThreadRead,
  postThreadMessage,
  type MiniProfile,
  type ThreadSummary,
} from "@/lib/recommend.functions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function participantNames(people: MiniProfile[]): string {
  const names = people.map((p) => p.display_name ?? p.username);
  if (names.length <= 2) return names.join(" & ");
  return `${names.slice(0, 2).join(", ")} +${names.length - 2}`;
}

function useThreadRealtime(threadId: string) {
  const qc = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel(`rec-msgs-${threadId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "recommendation_messages", filter: `thread_id=eq.${threadId}` },
        () => {
          qc.invalidateQueries({ queryKey: ["thread-messages", threadId] });
          qc.invalidateQueries({ queryKey: ["rec-threads"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc, threadId]);
}

export function ThreadChat({
  thread,
  className,
  fullHeight = false,
}: {
  thread: ThreadSummary;
  className?: string;
  /** Stretches the message list so the typing bar sits at the bottom of a full-screen dialog. */
  fullHeight?: boolean;
}) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const fetchMessages = useServerFn(getThreadMessages);
  const post = useServerFn(postThreadMessage);
  const markRead = useServerFn(markThreadRead);
  useThreadRealtime(thread.id);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["thread-messages", thread.id],
    queryFn: () => fetchMessages({ data: { thread_id: thread.id } }),
  });

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    if (messages.length) {
      markRead({ data: { thread_id: thread.id } }).then(() =>
        qc.invalidateQueries({ queryKey: ["rec-threads"] }),
      );
    }
  }, [messages.length, thread.id, markRead, qc]);

  const send = useMutation({
    mutationFn: (body: string) => post({ data: { thread_id: thread.id, body } }),
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["thread-messages", thread.id] });
      qc.invalidateQueries({ queryKey: ["rec-threads"] });
    },
  });

  const people = new Map(thread.participants.map((p) => [p.id, p]));

  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border border-border bg-background",
        fullHeight && "min-h-0 max-sm:flex-1",
        className,
      )}
    >
      <div
        ref={listRef}
        className={cn(
          "max-h-80 min-h-32 space-y-2 overflow-y-auto p-3",
          fullHeight && "max-sm:max-h-none max-sm:flex-1",
        )}
      >
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === thread.me;
            const who = people.get(m.sender_id);
            return (
              <div key={m.id} className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
                {!mine && (
                  <Avatar className="h-6 w-6 shrink-0">
                    <AvatarImage src={who?.avatar_url ?? undefined} />
                    <AvatarFallback className="text-[10px]">
                      {(who?.display_name ?? who?.username ?? "?").slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={cn(
                    "max-w-[75%] rounded-2xl px-3 py-1.5 text-sm break-words",
                    mine ? "bg-primary text-primary-foreground" : "bg-surface text-foreground",
                  )}
                >
                  {!mine && thread.participants.length > 1 && (
                    <p className="text-[10px] font-semibold opacity-70">{who?.display_name ?? who?.username}</p>
                  )}
                  {m.body}
                </div>
              </div>
            );
          })
        )}
      </div>
      <form
        className="flex gap-2 border-t border-border p-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) send.mutate(text.trim());
        }}
      >
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message..."
          aria-label="Message"
          maxLength={2000}
          className="bg-surface"
        />
        <Button type="submit" size="icon" aria-label="Send message" disabled={!text.trim() || send.isPending}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}

/** Chats about this title, only shown to the people they were shared between. */
export function TitleChats({ media_type, tmdb_id }: { media_type: "movie" | "tv"; tmdb_id: number }) {
  const fetchThreads = useServerFn(getThreadsForTitle);
  const { data: threads = [] } = useQuery({
    queryKey: ["rec-threads", "title", media_type, tmdb_id],
    queryFn: () => fetchThreads({ data: { media_type, tmdb_id } }),
  });
  const [openId, setOpenId] = useState<string | null>(null);
  if (threads.length === 0) return null;
  const active = threads.find((t) => t.id === openId) ?? threads[0];

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-display text-lg font-semibold">Shared with friends</h2>
      </div>
      {threads.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {threads.map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={t.id === active.id ? "secondary" : "outline"}
              onClick={() => setOpenId(t.id)}
              className="shrink-0"
            >
              {participantNames(t.participants)}
              {t.unread > 0 && <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{t.unread}</span>}
            </Button>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        With{" "}
        {active.participants.map((p, i) => (
          <span key={p.id}>
            {i > 0 && ", "}
            <Link to="/u/$username" params={{ username: p.username }} className="font-medium text-foreground hover:underline">
              {p.display_name ?? p.username}
            </Link>
          </span>
        ))}
      </p>
      <ThreadChat key={active.id} thread={active} />
    </section>
  );
}
