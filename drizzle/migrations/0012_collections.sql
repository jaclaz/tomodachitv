CREATE TABLE public.collection_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('tmdb_collection','person','curated')),
  ref_id text NOT NULL,
  name text NOT NULL,
  image_path text,
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind, ref_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collection_follows TO authenticated;
GRANT ALL ON public.collection_follows TO service_role;
ALTER TABLE public.collection_follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View followed collections" ON public.collection_follows FOR SELECT TO authenticated USING (public.can_view_profile(user_id));
CREATE POLICY "Insert own collection follows" ON public.collection_follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update own collection follows" ON public.collection_follows FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Delete own collection follows" ON public.collection_follows FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.curated_collections (
  slug text PRIMARY KEY,
  name text NOT NULL,
  description text,
  keyword_query text NOT NULL,
  accent text,
  position integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.curated_collections TO authenticated;
GRANT ALL ON public.curated_collections TO service_role;
ALTER TABLE public.curated_collections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read curated collections" ON public.curated_collections FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage curated collections" ON public.curated_collections FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.curated_collections (slug,name,description,keyword_query,accent,position) VALUES
('mcu','Marvel Cinematic Universe','Every MCU film and series, in release order.','marvel cinematic universe','#e23636',1),
('dceu','DC Extended Universe','Superman, Batman, Wonder Woman and the rest of the DC films.','dc extended universe','#0476f2',2),
('monsterverse','Monsterverse','Godzilla, Kong and the Titans.','monsterverse','#3f8f5f',3),
('wizarding-world','Wizarding World','Harry Potter and Fantastic Beasts.','wizarding world','#a67c2e',4),
('star-wars','Star Wars','Films and series from a galaxy far, far away.','star wars','#f5c518',5);