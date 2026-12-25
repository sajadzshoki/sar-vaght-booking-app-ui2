import {
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconHome,
  IconHomeFilled,
  IconSettings,
  IconSettingsFilled,
  IconUsers,
  IconWallet,
} from "@tabler/icons-react";
import { useState } from "react";
import { BottomNav, type NavItem } from "@/components/base/BottomNav";
import { t } from "@/i18n";
import { supportsViewTransitions } from "@/lib/motion";
import type { Theme } from "@/lib/useTheme";
import { ManageScreen, type QuickDestination } from "@/screens/ManageScreen";
import { NotificationsScreen } from "@/screens/shared/NotificationsScreen";
import { getCurrentUser, useDb } from "@/services/store";
import type { Appointment, AppointmentStatus } from "@/types/domain";
import { AppointmentActionSheet } from "./AppointmentActionSheet";
import { AppointmentsManageScreen } from "./AppointmentsManageScreen";
import { BusinessOnboardingScreen } from "./BusinessOnboardingScreen";
import { BusinessSettingsScreen } from "./BusinessSettingsScreen";
import { CustomersManageScreen } from "./CustomersManageScreen";
import { FinanceManageScreen } from "./FinanceManageScreen";
import { ManualBookingSheet } from "./ManualBookingSheet";
import { PackagesScreen } from "./PackagesScreen";
import { ScheduleManageScreen } from "./ScheduleManageScreen";
import { ServicesManageScreen } from "./ServicesManageScreen";
import { StaffManageScreen } from "./StaffManageScreen";

type BizTab = "home" | "appointments" | "customers" | "finance" | "settings" | "schedule";
type BizView =
  | { kind: "tab"; tab: BizTab }
  | { kind: "services" }
  | { kind: "schedule" }
  | { kind: "staff" }
  | { kind: "packages" }
  | { kind: "notifications" }
  | { kind: "onboarding"; edit: boolean };

const ownerNavItems: NavItem[] = [
  { id: "home", label: t("manage.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "appointments", label: t("manage.nav.appointments"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
  { id: "customers", label: t("manage.nav.customers"), icon: IconUsers },
  { id: "finance", label: t("manage.nav.finance"), icon: IconWallet },
  { id: "settings", label: t("manage.nav.settings"), icon: IconSettings, activeIcon: IconSettingsFilled },
];

const staffNavItems: NavItem[] = [
  { id: "home", label: t("manage.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "appointments", label: t("manage.quick.myAppointments"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
  { id: "schedule", label: t("manage.quick.schedule"), icon: IconCalendarEvent },
  { id: "settings", label: t("manage.nav.settings"), icon: IconSettings, activeIcon: IconSettingsFilled },
];

interface BusinessShellProps {
  isStaff: boolean;
  startOnboarding?: boolean;
  theme: Theme;
  onToggleTheme: () => void;
  onSwitchToCustomer: () => void;
  onLoggedOut: () => void;
}

export function BusinessShell({
  isStaff,
  startOnboarding = false,
  theme,
  onToggleTheme,
  onSwitchToCustomer,
  onLoggedOut,
}: BusinessShellProps) {
  const db = useDb();
  const user = getCurrentUser(db);
  const ownedBusiness =
    db.businesses.find((b) => b.id === user?.businessId) ??
    db.businesses.find((b) => b.ownerId === user?.id) ??
    db.businesses[0];

  const [view, setView] = useState<BizView>(() =>
    startOnboarding ? { kind: "onboarding", edit: false } : { kind: "tab", tab: "home" },
  );
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set());
  const [aptFilter, setAptFilter] = useState<"all" | "pending" | AppointmentStatus>("all");
  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualPrefill, setManualPrefill] = useState<{ name: string; phone: string }>({ name: "", phone: "" });

  const staffMember = isStaff
    ? db.staff.find((s) => s.id === user?.staffId || s.userId === user?.id) ?? db.staff[0]
    : undefined;
  const canModify = !isStaff || Boolean(staffMember?.canManageAppointments);

  if (!ownedBusiness) {
    return (
      <BusinessOnboardingScreen
        onDone={() => setView({ kind: "tab", tab: "home" })}
        onCancel={onSwitchToCustomer}
      />
    );
  }

  const goTab = (tabId: string) => {
    setSeen((s) => new Set(s).add(view.kind === "tab" ? view.tab : view.kind));
    if (tabId === "appointments") setAptFilter("all");
    setView({ kind: "tab", tab: tabId as BizTab });
    window.scrollTo(0, 0);
  };

  const handleQuickNav = (dest: QuickDestination, filter?: "all" | "pending" | AppointmentStatus) => {
    setSeen((s) => new Set(s).add("home"));
    if (dest === "appointments") {
      setAptFilter(filter ?? "all");
      setView({ kind: "tab", tab: "appointments" });
    } else if (dest === "finance") {
      setView({ kind: "tab", tab: "finance" });
    } else if (dest === "services") {
      setView({ kind: "services" });
    } else if (dest === "schedule") {
      setView({ kind: "schedule" });
    } else if (dest === "staff") {
      setView({ kind: "staff" });
    } else if (dest === "packages") {
      setView({ kind: "packages" });
    }
    window.scrollTo(0, 0);
  };

  const viewKey = view.kind === "tab" ? `tab-${view.tab}` : view.kind;
  const entering = !seen.has(view.kind === "tab" ? view.tab : view.kind);
  const fallbackFade = !supportsViewTransitions && seen.size > 0;

  return (
    <>
      <div key={viewKey} data-enter={entering} className={fallbackFade ? "animate-screen" : undefined}>
        {view.kind === "tab" && view.tab === "home" && (
          <ManageScreen
            entering={entering}
            businessId={ownedBusiness.id}
            isStaff={isStaff}
            staffId={staffMember?.id}
            canStaffManage={canModify}
            onBack={onSwitchToCustomer}
            onOpenNotifications={() => {
              setSeen((s) => new Set(s).add("home"));
              setView({ kind: "notifications" });
            }}
            onNavigate={handleQuickNav}
            onOpenAppointment={(apt) => setSelectedApt(apt)}
            onOpenManualBooking={() => {
              setManualPrefill({ name: "", phone: "" });
              setManualOpen(true);
            }}
            onEditBusiness={() => setView({ kind: "onboarding", edit: true })}
          />
        )}

        {view.kind === "tab" && view.tab === "appointments" && (
          <AppointmentsManageScreen
            businessId={ownedBusiness.id}
            isStaff={isStaff}
            staffId={staffMember?.id}
            canModify={canModify}
            initialFilter={aptFilter}
            onOpenManualBooking={() => {
              setManualPrefill({ name: "", phone: "" });
              setManualOpen(true);
            }}
            onOpenDetail={(apt) => setSelectedApt(apt)}
          />
        )}

        {view.kind === "tab" && view.tab === "customers" && !isStaff && (
          <CustomersManageScreen
            businessId={ownedBusiness.id}
            onBookForCustomer={(name, phone) => {
              setManualPrefill({ name, phone });
              setManualOpen(true);
            }}
          />
        )}

        {view.kind === "tab" && view.tab === "finance" && !isStaff && (
          <FinanceManageScreen
            businessId={ownedBusiness.id}
            onOpenPackages={() => setView({ kind: "packages" })}
          />
        )}

        {view.kind === "tab" && view.tab === "schedule" && (
          <ScheduleManageScreen
            businessId={ownedBusiness.id}
            isStaff={isStaff}
            canModify={canModify}
            onBack={() => goTab("home")}
          />
        )}

        {view.kind === "tab" && view.tab === "settings" && (
          <BusinessSettingsScreen
            businessId={ownedBusiness.id}
            isStaff={isStaff}
            theme={theme}
            onToggleTheme={onToggleTheme}
            onEditBusiness={() => setView({ kind: "onboarding", edit: true })}
            onCreateBusiness={() => setView({ kind: "onboarding", edit: false })}
            onSwitchToCustomer={onSwitchToCustomer}
            onLoggedOut={onLoggedOut}
          />
        )}

        {view.kind === "services" && (
          <ServicesManageScreen businessId={ownedBusiness.id} onBack={() => goTab("home")} />
        )}

        {view.kind === "schedule" && (
          <ScheduleManageScreen
            businessId={ownedBusiness.id}
            isStaff={isStaff}
            canModify={canModify}
            onBack={() => goTab("home")}
          />
        )}

        {view.kind === "staff" && !isStaff && (
          <StaffManageScreen businessId={ownedBusiness.id} onBack={() => goTab("home")} />
        )}

        {view.kind === "packages" && !isStaff && (
          <PackagesScreen businessId={ownedBusiness.id} onBack={() => goTab("home")} />
        )}

        {view.kind === "notifications" && (
          <NotificationsScreen role={isStaff ? "staff" : "business"} onBack={() => goTab("home")} />
        )}

        {view.kind === "onboarding" && (
          <BusinessOnboardingScreen
            existingBusiness={view.edit ? ownedBusiness : undefined}
            onDone={() => goTab("home")}
            onCancel={() => goTab("home")}
          />
        )}
      </div>

      {view.kind === "tab" && (
        <BottomNav
          label={t("manage.nav.label")}
          items={isStaff ? staffNavItems : ownerNavItems}
          value={view.tab}
          onChange={goTab}
        />
      )}

      <AppointmentActionSheet
        appointment={selectedApt}
        onClose={() => setSelectedApt(null)}
        canModify={canModify}
      />

      <ManualBookingSheet
        key={`${manualOpen}-${manualPrefill.name}`}
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        businessId={ownedBusiness.id}
        lockedStaffId={isStaff ? staffMember?.id : undefined}
        initialCustomerName={manualPrefill.name}
        initialCustomerPhone={manualPrefill.phone}
      />
    </>
  );
}
