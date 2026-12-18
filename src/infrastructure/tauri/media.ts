import { invoke } from "@tauri-apps/api/core";
import { isTauriHost } from "./platform";

/** Where photos are kept. The app stores them as files through Rust; tests keep them in memory. */
export interface MediaStore {
  /** Saves a compressed image and returns its file name. */
  save(image: Blob): Promise<string>;
  /** A data URL for an <img>, or null when the file no longer exists. */
  url(name: string): Promise<string | null>;
  remove(name: string): Promise<void>;
  /** Deletes photos that nothing refers to. */
  prune(keep: readonly string[]): Promise<void>;
}

const EXT: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MIME: Readonly<Record<string, string>> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

class TauriMediaStore implements MediaStore {
  async save(image: Blob): Promise<string> {
    const ext = EXT[image.type];
    if (!ext) throw new Error("Unsupported image format.");
    const data = toBase64(new Uint8Array(await image.arrayBuffer()));
    return invoke<string>("media_write", { data, ext });
  }

  async url(name: string): Promise<string | null> {
    const data = await invoke<string | null>("media_read", { name });
    if (data === null) return null;
    const mime = MIME[name.split(".").pop() ?? ""] ?? "image/jpeg";
    return `data:${mime};base64,${data}`;
  }

  async remove(name: string): Promise<void> {
    await invoke("media_delete", { name });
  }

  async prune(keep: readonly string[]): Promise<void> {
    await invoke("media_prune", { keep });
  }
}

/** In-memory photos for tests and the browser preview. */
export class MemoryMediaStore implements MediaStore {
  readonly files = new Map<string, string>();
  private n = 0;

  async save(image: Blob): Promise<string> {
    const ext = EXT[image.type];
    if (!ext) throw new Error("Unsupported image format.");
    const name = `${String(Date.now())}-${String(this.n++)}.${ext}`;
    this.files.set(
      name,
      `data:${image.type};base64,${toBase64(new Uint8Array(await image.arrayBuffer()))}`,
    );
    return name;
  }

  url(name: string): Promise<string | null> {
    return Promise.resolve(this.files.get(name) ?? null);
  }

  remove(name: string): Promise<void> {
    this.files.delete(name);
    return Promise.resolve();
  }

  prune(keep: readonly string[]): Promise<void> {
    for (const name of [...this.files.keys()]) if (!keep.includes(name)) this.files.delete(name);
    return Promise.resolve();
  }
}

export function createMediaStore(): MediaStore {
  return isTauriHost() ? new TauriMediaStore() : new MemoryMediaStore();
}
