import { IconArrowLeft, IconCopy, IconDiscount } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { t } from "@/i18n";
import { formatNumber, formatPercent } from "@/lib/format";
import { pushToast, useDb } from "@/services/store";

interface OffersScreenProps {
  onBack: () => void;
  onExploreCategory: (categoryId: string) => void;
}

export function OffersScreen({ onBack, onExploreCategory }: OffersScreenProps) {
  const db = useDb();
  const activeCampaigns = db.campaigns.filter((c) => c.active);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    pushToast({ title: t("offers.copied", { code }), tone: "success" });
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("offers.title")} subtitle={t("offers.subtitle")} onBack={onBack} />

      <ListState
        isEmpty={activeCampaigns.length === 0}
        skeleton="cards"
        emptyIcon={IconDiscount}
        emptyTitle={t("offers.emptyTitle")}
        emptySubtitle={t("offers.emptySubtitle")}
      >
        <ul className="flex flex-col gap-3">
          {activeCampaigns.map((camp) => {
            const remaining = Math.max(camp.maxRedemptions - camp.usedCount, 0);
            const full = remaining === 0;
            return (
              <li key={camp.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-title text-primary">{camp.title}</h2>
                      <p className="text-body text-text-muted">{camp.subtitle}</p>
                    </div>
                    <StatusBadge tone={full ? "danger" : "success"}>
                      {formatPercent(camp.discountPercent)}
                    </StatusBadge>
                  </div>

                  <div className="flex items-center justify-between rounded-md bg-surface-2 px-3 py-2">
                    <span className="text-small text-text-muted">
                      {full
                        ? t("offers.full")
                        : t("offers.remaining", {
                            remaining: formatNumber(remaining),
                            total: formatNumber(camp.maxRedemptions),
                          })}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCode(camp.code)}
                      className="pressable inline-flex items-center gap-1.5 text-small font-bold text-primary"
                    >
                      <IconCopy className="icon-sm" aria-hidden="true" />
                      {camp.code}
                    </button>
                  </div>

                  <Button
                    variant="cta"
                    block
                    spread
                    disabled={full}
                    onClick={() => onExploreCategory(camp.categoryId)}
                    iconEnd={<IconArrowLeft className="icon-md" aria-hidden="true" />}
                  >
                    {t("offers.bookWithOffer")}
                  </Button>
                </Card>
              </li>
            );
          })}
        </ul>
      </ListState>
    </main>
  );
}
