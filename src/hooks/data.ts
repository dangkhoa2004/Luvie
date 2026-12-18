import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useRepos } from "@/app/repo-context";
import { DEFAULT_SETTINGS, type AppSettings } from "@/domain/types";
import type { Repositories } from "@/infrastructure/container";

/*
 * Query domains. Every mutation names the domains it changes and invalidates exactly those.
 * Business data lives in the data file and is only read through these queries.
 */
export type Domain =
  "settings" | "profile" | "money" | "wellness" | "kitchen" | "closet" | "moments";

export function invalidateDomains(qc: QueryClient, domains: readonly Domain[]): Promise<void> {
  return Promise.all(domains.map((d) => qc.invalidateQueries({ queryKey: [d] }))).then(
    () => undefined,
  );
}

export function useSettings() {
  const { settings } = useRepos();
  return useQuery({
    queryKey: ["settings"],
    queryFn: () => settings.load(),
    placeholderData: DEFAULT_SETTINGS,
  });
}

/** Settings with defaults filled in, for components that only need values. */
export function useSettingsValue(): AppSettings {
  return useSettings().data ?? DEFAULT_SETTINGS;
}

export function useSaveSettings() {
  return useAction((r, patch: Partial<AppSettings>) => r.settings.save(patch), ["settings"]);
}

export function useProfile() {
  const { profile } = useRepos();
  return useQuery({ queryKey: ["profile"], queryFn: () => profile.get() });
}

export function useMoney() {
  const { money } = useRepos();
  return useQuery({ queryKey: ["money"], queryFn: () => money.snapshot() });
}

export function useWellness() {
  const { wellness } = useRepos();
  return useQuery({ queryKey: ["wellness"], queryFn: () => wellness.snapshot() });
}

export function useKitchen() {
  const { kitchen } = useRepos();
  return useQuery({ queryKey: ["kitchen"], queryFn: () => kitchen.snapshot() });
}

export function useCloset() {
  const { closet } = useRepos();
  return useQuery({ queryKey: ["closet"], queryFn: () => closet.snapshot() });
}

export function useMoments() {
  const { moments } = useRepos();
  return useQuery({ queryKey: ["moments"], queryFn: () => moments.list() });
}

/** A data URL for a stored photo. Cached for the session; photos never change in place. */
export function useMediaUrl(name: string | null) {
  const { media } = useRepos();
  return useQuery({
    queryKey: ["media", name],
    queryFn: () => (name ? media.url(name) : Promise.resolve(null)),
    enabled: name !== null,
    staleTime: Infinity,
    gcTime: 5 * 60_000,
  });
}

/**
 * A mutation over the repositories that refreshes the listed domains when it succeeds.
 * Errors stay on the mutation (`error`) so the form that started it can show them.
 */
export function useAction<TInput, TResult>(
  run: (repos: Repositories, input: TInput) => Promise<TResult>,
  domains: readonly Domain[],
) {
  const repos = useRepos();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) => run(repos, input),
    onSuccess: () => invalidateDomains(qc, domains),
  });
}
