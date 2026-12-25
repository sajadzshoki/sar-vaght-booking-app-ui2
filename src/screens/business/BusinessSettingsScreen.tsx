import {
  IconBuildingStore,
  IconEdit,
  IconLogout,
  IconMoon,
  IconPlus,
  IconSun,
  IconUser,
} from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { PageHeader } from "@/components/shared/PageHeader";
import { ToggleSwitch } from "@/components/shared/ToggleSwitch";
import { t } from "@/i18n";
import type { Theme } from "@/lib/useTheme";
import { authService, businessService } from "@/services/api";
import { getCurrentUser, useDb } from "@/services/store";

interface BusinessSettingsScreenProps {
  businessId: string;
  isStaff: boolean;
  theme: Theme;
  onToggleTheme: () => void;
  onEditBusiness: () => void;
  onCreateBusiness: () => void;
  onSwitchToCustomer: () => void;
  onLoggedOut: () => void;
}

export function BusinessSettingsScreen({
  businessId,
  isStaff,
  theme,
  onToggleTheme,
  onEditBusiness,
  onCreateBusiness,
  onSwitchToCustomer,
  onLoggedOut,
}: BusinessSettingsScreenProps) {
  const db = useDb();
  const user = getCurrentUser(db);
  const ownedBusinesses = db.businesses.filter((b) => b.ownerId === user?.id || b.id === businessId);

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("manage.settingsPage.title")} />

      {!isStaff && (
        <Card className="flex flex-col gap-3 p-4">
          {ownedBusinesses.length > 1 && (
            <div className="flex flex-col gap-2">
              <span className="text-small font-bold text-text-muted">{t("manage.settingsPage.switchBusiness")}</span>
              <div className="flex flex-wrap gap-2">
                {ownedBusinesses.map((b) => (
                  <Chip
                    key={b.id}
                    selected={b.id === businessId}
                    icon={<IconBuildingStore className="icon-sm text-primary" aria-hidden="true" />}
                    onClick={() => businessService.switchActiveBusiness(b.id)}
                  >
                    {b.name}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <Button
            variant="primary"
            block
            onClick={onEditBusiness}
            iconStart={<IconEdit className="icon-md" aria-hidden="true" />}
          >
            {t("manage.settingsPage.editInfoBtn")}
          </Button>
          <Button
            variant="soft"
            block
            onClick={onCreateBusiness}
            iconStart={<IconPlus className="icon-md" aria-hidden="true" />}
          >
            {t("manage.settingsPage.createNewBtn")}
          </Button>
        </Card>
      )}

      <Card className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2.5">
          {theme === "dark" ? (
            <IconMoon className="icon-md text-primary" aria-hidden="true" />
          ) : (
            <IconSun className="icon-md text-primary" aria-hidden="true" />
          )}
          <div>
            <p className="text-body font-bold text-text">{t("profile.themeLabel")}</p>
            <p className="text-small text-text-muted">{t(theme === "dark" ? "profile.themeDark" : "profile.themeLight")}</p>
          </div>
        </div>
        <ToggleSwitch checked={theme === "dark"} onChange={onToggleTheme} label={t("profile.themeLabel")} />
      </Card>

      <Button
        variant="soft"
        block
        onClick={onSwitchToCustomer}
        iconStart={<IconUser className="icon-md text-primary" aria-hidden="true" />}
      >
        {t("manage.settingsPage.switchToCustomer")}
      </Button>

      <Button
        variant="soft"
        block
        onClick={() => {
          authService.logout();
          onLoggedOut();
        }}
        iconStart={<IconLogout className="icon-md text-danger" aria-hidden="true" />}
      >
        {t("manage.settingsPage.logout")}
      </Button>
    </main>
  );
}
