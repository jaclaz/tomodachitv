ALTER TABLE public.profiles ADD COLUMN visibility text NOT NULL DEFAULT 'everyone' CHECK (visibility IN ('everyone','friends'));

CREATE OR REPLACE FUNCTION public.can_view_profile(_owner uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select _owner = auth.uid() or exists (
    select 1 from public.profiles p
    where p.id = _owner and p.username is not null
      and (p.visibility = 'everyone'
        or exists (select 1 from public.follows f where f.follower_id = _owner and f.following_id = auth.uid()))
  )
$$;
REVOKE EXECUTE ON FUNCTION public.can_view_profile(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_view_profile(uuid) TO authenticated, service_role;

DROP POLICY "Named profile favorites readable by members" ON public.favorites;
CREATE POLICY "Visible profile favorites readable" ON public.favorites FOR SELECT TO authenticated USING (public.can_view_profile(user_id));
DROP POLICY "Named profile ratings readable by members" ON public.user_ratings;
CREATE POLICY "Visible profile ratings readable" ON public.user_ratings FOR SELECT TO authenticated USING (public.can_view_profile(user_id));
DROP POLICY "Named profile episodes readable by members" ON public.watched_episodes;
CREATE POLICY "Visible profile episodes readable" ON public.watched_episodes FOR SELECT TO authenticated USING (public.can_view_profile(user_id));
DROP POLICY "Named profile movies readable by members" ON public.watched_movies;
CREATE POLICY "Visible profile movies readable" ON public.watched_movies FOR SELECT TO authenticated USING (public.can_view_profile(user_id));
DROP POLICY "Named profile watchlist readable by members" ON public.watchlist;
CREATE POLICY "Visible profile watchlist readable" ON public.watchlist FOR SELECT TO authenticated USING (public.can_view_profile(user_id));