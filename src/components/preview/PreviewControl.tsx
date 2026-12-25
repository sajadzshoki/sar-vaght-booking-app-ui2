import {
  IconAdjustmentsHorizontal,
  IconBuildingStore,
  IconLogin,
  IconMapPin,
  IconMoon,
  IconRefresh,
  IconShieldCheck,
  IconSun,
  IconUser,
  IconUsers,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import { t, type MessageKey } from "@/i18n";
import a from "@/i18n/admin.fa.json";
import type { Theme } from "@/lib/useTheme";
import { devService, customerService } from "@/services/api";
import { setListSimMode, useDb, useListSimMode, type ListSimMode } from "@/services/store";
import type { Role } from "@/types/domain";
import { cn } from "@/utils/cn";

const roles: { id: Role; labelKey: MessageKey; icon: Icon }[] = [
  { id: "customer", labelKey: "preview.roles.customer", icon: IconUser },
  { id: "business", labelKey: "preview.roles.business", icon: IconBuildingStore },
  { id: "staff", labelKey: "preview.roles.staff", icon: IconUsers },
  { id: "admin", labelKey: "preview.roles.admin", icon: IconShieldCheck },
];

const listModes: { id: ListSimMode; labelKey: MessageKey }[] = [
  { id: "normal", labelKey: "preview.listStates.normal" },
  { id: "loading", labelKey: "preview.listStates.loading" },
  { id: "error", labelKey: "preview.listStates.error" },
];

const itemClass = "flex min-h-9 w-full items-center gap-2 rounded-sm px-2.5 text-small text-on-tool";

interface PreviewControlProps {
  activeRole: Role | null;
  onSelectRole: (role: Role) => void;
  onOpenAuth: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  onSwitchAdmin?: (id: string) => void;
  onReset?: () => void;
}

/**
 * Unobtrusive dev panel (not part of the app design):
 * switch role, open OTP login, change city, toggle theme, simulate list states, reset data.
 */
export function PreviewControl({
  activeRole,
  onSelectRole,
  onOpenAuth,
  theme,
  onToggleTheme,
  onSwitchAdmin,
  onReset,
}: PreviewControlProps) {
  const [open, setOpen] = useState(false);
  const db = useDb();
  const simMode = useListSimMode();
  const ThemeIcon = theme === "dark" ? IconSun : IconMoon;
  const activeCities = db.cities.filter((c) => c.active);

  const admin = activeRole === "admin";
  return (
    <aside
      aria-label={t("preview.label")}
      className={cn("vt-tool", !admin && "fixed end-0 top-1/2 z-50 -translate-y-1/2")}
    >
      {admin && (
        <button
          type="button"
          title={t("preview.label")}
          aria-label={t("preview.open")}
          onClick={() => setOpen(!open)}
          className="pressable grid size-10 place-items-center rounded-control text-text-muted hover:bg-tint hover:text-primary"
        >
          <IconAdjustmentsHorizontal className="icon-md" />
        </button>
      )}
      {open ? (
        <div
          className={cn(
            "me-2 flex max-h-dvh w-52 flex-col gap-2 overflow-y-auto rounded-md bg-tool p-2 text-on-tool shadow-float",
            admin && "fixed end-2 top-1/2 z-50 -translate-y-1/2",
          )}
        >
          <div className="flex items-center justify-between border-b border-on-tool/15 pb-1.5">
            <span className="text-small font-bold">{t("preview.label")}</span>
            <button
              type="button"
              aria-label={t("preview.close")}
              onClick={() => setOpen(false)}
              className="flex size-7 items-center justify-center rounded-sm hover:bg-tool-active"
            >
              <IconX className="icon-sm" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="px-2 text-small opacity-70">{t("preview.roleTitle")}</span>
            {roles.map(({ id, labelKey, icon: RoleIcon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={activeRole === id}
                onClick={() => {
                  setOpen(false);
                  onSelectRole(id);
                }}
                className={cn(itemClass, activeRole === id && "bg-tool-active font-bold")}
              >
                <RoleIcon className="icon-sm" aria-hidden="true" />
                {t(labelKey)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={activeRole === null}
              onClick={() => {
                setOpen(false);
                onOpenAuth();
              }}
              className={cn(itemClass, activeRole === null && "bg-tool-active font-bold")}
            >
              <IconLogin className="icon-sm" aria-hidden="true" />
              {t("preview.authScreen")}
            </button>
          </div>

          {onSwitchAdmin && (
            <label className="flex flex-col gap-1 px-1 text-small">
              {a.switchAdmin}
              <select
                className="min-h-9 rounded-sm bg-tool-active p-1"
                value={db.currentUserId ?? ""}
                onChange={(e) => {
                  setOpen(false);
                  onSwitchAdmin(e.target.value);
                }}
              >
                {db.users
                  .filter((u) => u.role === "admin" && !u.blocked)
                  .map((u) => (
                    <option className="bg-surface text-text" key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <div className="flex flex-col gap-1 border-t border-on-tool/15 pt-1.5">
            <span className="flex items-center gap-1 px-2 text-small opacity-70">
              <IconMapPin className="icon-sm" aria-hidden="true" />
              {t("preview.cityTitle")}
            </span>
            <select
              aria-label={t("preview.cityTitle")}
              value={db.selectedCityId}
              onChange={(e) => customerService.setLocation(e.target.value, null)}
              className="min-h-9 w-full rounded-sm bg-tool-active px-2 text-small text-on-tool outline-none"
            >
              {activeCities.map((city) => (
                <option key={city.id} value={city.id} className="bg-surface text-text">
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1 border-t border-on-tool/15 pt-1.5">
            <span className="px-2 text-small opacity-70">{t("preview.listStateTitle")}</span>
            <div className="grid grid-cols-3 gap-1">
              {listModes.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={simMode === mode.id}
                  onClick={() => setListSimMode(mode.id)}
                  className={cn(
                    "min-h-8 rounded-sm px-1 text-small",
                    simMode === mode.id ? "bg-tool-active font-bold" : "opacity-75",
                  )}
                >
                  {t(mode.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-0.5 border-t border-on-tool/15 pt-1.5">
            <button type="button" onClick={onToggleTheme} className={itemClass}>
              <ThemeIcon className="icon-sm" aria-hidden="true" />
              {t(theme === "dark" ? "preview.light" : "preview.dark")}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                (onReset ?? devService.resetAll)();
              }}
              className={itemClass}
            >
              <IconRefresh className="icon-sm" aria-hidden="true" />
              {t("preview.resetData")}
            </button>
          </div>
        </div>
      ) : (
        !admin && (
          <button
            type="button"
            aria-label={t("preview.open")}
            onClick={() => setOpen(true)}
            className="flex size-11 items-center justify-end text-on-tool"
          >
            <span className="flex h-11 w-6 items-center justify-center rounded-s-md bg-tool">
              <IconAdjustmentsHorizontal className="icon-sm" aria-hidden="true" />
            </span>
          </button>
        )
      )}
    </aside>
  );
}
