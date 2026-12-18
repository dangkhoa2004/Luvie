import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Repositories } from "@/infrastructure/container";
import { TooltipProvider } from "@/components/ui/primitives";
import { useProfile, useSettings } from "@/hooks/data";
import { applyTheme } from "@/lib/theme";
import { setCloseToTray, setWindowTitle } from "@/infrastructure/tauri/platform";
import { I18nProvider } from "@/i18n/react";
import { resolveLanguage } from "@/i18n/core";
import { BudgetWatcher, ReminderScheduler } from "@/features/reminders/ReminderScheduler";
import { RepoContext } from "./repo-context";

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 15_000, refetchOnWindowFocus: false, retry: 1 },
      mutations: { retry: 0 },
    },
  });
}

/** Keeps the theme, tray behaviour and window title in step with saved settings. */
function SettingsSync() {
  const { data: settings } = useSettings();
  const { data: profile } = useProfile();
  useEffect(() => {
    if (!settings) return;
    applyTheme(settings.theme, settings.decorations);
    void setCloseToTray(settings.closeToTray).catch(() => undefined);
  }, [settings]);
  useEffect(() => {
    const title = profile ? `Luvie ♡ ${profile.nickname}` : "Luvie";
    void setWindowTitle(title).catch(() => undefined);
  }, [profile]);
  return null;
}

export function AppProviders({
  repos,
  queryClient,
  children,
}: {
  repos: Repositories;
  queryClient?: QueryClient;
  children: ReactNode;
}) {
  const [client] = useState(() => queryClient ?? createAppQueryClient());
  return (
    <RepoContext.Provider value={repos}>
      <QueryClientProvider client={client}>
        <LanguageScope>
          <TooltipProvider>
            <SettingsSync />
            <ReminderScheduler />
            <BudgetWatcher />
            {children}
          </TooltipProvider>
        </LanguageScope>
      </QueryClientProvider>
    </RepoContext.Provider>
  );
}

/** Applies the language setting to everything below it. */
function LanguageScope({ children }: { children: ReactNode }) {
  const { data: settings } = useSettings();
  return <I18nProvider language={resolveLanguage(settings?.language)}>{children}</I18nProvider>;
}
