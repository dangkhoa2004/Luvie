import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Camera, ImagePlus, Lock, MessageCircleHeart, Trash2, Users } from "lucide-react";
import { MOODS, type Moment } from "@/domain/moments";
import { useAction, useCloset, useMoments } from "@/hooks/data";
import { useRepos } from "@/app/repo-context";
import {
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  Textarea,
} from "@/components/ui/primitives";
import { ChipGroup, Page, Photo, SectionTitle, Sparkle, Unavailable } from "@/components/ui/luvie";
import { ModuleHeader, useToday } from "@/features/shared";
import { captureFrame, compressImage } from "@/lib/image";
import { formatRelative, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { common, errorText } from "@/i18n/common";

const m = defineMessages({
  en: {
    title: "Moments",
    subtitle: "Little pieces of your day, kept close.",
    capture: "Capture your moment ♡",
    camera: "Camera",
    upload: "Choose photo",
    cameraWhy:
      "Luvie uses the camera only while this window is open, to take the photo you choose to save. Nothing is recorded or sent anywhere.",
    allowCamera: "Turn on camera",
    takePhoto: "Take photo",
    denied:
      "Camera permission was not given. You can allow it in Windows Settings → Privacy → Camera, or choose a photo instead.",
    noCamera: "No camera was found. You can choose a photo instead.",
    cameraFailed: "The camera could not start. You can choose a photo instead.",
    newMoment: "New moment",
    caption: "Caption",
    captionPlaceholder: "Matcha date with Linh 🍵",
    mood: "Mood",
    outfit: (name: string) => `Wearing: ${name}`,
    shareWith: "Share with",
    closeFriends: "Close friends",
    selectedFriends: "Selected friends",
    saveOnly: "Save only",
    needsAccount: "needs sharing, coming later",
    save: "Save moment",
    empty: "No moments yet",
    emptyBody: "Capture something small and lovely from today.",
    deleteMoment: "Delete this moment?",
    deleteBody: "The photo will be removed from this computer.",
    private: "Private",
    friendsTitle: "Friends, shared moments and chat are not available yet",
    friendsBody:
      "Sharing with close friends needs secure accounts, encrypted delivery and privacy controls on a server. Luvie does not have that service yet, so it never pretends friends or messages exist. Your moments are saved privately on this computer.",
  },
  vi: {
    title: "Khoảnh khắc",
    subtitle: "Những mảnh nhỏ trong ngày, giữ thật gần.",
    capture: "Lưu lại khoảnh khắc ♡",
    camera: "Máy ảnh",
    upload: "Chọn ảnh",
    cameraWhy:
      "Luvie chỉ dùng camera khi cửa sổ này mở, để chụp tấm ảnh bạn muốn lưu. Không ghi hình và không gửi đi đâu.",
    allowCamera: "Bật camera",
    takePhoto: "Chụp",
    denied:
      "Chưa được cấp quyền camera. Bạn có thể bật trong Cài đặt Windows → Quyền riêng tư → Camera, hoặc chọn ảnh có sẵn.",
    noCamera: "Không tìm thấy camera. Bạn có thể chọn ảnh có sẵn.",
    cameraFailed: "Camera chưa khởi động được. Bạn có thể chọn ảnh có sẵn.",
    newMoment: "Khoảnh khắc mới",
    caption: "Chú thích",
    captionPlaceholder: "Hẹn matcha với Linh 🍵",
    mood: "Tâm trạng",
    outfit: (name: string) => `Đang mặc: ${name}`,
    shareWith: "Chia sẻ với",
    closeFriends: "Bạn thân",
    selectedFriends: "Bạn bè đã chọn",
    saveOnly: "Chỉ lưu",
    needsAccount: "cần tính năng chia sẻ, sẽ có sau",
    save: "Lưu khoảnh khắc",
    empty: "Chưa có khoảnh khắc nào",
    emptyBody: "Lưu lại một điều nhỏ xinh của hôm nay nha.",
    deleteMoment: "Xóa khoảnh khắc này?",
    deleteBody: "Ảnh sẽ bị xóa khỏi máy tính này.",
    private: "Riêng tư",
    friendsTitle: "Bạn bè, chia sẻ khoảnh khắc và trò chuyện chưa có",
    friendsBody:
      "Chia sẻ với bạn thân cần tài khoản an toàn, truyền dữ liệu mã hóa và kiểm soát quyền riêng tư trên máy chủ. Luvie chưa có dịch vụ đó nên sẽ không giả vờ có bạn bè hay tin nhắn. Khoảnh khắc của bạn được lưu riêng tư trên máy này.",
  },
});

export function MomentsPage() {
  const t = useMessages(m);
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const outfitParam = params.get("outfit");
  const { data: moments } = useMoments();
  const { data: closet } = useCloset();
  const { media } = useRepos();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [draftPhoto, setDraftPhoto] = useState<string | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);

  const startCompose = async (blob: Blob) => {
    setPickError(null);
    try {
      setDraftPhoto(await media.save(await compressImage(blob)));
    } catch (error) {
      setPickError(errorText(error));
    }
  };

  const groups = new Map<string, Moment[]>();
  for (const moment of moments ?? [])
    groups.set(moment.day, [...(groups.get(moment.day) ?? []), moment]);
  const outfitName = (id: string | null) => closet?.outfits.find((o) => o.id === id)?.name ?? null;

  return (
    <Page>
      <ModuleHeader emoji="📸" title={t.title} subtitle={t.subtitle} />
      <section className="card neon relative flex flex-col items-center gap-4 p-8 text-center">
        <Sparkle className="top-5 left-8" />
        <Sparkle className="right-10 bottom-6 [animation-delay:1.4s]" />
        <span className="text-4xl" aria-hidden="true">
          📸
        </span>
        <h2 className="text-candy text-xl font-extrabold">{t.capture}</h2>
        {outfitParam && outfitName(outfitParam) ? (
          <p className="text-sm text-text-secondary">
            👗 {t.outfit(outfitName(outfitParam) ?? "")}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={() => setCameraOpen(true)}>
            <Camera size={16} aria-hidden="true" />
            {t.camera}
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <ImagePlus size={16} aria-hidden="true" />
            {t.upload}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void startCompose(file);
            }}
          />
        </div>
        {pickError ? (
          <p role="alert" className="text-sm text-danger">
            {pickError}
          </p>
        ) : null}
      </section>

      <Unavailable icon={<Users size={20} />} title={t.friendsTitle} body={t.friendsBody} />

      {moments && moments.length === 0 ? (
        <EmptyState
          icon={<MessageCircleHeart size={20} />}
          title={t.empty}
          description={t.emptyBody}
        />
      ) : (
        [...groups.entries()].map(([day, list]) => (
          <section key={day}>
            <SectionTitle>{formatShortDate(day, today)}</SectionTitle>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((moment) => (
                <MomentCard key={moment.id} moment={moment} outfit={outfitName(moment.outfitId)} />
              ))}
            </div>
          </section>
        ))
      )}

      {cameraOpen ? (
        <CameraDialog
          onClose={() => setCameraOpen(false)}
          onCapture={(blob) => {
            setCameraOpen(false);
            void startCompose(blob);
          }}
        />
      ) : null}
      {draftPhoto ? (
        <ComposeDialog
          photo={draftPhoto}
          outfitId={outfitParam}
          outfitLabel={outfitName(outfitParam)}
          onDone={(saved) => {
            if (!saved) void media.remove(draftPhoto).catch(() => undefined);
            setDraftPhoto(null);
            if (saved && outfitParam) setParams({}, { replace: true });
          }}
        />
      ) : null}
    </Page>
  );
}

function MomentCard({ moment, outfit }: { moment: Moment; outfit: string | null }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const [confirm, setConfirm] = useState(false);
  const remove = useAction(
    async (r) => {
      const photo = await r.moments.delete(moment.id);
      if (photo) void r.media.remove(photo).catch(() => undefined);
    },
    ["moments"],
  );
  return (
    <article className="card overflow-hidden p-2">
      <Photo
        name={moment.photo}
        alt={moment.caption || t.title}
        className="aspect-[4/5] w-full rounded-[20px]"
      />
      <div className="flex items-start gap-2 px-2 pt-2 pb-1">
        <div className="min-w-0 flex-1">
          {moment.caption ? <p className="text-sm font-medium">{moment.caption}</p> : null}
          <p className="text-xs text-text-muted">
            {moment.mood ? `${moment.mood} · ` : ""}
            {formatRelative(moment.createdAt)}
            {outfit ? ` · 👗 ${outfit}` : ""}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-text-muted">
            <Lock size={11} aria-hidden="true" /> {t.private}
          </p>
        </div>
        <IconButton label={t.deleteMoment} onClick={() => setConfirm(true)}>
          <Trash2 size={14} />
        </IconButton>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t.deleteMoment}
        description={t.deleteBody}
        confirmLabel={c.actions.delete}
        onConfirm={() => remove.mutate(undefined)}
      />
    </article>
  );
}

type CameraState = "intro" | "starting" | "live" | "denied" | "missing" | "failed";

/** Asks for the camera only after explaining why, and handles every way it can fail. */
function CameraDialog({
  onClose,
  onCapture,
}: {
  onClose: () => void;
  onCapture: (blob: Blob) => void;
}) {
  const t = useMessages(m);
  const c = useMessages(common);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CameraState>("intro");
  const [busy, setBusy] = useState(false);

  useEffect(
    () => () => {
      for (const track of streamRef.current?.getTracks() ?? []) track.stop();
    },
    [],
  );

  const start = async () => {
    setState("starting");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotFoundError");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setState("live");
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      setState(
        name === "NotAllowedError" || name === "SecurityError"
          ? "denied"
          : name === "NotFoundError" || name === "OverconstrainedError"
            ? "missing"
            : "failed",
      );
    }
  };

  const shoot = async () => {
    if (!videoRef.current) return;
    setBusy(true);
    try {
      onCapture(await captureFrame(videoRef.current, true));
    } catch {
      setState("failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t.camera} wide>
      <div className="flex flex-col gap-4">
        {state === "intro" || state === "starting" ? (
          <>
            <p className="text-sm text-text-secondary">{t.cameraWhy}</p>
            <Button variant="primary" onClick={() => void start()} disabled={state === "starting"}>
              <Camera size={16} aria-hidden="true" />
              {t.allowCamera}
            </Button>
          </>
        ) : null}
        {state === "live" ? (
          <>
            <video
              ref={videoRef}
              muted
              playsInline
              className="aspect-video w-full -scale-x-100 rounded-[20px] bg-black object-cover"
            />
            <Button variant="primary" onClick={() => void shoot()} disabled={busy}>
              {t.takePhoto}
            </Button>
          </>
        ) : null}
        {state === "denied" || state === "missing" || state === "failed" ? (
          <p role="alert" className="text-sm text-text-secondary">
            {state === "denied" ? t.denied : state === "missing" ? t.noCamera : t.cameraFailed}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button onClick={onClose}>{c.actions.close}</Button>
        </div>
      </div>
    </Dialog>
  );
}

function ComposeDialog({
  photo,
  outfitId,
  outfitLabel,
  onDone,
}: {
  photo: string;
  outfitId: string | null;
  outfitLabel: string | null;
  onDone: (saved: boolean) => void;
}) {
  const t = useMessages(m);
  const c = useMessages(common);
  const [caption, setCaption] = useState("");
  const [mood, setMood] = useState<string[]>([]);
  const save = useAction(
    (r, x: { caption: string; mood: string | null }) =>
      r.moments.add({ photo, caption: x.caption, mood: x.mood, outfitId }),
    ["moments"],
  );
  const audiences = [
    { id: "closeFriends", label: t.closeFriends, enabled: false },
    { id: "selectedFriends", label: t.selectedFriends, enabled: false },
    { id: "private", label: t.saveOnly, enabled: true },
  ];
  return (
    <Dialog open onOpenChange={(o) => !o && onDone(false)} title={t.newMoment} wide>
      <form
        className="grid grid-cols-1 gap-5 sm:grid-cols-[240px_1fr]"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ caption, mood: mood[0] ?? null }, { onSuccess: () => onDone(true) });
        }}
      >
        <Photo name={photo} alt={t.newMoment} className="aspect-[4/5] w-full rounded-[20px]" />
        <div className="flex flex-col gap-4">
          {outfitLabel ? (
            <p className="text-sm text-text-secondary">👗 {t.outfit(outfitLabel)}</p>
          ) : null}
          <Field label={t.caption}>
            <Textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={t.captionPlaceholder}
              maxLength={280}
              rows={3}
              autoFocus
            />
          </Field>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-text-secondary">{t.mood}</span>
            <ChipGroup
              single
              label={t.mood}
              value={mood}
              onChange={setMood}
              options={MOODS.map((x) => ({
                value: x,
                label: <span className="text-base">{x}</span>,
              }))}
            />
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1 text-xs font-medium text-text-secondary">{t.shareWith}</legend>
            {audiences.map((a) => (
              <label
                key={a.id}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2 text-sm",
                  a.enabled ? "chip-active" : "chip text-text-muted",
                )}
              >
                <input
                  type="radio"
                  name="audience"
                  checked={a.enabled}
                  disabled={!a.enabled}
                  readOnly
                  className="accent-[var(--primary)]"
                />
                ♡ {a.label}
                {!a.enabled ? <span className="text-xs">({t.needsAccount})</span> : null}
              </label>
            ))}
          </fieldset>
          {save.error ? (
            <p role="alert" className="text-sm text-danger">
              {errorText(save.error)}
            </p>
          ) : null}
          <div className="mt-auto flex justify-end gap-2">
            <Button onClick={() => onDone(false)}>{c.actions.cancel}</Button>
            <Button type="submit" variant="primary" disabled={save.isPending}>
              {t.save}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
