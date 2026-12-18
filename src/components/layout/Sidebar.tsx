import { Link, useLocation } from "react-router";
import {
  Camera,
  ChefHat,
  Flower2,
  House,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shirt,
  Wallet,
  X,
} from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/cn";
import { IconButton } from "@/components/ui/primitives";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { useProfile } from "@/hooks/data";
import { Photo } from "@/components/ui/luvie";
import luvieIcon from "@/assets/luvie-icon.svg";

export const navMessages = defineMessages({
  en: {
    nav: "Main navigation",
    expand: "Expand sidebar",
    collapse: "Collapse sidebar",
    close: "Close menu",
    menu: "Menu",
    items: {
      home: "Home",
      money: "Money",
      wellness: "Wellness",
      kitchen: "Kitchen",
      closet: "Closet",
      moments: "Moments",
      settings: "Settings",
    },
  },
  vi: {
    nav: "Điều hướng chính",
    expand: "Mở rộng thanh bên",
    collapse: "Thu gọn thanh bên",
    close: "Đóng menu",
    menu: "Menu",
    items: {
      home: "Trang chủ",
      money: "Chi tiêu",
      wellness: "Sức khỏe",
      kitchen: "Bếp",
      closet: "Tủ đồ",
      moments: "Khoảnh khắc",
      settings: "Cài đặt",
    },
  },
});

type ItemKey = keyof (typeof navMessages)["en"]["items"];

const ITEMS: readonly { to: string; key: ItemKey; icon: typeof House }[] = [
  { to: "/", key: "home", icon: House },
  { to: "/money", key: "money", icon: Wallet },
  { to: "/wellness", key: "wellness", icon: Flower2 },
  { to: "/kitchen", key: "kitchen", icon: ChefHat },
  { to: "/closet", key: "closet", icon: Shirt },
  { to: "/moments", key: "moments", icon: Camera },
];

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const drawer = onClose !== undefined;
  const stored = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);
  const collapsed = drawer ? false : stored;
  const t = useMessages(navMessages);
  const location = useLocation();
  const { data: profile } = useProfile();
  const isActive = (to: string) =>
    to === "/"
      ? location.pathname === "/"
      : location.pathname === to || location.pathname.startsWith(`${to}/`);

  return (
    <nav
      aria-label={t.nav}
      className={cn(
        "card flex h-full shrink-0 flex-col gap-1 overflow-y-auto py-4",
        "transition-[width,padding] duration-300",
        drawer ? "w-72 max-w-[85vw] px-3" : collapsed ? "w-[72px] px-2.5" : "w-60 px-3",
      )}
    >
      <div
        className={cn(
          "mb-3 flex items-center",
          collapsed ? "justify-center" : "justify-between px-2",
        )}
      >
        {!collapsed ? (
          <span className="flex items-center gap-2">
            <img src={luvieIcon} alt="" className="h-7 w-7" draggable={false} />
            <span className="text-candy text-lg font-extrabold tracking-tight">Luvie</span>
          </span>
        ) : null}
        {drawer ? (
          <IconButton label={t.close} onClick={onClose}>
            <X size={18} />
          </IconButton>
        ) : (
          <IconButton
            label={collapsed ? t.expand : t.collapse}
            onClick={toggle}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </IconButton>
        )}
      </div>

      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          label={t.items[item.key]}
          icon={item.icon}
          collapsed={collapsed}
          active={isActive(item.to)}
        />
      ))}

      <div className="mt-auto flex flex-col gap-1 pt-4">
        <NavLink
          to="/settings"
          label={t.items.settings}
          icon={Settings}
          collapsed={collapsed}
          active={isActive("/settings")}
        />
        {profile ? (
          <Link
            to="/settings"
            className={cn(
              "chip mt-2 flex items-center gap-2.5 rounded-2xl p-2",
              collapsed && "justify-center",
            )}
            aria-label={profile.nickname}
          >
            <Photo
              name={profile.avatar}
              alt=""
              className="h-8 w-8 shrink-0 rounded-full"
              fallback={<span className="text-sm">🎀</span>}
            />
            {!collapsed ? (
              <span className="truncate text-sm font-semibold text-text-primary">
                {profile.nickname}
              </span>
            ) : null}
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

function NavLink({
  to,
  label,
  icon: Icon,
  collapsed,
  active,
}: {
  to: string;
  label: string;
  icon: typeof House;
  collapsed: boolean;
  active: boolean;
}) {
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      data-active={active}
      className={cn(
        "nav-item flex items-center gap-3 rounded-(--radius-control) py-2.5 text-sm",
        collapsed ? "justify-center px-0" : "px-3",
      )}
    >
      <Icon size={18} className="shrink-0" aria-hidden="true" />
      {!collapsed ? <span className="truncate">{label}</span> : null}
    </Link>
  );
}
