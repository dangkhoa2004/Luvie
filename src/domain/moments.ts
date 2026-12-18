/**
 * Moments: photos of everyday life. In this version they are saved privately on this computer
 * ("Save only"). Sharing with close friends needs an account service that Luvie does not have
 * yet; see infrastructure/social. The audience field is there so shared moments can be added
 * without changing saved data.
 */
export type MomentAudience = "private" | "closeFriends" | "selectedFriends";

export interface Moment {
  id: string;
  /** Media file name of the photo. */
  photo: string;
  caption: string;
  mood: string | null;
  day: string;
  /** Outfit worn in the photo, when shared from Closet. */
  outfitId: string | null;
  audience: MomentAudience;
  createdAt: string;
}

export const MOODS = ["🥰", "😊", "😴", "🤩", "🥺", "😎", "🌸", "💪"] as const;
