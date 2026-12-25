import {
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconHeart,
  IconHeartFilled,
  IconHome,
  IconHomeFilled,
  IconSearch,
  IconUser,
  IconUserFilled,
} from "@tabler/icons-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BottomNav, type NavItem } from "@/components/base/BottomNav";
import { t } from "@/i18n";
import { runTransition, supportsViewTransitions } from "@/lib/motion";
import type { Theme } from "@/lib/useTheme";
import { BusinessScreen } from "@/screens/BusinessScreen";
import { HomeScreen } from "@/screens/HomeScreen";
import { NotificationsScreen } from "@/screens/shared/NotificationsScreen";
import { customerService } from "@/services/api";
import { useDb } from "@/services/store";
import { BookingScreen } from "./BookingScreen";
import { CityPickerSheet } from "./CityPickerSheet";
import { FavoritesScreen } from "./FavoritesScreen";
import { MyAppointmentsScreen } from "./MyAppointmentsScreen";
import { OffersScreen } from "./OffersScreen";
import { ProfileScreen } from "./ProfileScreen";
import { SearchScreen } from "./SearchScreen";

type CustomerTab = "home" | "search" | "appointments" | "favorites" | "profile";
type SubView =
  | { kind: "tab"; tab: CustomerTab }
  | { kind: "business"; businessId: string; fromTab: CustomerTab }
  | { kind: "booking"; businessId: string; serviceId?: string; promoCode?: string }
  | { kind: "offers" }
  | { kind: "notifications" };

const navItems: NavItem[] = [
  { id: "home", label: t("home.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "search", label: t("home.nav.search"), icon: IconSearch },
  { id: "appointments", label: t("home.nav.appointments"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
  { id: "favorites", label: t("home.nav.favorites"), icon: IconHeart, activeIcon: IconHeartFilled },
  { id: "profile", label: t("home.nav.profile"), icon: IconUser, activeIcon: IconUserFilled },
];

interface CustomerShellProps {
  theme: Theme;
  onToggleTheme: () => void;
  onSwitchToBusiness: () => void;
  onStartOnboarding: () => void;
  onLoggedOut: () => void;
}

export function CustomerShell({
  theme,
  onToggleTheme,
  onSwitchToBusiness,
  onStartOnboarding,
  onLoggedOut,
}: CustomerShellProps) {
  const db = useDb();
  const [view, setView] = useState<SubView>({ kind: "tab", tab: "home" });
  const [seenTabs, setSeenTabs] = useState<ReadonlySet<string>>(() => new Set());
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [searchInit, setSearchInit] = useState<{ categoryId?: string; sort?: "nearest" | "topRated" }>({});
  const [sharedBusinessId, setSharedBusinessId] = useState<string | null>("aria-beauty");
  const homeScroll = useRef(0);

  const currentTab: CustomerTab =
    view.kind === "tab" ? view.tab : view.kind === "business" ? view.fromTab : "home";

  const openBusiness = (businessId: string) => {
    const fromTab = view.kind === "tab" ? view.tab : "home";
    if (fromTab === "home") homeScroll.current = window.scrollY;
    flushSync(() => setSharedBusinessId(businessId));
    runTransition(
      "forward",
      () => {
        setSeenTabs((s) => new Set(s).add(fromTab));
        setView({ kind: "business", businessId, fromTab });
      },
      () => window.scrollTo(0, 0),
    );
  };

  const goBackFromBusiness = () => {
    const targetTab = view.kind === "business" ? view.fromTab : "home";
    runTransition(
      "back",
      () => setView({ kind: "tab", tab: targetTab }),
      () => window.scrollTo(0, targetTab === "home" ? homeScroll.current : 0),
    );
  };

  const selectTab = (tabId: string) => {
    const nextTab = tabId as CustomerTab;
    if (view.kind === "tab" && view.tab === nextTab) return;
    if (nextTab === "search") setSearchInit({});
    setSeenTabs((s) => new Set(s).add(currentTab));
    setView({ kind: "tab", tab: nextTab });
    window.scrollTo(0, 0);
  };

  const openSearchWith = (opts?: { categoryId?: string; sort?: "nearest" | "topRated" }) => {
    setSearchInit(opts ?? {});
    setSeenTabs((s) => new Set(s).add(currentTab));
    setView({ kind: "tab", tab: "search" });
    window.scrollTo(0, 0);
  };

  const viewKey = view.kind === "tab" ? `tab-${view.tab}` : `${view.kind}`;
  const entering = !seenTabs.has(view.kind === "tab" ? view.tab : view.kind);
  const fallbackFade = !supportsViewTransitions && seenTabs.size > 0;
  const favorites = new Set(db.favoriteBusinessIds);

  return (
    <>
      <div key={viewKey} data-enter={entering} className={fallbackFade ? "animate-screen" : undefined}>
        {view.kind === "tab" && view.tab === "home" && (
          <HomeScreen
            onOpenBusiness={openBusiness}
            onOpenSearch={openSearchWith}
            onOpenCityPicker={() => setCityPickerOpen(true)}
            onOpenOffers={() => {
              setSeenTabs((s) => new Set(s).add("home"));
              setView({ kind: "offers" });
              window.scrollTo(0, 0);
            }}
            onOpenNotifications={() => {
              setSeenTabs((s) => new Set(s).add("home"));
              setView({ kind: "notifications" });
              window.scrollTo(0, 0);
            }}
            onToggleFavorite={customerService.toggleFavorite}
            detailBusinessId={sharedBusinessId}
          />
        )}

        {view.kind === "tab" && view.tab === "search" && (
          <SearchScreen
            key={`${searchInit.categoryId ?? "all"}-${searchInit.sort ?? "nearest"}`}
            initialCategoryId={searchInit.categoryId}
            initialSort={searchInit.sort}
            onOpenBusiness={openBusiness}
            onToggleFavorite={customerService.toggleFavorite}
            onOpenCityPicker={() => setCityPickerOpen(true)}
          />
        )}

        {view.kind === "tab" && view.tab === "appointments" && (
          <MyAppointmentsScreen onOpenBusiness={openBusiness} onExplore={() => selectTab("search")} />
        )}

        {view.kind === "tab" && view.tab === "favorites" && (
          <FavoritesScreen
            onOpenBusiness={openBusiness}
            onToggleFavorite={customerService.toggleFavorite}
            onExplore={() => selectTab("search")}
          />
        )}

        {view.kind === "tab" && view.tab === "profile" && (
          <ProfileScreen
            theme={theme}
            onToggleTheme={onToggleTheme}
            onOpenBusinessPanel={onSwitchToBusiness}
            onCreateBusiness={onStartOnboarding}
            onLoggedOut={onLoggedOut}
            onOpenAppointments={() => selectTab("appointments")}
            onOpenFavorites={() => selectTab("favorites")}
            onOpenNotifications={() => {
              setSeenTabs((s) => new Set(s).add(currentTab));
              setView({ kind: "notifications" });
              window.scrollTo(0, 0);
            }}
          />
        )}

        {view.kind === "business" && (
          <BusinessScreen
            businessId={view.businessId}
            favorite={favorites.has(view.businessId)}
            onToggleFavorite={() => customerService.toggleFavorite(view.businessId)}
            onBack={goBackFromBusiness}
            onBook={(serviceId) => {
              setView({ kind: "booking", businessId: view.businessId, serviceId });
              window.scrollTo(0, 0);
            }}
          />
        )}

        {view.kind === "booking" && (
          <BookingScreen
            businessId={view.businessId}
            initialServiceId={view.serviceId}
            initialPromoCode={view.promoCode}
            onBack={() => {
              setView({ kind: "business", businessId: view.businessId, fromTab: "home" });
              window.scrollTo(0, 0);
            }}
            onViewAppointments={() => selectTab("appointments")}
            onGoHome={() => selectTab("home")}
          />
        )}

        {view.kind === "offers" && (
          <OffersScreen
            onBack={() => selectTab("home")}
            onExploreCategory={(categoryId) => openSearchWith({ categoryId })}
          />
        )}

        {view.kind === "notifications" && (
          <NotificationsScreen role="customer" onBack={() => selectTab("home")} />
        )}
      </div>

      {view.kind === "tab" && (
        <BottomNav label={t("home.nav.label")} items={navItems} value={view.tab} onChange={selectTab} />
      )}

      <CityPickerSheet open={cityPickerOpen} onClose={() => setCityPickerOpen(false)} />
    </>
  );
}
