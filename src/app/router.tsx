import { lazy } from "react";
import { createBrowserRouter, createMemoryRouter, type RouteObject } from "react-router";
import { Compass } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/primitives";
import { HomePage } from "@/features/home/HomePage";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";

const notFound = defineMessages({
  en: { title: "Page not found", description: "This page does not exist." },
  vi: { title: "Không tìm thấy trang", description: "Trang này không tồn tại." },
});

function NotFound() {
  const t = useMessages(notFound);
  return <EmptyState icon={<Compass size={20} />} title={t.title} description={t.description} />;
}

// Modules load on demand to keep startup fast; Home is part of the first bundle.
const MoneyPage = lazy(() =>
  import("@/features/money/MoneyPage").then((m) => ({ default: m.MoneyPage })),
);
const WellnessPage = lazy(() =>
  import("@/features/wellness/WellnessPage").then((m) => ({ default: m.WellnessPage })),
);
const KitchenPage = lazy(() =>
  import("@/features/kitchen/KitchenPage").then((m) => ({ default: m.KitchenPage })),
);
const ClosetPage = lazy(() =>
  import("@/features/closet/ClosetPage").then((m) => ({ default: m.ClosetPage })),
);
const MomentsPage = lazy(() =>
  import("@/features/moments/MomentsPage").then((m) => ({ default: m.MomentsPage })),
);
const SettingsPage = lazy(() =>
  import("@/features/settings/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);

/** Route table. Module tabs are deep-linkable: /money?tab=goals, /closet?tab=calendar. */
export const appRoutes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/money", element: <MoneyPage /> },
      { path: "/wellness", element: <WellnessPage /> },
      { path: "/kitchen", element: <KitchenPage /> },
      { path: "/closet", element: <ClosetPage /> },
      { path: "/moments", element: <MomentsPage /> },
      { path: "/settings", element: <SettingsPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(appRoutes);
}

/** Router for tests: starts at a given path with in-memory history. */
export function createTestRouter(initialEntries: string[] = ["/"]) {
  return createMemoryRouter(appRoutes, { initialEntries });
}
