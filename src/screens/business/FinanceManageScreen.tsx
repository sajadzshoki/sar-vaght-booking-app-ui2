import { IconArrowLeft, IconCrown, IconTrendingUp, IconWallet } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { Sparkline } from "@/components/base/Sparkline";
import { StatusBadge } from "@/components/base/StatusBadge";
import { FormField } from "@/components/shared/FormField";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SelectField } from "@/components/shared/SelectField";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatNumber, formatPercent } from "@/lib/format";
import { businessService } from "@/services/api";
import { getBusinessStats } from "@/services/queries";
import { useDb } from "@/services/store";
import type { PaymentPolicy } from "@/types/domain";

interface FinanceManageScreenProps {
  businessId: string;
  onBack?: () => void;
  onOpenPackages: () => void;
}

export function FinanceManageScreen({ businessId, onBack, onOpenPackages }: FinanceManageScreenProps) {
  const db = useDb();
  const business = db.businesses.find((b) => b.id === businessId);
  const [policy, setPolicy] = useState<PaymentPolicy>(business?.paymentPolicy ?? "deposit");
  const [depositPercent, setDepositPercent] = useState(business?.paymentPolicy === "deposit" ? business.depositPercent : db.terms.defaultDeposit);

  if (!business) return null;

  const stats = getBusinessStats(db, business.id);
  const activePkg = business.activePackageId
    ? db.packages.find((p) => p.id === business.activePackageId)
    : undefined;
  const txs = db.transactions.filter((tx) => tx.businessId === business.id);

  const handleSavePolicy = (nextPolicy: PaymentPolicy, nextDeposit: number) => {
    setPolicy(nextPolicy);
    setDepositPercent(nextDeposit);
    businessService.updatePaymentPolicy(business.id, nextPolicy, nextDeposit);
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("manage.financePage.title")} onBack={onBack} />

      <Card className="flex items-center gap-3 p-4">
        <div className="shrink-0">
          <div className="flex items-center gap-1.5">
            <IconTrendingUp className="icon-md text-primary" aria-hidden="true" />
            <span className="text-body text-text-muted">{t("manage.income.title")}</span>
          </div>
          <p className="mt-1 flex items-baseline gap-1.5 text-text">
            <span className="text-figure">{formatNumber(stats.monthlyIncome)}</span>
            <span className="text-body font-bold">{t("common.currency")}</span>
          </p>
        </div>
        <Sparkline
          series={[...business.monthlySeries.slice(0, -1), stats.monthlyIncome]}
          label={t("manage.income.chart")}
          className="h-auto min-w-0 flex-1"
        />
      </Card>

      <Card className="flex flex-col gap-2.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-small text-text-muted">{t("manage.financePage.billingModelLabel")}</span>
          <StatusBadge tone={business.billingModel === "package" ? "success" : "info"}>
            {business.billingModel === "package" && activePkg
              ? t("manage.financePage.packageModel", { name: activePkg.name })
              : t("manage.financePage.commissionModel", { percent: formatPercent(business.commissionRate) })}
          </StatusBadge>
        </div>
        <Button
          variant="soft"
          size="sm"
          onClick={onOpenPackages}
          iconStart={<IconCrown className="icon-sm text-accent" aria-hidden="true" />}
          iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}
        >
          {t("manage.upgrade.action")}
        </Button>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-section text-text">{t("manage.financePage.policyTitle")}</h2>
        <div className="flex flex-wrap gap-2">
          {(["none", "deposit", "full"] as const).map((p) => (
            <Chip
              key={p}
              selected={policy === p}
              onClick={() => handleSavePolicy(p, depositPercent)}
            >
              {t(
                p === "none"
                  ? "manage.financePage.policyNone"
                  : p === "deposit"
                    ? "manage.financePage.policyDeposit"
                    : "manage.financePage.policyFull",
              )}
            </Chip>
          ))}
        </div>
        {policy === "deposit" && (
          <FormField label={t("manage.financePage.depositPercentLabel")}>
            <SelectField
              value={depositPercent}
              onChange={(e) => handleSavePolicy("deposit", Number(e.target.value))}
            >
              {Array.from({length:db.terms.maxDeposit-db.terms.minDeposit+1},(_,i)=>db.terms.minDeposit+i).map((pct) => (
                <option key={pct} value={pct}>
                  {formatPercent(pct)}
                </option>
              ))}
            </SelectField>
          </FormField>
        )}
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-section text-text">{t("manage.financePage.paymentsTitle")}</h2>
        <ListState
          isEmpty={txs.length === 0}
          skeleton="cards"
          emptyIcon={IconWallet}
          emptyTitle={t("manage.financePage.emptyTitle")}
          emptySubtitle={t("manage.financePage.emptySubtitle")}
        >
          <ul className="flex flex-col gap-2">
            {txs.map((tx) => (
              <li key={tx.id}>
                <Card className="flex flex-col gap-1.5 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-body font-bold text-text">{tx.description}</span>
                    <span className="shrink-0 text-body font-bold text-primary">
                      {t("common.price", { amount: formatNumber(tx.amount) })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-small text-text-muted">
                    <span>{formatJalaliDayMonth(tx.createdAt)}</span>
                    <span>
                      {tx.type === "booking_payment"
                        ? t("manage.financePage.netAmount", {
                            amount: t("common.price", { amount: formatNumber(tx.businessNet) }),
                          })
                        : t("manage.financePage.feeAmount", {
                            amount: t("common.price", { amount: formatNumber(tx.platformFee) }),
                          })}
                    </span>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </ListState>
      </section>
    </main>
  );
}
