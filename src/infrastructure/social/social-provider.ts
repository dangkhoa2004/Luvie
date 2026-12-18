/**
 * Friends, shared moments and chat need an account service: secure sign-in, encrypted transport,
 * authorization checks on every request and private-by-default sharing. Luvie does not have that
 * service yet, so the only provider is one that honestly reports "unavailable". The UI reads the
 * status from here and never pretends that friends or messages exist.
 *
 * A future provider implements this interface (sign-in, friend list, close friends, moment
 * sharing, conversations) without changing the Moments or Closet modules.
 */
export type SocialStatus =
  | { state: "unavailable"; reason: "noAccountService" }
  | { state: "signedOut" }
  | { state: "signedIn"; userId: string };

export interface SocialProvider {
  status(): SocialStatus;
}

export const noSocialProvider: SocialProvider = {
  status: () => ({ state: "unavailable", reason: "noAccountService" }),
};

/**
 * Virtual try-on needs an image-generation model. None is connected, so the feature reports
 * itself as unavailable instead of showing a fake preview.
 */
export interface TryOnProvider {
  available(): boolean;
}

export const noTryOnProvider: TryOnProvider = { available: () => false };
