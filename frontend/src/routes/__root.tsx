import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { CampusProvider } from "@/features/campus/store";
import { AppShell } from "@/features/campus/shell";
import { AuthProvider } from "@/features/auth/auth";
import { AuthGate } from "@/features/auth/login";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";
import workspaceCss from "../workspace.css?url";
import focusCss from "../focus.css?url";
import { isLiveMode } from "@/lib/api/config";
import { FocusShell } from "@/features/focus/pages";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  if (!isLiveMode) console.error(error);
  const router = useRouter();
  useEffect(() => {
    if (!isLiveMode) reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CampusFlow AI Office" },
      {
        name: "description",
        content: "Không gian học tập cá nhân và đội ngũ trợ lý AI cho sinh viên.",
      },
      { name: "author", content: "CampusFlow" },
      { property: "og:title", content: "CampusFlow AI Office" },
      {
        property: "og:description",
        content: "Không gian học tập cá nhân và đội ngũ trợ lý AI cho sinh viên.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "stylesheet", href: workspaceCss },
      ...(isLiveMode ? [{ rel: "stylesheet", href: focusCss }] : []),
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const isWelcome = useRouterState({
    select: ({ location }) => ["/welcome", "/welcome/"].includes(location.pathname),
  });

  if (isWelcome) return <Outlet />;
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {isLiveMode ? (
          <AuthGate>
            <FocusShell>
              <Outlet />
            </FocusShell>
          </AuthGate>
        ) : (
          <CampusProvider>
            <AuthGate>
              <AppShell>
                <Outlet />
              </AppShell>
            </AuthGate>
          </CampusProvider>
        )}
        <Toaster richColors position="bottom-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
