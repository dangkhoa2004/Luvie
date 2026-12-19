import { Suspense, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Menu } from "lucide-react";
import { TitleBar } from "./TitleBar";
import { navMessages, Sidebar } from "./Sidebar";
import { IconButton } from "@/components/ui/primitives";
import { isTouchOS, useIsPhone } from "@/hooks/use-phone";
import { useSettingsValue } from "@/hooks/data";
import { ChristmasArt, Snowfall } from "./Christmas";
import { useMessages } from "@/i18n/react";
import { common } from "@/i18n/common";

/** Frame shared by every page: title bar, sidebar (a drawer on narrow screens) and the page. */
export function AppShell() {
  const location = useLocation();
  const phone = useIsPhone();
  const { theme, decorations } = useSettingsValue();
  const christmas = theme === "christmas" && decorations;
  const t = useMessages(navMessages);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(location.pathname);
  // The drawer closes when a page is chosen.
  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname);
    setMenuOpen(false);
  }

  return (
    <div className="relative flex h-full flex-col">
      {christmas ? <Snowfall /> : null}
      {christmas && !phone ? <ChristmasArt /> : null}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </a>
      {!isTouchOS && <TitleBar />}
      {phone && (
        <header className="safe-top flex shrink-0 items-center gap-2 px-3 pt-2">
          <IconButton label={t.menu} onClick={() => setMenuOpen(true)} aria-expanded={menuOpen}>
            <Menu size={20} />
          </IconButton>
          <span className="text-candy text-base font-extrabold">Luvie</span>
        </header>
      )}
      {phone && menuOpen && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={t.nav}>
          <button
            type="button"
            aria-label={t.close}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />
          <div className="safe-top safe-bottom relative h-full p-2">
            <Sidebar onClose={() => setMenuOpen(false)} />
          </div>
        </div>
      )}
      <div
        className={phone ? "safe-bottom flex min-h-0 flex-1 p-2" : "flex min-h-0 flex-1 gap-2 p-2"}
      >
        {!phone && <Sidebar />}
        <main id="main" className="min-w-0 flex-1" tabIndex={-1}>
          <div key={location.pathname} className="h-full animate-enter">
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}

function PageFallback() {
  const t = useMessages(common);
  return (
    <div className="flex h-full items-center justify-center text-sm text-text-muted" role="status">
      {t.loading}
    </div>
  );
}
