import { IconCalendarPlus, IconUsers } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { ListRow } from "@/components/base/ListRow";
import { Thumb } from "@/components/base/Thumb";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { t } from "@/i18n";
import { formatDigits, formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { useDb } from "@/services/store";

interface CustomersManageScreenProps {
  businessId: string;
  onBookForCustomer: (name: string, phone: string) => void;
}

export function CustomersManageScreen({ businessId, onBookForCustomer }: CustomersManageScreenProps) {
  const db = useDb();
  const map = new Map<
    string,
    { key: string; name: string; phone: string; avatarUrl: string; count: number; totalSpent: number }
  >();

  for (const apt of db.appointments) {
    if (apt.businessId !== businessId) continue;
    const key = apt.customerPhone || apt.customerName;
    const prev = map.get(key);
    const spent = apt.status !== "cancelled" ? apt.finalPrice : 0;
    if (prev) {
      prev.count += 1;
      prev.totalSpent += spent;
    } else {
      map.set(key, {
        key,
        name: apt.customerName,
        phone: apt.customerPhone,
        avatarUrl: apt.customerAvatarUrl,
        count: 1,
        totalSpent: spent,
      });
    }
  }

  const customers = [...map.values()];

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("manage.customersPage.title")} />

      <ListState
        isEmpty={customers.length === 0}
        skeleton="rows"
        emptyIcon={IconUsers}
        emptyTitle={t("manage.customersPage.emptyTitle")}
        emptySubtitle={t("manage.customersPage.emptySubtitle")}
      >
        <ul className="flex flex-col gap-2">
          {customers.map((c) => (
            <li key={c.key}>
              <ListRow
                leading={<Thumb src={mediaUrl(c.avatarUrl)} size="sm" />}
                title={c.name}
                subtitle={`${formatDigits(c.phone)} • ${t("manage.customersPage.visits", { count: formatNumber(c.count) })}`}
                trailing={
                  <Button
                    variant="soft"
                    size="sm"
                    onClick={() => onBookForCustomer(c.name, c.phone)}
                    iconStart={<IconCalendarPlus className="icon-sm" aria-hidden="true" />}
                  >
                    {t("manage.customersPage.bookAgain")}
                  </Button>
                }
              />
            </li>
          ))}
        </ul>
      </ListState>
    </main>
  );
}
