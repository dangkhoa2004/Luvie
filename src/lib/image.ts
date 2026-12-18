/**
 * Photos are resized and re-encoded before they are saved: large camera images become a JPEG of
 * at most `maxSide` pixels on the long edge, which keeps the wardrobe and moments fast to load
 * while staying sharp on screen.
 */
const MAX_INPUT_BYTES = 40 * 1024 * 1024;

export async function compressImage(file: Blob, maxSide = 1440, quality = 0.86): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new Error("The image is too large.");
  if (!file.type.startsWith("image/")) throw new Error("This file is not an image Luvie can read.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This file is not an image Luvie can read.");
  }
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", quality);
    });
    if (!blob) throw new Error("This file is not an image Luvie can read.");
    return blob;
  } finally {
    bitmap.close();
  }
}

/** Captures the current frame of a playing camera video as a compressed JPEG. */
export async function captureFrame(video: HTMLVideoElement, mirror: boolean): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d");
  if (!context || canvas.width === 0) throw new Error("This file is not an image Luvie can read.");
  if (mirror) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(video, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.9);
  });
  if (!blob) throw new Error("This file is not an image Luvie can read.");
  return compressImage(blob);
}
