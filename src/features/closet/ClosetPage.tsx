import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  CalendarHeart,
  Camera,
  Heart,
  Pencil,
  Plus,
  Shirt,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  lastWorn,
  OCCASIONS,
  outfitPieces,
  SEASONS,
  WARDROBE_CATEGORIES,
  type Occasion,
  type Outfit,
  type Season,
  type WardrobeCategory,
  type WardrobeItem,
} from "@/domain/closet";
import { addDays, eachDay } from "@/domain/calendar-date";
import { useAction, useCloset, useSettingsValue } from "@/hooks/data";
import { useRepos } from "@/app/repo-context";
import type { ItemInput } from "@/infrastructure/repositories/closet-repository";
import {
  Button,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Select,
} from "@/components/ui/primitives";
import { ChipGroup, Page, Photo, SectionTitle, Unavailable } from "@/components/ui/luvie";
import { ModuleHeader, parseAmount, Tabs, useTab, useToday } from "@/features/shared";
import { compressImage } from "@/lib/image";
import { formatMoney, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { common, errorText } from "@/i18n/common";

const m = defineMessages({
  en: {
    title: "Closet",
    subtitle: "Your digital wardrobe, outfits and what to wear when.",
    tabs: {
      wardrobe: "Wardrobe",
      outfits: "Outfits",
      calendar: "Outfit calendar",
      inspiration: "Inspiration",
      tryon: "Try-on",
    },
    all: "All",
    favorites: "Favorites",
    filterLabel: "Category",
    addItem: "Add piece",
    editItem: "Edit piece",
    wardrobeEmpty: "Your closet is empty",
    wardrobeEmptyBody: "Snap your favourite pieces to start building outfits.",
    noneInCategory: "Nothing in this category yet.",
    photo: "Photo",
    choosePhoto: "Choose photo",
    changePhoto: "Change photo",
    name: "Name",
    category: "Category",
    color: "Color",
    brand: "Brand",
    seasons: "Seasons",
    tags: "Tags (comma separated)",
    price: "Price",
    addToSpending: "Also add the price to my Fashion spending today",
    favorite: "Favorite",
    unfavorite: "Remove from favorites",
    deleteItem: "Delete this piece?",
    deleteItemBody: "It will also be taken out of your outfits.",
    newOutfit: "New outfit",
    editOutfit: "Edit outfit",
    outfitsEmpty: "No outfits yet",
    outfitsEmptyBody: "Combine pieces from your wardrobe into looks you love.",
    needItems: "Add some pieces to your wardrobe first.",
    occasion: "Occasion",
    pieces: "Pieces",
    preview: "Preview",
    wearToday: "Wear today",
    planned: "Planned for today ♡",
    share: "Share as moment",
    lastWorn: (d: string) => `Last worn ${d}`,
    deleteOutfit: "Delete this outfit?",
    deleteOutfitBody: "It will be removed from the outfit calendar too.",
    calendarHint: "Plan your looks ahead. Today's outfit shows up on Home.",
    noOutfit: "No outfit",
    inspirationHint:
      "Ideas from your own closet. Online trends need an internet service that Luvie does not use yet.",
    seasonLabel: "Season",
    nothingFor: "Nothing saved for this yet.",
    tryonTitle: "Virtual try-on is not available yet",
    tryonBody:
      "Trying clothes on a photo of you needs an image-generation model. Luvie has none connected, so it will not show a fake preview. Your wardrobe and outfits are ready for it when one is added.",
  },
  vi: {
    title: "Tủ đồ",
    subtitle: "Tủ đồ số, các outfit và kế hoạch mặc gì hôm nào.",
    tabs: {
      wardrobe: "Tủ đồ",
      outfits: "Outfit",
      calendar: "Lịch outfit",
      inspiration: "Cảm hứng",
      tryon: "Thử đồ",
    },
    all: "Tất cả",
    favorites: "Yêu thích",
    filterLabel: "Danh mục",
    addItem: "Thêm món",
    editItem: "Sửa món",
    wardrobeEmpty: "Tủ đồ còn trống",
    wardrobeEmptyBody: "Chụp những món bạn thích để bắt đầu phối đồ.",
    noneInCategory: "Danh mục này chưa có gì.",
    photo: "Ảnh",
    choosePhoto: "Chọn ảnh",
    changePhoto: "Đổi ảnh",
    name: "Tên",
    category: "Danh mục",
    color: "Màu",
    brand: "Thương hiệu",
    seasons: "Mùa",
    tags: "Nhãn (cách nhau bằng dấu phẩy)",
    price: "Giá",
    addToSpending: "Thêm giá vào chi tiêu Thời trang hôm nay",
    favorite: "Yêu thích",
    unfavorite: "Bỏ yêu thích",
    deleteItem: "Xóa món này?",
    deleteItemBody: "Món này cũng sẽ bị bỏ khỏi các outfit.",
    newOutfit: "Outfit mới",
    editOutfit: "Sửa outfit",
    outfitsEmpty: "Chưa có outfit",
    outfitsEmptyBody: "Phối các món trong tủ thành những set bạn yêu thích.",
    needItems: "Hãy thêm vài món vào tủ đồ trước nha.",
    occasion: "Dịp",
    pieces: "Các món",
    preview: "Xem trước",
    wearToday: "Mặc hôm nay",
    planned: "Đã chọn cho hôm nay ♡",
    share: "Chia sẻ thành khoảnh khắc",
    lastWorn: (d: string) => `Mặc lần cuối ${d}`,
    deleteOutfit: "Xóa outfit này?",
    deleteOutfitBody: "Outfit cũng sẽ bị xóa khỏi lịch.",
    calendarHint: "Lên kế hoạch trước. Outfit hôm nay sẽ hiện ở Trang chủ.",
    noOutfit: "Chưa chọn",
    inspirationHint:
      "Ý tưởng từ chính tủ đồ của bạn. Xu hướng trên mạng cần dịch vụ internet mà Luvie chưa dùng.",
    seasonLabel: "Mùa",
    nothingFor: "Chưa có gì cho mục này.",
    tryonTitle: "Thử đồ ảo chưa có",
    tryonBody:
      "Thử đồ trên ảnh của bạn cần một mô hình tạo ảnh. Luvie chưa kết nối mô hình nào nên sẽ không hiện ảnh giả. Tủ đồ và outfit của bạn đã sẵn sàng khi tính năng này được thêm.",
  },
});

const TABS = ["wardrobe", "outfits", "calendar", "inspiration", "tryon"] as const;

export function ClosetPage() {
  const t = useMessages(m);
  const [tab, setTab] = useTab(TABS, "wardrobe");
  return (
    <Page>
      <ModuleHeader emoji="👗" title={t.title} subtitle={t.subtitle} />
      <Tabs
        label={t.title}
        value={tab}
        onChange={setTab}
        tabs={TABS.map((v) => ({ value: v, label: t.tabs[v] }))}
      />
      {tab === "wardrobe" && <Wardrobe />}
      {tab === "outfits" && <Outfits />}
      {tab === "calendar" && <OutfitCalendar />}
      {tab === "inspiration" && <Inspiration />}
      {tab === "tryon" && (
        <Unavailable icon={<Wand2 size={20} />} title={t.tryonTitle} body={t.tryonBody} />
      )}
    </Page>
  );
}

type WardrobeFilter = "all" | "favorites" | WardrobeCategory;

function Wardrobe() {
  const t = useMessages(m);
  const c = useMessages(common);
  const { data } = useCloset();
  const [filter, setFilter] = useState<WardrobeFilter>("all");
  const [editing, setEditing] = useState<WardrobeItem | "new" | null>(null);
  if (!data) return null;
  const items = data.items.filter(
    (i) => filter === "all" || (filter === "favorites" ? i.favorite : i.category === filter),
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ChipGroup<WardrobeFilter>
          single
          label={t.filterLabel}
          value={[filter]}
          onChange={([f]) => f && setFilter(f)}
          options={[
            { value: "all", label: t.all },
            { value: "favorites", label: `♡ ${t.favorites}` },
            ...WARDROBE_CATEGORIES.map((cat) => ({ value: cat, label: c.wardrobe[cat] })),
          ]}
        />
        <Button variant="primary" className="ml-auto" onClick={() => setEditing("new")}>
          <Plus size={16} aria-hidden="true" />
          {t.addItem}
        </Button>
      </div>
      {data.items.length === 0 ? (
        <EmptyState
          icon={<Shirt size={20} />}
          title={t.wardrobeEmpty}
          description={t.wardrobeEmptyBody}
        />
      ) : items.length === 0 ? (
        <p className="text-sm text-text-secondary">{t.noneInCategory}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} onEdit={() => setEditing(item)} />
          ))}
        </div>
      )}
      {editing ? (
        <ItemDialog
          key={editing === "new" ? "new" : editing.id}
          editing={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

function ItemCard({ item, onEdit }: { item: WardrobeItem; onEdit: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const fav = useAction((r, v: boolean) => r.closet.setItemFavorite(item.id, v), ["closet"]);
  return (
    <article className="card relative overflow-hidden p-2">
      <button
        type="button"
        onClick={onEdit}
        className="block w-full text-left"
        aria-label={`${c.actions.edit}: ${item.name}`}
      >
        <Photo
          name={item.photo}
          alt={item.name}
          className="aspect-[3/4] w-full rounded-[20px]"
          fallback={<Shirt size={28} aria-hidden="true" />}
        />
        <div className="px-1.5 pt-2 pb-1">
          <p className="truncate text-sm font-semibold">{item.name}</p>
          <p className="truncate text-xs text-text-muted">
            {c.wardrobe[item.category]}
            {item.color ? ` · ${item.color}` : ""}
          </p>
        </div>
      </button>
      <IconButton
        label={item.favorite ? t.unfavorite : t.favorite}
        aria-pressed={item.favorite}
        onClick={() => fav.mutate(!item.favorite)}
        className="absolute top-3 right-3 bg-black/25 text-white backdrop-blur"
      >
        <Heart
          size={14}
          fill={item.favorite ? "currentColor" : "none"}
          className={item.favorite ? "animate-heart text-primary" : ""}
        />
      </IconButton>
    </article>
  );
}

function ItemDialog({ editing, onClose }: { editing: WardrobeItem | null; onClose: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const { media } = useRepos();
  const { currency } = useSettingsValue();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [photo, setPhoto] = useState<string | null>(editing?.photo ?? null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [name, setName] = useState(editing?.name ?? "");
  const [category, setCategory] = useState<WardrobeCategory>(editing?.category ?? "tops");
  const [color, setColor] = useState(editing?.color ?? "");
  const [brand, setBrand] = useState(editing?.brand ?? "");
  const [seasons, setSeasons] = useState<Season[]>(editing?.seasons ?? []);
  const [tags, setTags] = useState(editing?.tags.join(", ") ?? "");
  const [price, setPrice] = useState(editing?.price?.toString() ?? "");
  const [addToSpending, setAddToSpending] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const save = useAction(
    async (r, input: ItemInput) => {
      if (editing) {
        const old = await r.closet.updateItem(editing.id, input);
        if (old) void r.media.remove(old).catch(() => undefined);
      } else {
        await r.closet.addItem(input, addToSpending);
      }
    },
    ["closet", "money"],
  );
  const remove = useAction(
    async (r) => {
      if (!editing) return;
      const old = await r.closet.deleteItem(editing.id);
      if (old) void r.media.remove(old).catch(() => undefined);
    },
    ["closet"],
  );

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    try {
      const nameOnDisk = await media.save(await compressImage(file));
      // A photo picked in this dialog but replaced before saving is not kept.
      if (photo && photo !== editing?.photo) void media.remove(photo).catch(() => undefined);
      setPhoto(nameOnDisk);
    } catch (error) {
      setPhotoError(errorText(error));
    }
  };
  const close = () => {
    if (photo && photo !== editing?.photo && !save.isSuccess)
      void media.remove(photo).catch(() => undefined);
    onClose();
  };
  const priceValue = price.trim() === "" ? null : parseAmount(price);

  return (
    <Dialog open onOpenChange={(o) => !o && close()} title={editing ? t.editItem : t.addItem} wide>
      <form
        className="grid grid-cols-1 gap-5 sm:grid-cols-[200px_1fr]"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(
            {
              name,
              category,
              color,
              brand,
              seasons,
              tags: tags.split(","),
              photo,
              price: priceValue,
            },
            { onSuccess: onClose },
          );
        }}
      >
        <div className="flex flex-col gap-2">
          <Photo
            name={photo}
            alt={t.photo}
            className="aspect-[3/4] w-full rounded-[20px]"
            fallback={<Camera size={28} aria-hidden="true" />}
          />
          <Button size="sm" onClick={() => fileRef.current?.click()}>
            {photo ? t.changePhoto : t.choosePhoto}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          {photoError ? (
            <p role="alert" className="text-xs text-danger">
              {photoError}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-3">
          <Field label={t.name}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Pink cardigan"
              maxLength={60}
              autoFocus
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.category}>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as WardrobeCategory)}
              >
                {WARDROBE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {c.wardrobe[cat]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.color}>
              <Input value={color} onChange={(e) => setColor(e.target.value)} maxLength={30} />
            </Field>
            <Field label={t.brand}>
              <Input value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={40} />
            </Field>
            <Field label={`${t.price} (${currency})`}>
              <Input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
            </Field>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-text-secondary">{t.seasons}</span>
            <ChipGroup
              label={t.seasons}
              value={seasons}
              onChange={setSeasons}
              options={SEASONS.map((s) => ({ value: s, label: c.seasons[s] }))}
            />
          </div>
          <Field label={t.tags}>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="cute, y2k" />
          </Field>
          {!editing && priceValue !== null && priceValue > 0 ? (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={addToSpending}
                onCheckedChange={setAddToSpending}
                label={t.addToSpending}
              />
              {t.addToSpending} ({formatMoney(priceValue, currency)})
            </label>
          ) : null}
          {save.error ? (
            <p role="alert" className="text-sm text-danger">
              {errorText(save.error)}
            </p>
          ) : null}
          <div className="mt-auto flex justify-between gap-2">
            {editing ? (
              <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>
                <Trash2 size={14} aria-hidden="true" />
                {c.actions.delete}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button onClick={close}>{c.actions.cancel}</Button>
              <Button type="submit" variant="primary" disabled={save.isPending}>
                {c.actions.save}
              </Button>
            </div>
          </div>
        </div>
      </form>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t.deleteItem}
        description={t.deleteItemBody}
        confirmLabel={c.actions.delete}
        onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })}
      />
    </Dialog>
  );
}

/** Stacked photo preview of an outfit. */
export function OutfitPreview({
  outfit,
  items,
  className,
}: {
  outfit: Outfit;
  items: readonly WardrobeItem[];
  className?: string;
}) {
  const pieces = outfitPieces(outfit, items).slice(0, 4);
  return (
    <div className={cn("grid grid-cols-2 gap-1.5", className)}>
      {pieces.map((p) => (
        <Photo
          key={p.id}
          name={p.photo}
          alt={p.name}
          className="aspect-square w-full rounded-2xl"
          fallback={<Shirt size={18} aria-hidden="true" />}
        />
      ))}
    </div>
  );
}

function Outfits() {
  const t = useMessages(m);
  const { data } = useCloset();
  const [editing, setEditing] = useState<Outfit | "new" | null>(null);
  if (!data) return null;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button
          variant="primary"
          onClick={() => setEditing("new")}
          disabled={data.items.length === 0}
        >
          <Plus size={16} aria-hidden="true" />
          {t.newOutfit}
        </Button>
      </div>
      {data.items.length === 0 ? (
        <p className="text-sm text-text-secondary">{t.needItems}</p>
      ) : null}
      {data.outfits.length === 0 ? (
        <EmptyState
          icon={<Sparkles size={20} />}
          title={t.outfitsEmpty}
          description={t.outfitsEmptyBody}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...data.outfits]
            .sort(
              (a, b) =>
                Number(b.favorite) - Number(a.favorite) || b.createdAt.localeCompare(a.createdAt),
            )
            .map((o) => (
              <OutfitCard key={o.id} outfit={o} onEdit={() => setEditing(o)} />
            ))}
        </div>
      )}
      {editing ? (
        <OutfitDialog
          key={editing === "new" ? "new" : editing.id}
          editing={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

function OutfitCard({ outfit, onEdit }: { outfit: Outfit; onEdit: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const today = useToday();
  const navigate = useNavigate();
  const { data } = useCloset();
  const fav = useAction((r, v: boolean) => r.closet.setOutfitFavorite(outfit.id, v), ["closet"]);
  const wear = useAction((r) => r.closet.planOutfit(today, outfit.id), ["closet"]);
  const remove = useAction((r) => r.closet.deleteOutfit(outfit.id), ["closet", "moments"]);
  const [confirm, setConfirm] = useState(false);
  if (!data) return null;
  const worn = lastWorn(data.plan, today).get(outfit.id);
  const plannedToday = data.plan.some((p) => p.day === today && p.outfitId === outfit.id);
  return (
    <article className={cn("card flex flex-col gap-3 p-4", plannedToday && "neon")}>
      <OutfitPreview outfit={outfit} items={data.items} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold">{outfit.name}</h3>
          <p className="text-xs text-text-muted">
            {c.occasions[outfit.occasion]}
            {worn ? ` · ${t.lastWorn(formatShortDate(worn, today))}` : ""}
          </p>
        </div>
        <IconButton
          label={outfit.favorite ? t.unfavorite : t.favorite}
          aria-pressed={outfit.favorite}
          onClick={() => fav.mutate(!outfit.favorite)}
        >
          <Heart
            size={16}
            fill={outfit.favorite ? "currentColor" : "none"}
            className={outfit.favorite ? "text-primary" : ""}
          />
        </IconButton>
      </div>
      <div className="flex flex-wrap gap-2">
        {plannedToday ? (
          <span className="chip-active rounded-full px-3 py-1.5 text-xs font-semibold">
            {t.planned}
          </span>
        ) : (
          <Button size="sm" variant="primary" onClick={() => wear.mutate(undefined)}>
            <CalendarHeart size={14} aria-hidden="true" />
            {t.wearToday}
          </Button>
        )}
        <Button
          size="sm"
          onClick={() => void navigate(`/moments?outfit=${encodeURIComponent(outfit.id)}`)}
        >
          <Camera size={14} aria-hidden="true" />
          {t.share}
        </Button>
        <IconButton label={t.editOutfit} onClick={onEdit}>
          <Pencil size={14} />
        </IconButton>
        <IconButton label={t.deleteOutfit} onClick={() => setConfirm(true)}>
          <Trash2 size={14} />
        </IconButton>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t.deleteOutfit}
        description={t.deleteOutfitBody}
        confirmLabel={c.actions.delete}
        onConfirm={() => remove.mutate(undefined)}
      />
    </article>
  );
}

function OutfitDialog({ editing, onClose }: { editing: Outfit | null; onClose: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const { data } = useCloset();
  const [name, setName] = useState(editing?.name ?? "");
  const [occasion, setOccasion] = useState<Occasion>(editing?.occasion ?? "everyday");
  const [picked, setPicked] = useState<string[]>(editing?.itemIds ?? []);
  const save = useAction(
    (r, x: { name: string; itemIds: string[]; occasion: Occasion }) =>
      r.closet.saveOutfit(editing?.id ?? null, x),
    ["closet"],
  );
  const items = data?.items ?? [];
  const draft: Outfit = {
    id: "draft",
    name,
    itemIds: picked,
    occasion,
    favorite: false,
    createdAt: "",
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={editing ? t.editOutfit : t.newOutfit}
      wide
    >
      <form
        className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_220px]"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ name, itemIds: picked, occasion }, { onSuccess: onClose });
        }}
      >
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.name}>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Date night"
                maxLength={60}
                autoFocus
              />
            </Field>
            <Field label={t.occasion}>
              <Select value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion)}>
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>
                    {c.occasions[o]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <span className="text-xs font-medium text-text-secondary">{t.pieces}</span>
          <div className="flex max-h-80 flex-col gap-3 overflow-y-auto pr-1">
            {WARDROBE_CATEGORIES.map((cat) => {
              const inCat = items.filter((i) => i.category === cat);
              if (inCat.length === 0) return null;
              return (
                <div key={cat}>
                  <p className="mb-1 text-xs font-bold text-text-muted uppercase">
                    {c.wardrobe[cat]}
                  </p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {inCat.map((item) => {
                      const on = picked.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={on}
                          aria-label={item.name}
                          onClick={() =>
                            setPicked(
                              on ? picked.filter((x) => x !== item.id) : [...picked, item.id],
                            )
                          }
                          className={cn(
                            "overflow-hidden rounded-2xl border-2 p-0.5",
                            on ? "border-primary" : "border-transparent",
                          )}
                        >
                          <Photo
                            name={item.photo}
                            alt=""
                            className="aspect-square w-full rounded-xl"
                            fallback={<Shirt size={16} aria-hidden="true" />}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-xs font-medium text-text-secondary">{t.preview}</span>
          <div className="chip rounded-2xl p-2">
            <OutfitPreview outfit={draft} items={items} />
          </div>
          {save.error ? (
            <p role="alert" className="text-sm text-danger">
              {errorText(save.error)}
            </p>
          ) : null}
          <div className="mt-auto flex justify-end gap-2">
            <Button onClick={onClose}>{c.actions.cancel}</Button>
            <Button type="submit" variant="primary" disabled={save.isPending}>
              {c.actions.save}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

function OutfitCalendar() {
  const t = useMessages(m);
  const c = useMessages(common);
  const today = useToday();
  const { data } = useCloset();
  const plan = useAction(
    (r, x: { day: string; outfitId: string | null }) => r.closet.planOutfit(x.day, x.outfitId),
    ["closet"],
  );
  const days = useMemo(() => eachDay(today, addDays(today, 13)), [today]);
  if (!data) return null;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-text-secondary">{t.calendarHint}</p>
      {data.outfits.length === 0 ? (
        <EmptyState
          icon={<Sparkles size={20} />}
          title={t.outfitsEmpty}
          description={t.outfitsEmptyBody}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {days.map((day) => {
            const outfitId = data.plan.find((p) => p.day === day)?.outfitId ?? "";
            const outfit = data.outfits.find((o) => o.id === outfitId);
            return (
              <div
                key={day}
                className={cn("card flex items-center gap-3 p-3", day === today && "neon")}
              >
                <div className="w-24 shrink-0">
                  <p className="text-sm font-bold">
                    {c.weekdaysLong[new Date(`${day}T12:00`).getDay()]}
                  </p>
                  <p className="text-xs text-text-muted">{formatShortDate(day, today)}</p>
                </div>
                {outfit ? (
                  <OutfitPreview outfit={outfit} items={data.items} className="w-16 shrink-0" />
                ) : null}
                <Select
                  aria-label={`${c.weekdaysLong[new Date(`${day}T12:00`).getDay()] ?? ""} ${day}`}
                  value={outfitId}
                  onChange={(e) => plan.mutate({ day, outfitId: e.target.value || null })}
                >
                  <option value="">{t.noOutfit}</option>
                  {data.outfits.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </Select>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Inspiration() {
  const t = useMessages(m);
  const c = useMessages(common);
  const { data } = useCloset();
  const [occasion, setOccasion] = useState<Occasion>("everyday");
  const [season, setSeason] = useState<Season | "all">("all");
  if (!data) return null;
  const outfits = data.outfits.filter((o) => o.occasion === occasion);
  const items = data.items.filter((i) => season === "all" || i.seasons.includes(season));
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-secondary">{t.inspirationHint}</p>
      <section className="card p-5">
        <SectionTitle>{t.occasion}</SectionTitle>
        <ChipGroup<Occasion>
          single
          label={t.occasion}
          value={[occasion]}
          onChange={([o]) => o && setOccasion(o)}
          options={OCCASIONS.map((o) => ({ value: o, label: c.occasions[o] }))}
        />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {outfits.length === 0 ? (
            <p className="col-span-full text-sm text-text-muted">{t.nothingFor}</p>
          ) : null}
          {outfits.map((o) => (
            <div key={o.id} className="chip rounded-2xl p-2">
              <OutfitPreview outfit={o} items={data.items} />
              <p className="mt-1 truncate text-xs font-semibold">{o.name}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="card p-5">
        <SectionTitle>{t.seasonLabel}</SectionTitle>
        <ChipGroup<Season | "all">
          single
          label={t.seasonLabel}
          value={[season]}
          onChange={([s]) => s && setSeason(s)}
          options={[
            { value: "all", label: t.all },
            ...SEASONS.map((s) => ({ value: s, label: c.seasons[s] })),
          ]}
        />
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {items.length === 0 ? (
            <p className="col-span-full text-sm text-text-muted">{t.nothingFor}</p>
          ) : null}
          {items.map((i) => (
            <Photo
              key={i.id}
              name={i.photo}
              alt={i.name}
              className="aspect-square w-full rounded-2xl"
              fallback={<Shirt size={16} aria-hidden="true" />}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
