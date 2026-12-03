CREATE OR REPLACE FUNCTION public.is_follower(_follower uuid, _following uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (auth.uid() = _follower OR auth.uid() = _following) AND EXISTS (
    SELECT 1 FROM public.follows WHERE follower_id = _follower AND following_id = _following)
$$;
CREATE OR REPLACE FUNCTION public.get_follower_ids(_user_id uuid)
 RETURNS TABLE(user_id uuid) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT follower_id FROM public.follows
  WHERE following_id = _user_id AND auth.uid() IS NOT NULL AND public.can_view_profile(_user_id)
$$;
CREATE OR REPLACE FUNCTION public.get_following_ids(_user_id uuid)
 RETURNS TABLE(user_id uuid) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT following_id FROM public.follows
  WHERE follower_id = _user_id AND auth.uid() IS NOT NULL AND public.can_view_profile(_user_id)
$$;