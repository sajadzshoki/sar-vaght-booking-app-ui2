import { IconCheck, IconCrown } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { t } from "@/i18n";
import { formatNumber, formatPercent } from "@/lib/format";
import { businessService } from "@/services/api";
import { useDb } from "@/services/store";

interface PackagesScreenProps {
  businessId: string;
  onBack: () => void;
}

export function PackagesScreen({ businessId, onBack }: PackagesScreenProps) {
  const db = useDb();
  const business = db.businesses.find((b) => b.id === businessId);
  const packages = db.packages.filter((p) => p.active);

  if (!business) return null;

  const activePkg = business.activePackageId
    ? db.packages.find((p) => p.id === business.activePackageId)
    : undefined;

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("manage.packagesPage.title")} onBack={onBack} />

      <Card className="flex flex-col gap-2 p-4">
        <span className="text-small text-text-muted">{t("manage.packagesPage.currentStatus")}</span>
        <p className="text-body font-bold text-text">
          {activePkg && business.packageStatus === "active"
            ? t("manage.packagesPage.activeUntil", { name: activePkg.name })
            : t("manage.packagesPage.noPackage", { percent: formatPercent(business.commissionRate) })}
        </p>
      </Card>

      <ListState
        isEmpty={packages.length === 0}
        skeleton="cards"
        emptyIcon={IconCrown}
        emptyTitle={t("manage.packagesPage.emptyTitle")}
        emptySubtitle={t("manage.packagesPage.emptySubtitle")}
      >
        <ul className="flex flex-col gap-3">
          {packages.map((pkg) => {
            const isCurrent = business.activePackageId === pkg.id && business.packageStatus === "active";
            return (
              <li key={pkg.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-title text-text">{pkg.name}</h2>
                      <p className="text-small text-text-muted">{pkg.description}</p>
                    </div>
                    <StatusBadge tone="primary">
                      {t("common.days", { count: formatNumber(pkg.durationDays) })}
                    </StatusBadge>
                  </div>

                  <ul className="flex flex-col gap-1.5">
                    {pkg.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2 text-small text-text">
                        <IconCheck className="icon-sm text-success" aria-hidden="true" />
                        {feat}
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                    <span className="text-section text-primary">
                      {t("common.price", { amount: formatNumber(pkg.price) })}
                    </span>
                    <Button
                      variant={isCurrent ? "soft" : "cta"}
                      size="sm"
                      disabled={isCurrent}
                      onClick={() => businessService.activatePackage(business.id, pkg.id)}
                    >
                      {t(isCurrent ? "manage.packagesPage.activeBtn" : "manage.packagesPage.activateBtn")}
                    </Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </ListState>
    </main>
  );
}
