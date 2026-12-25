import {
  IconBell,
  IconBuildingStore,
  IconCalendarEvent,
  IconCategory,
  IconChevronDown,
  IconChevronLeft,
  IconCrown,
  IconDiscount2,
  IconExternalLink,
  IconHistory,
  IconLayoutDashboard,
  IconLayoutSidebarRight,
  IconLogout,
  IconMapPin,
  IconMenu2,
  IconMessageStar,
  IconMoon,
  IconSearch,
  IconSettings,
  IconShieldCheck,
  IconSun,
  IconUsers,
  IconWallet,
  type Icon,
} from "@tabler/icons-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/base/Logo";
import { PreviewControl } from "@/components/preview/PreviewControl";
import { StickyHeader } from "@/components/shared/StickyHeader";
import { t } from "@/i18n";
import type { Theme } from "@/lib/useTheme";
import { getCurrentUser, useDb } from "@/services/store";
import { adminRole, allowed, logReadAction } from "@/services/access";
import { authService, devService } from "@/services/api";
import { getNotificationsForSession } from "@/services/queries";
import { areas, type Area } from "@/types/admin";
import type { Role } from "@/types/domain";
import { cn } from "@/utils/cn";
import { useActions } from "./Actions";
import { Btn, DataState, Identity, Overlay } from "./Controls";
import { a, digits, fmt, normalize, shortDate } from "./format";
import { adminUrl, go, useRoute, type Params } from "./route";
import { bookingCode, businessName } from "./Records";

const groups: Area[][] = [
  ["overview", "bookings", "businesses", "users"],
  ["finance", "packages", "campaigns"],
  ["locations", "categories", "reviews", "notifications"],
  ["settings", "admins", "audit"],
];
const icons: Record<Area, Icon> = {
  overview: IconLayoutDashboard,
  businesses: IconBuildingStore,
  bookings: IconCalendarEvent,
  users: IconUsers,
  finance: IconWallet,
  packages: IconCrown,
  campaigns: IconDiscount2,
  locations: IconMapPin,
  categories: IconCategory,
  reviews: IconMessageStar,
  notifications: IconBell,
  settings: IconSettings,
  admins: IconShieldCheck,
  audit: IconHistory,
};

function GlobalSearch({ close }: { close: () => void }) {
  const db = useDb();
  const [query, setQuery] = useState("");
  const q = normalize(query);
  const results: { area: Area; label: string; sub: string; params: Params }[] = [];
  function add(area: Area, label: string, sub: string, params: Params = {}) {
    if (allowed(db, area) && normalize(`${label} ${sub}`).includes(q)) results.push({ area, label, sub, params });
  }
  for (const area of areas) add(area, a.nav[area], a.panel);
  if (q) {
    db.businesses.forEach((b) => add("businesses", b.name, b.address, { detail: b.id }));
    db.users
      .filter((u) => u.role === "customer" || u.role === "staff")
      .forEach((u) => add("users", u.name, digits(u.phone), { detail: u.id }));
    db.campaigns.forEach((c) => add("campaigns", c.title, c.code, { detail: c.id }));
    db.packages.forEach((p) => add("packages", p.name, p.description, { detail: p.id }));
    db.categories
      .filter((c) => c.id !== "all")
      .forEach((c) => add("categories", c.name, a.category, { detail: c.id }));
    db.cities.forEach((c) => add("locations", c.name, a.city, { tab: "cities", detail: c.id }));
    db.appointments.forEach((r) =>
      add(
        "bookings",
        `${r.customerName} / ${bookingCode(r)}`,
        `${businessName(db, r.businessId)} / ${r.serviceName} / ${shortDate(r.startsAt)}`,
        { detail: r.id },
      ),
    );
  }
  return (
    <Overlay title={a.global} size="search" close={close}>
      <label className="flex shrink-0 items-center gap-2 rounded-sm border border-primary px-3 py-2">
        <IconSearch className="icon-md text-primary" />
        <input
          ref={(el) => {
            if (el && !query) requestAnimationFrame(() => el.focus());
          }}
          aria-label={a.global}
          className="min-h-8 flex-1 bg-transparent text-body outline-none"
          placeholder={a.globalHint}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length) {
              go(results[0].area, results[0].params);
              close();
            }
          }}
        />
      </label>
      <DataState empty={!results.length} message={a.filtered}>
        <div className="divide-y divide-line">
          {results.slice(0, 30).map(({ area, label, sub, params }, i) => {
            const Glyph = icons[area];
            return (
              <a
                key={i}
                href={adminUrl(area, params)}
                onClick={close}
                className="flex items-center gap-3 px-2 py-3 hover:bg-tint"
              >
                <Glyph className="icon-md text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{label}</span>
                  <span className="block truncate text-small text-quiet">{sub}</span>
                </span>
                <span className="text-small text-quiet">{a.nav[area]}</span>
                <IconChevronLeft className="icon-sm text-quiet" />
              </a>
            );
          })}
        </div>
      </DataState>
    </Overlay>
  );
}

export interface LayoutProps {
  theme: Theme;
  onToggleTheme: () => void;
  onSwitchToCustomer: () => void;
  onLoggedOut: () => void;
  onSelectRole: (role: Role) => void;
  onOpenAuth: () => void;
}

export function Layout({
  children,
  theme,
  onToggleTheme,
  onSwitchToCustomer,
  onLoggedOut,
  onSelectRole,
  onOpenAuth,
}: LayoutProps & { children: ReactNode }) {
  const db = useDb();
  const user = getCurrentUser(db)!;
  const { area } = useRoute();
  const { confirm } = useActions();
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(() => sessionStorage.getItem("sv_rail") === "compact");
  const [search, setSearch] = useState(false);
  const [profile, setProfile] = useState(false);
  const profileContainer = useRef<HTMLDivElement>(null);
  const pending = db.reviews.filter((r) => r.moderation === "pending").length;
  const unread = getNotificationsForSession(db, "admin", user).filter((n) => !n.read).length;
  const visible = areas.filter((k) => allowed(db, k));
  const landing = visible[0];
  const authorized = visible.includes(area);
  const role = adminRole(db, user);
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfile(false);
      if (document.querySelector("dialog[open]") || (e.target as HTMLElement)?.closest("input,textarea,select"))
        return;
      if (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        setSearch(true);
      }
    };
    const outside = (e: PointerEvent) => {
      if (!profileContainer.current?.contains(e.target as Node)) setProfile(false);
    };
    document.addEventListener("keydown", keydown);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  useEffect(() => {
    if (landing && (!location.hash.startsWith("#/admin/") || !authorized)) go(landing, {}, true);
    window.scrollTo(0, 0);
  }, [area, landing, authorized]);

  const signOut = () => {
    setProfile(false);
    confirm({
      title: a.logout,
      body: a.logoutAsk,
      label: a.logout,
      danger: true,
      run: () => {
        authService.logout();
        onLoggedOut();
      },
    });
  };
  const toggleTheme = () => {
    logReadAction(area, "theme", t(theme === "dark" ? "preview.light" : "preview.dark"));
    onToggleTheme();
  };
  const navigation = (mini: boolean) => (
    <nav
      aria-label={a.menu}
      className="side-links no-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-3"
    >
      {groups.map((members, index) => {
        const links = members.filter((k) => visible.includes(k));
        if (!links.length) return null;
        return (
          <section key={index}>
            {!mini ? (
              <p className="px-3 py-2 text-small text-quiet">{a.groups[index]}</p>
            ) : (
              <hr className="mb-1 border-line" />
            )}
            <div className="flex flex-col gap-0.5">
              {links.map((k) => {
                const Glyph = icons[k];
                return (
                  <a
                    key={k}
                    href={adminUrl(k)}
                    title={a.nav[k]}
                    aria-label={a.nav[k]}
                    aria-current={k === area ? "page" : undefined}
                    onClick={() => setMobile(false)}
                    className={cn(
                      "pressable flex min-h-10 items-center gap-3 rounded-control px-3.5 text-body font-medium",
                      mini && "justify-center",
                      area === k
                        ? "bg-cta-solid font-bold text-on-primary"
                        : "text-text-muted hover:bg-tint hover:text-primary",
                    )}
                  >
                    <Glyph className="icon-md" />
                    {!mini && <span>{a.nav[k]}</span>}
                    {!mini && k === "reviews" && pending > 0 && (
                      <span
                        className={cn(
                          "ms-auto grid h-5 min-w-5 place-items-center rounded-key px-1 text-small font-bold",
                          area === k ? "bg-on-primary/20" : "bg-tint text-primary",
                        )}
                      >
                        {fmt(pending)}
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          </section>
        );
      })}
    </nav>
  );
  return (
    <div className="flex min-h-dvh bg-canvas text-text">
      <title>{`${a.nav[area]} | ${t("app.name")}`}</title>
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-line bg-paper lg:flex",
          collapsed ? "w-20" : "w-rail",
        )}
      >
        <div
          className={cn(
            "admin-brand flex min-h-bar items-center border-b border-line px-4",
            collapsed ? "justify-center" : "justify-between ps-6",
          )}
        >
          {!collapsed && (
            <a aria-label={t("app.name")} href={adminUrl(landing)}>
              <Logo />
            </a>
          )}
          <Btn
            tone="quiet"
            small
            icon={IconLayoutSidebarRight}
            aria-label={collapsed ? a.openMenu : a.collapse}
            onClick={() => {
              sessionStorage.setItem("sv_rail", collapsed ? "wide" : "compact");
              setCollapsed(!collapsed);
            }}
          />
        </div>
        {navigation(collapsed)}
        <button
          className="pressable flex min-h-14 shrink-0 items-center gap-3 border-t border-line px-7 text-data font-semibold text-text-muted hover:text-primary"
          onClick={onSwitchToCustomer}
          title={a.customerApp}
        >
          <IconExternalLink className="icon-md" />
          {!collapsed && a.customerApp}
        </button>
      </aside>
      <div className="min-w-0 flex-1">
        <StickyHeader safe="edge" trigger="bar" className="w-full">
          <div className="mx-auto flex h-bar max-w-work items-center gap-2 px-4 md:px-6 xl:px-8">
            <Btn
              className="lg:hidden"
              icon={IconMenu2}
              tone="quiet"
              aria-label={a.openMenu}
              onClick={() => setMobile(true)}
            />
            <button
              type="button"
              onClick={() => setSearch(true)}
              aria-label={a.global}
              className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-control border border-line bg-canvas px-3.5 text-data font-normal text-quiet hover:border-primary/40 md:max-w-96"
            >
              <IconSearch className="icon-md" />
              <span className="hidden sm:block">{a.global}</span>
              <kbd
                dir="ltr"
                className="ms-auto hidden rounded-key border border-line bg-paper px-2 font-sans text-small sm:block"
              >
                /
              </kbd>
            </button>
            <div className="ms-auto flex items-center gap-0.5 sm:gap-1">
              <PreviewControl
                activeRole="admin"
                onOpenAuth={onOpenAuth}
                onSelectRole={(role) => (role === "admin" ? go(landing) : onSelectRole(role))}
                theme={theme}
                onToggleTheme={toggleTheme}
                onReset={() =>
                  confirm({
                    title: t("preview.resetData"),
                    body: a.resetMessage,
                    danger: true,
                    run: () => {
                      devService.resetAll();
                      go("overview");
                    },
                  })
                }
                onSwitchAdmin={(id) =>
                  confirm({
                    title: a.switchAdmin,
                    body: a.switchAccountMessage,
                    run: () => {
                      authService.switchUser(id);
                      go(areas.find((k) => allowed({ ...db, currentUserId: id }, k)) ?? "overview");
                    },
                  })
                }
              />
              <Btn
                icon={theme === "dark" ? IconSun : IconMoon}
                tone="quiet"
                aria-label={t(theme === "dark" ? "preview.light" : "preview.dark")}
                onClick={toggleTheme}
              />
              {visible.includes("notifications") && (
                <div className="relative">
                  <Btn
                    icon={IconBell}
                    tone="quiet"
                    aria-label={a.nav.notifications}
                    onClick={() => go("notifications", { tab: "log", recipient: "admin" })}
                  />
                  {unread > 0 && (
                    <span className="pointer-events-none absolute start-2 top-2 size-2.5 rounded-full border-2 border-paper bg-danger" />
                  )}
                </div>
              )}
            </div>
            <div className="relative ms-1 border-s border-line ps-3 sm:ms-3 sm:ps-5" ref={profileContainer}>
              <button
                type="button"
                aria-label={a.profile}
                aria-expanded={profile}
                className="flex items-center gap-4 text-data"
                onClick={() => setProfile(!profile)}
              >
                <Identity name={user.name} photo={user.avatarUrl} sub={role?.name} />{" "}
                <IconChevronDown className="icon-sm text-quiet" />
              </button>
              {profile && (
                <div className="admin-popup animate-screen absolute end-0 top-full mt-3 flex w-56 flex-col gap-1 rounded-sm border border-line bg-paper p-2 text-data">
                  <div className="border-b border-line p-2">
                    <p className="font-bold">{user.name}</p>
                    <span className="text-small text-quiet">{digits(user.phone)}</span>
                  </div>
                  {visible.includes("admins") && (
                    <Btn
                      onClick={() => {
                        setProfile(false);
                        go("admins", { detail: user.id });
                      }}
                      icon={IconShieldCheck}
                      tone="quiet"
                    >
                      {a.showAccount}
                    </Btn>
                  )}
                  <Btn onClick={onSwitchToCustomer} tone="quiet" icon={IconExternalLink}>
                    {a.customerApp}
                  </Btn>
                  <Btn tone="danger" icon={IconLogout} onClick={signOut}>
                    {a.logout}
                  </Btn>
                </div>
              )}
            </div>
          </div>
        </StickyHeader>
        <main className="mx-auto max-w-work p-4 md:p-6 xl:px-8">
          {visible.includes(area) ? (
            <div className="animate-screen" key={area}>
              {children}
            </div>
          ) : (
            <DataState empty message={a.accessDenied}>
              {null}
            </DataState>
          )}
        </main>
      </div>
      {mobile && (
        <Overlay title={a.panel} close={() => setMobile(false)} size="menu">
          {navigation(false)}
        </Overlay>
      )}
      {search && <GlobalSearch close={() => setSearch(false)} />}
    </div>
  );
}
