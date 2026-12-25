import { IconBell, IconCheck } from "@tabler/icons-react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { StatusBadge } from "@/components/base/StatusBadge";
import { ListState } from "@/components/shared/ListState";
import { PageHeader } from "@/components/shared/PageHeader";
import { t } from "@/i18n";
import { formatJalaliDayMonth, formatTime } from "@/lib/format";
import { notificationService } from "@/services/api";
import { getNotificationsForSession } from "@/services/queries";
import { getCurrentUser, useDb } from "@/services/store";
import type { Role } from "@/types/domain";
import { cn } from "@/utils/cn";

interface NotificationsScreenProps {
  role: Role;
  onBack: () => void;
}

export function NotificationsScreen({ role, onBack }: NotificationsScreenProps) {
  const db = useDb();
  const user = getCurrentUser(db);
  const items = getNotificationsForSession(db, role, user);
  const hasUnread = items.some((item) => !item.read);

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader
        title={t("notifications.title")}
        onBack={onBack}
        trailing={
          hasUnread && (
            <Button
              variant="soft"
              size="sm"
              iconStart={<IconCheck className="icon-sm" aria-hidden="true" />}
              onClick={() => notificationService.markAllRead(role, user?.id)}
            >
              {t("notifications.markAllRead")}
            </Button>
          )
        }
      />

      <ListState
        isEmpty={items.length === 0}
        skeleton="cards"
        emptyIcon={IconBell}
        emptyTitle={t("notifications.emptyTitle")}
        emptySubtitle={t("notifications.emptySubtitle")}
      >
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => notificationService.markRead(item.id)}
                className="pressable block w-full text-start"
              >
                <Card className={cn("flex flex-col gap-1.5 p-3.5", !item.read && "border-primary")}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {!item.read && <span className="size-2 shrink-0 rounded-full bg-accent" />}
                      <h2 className="text-body font-bold text-text">{item.title}</h2>
                    </div>
                    <StatusBadge tone={item.read ? "muted" : "primary"}>
                      {formatJalaliDayMonth(item.createdAt)} • {formatTime(item.createdAt)}
                    </StatusBadge>
                  </div>
                  <p className="text-pretty text-small text-text-muted">{item.body}</p>
                </Card>
              </button>
            </li>
          ))}
        </ul>
      </ListState>
    </main>
  );
}
