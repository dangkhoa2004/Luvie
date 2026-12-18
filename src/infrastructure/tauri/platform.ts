/**
 * Thin adapter over Tauri plugins and commands. Every function degrades to a safe no-op or a
 * clear "unavailable" answer when the app runs outside the Tauri shell (tests, browser preview),
 * so the UI never throws because of the host.
 */
import { invoke } from "@tauri-apps/api/core";
import type { DataFile } from "../storage/data-store";

export function isTauriHost(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** The data file through the Rust backend, which owns the path and writes atomically. */
export class TauriDataFile implements DataFile {
  read(which: "main" | "backup"): Promise<string | null> {
    return invoke<string | null>("data_read", { which });
  }

  async write(contents: string): Promise<void> {
    await invoke("data_write", { contents });
  }

  quarantine(): Promise<string> {
    return invoke<string>("data_quarantine");
  }
}

export async function setCloseToTray(enabled: boolean): Promise<void> {
  if (!isTauriHost()) return;
  await invoke("set_close_to_tray", { enabled });
}

export async function setWindowTitle(title: string): Promise<void> {
  if (!isTauriHost()) return;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().setTitle(title);
}

/** Copies the current data file into the backups folder and returns the copy's path. */
export async function backupData(): Promise<string | null> {
  if (!isTauriHost()) return null;
  return invoke<string>("data_backup");
}

export async function getDataFileLocation(): Promise<string | null> {
  if (!isTauriHost()) return null;
  return invoke<string>("data_location");
}

/** Shows a desktop notification. Returns false when it could not be shown. */
export async function sendNotification(title: string, body: string): Promise<boolean> {
  if (!isTauriHost()) return false;
  const notification = await import("@tauri-apps/plugin-notification");
  let granted = await notification.isPermissionGranted();
  if (!granted) granted = (await notification.requestPermission()) === "granted";
  if (!granted) return false;
  try {
    // Sent from Rust so Windows shows Luvie's name and icon in every build (see notify.rs).
    await invoke("show_notification", { title, body });
  } catch {
    notification.sendNotification({ title, body });
  }
  return true;
}
