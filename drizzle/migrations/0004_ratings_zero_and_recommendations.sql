ALTER TABLE public.user_ratings DROP CONSTRAINT user_ratings_rating_check;
ALTER TABLE public.user_ratings ADD CONSTRAINT user_ratings_rating_check CHECK (rating >= 0 AND rating <= 5 AND (rating * 2) = floor(rating * 2));

ALTER TABLE public.notification_preferences ADD COLUMN recommendations boolean NOT NULL DEFAULT true;

CREATE TABLE public.friend_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friend_groups TO authenticated;
GRANT ALL ON public.friend_groups TO service_role;
ALTER TABLE public.friend_groups ENABLE ROW LEVEL SECURITY;
CREATE INDEX friend_groups_owner_idx ON public.friend_groups (owner_id, created_at DESC);
CREATE POLICY "Owners manage groups" ON public.friend_groups FOR ALL TO authenticated
  USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));

CREATE TABLE public.friend_group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.friend_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  UNIQUE (group_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friend_group_members TO authenticated;
GRANT ALL ON public.friend_group_members TO service_role;
ALTER TABLE public.friend_group_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Group owners manage members" ON public.friend_group_members FOR ALL TO authenticated
  USING (group_id IN (select id from public.friend_groups where owner_id = (select auth.uid())))
  WITH CHECK (group_id IN (select id from public.friend_groups where owner_id = (select auth.uid())));

CREATE TABLE public.recommendation_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('movie','tv')),
  tmdb_id integer NOT NULL,
  title text NOT NULL,
  poster_path text,
  participant_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (media_type, tmdb_id, participant_key)
);
CREATE TABLE public.recommendation_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES public.recommendation_threads(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (thread_id, user_id)
);
CREATE INDEX recommendation_participants_user_idx ON public.recommendation_participants (user_id, thread_id);
CREATE TABLE public.recommendation_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES public.recommendation_threads(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recommendation_messages_thread_idx ON public.recommendation_messages (thread_id, created_at);
CREATE INDEX recommendation_messages_sender_idx ON public.recommendation_messages (sender_id, created_at DESC);

GRANT SELECT ON public.recommendation_threads TO authenticated;
GRANT SELECT, UPDATE ON public.recommendation_participants TO authenticated;
GRANT SELECT, INSERT ON public.recommendation_messages TO authenticated;
GRANT ALL ON public.recommendation_threads, public.recommendation_participants, public.recommendation_messages TO service_role;

CREATE OR REPLACE FUNCTION public.user_thread_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select thread_id from public.recommendation_participants where user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.user_thread_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_thread_ids() TO authenticated, service_role;

ALTER TABLE public.recommendation_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants read threads" ON public.recommendation_threads FOR SELECT TO authenticated
  USING (id IN (select public.user_thread_ids()));
CREATE POLICY "Participants read participants" ON public.recommendation_participants FOR SELECT TO authenticated
  USING (thread_id IN (select public.user_thread_ids()));
CREATE POLICY "Users update own read state" ON public.recommendation_participants FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Participants read messages" ON public.recommendation_messages FOR SELECT TO authenticated
  USING (thread_id IN (select public.user_thread_ids()));
CREATE POLICY "Participants post messages" ON public.recommendation_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = (select auth.uid()) AND thread_id IN (select public.user_thread_ids()));

CREATE OR REPLACE FUNCTION public.touch_recommendation_thread()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.recommendation_threads SET last_message_at = NEW.created_at WHERE id = NEW.thread_id;
  UPDATE public.recommendation_participants SET last_read_at = NEW.created_at
    WHERE thread_id = NEW.thread_id AND user_id = NEW.sender_id;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.touch_recommendation_thread() FROM public, anon, authenticated;
CREATE TRIGGER recommendation_messages_touch AFTER INSERT ON public.recommendation_messages
  FOR EACH ROW EXECUTE FUNCTION public.touch_recommendation_thread();

ALTER PUBLICATION supabase_realtime ADD TABLE public.recommendation_messages;