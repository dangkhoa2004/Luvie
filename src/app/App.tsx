import { useEffect, useState } from "react";
import { RouterProvider } from "react-router";
import { AppProviders } from "./providers";
import { createAppRouter } from "./router";
import { bootStorage, type Repositories } from "@/infrastructure/container";
import { applyTheme } from "@/lib/theme";
import { DEFAULT_SETTINGS } from "@/domain/types";
import { Button } from "@/components/ui/primitives";
import { TitleBar } from "@/components/layout/TitleBar";
import { ProfileGate } from "@/features/profile/ProfileGate";
import { defineMessages, messagesFor } from "@/i18n/core";
import { common, translateError } from "@/i18n/common";
import { useMessages } from "@/i18n/react";

// The boot screens render before settings are loaded, so they follow the system language.
const messages = defineMessages({
  en: {
    opening: "Opening your little world…",
    cannotOpen: "Luvie could not open its data file.",
    cannotStart: "Luvie could not start",
    unchanged: "Your data was not changed. If this keeps happening, restart the app.",
    restoredTitle: "Your data was restored from a backup",
    restoredBody: (file: string) =>
      `The data file could not be read, so Luvie opened the copy from your previous save. Changes from that last save may be missing. The unreadable file was kept as ${file}.`,
  },
  vi: {
    opening: "Đang mở thế giới nhỏ của bạn…",
    cannotOpen: "Luvie không mở được file dữ liệu.",
    cannotStart: "Luvie chưa khởi động được",
    unchanged: "Dữ liệu của bạn không bị thay đổi. Nếu lỗi lặp lại, hãy khởi động lại ứng dụng.",
    restoredTitle: "Dữ liệu đã được khôi phục từ bản sao lưu",
    restoredBody: (file: string) =>
      `Không đọc được file dữ liệu nên Luvie đã mở bản lưu trước đó. Thay đổi trong lần lưu cuối có thể bị mất. File lỗi được giữ lại tại ${file}.`,
  },
});

type BootState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; repos: Repositories; recoveredFrom: string | null };

// Paint the default theme before data loads, so the first frame is never white.
applyTheme(DEFAULT_SETTINGS.theme, true);

export function App() {
  const [boot, setBoot] = useState<BootState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [router] = useState(() => createAppRouter());
  const t = messagesFor(messages);

  useEffect(() => {
    let cancelled = false;
    setBoot({ status: "loading" });
    bootStorage()
      .then((result) => {
        if (!cancelled)
          setBoot({ status: "ready", repos: result.repos, recoveredFrom: result.recoveredFrom });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setBoot({
            status: "error",
            message:
              error instanceof Error
                ? translateError(error.message)
                : messagesFor(messages).cannotOpen,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (boot.status === "loading") {
    return (
      <div className="flex h-full flex-col">
        <TitleBar />
        <div className="flex flex-1 items-center justify-center" role="status" aria-live="polite">
          <p className="text-sm text-text-secondary">{t.opening}</p>
        </div>
      </div>
    );
  }

  if (boot.status === "error") {
    return (
      <div className="flex h-full flex-col">
        <TitleBar />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
          <h1 className="text-lg font-semibold text-text-primary">{t.cannotStart}</h1>
          <p role="alert" className="max-w-lg text-sm text-text-secondary">
            {boot.message}
          </p>
          <p className="max-w-lg text-xs text-text-muted">{t.unchanged}</p>
          <Button variant="primary" onClick={() => setAttempt((n) => n + 1)}>
            {messagesFor(common).actions.tryAgain}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <AppProviders repos={boot.repos}>
      <ProfileGate>
        <RouterProvider router={router} />
      </ProfileGate>
      {boot.recoveredFrom ? <RecoveredNotice movedTo={boot.recoveredFrom} /> : null}
    </AppProviders>
  );
}

/** Shown once after the data file was unreadable and the previous save was restored. */
function RecoveredNotice({ movedTo }: { movedTo: string }) {
  const [open, setOpen] = useState(true);
  const t = useMessages(messages);
  const ok = useMessages(common).actions.ok;
  if (!open) return null;
  return (
    <div
      role="alert"
      className="card-strong fixed right-6 bottom-6 z-50 flex max-w-md flex-col gap-3 rounded-(--radius-card) p-4"
    >
      <p className="text-sm font-semibold text-text-primary">{t.restoredTitle}</p>
      <p className="text-xs text-text-secondary">{t.restoredBody(movedTo)}</p>
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(false)}>
          {ok}
        </Button>
      </div>
    </div>
  );
}
