CREATE OR REPLACE FUNCTION public.get_trending_scores(_country text, _media_type text, _limit integer DEFAULT 40)
 RETURNS TABLE(tmdb_id integer, score double precision, users bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH per_user AS (
    SELECT e.tmdb_id, e.user_id, e.kind,
      MAX(e.weight * (1.0 / (1.0 + power(EXTRACT(EPOCH FROM (now() - e.created_at)) / 3600.0 / 24.0, 1.5)))) AS s
    FROM public.trend_events e
    WHERE auth.uid() IS NOT NULL
      AND e.media_type = _media_type
      AND e.created_at >= now() - interval '7 days'
      AND (_country IS NULL OR e.country_code = upper(_country))
    GROUP BY e.tmdb_id, e.user_id, e.kind
  )
  SELECT p.tmdb_id, SUM(p.s)::double precision AS score, COUNT(DISTINCT p.user_id) AS users
  FROM per_user p
  GROUP BY p.tmdb_id
  ORDER BY score DESC
  LIMIT LEAST(GREATEST(_limit, 1), 100)
$function$;