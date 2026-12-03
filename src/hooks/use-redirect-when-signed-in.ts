import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

const KEY = "tomodachi:after-login";

/** Remember a same-origin path to open after an OAuth round-trip. */
export function rememberAfterLogin(path: string) {
  if (path.startsWith("/") && !path.startsWith("//")) sessionStorage.setItem(KEY, path);
}

/** On public pages (landing, sign-in): once a session exists, go into the app. */
export function useRedirectWhenSignedIn(fallback = "/") {
  const navigate = useNavigate();
  useEffect(() => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      const saved = sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
      void navigate({ to: saved || fallback, replace: true });
    };
    supabase.auth.getSession().then(({ data }) => { if (data.session) go(); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => { if (session) go(); });
    return () => subscription.unsubscribe();
  }, [navigate, fallback]);
}
