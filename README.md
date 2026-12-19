<div align="center">

<img src="src/assets/Luvie_icon.png" alt="Luvie" width="112" />

# Luvie

**One cute, personal place for your money, health, food, style and moments.**

A personal lifestyle companion for Windows 11, in a Kawaii Neon style.

[![License: MIT](https://img.shields.io/badge/license-MIT-ff3ea5)](LICENSE)
![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078d4)
![Built with Tauri](https://img.shields.io/badge/built%20with-Tauri%202-24c8db)

[Features](#features) · [Privacy](#privacy) · [Build from source](#build-from-source) · [Tiếng Việt](#tiếng-việt)

</div>

---

Luvie brings together everyday personal things that usually live in many separate apps (spending,
self-care, food, wardrobe and little moments) into one warm, private space. There is no account and
no cloud: everything is saved on your own computer.

## Features

**Home**

- Your day on one screen: today's reminders and routine, water, what is left to spend today,
  today's outfit, planned meals, your latest moments and small wins.

**Money**

- Income and spending with built-in and custom categories, full history, edit and delete.
- Monthly budgets (overall and per category), today's allowance, saving goals with a progress bar,
  and recurring entries (monthly or weekly) that add themselves.
- Charts by category and by day, plus gentle, non-judgmental notes such as
  "You are still within your food budget ♡".

**Wellness**

- Water tracker with a daily goal and streak, and a daily routine checklist with streaks.
- Reminders: once, daily, on selected weekdays, or every N minutes within a time window. A reminder
  missed while Luvie was closed is skipped instead of arriving hours late.
- Lifestyle tracking only. Luvie does not diagnose, recommend medication or give medical advice.

**Kitchen**

- Your own recipes with ingredients, steps, tags, favorites and a step-by-step cooking mode.
  Calories are only what you enter, and are always labelled as an estimate.
- A weekly meal planner, and a shopping list that can bring in the week's ingredients.

**Closet**

- A digital wardrobe with photos, categories, colors, brands, seasons and favorites. A piece added
  with a price can also be recorded as a Fashion expense.
- Outfit builder, outfit calendar (today's outfit appears on Home) and ideas from your own closet.

**Moments**

- Take a photo with the camera (permission is asked only when you press the button) or choose one,
  add a caption, a mood and the outfit you wore, and keep it privately.

**Desktop**

- Seven themes: Neon Pink, Cherry Night, Midnight Pink, Strawberry Milk, Lavender Dream, Soft Peach and a Christmas theme.
  Sparkles and glow can be turned off.
- Vietnamese and English.
- Windows notifications you control by category, tray icon, single instance, keyboard focus rings
  and reduced-motion support.

## Install

There is no published release yet. Build the installer from source (see
[Build from source](#build-from-source)); it installs for your Windows user only and does not need
administrator rights. The installer is not code-signed, so Windows SmartScreen may warn you.

## Privacy

| Luvie stores on this computer          | Luvie never does                                       |
| -------------------------------------- | ------------------------------------------------------ |
| Spending, budgets and goals            | Create an account or upload anything                   |
| Water, routines and reminders          | Use analytics, ads or tracking                         |
| Recipes, meal plans and shopping lists | Record from the camera in the background               |
| Wardrobe photos, outfits and moments   | Show friends, messages or AI results that do not exist |

Data lives in `%APPDATA%\com.luvie.app\luvie-data.json`, with photos in the `media` folder next to
it. Every save is atomic and keeps the previous version as a `.bak` file; if the main file is
damaged, Luvie opens the backup and keeps the damaged file aside. **Settings → Your data** shows the
path and can make a backup copy.

## Known limitations

- Reminders arrive only while Luvie is running. Closing the window keeps it in the tray (this can
  be turned off in Settings).
- **Friends, shared moments and chat are not available yet.** They need a secure account service
  that Luvie does not have; the app says so instead of pretending.
- **Virtual try-on is not available yet.** No image model is connected, so Luvie shows no fake
  preview.
- Fashion inspiration uses your own closet only; there is no online trend feed.
- Windows only.

## Build from source

**Requirements:** Windows 10 or 11, [Node.js](https://nodejs.org/) 20+, [pnpm](https://pnpm.io),
[Rust](https://rustup.rs/) (stable, MSVC) and the
[Tauri prerequisites for Windows](https://tauri.app/start/prerequisites/).

```powershell
cd Luvie
pnpm install
pnpm tauri dev      # run the app with hot reload (dev server on port 1430)
pnpm tauri build    # build the NSIS/MSI installers in the Cargo target folder (target/release/bundle by default)
```

Checks:

```powershell
pnpm typecheck
pnpm lint
pnpm test
cd src-tauri; cargo test
```

## Tech stack

| Layer     | Tools                                                                        |
| --------- | ---------------------------------------------------------------------------- |
| Desktop   | Tauri 2, Rust                                                                |
| Interface | React, TypeScript (strict), Vite, Tailwind CSS 4, Radix UI, Lucide, Recharts |
| State     | TanStack Query, Zustand, React Router, Zod                                   |
| Tests     | Vitest, Testing Library, `cargo test`                                        |

## Project layout

```
src/                  React UI
  app/                  boot, providers, routes
  domain/               pure rules: money, wellness, kitchen, closet, moments
  infrastructure/       data file, repositories, Tauri adapters, social and try-on providers
  features/             Home, Money, Wellness, Kitchen, Closet, Moments, Settings
  components/           design system: primitives, Luvie components, layout
  i18n/                 Vietnamese and English messages
  styles/               themes and design tokens
src-tauri/            Rust backend: atomic data file, photo files, notifications, tray
```

## License

[MIT](LICENSE) © 2026 Cao Đăng Khoa

---

## Tiếng Việt

**Luvie — Một góc nhỏ dễ thương cho chi tiêu, sức khỏe, món ăn, phong cách và khoảnh khắc của bạn.**

Luvie là người bạn đồng hành cho lối sống cá nhân trên Windows 11, theo phong cách Kawaii Neon. Mọi
dữ liệu nằm trên máy của bạn: không tài khoản, không đám mây.

- **Trang chủ:** cả ngày của bạn trên một màn hình.
- **Chi tiêu:** thu chi, ngân sách tháng, mục tiêu tiết kiệm, khoản định kỳ, biểu đồ và ghi chú nhẹ nhàng.
- **Sức khỏe:** uống nước, thói quen hằng ngày, lời nhắc linh hoạt. Không phải lời khuyên y tế.
- **Bếp:** công thức của bạn, thực đơn tuần, danh sách đi chợ.
- **Tủ đồ:** tủ đồ số có ảnh, phối outfit, lịch outfit.
- **Khoảnh khắc:** chụp hoặc chọn ảnh rồi lưu riêng tư.

**Chưa có:** bạn bè, chia sẻ khoảnh khắc, trò chuyện và thử đồ ảo. Ứng dụng ghi rõ điều này thay vì
giả vờ có.

**Cài đặt:** chưa có bản phát hành; hãy build từ mã nguồn bằng `pnpm install` rồi `pnpm tauri build`.
Dữ liệu nằm ở `%APPDATA%\com.luvie.app\luvie-data.json`.
