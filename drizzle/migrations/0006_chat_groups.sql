CREATE TABLE public.chat_groups (
  participant_key text PRIMARY KEY,
  name text CHECK (name IS NULL OR char_length(name) BETWEEN 1 AND 60),
  avatar_url text,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.chat_groups TO authenticated;
GRANT ALL ON public.chat_groups TO service_role;
ALTER TABLE public.chat_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read chat group" ON public.chat_groups FOR SELECT TO authenticated
  USING ((select auth.uid())::text = ANY (string_to_array(participant_key, ',')));
CREATE POLICY "Members create chat group" ON public.chat_groups FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid())::text = ANY (string_to_array(participant_key, ',')) AND updated_by = (select auth.uid()));
CREATE POLICY "Members update chat group" ON public.chat_groups FOR UPDATE TO authenticated
  USING ((select auth.uid())::text = ANY (string_to_array(participant_key, ',')))
  WITH CHECK ((select auth.uid())::text = ANY (string_to_array(participant_key, ',')) AND updated_by = (select auth.uid()));