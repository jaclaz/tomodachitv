CREATE OR REPLACE FUNCTION public.get_follow_counts(_user_id uuid)
 RETURNS TABLE(followers_count bigint, following_count bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    (SELECT count(*) FROM public.follows WHERE following_id = _user_id),
    (SELECT count(*) FROM public.follows WHERE follower_id = _user_id)
  WHERE auth.uid() IS NOT NULL AND public.can_view_profile(_user_id)
$$;
CREATE OR REPLACE FUNCTION public.get_cowatch_scores(_media_type text)
 RETURNS TABLE(tmdb_id integer, peers bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  WITH mine AS (
    SELECT media_type, tmdb_id FROM public.user_ratings WHERE user_id = auth.uid() AND rating >= 3.5
  ), peers AS (
    SELECT r.user_id FROM public.user_ratings r JOIN mine m USING (media_type, tmdb_id)
    WHERE r.user_id <> auth.uid() AND r.rating >= 3.5 AND public.can_view_profile(r.user_id)
    GROUP BY r.user_id HAVING COUNT(*) >= 3
  )
  SELECT w.tmdb_id, COUNT(DISTINCT w.user_id) AS peers
  FROM public.watchlist w JOIN peers p ON p.user_id = w.user_id
  WHERE auth.uid() IS NOT NULL AND w.media_type = _media_type
    AND COALESCE(w.status,'') <> 'dropped'
  GROUP BY w.tmdb_id ORDER BY peers DESC LIMIT 60
$$;