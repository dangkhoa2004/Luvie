import { useRef, useState, type ReactNode } from "react";
import { Camera, Heart } from "lucide-react";
import { useAction, useProfile, useSaveSettings, useSettingsValue } from "@/hooks/data";
import { useRepos } from "@/app/repo-context";
import { Button, Field, Input } from "@/components/ui/primitives";
import { Photo, Sparkle } from "@/components/ui/luvie";
import { ThemePicker } from "@/features/settings/ThemePicker";
import { compressImage } from "@/lib/image";
import { defineMessages, LANGUAGE_NAMES, LANGUAGES } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { errorText } from "@/i18n/common";
import { TitleBar } from "@/components/layout/TitleBar";
import { isTouchOS } from "@/hooks/use-phone";
import luvieLogo from "@/assets/Luvie_logo.png";

const messages = defineMessages({
  en: {
    welcome: "Welcome to Luvie",
    tagline: "One cute, personal place for your money, health, food, style and moments.",
    nickname: "What should Luvie call you?",
    nicknamePlaceholder: "Your nickname",
    photo: "Profile picture",
    addPhoto: "Add a photo",
    theme: "Pick your vibe",
    language: "Language",
    start: "Let's start ♡",
    privacy: "Everything stays on this computer. No account, no cloud.",
  },
  vi: {
    welcome: "Chào mừng đến với Luvie",
    tagline:
      "Một góc nhỏ dễ thương cho chi tiêu, sức khỏe, món ăn, phong cách và khoảnh khắc của bạn.",
    nickname: "Luvie nên gọi bạn là gì?",
    nicknamePlaceholder: "Biệt danh của bạn",
    photo: "Ảnh đại diện",
    addPhoto: "Thêm ảnh",
    theme: "Chọn vibe của bạn",
    language: "Ngôn ngữ",
    start: "Bắt đầu thôi ♡",
    privacy: "Mọi thứ đều ở trên máy tính này. Không tài khoản, không đám mây.",
  },
});

/** First-run setup: nickname, optional picture, theme and language. */
export function ProfileGate({ children }: { children: ReactNode }) {
  const { data: profile, isLoading } = useProfile();
  if (isLoading) return null;
  if (profile) return <>{children}</>;
  return <Onboarding />;
}

function Onboarding() {
  const t = useMessages(messages);
  const settings = useSettingsValue();
  const saveSettings = useSaveSettings();
  const { media } = useRepos();
  const save = useAction(
    (r, input: { nickname: string; avatar: string | null }) => r.profile.save(input),
    ["profile"],
  );
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    try {
      const name = await media.save(await compressImage(file, 512));
      if (avatar) void media.remove(avatar).catch(() => undefined);
      setAvatar(name);
    } catch (error) {
      setPhotoError(errorText(error));
    }
  };

  return (
    <div className="flex h-full flex-col">
      {!isTouchOS && <TitleBar />}
      <div className="flex flex-1 items-center justify-center overflow-y-auto p-6">
        <form
          className="card neon relative flex w-full max-w-lg flex-col gap-5 p-8 animate-pop"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate({ nickname, avatar });
          }}
        >
          <Sparkle className="top-6 right-8" />
          <Sparkle className="bottom-10 left-6 [animation-delay:1.2s]" />
          <div className="flex flex-col items-center gap-2 text-center">
            <img src={luvieLogo} alt="Luvie" className="h-16 w-auto" draggable={false} />
            <h1 className="text-candy text-2xl font-extrabold">{t.welcome}</h1>
            <p className="max-w-sm text-sm text-text-secondary">{t.tagline}</p>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="chip relative h-20 w-20 shrink-0 overflow-hidden rounded-full"
              aria-label={t.addPhoto}
            >
              {avatar ? (
                <Photo name={avatar} alt={t.photo} className="h-full w-full" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-text-muted">
                  <Camera size={22} aria-hidden="true" />
                </span>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void pickPhoto(e.target.files?.[0])}
            />
            <Field
              label={t.nickname}
              className="flex-1"
              error={save.error ? errorText(save.error) : (photoError ?? undefined)}
            >
              <Input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t.nicknamePlaceholder}
                maxLength={40}
                autoFocus
              />
            </Field>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-text-secondary">{t.theme}</span>
            <ThemePicker
              value={settings.theme}
              onChange={(theme) => saveSettings.mutate({ theme })}
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-text-secondary">{t.language}</span>
            <div className="flex gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={settings.language === lang}
                  onClick={() => saveSettings.mutate({ language: lang })}
                  className={
                    settings.language === lang
                      ? "chip-active rounded-full px-4 py-1.5 text-sm"
                      : "chip rounded-full px-4 py-1.5 text-sm text-text-secondary"
                  }
                >
                  {LANGUAGE_NAMES[lang]}
                </button>
              ))}
            </div>
          </div>

          <Button type="submit" variant="primary" disabled={save.isPending}>
            <Heart size={16} fill="currentColor" aria-hidden="true" />
            {t.start}
          </Button>
          <p className="text-center text-xs text-text-muted">{t.privacy}</p>
        </form>
      </div>
    </div>
  );
}
