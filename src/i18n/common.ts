import type { CategoryKey } from "@/domain/money";
import type { ReminderKind } from "@/domain/wellness";
import type { Meal, RecipeTag } from "@/domain/kitchen";
import type { Occasion, Season, WardrobeCategory } from "@/domain/closet";
import { activeLanguage, defineMessages, messagesFor, type Language } from "./core";

/** Text shared across screens: labels for domain values, common actions, dates. */
export const common = defineMessages({
  en: {
    appName: "Luvie",
    actions: {
      save: "Save",
      saving: "Saving…",
      cancel: "Cancel",
      delete: "Delete",
      close: "Close",
      edit: "Edit",
      add: "Add",
      ok: "OK",
      tryAgain: "Try again",
      done: "Done",
      back: "Back",
    },
    days: { today: "Today", tomorrow: "Tomorrow", yesterday: "Yesterday" },
    /** Short weekday names, index 0 = Sunday. */
    weekdaysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    weekdaysLong: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    greeting: {
      night: "Sweet dreams",
      morning: "Good morning",
      afternoon: "Good afternoon",
      evening: "Good evening",
    },
    loading: "Loading…",
    somethingWrong: "Something went wrong.",
    optional: "optional",
    categories: {
      food: "Food",
      shopping: "Shopping",
      fashion: "Fashion",
      beauty: "Beauty",
      transport: "Transport",
      entertainment: "Entertainment",
      education: "Education",
      health: "Health",
      subscriptions: "Subscriptions",
      other: "Other",
      salary: "Salary",
      allowance: "Allowance",
      gift: "Gift",
      otherIncome: "Other income",
    } satisfies Record<CategoryKey, string>,
    reminderKinds: {
      water: "Water",
      meal: "Meal",
      exercise: "Workout",
      stretch: "Stretch",
      sleep: "Sleep",
      vitamins: "Vitamins",
      skincare: "Skincare",
      custom: "Custom",
    } satisfies Record<ReminderKind, string>,
    meals: {
      breakfast: "Breakfast",
      lunch: "Lunch",
      dinner: "Dinner",
      snack: "Snack",
    } satisfies Record<Meal, string>,
    recipeTags: {
      healthy: "Healthy",
      highProtein: "High protein",
      lowCalorie: "Low calorie",
      vegetarian: "Vegetarian",
      quick: "Quick",
      breakfast: "Breakfast",
      lunch: "Lunch",
      dinner: "Dinner",
      snack: "Snack",
    } satisfies Record<RecipeTag, string>,
    wardrobe: {
      tops: "Tops",
      bottoms: "Bottoms",
      dresses: "Dresses",
      outerwear: "Outerwear",
      shoes: "Shoes",
      bags: "Bags",
      accessories: "Accessories",
      jewelry: "Jewelry",
    } satisfies Record<WardrobeCategory, string>,
    seasons: {
      spring: "Spring",
      summer: "Summer",
      autumn: "Autumn",
      winter: "Winter",
    } satisfies Record<Season, string>,
    occasions: {
      everyday: "Everyday",
      school: "School",
      work: "Work",
      date: "Date night",
      party: "Party",
      sport: "Sport",
      travel: "Travel",
    } satisfies Record<Occasion, string>,
  },
  vi: {
    appName: "Luvie",
    actions: {
      save: "Lưu",
      saving: "Đang lưu…",
      cancel: "Hủy",
      delete: "Xóa",
      close: "Đóng",
      edit: "Sửa",
      add: "Thêm",
      ok: "OK",
      tryAgain: "Thử lại",
      done: "Xong",
      back: "Quay lại",
    },
    days: { today: "Hôm nay", tomorrow: "Ngày mai", yesterday: "Hôm qua" },
    weekdaysShort: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
    weekdaysLong: ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"],
    greeting: {
      night: "Ngủ ngon nha",
      morning: "Chào buổi sáng",
      afternoon: "Chào buổi chiều",
      evening: "Chào buổi tối",
    },
    loading: "Đang tải…",
    somethingWrong: "Có gì đó chưa ổn.",
    optional: "không bắt buộc",
    categories: {
      food: "Ăn uống",
      shopping: "Mua sắm",
      fashion: "Thời trang",
      beauty: "Làm đẹp",
      transport: "Đi lại",
      entertainment: "Giải trí",
      education: "Học tập",
      health: "Sức khỏe",
      subscriptions: "Gói đăng ký",
      other: "Khác",
      salary: "Lương",
      allowance: "Tiền tiêu vặt",
      gift: "Quà tặng",
      otherIncome: "Thu nhập khác",
    },
    reminderKinds: {
      water: "Uống nước",
      meal: "Bữa ăn",
      exercise: "Tập luyện",
      stretch: "Giãn cơ",
      sleep: "Đi ngủ",
      vitamins: "Vitamin",
      skincare: "Skincare",
      custom: "Tùy chỉnh",
    },
    meals: { breakfast: "Bữa sáng", lunch: "Bữa trưa", dinner: "Bữa tối", snack: "Ăn vặt" },
    recipeTags: {
      healthy: "Healthy",
      highProtein: "Giàu đạm",
      lowCalorie: "Ít calo",
      vegetarian: "Chay",
      quick: "Nhanh gọn",
      breakfast: "Bữa sáng",
      lunch: "Bữa trưa",
      dinner: "Bữa tối",
      snack: "Ăn vặt",
    },
    wardrobe: {
      tops: "Áo",
      bottoms: "Quần & váy ngắn",
      dresses: "Đầm",
      outerwear: "Áo khoác",
      shoes: "Giày",
      bags: "Túi",
      accessories: "Phụ kiện",
      jewelry: "Trang sức",
    },
    seasons: { spring: "Xuân", summer: "Hạ", autumn: "Thu", winter: "Đông" },
    occasions: {
      everyday: "Hằng ngày",
      school: "Đi học",
      work: "Đi làm",
      date: "Hẹn hò",
      party: "Tiệc",
      sport: "Thể thao",
      travel: "Du lịch",
    },
  },
});

// ---- error messages ---------------------------------------------------------------------------

/**
 * Domain and storage errors are raised in English. The UI translates them here: exact messages
 * by lookup, messages with values by pattern. Unknown messages are shown as they are.
 */
const exactErrors: Readonly<Record<string, string>> = {
  "Enter an amount above 0.": "Nhập số tiền lớn hơn 0 nha.",
  "That amount is too large.": "Số tiền này lớn quá.",
  "Give it a name.": "Đặt tên cho nó nha.",
  "Enter your nickname.": "Nhập biệt danh của bạn nha.",
  "Pick a category.": "Chọn một danh mục nha.",
  "Pick at least one weekday.": "Chọn ít nhất một ngày trong tuần nha.",
  "Enter a valid time.": "Nhập giờ hợp lệ nha.",
  "The end time must be after the start time.": "Giờ kết thúc phải sau giờ bắt đầu.",
  "Pick a date.": "Chọn ngày nha.",
  "Add at least one piece to the outfit.": "Thêm ít nhất một món vào outfit nha.",
  "Add a photo first.": "Thêm ảnh trước nha.",
  "That item no longer exists.": "Mục này không còn nữa.",
  "Unsupported image format.": "Định dạng ảnh chưa được hỗ trợ.",
  "The image is too large.": "Ảnh lớn quá.",
  "This file is not an image Luvie can read.": "Tệp này không phải ảnh mà Luvie đọc được.",
  "The data file is not valid JSON.": "File dữ liệu không phải JSON hợp lệ.",
  "The data file does not contain a Luvie document.": "File dữ liệu không chứa dữ liệu Luvie.",
};

type Pattern = readonly [RegExp, (m: RegExpMatchArray) => string];

const patternErrors: readonly Pattern[] = [
  [/^Keep it under (\d+) characters\.$/, (m) => `Tối đa ${m[1] ?? ""} ký tự thôi nha.`],
  [/^Could not save your data: (.*)$/s, (m) => `Không lưu được dữ liệu: ${m[1] ?? ""}`],
  [
    /^The data file is damaged \(problem at "(.*)"\)\.$/,
    (m) => `File dữ liệu bị hỏng (lỗi tại "${m[1] ?? ""}").`,
  ],
  [
    /^Your data file was saved by a newer version of Luvie \(format (\d+)\)\. Update Luvie to open it\.$/,
    (m) =>
      `File dữ liệu được lưu bởi phiên bản Luvie mới hơn (định dạng ${m[1] ?? ""}). Hãy cập nhật Luvie để mở.`,
  ],
];

export function translateError(message: string, language: Language = activeLanguage()): string {
  if (language === "en") return message;
  const exact = exactErrors[message];
  if (exact) return exact;
  for (const [pattern, build] of patternErrors) {
    const match = message.match(pattern);
    if (match) return build(match);
  }
  const backupNote = " No usable backup was found. Your data file was not changed.";
  if (message.endsWith(backupNote)) {
    const head = translateError(message.slice(0, -backupNote.length), language);
    return `${head} Không tìm thấy bản sao lưu dùng được. File dữ liệu của bạn không bị thay đổi.`;
  }
  return message;
}

/** Message of an unknown thrown value, translated. */
export function errorText(error: unknown, fallback?: string): string {
  if (error instanceof Error) return translateError(error.message);
  return fallback ?? messagesFor(common).somethingWrong;
}
