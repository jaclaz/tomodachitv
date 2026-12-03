import { useEffect, type ReactNode } from "react";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";

import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";

import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        { title: "TomodachiTV — Movie & TV Tracker" },
        {
          name: "description",
          content:
            "Track the movies and TV shows you watch, discover trending titles, and build your personal watchlist.",
        },
        { property: "og:title", content: "TomodachiTV — Movie & TV Tracker" },
        {
          property: "og:description",
          content:
            "Track the movies and TV shows you watch, discover trending titles, and build your personal watchlist.",
        },
        { property: "og:type", content: "website" },
        { property: "og:url", content: "https://tomodachitv.lovable.app" },
        {
          property: "og:image",
          content: "https://tomodachitv.lovable.app/app-icon-512.png",
        },
        { property: "og:image:width", content: "512" },
        { property: "og:image:height", content: "512" },
        { name: "twitter:card", content: "summary" },
        {
          name: "twitter:image",
          content: "https://tomodachitv.lovable.app/app-icon-512.png",
        },
        { name: "twitter:title", content: "TomodachiTV — Movie & TV Tracker" },
        {
          name: "twitter:description",
          content:
            "Track the movies and TV shows you watch, discover trending titles, and build your personal watchlist.",
        },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Anton&family=Hanken+Grotesk:wght@400;600;700&display=swap" },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "icon", href: "/favicon.png", type: "image/png", sizes: "64x64" },
        { rel: "apple-touch-icon", href: "/app-icon-180.png", sizes: "180x180" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
  }
);

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });

    return () => subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] bg-gradient-to-b from-background/90 via-background/40 to-transparent lg:hidden"
        style={{ height: "calc(env(safe-area-inset-top) + 2rem)" }}
        aria-hidden="true"
      />
      <Outlet />
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
