import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, Camera, Database, Heart, Palette, ShieldCheck, User } from "lucide-react";
import { CURRENCIES, type AppSettings } from "@/domain/types";
import { useAction, useProfile, useSaveSettings, useSettingsValue } from "@/hooks/data";
import { useRepos } from "@/app/repo-context";
import { Button, Field, Input, Select, Switch } from "@/components/ui/primitives";
import { Page, Photo, SectionTitle } from "@/components/ui/luvie";
import { ModuleHeader } from "@/features/shared";
import { ThemePicker } from "./ThemePicker";
import {
  backupData,
  getDataFileLocation,
  isTauriHost,
  sendNotification,
} from "@/infrastructure/tauri/platform";
import { compressImage } from "@/lib/image";
import { defineMessages, LANGUAGE_NAMES, LANGUAGES, type LanguagePreference } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { errorText } from "@/i18n/common";

const m = defineMessages({
  en: {
    title: "Settings",
    subtitle: "Make Luvie yours.",
    profile: "Profile",
    nickname: "Nickname",
    changePhoto: "Change picture",
    saveProfile: "Save profile",
    saved: "Saved ♡",
    look: "Look & feel",
    decorations: "Sparkles and glow",
    decorationsHint: "Turn off for a calmer screen. Nothing important depends on them.",
    language: "Language",
    system: "Same as Windows",
    money: "Money",
    currency: "Currency",
    notifications: "Notifications",
    notifyWellness: "Wellness reminders",
    notifyBudget: "Budget notes (once a month, at 90%)",
    test: "Send a test notification",
    testTitle: "Hello from Luvie ♡",
    testBody: "Notifications are working.",
    testFailed:
      "The notification could not be shown. Check Windows notification settings for Luvie.",
    app: "App",
    closeToTray: "Keep Luvie in the tray when the window closes",
    closeToTrayHint: "Reminders only arrive while Luvie is running.",
    data: "Your data",
    location: "Data file",
    backup: "Make a backup copy",
    backedUp: (path: string) => `Backup saved: ${path}`,
    privacy: "Privacy",
    privacyBody:
      "Everything you add (spending, routines, recipes, wardrobe photos and moments) is stored only on this computer. Luvie has no account, no cloud and no analytics. The camera is used only when you take a photo.",
    about: "Luvie 0.1 · One cute, personal place for your money, health, food, style and moments.",
  },
  vi: {
    title: "Cài đặt",
    subtitle: "Biến Luvie thành của riêng bạn.",
    profile: "Hồ sơ",
    nickname: "Biệt danh",
    changePhoto: "Đổi ảnh",
    saveProfile: "Lưu hồ sơ",
    saved: "Đã lưu ♡",
    look: "Giao diện",
    decorations: "Lấp lánh và ánh neon",
    decorationsHint:
      "Tắt đi để màn hình dịu hơn. Không có thông tin quan trọng nào phụ thuộc vào chúng.",
    language: "Ngôn ngữ",
    system: "Theo Windows",
    money: "Chi tiêu",
    currency: "Đơn vị tiền",
    notifications: "Thông báo",
    notifyWellness: "Lời nhắc sức khỏe",
    notifyBudget: "Nhắc ngân sách (một lần mỗi tháng, khi đạt 90%)",
    test: "Gửi thông báo thử",
    testTitle: "Xin chào từ Luvie ♡",
    testBody: "Thông báo đang hoạt động.",
    testFailed: "Không hiện được thông báo. Hãy kiểm tra cài đặt thông báo của Windows cho Luvie.",
    app: "Ứng dụng",
    closeToTray: "Giữ Luvie ở khay hệ thống khi đóng cửa sổ",
    closeToTrayHint: "Lời nhắc chỉ đến khi Luvie đang chạy.",
    data: "Dữ liệu của bạn",
    location: "File dữ liệu",
    backup: "Tạo bản sao lưu",
    backedUp: (path: string) => `Đã lưu bản sao: ${path}`,
    privacy: "Quyền riêng tư",
    privacyBody:
      "Mọi thứ bạn thêm (chi tiêu, thói quen, công thức, ảnh tủ đồ và khoảnh khắc) chỉ được lưu trên máy tính này. Luvie không có tài khoản, không đám mây, không thu thập phân tích. Camera chỉ được dùng khi bạn chụp ảnh.",
    about:
      "Luvie 0.1 · Một góc nhỏ dễ thương cho chi tiêu, sức khỏe, món ăn, phong cách và khoảnh khắc của bạn.",
  },
});

function Section({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="card flex flex-col gap-4 p-5">
      <SectionTitle>
        <span className="flex items-center gap-2">
          <span className="text-primary" aria-hidden="true">
            {icon}
          </span>
          {title}
        </span>
      </SectionTitle>
      {children}
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint ? <p className="text-xs text-text-muted">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function SettingsPage() {
  const t = useMessages(m);
  const settings = useSettingsValue();
  const save = useSaveSettings();
  const set = (patch: Partial<AppSettings>) => save.mutate(patch);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [location, setLocation] = useState<string | null>(null);
  const [backupNote, setBackupNote] = useState<string | null>(null);

  useEffect(() => {
    void getDataFileLocation()
      .then(setLocation)
      .catch(() => undefined);
  }, []);

  return (
    <Page>
      <ModuleHeader emoji="🎀" title={t.title} subtitle={t.subtitle} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ProfileSection />

        <Section icon={<Palette size={16} />} title={t.look}>
          <ThemePicker value={settings.theme} onChange={(theme) => set({ theme })} />
          <Row label={t.decorations} hint={t.decorationsHint}>
            <Switch
              checked={settings.decorations}
              onCheckedChange={(v) => set({ decorations: v })}
              label={t.decorations}
            />
          </Row>
          <Field label={t.language}>
            <Select
              value={settings.language}
              onChange={(e) => set({ language: e.target.value as LanguagePreference })}
            >
              <option value="system">{t.system}</option>
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {LANGUAGE_NAMES[lang]}
                </option>
              ))}
            </Select>
          </Field>
        </Section>

        <Section icon={<Bell size={16} />} title={t.notifications}>
          <Row label={t.notifyWellness}>
            <Switch
              checked={settings.notifyWellness}
              onCheckedChange={(v) => set({ notifyWellness: v })}
              label={t.notifyWellness}
            />
          </Row>
          <Row label={t.notifyBudget}>
            <Switch
              checked={settings.notifyBudget}
              onCheckedChange={(v) => set({ notifyBudget: v })}
              label={t.notifyBudget}
            />
          </Row>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              disabled={!isTauriHost()}
              onClick={() =>
                void sendNotification(t.testTitle, t.testBody).then((ok) =>
                  setTestResult(ok ? null : t.testFailed),
                )
              }
            >
              {t.test}
            </Button>
            {testResult ? (
              <p role="alert" className="text-xs text-warning">
                {testResult}
              </p>
            ) : null}
          </div>
        </Section>

        <Section icon={<Heart size={16} />} title={`${t.money} & ${t.app}`}>
          <Field label={t.currency}>
            <Select
              value={settings.currency}
              onChange={(e) => set({ currency: e.target.value as AppSettings["currency"] })}
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </Select>
          </Field>
          <Row label={t.closeToTray} hint={t.closeToTrayHint}>
            <Switch
              checked={settings.closeToTray}
              onCheckedChange={(v) => set({ closeToTray: v })}
              label={t.closeToTray}
            />
          </Row>
        </Section>

        <Section icon={<Database size={16} />} title={t.data}>
          {location ? (
            <div>
              <p className="text-xs text-text-muted">{t.location}</p>
              <p className="text-sm break-all select-text">{location}</p>
            </div>
          ) : null}
          <div>
            <Button
              size="sm"
              disabled={!isTauriHost()}
              onClick={() =>
                void backupData()
                  .then((path) => setBackupNote(path ? t.backedUp(path) : null))
                  .catch((e: unknown) => setBackupNote(errorText(e)))
              }
            >
              {t.backup}
            </Button>
          </div>
          {backupNote ? (
            <p role="status" className="text-xs break-all text-text-secondary">
              {backupNote}
            </p>
          ) : null}
        </Section>

        <Section icon={<ShieldCheck size={16} />} title={t.privacy}>
          <p className="text-sm text-text-secondary">{t.privacyBody}</p>
          <p className="text-xs text-text-muted">{t.about}</p>
        </Section>
      </div>
    </Page>
  );
}

function ProfileSection() {
  const t = useMessages(m);
  const { data: profile } = useProfile();
  const { media } = useRepos();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [nickname, setNickname] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<string | null | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const save = useAction(
    async (r, x: { nickname: string; avatar: string | null }) => {
      const old = await r.profile.save(x);
      if (old) void r.media.remove(old).catch(() => undefined);
    },
    ["profile"],
  );
  if (!profile) return null;
  const currentAvatar = avatar === undefined ? profile.avatar : avatar;

  const pick = async (file: File | undefined) => {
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
    <Section icon={<User size={16} />} title={t.profile}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(
            { nickname: nickname ?? profile.nickname, avatar: currentAvatar },
            {
              onSuccess: () => {
                setNickname(null);
                setAvatar(undefined);
                setSaved(true);
                setTimeout(() => setSaved(false), 2000);
              },
            },
          );
        }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="chip relative h-20 w-20 shrink-0 overflow-hidden rounded-full"
            aria-label={t.changePhoto}
          >
            <Photo
              name={currentAvatar}
              alt={profile.nickname}
              className="h-full w-full"
              fallback={<Camera size={20} aria-hidden="true" />}
            />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          <Field
            label={t.nickname}
            className="flex-1"
            error={save.error ? errorText(save.error) : (photoError ?? undefined)}
          >
            <Input
              value={nickname ?? profile.nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={40}
            />
          </Field>
        </div>
        <div className="flex items-center justify-end gap-3">
          {saved ? (
            <span role="status" className="text-sm text-success">
              {t.saved}
            </span>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            disabled={nickname === null && avatar === undefined}
          >
            {t.saveProfile}
          </Button>
        </div>
      </form>
    </Section>
  );
}
