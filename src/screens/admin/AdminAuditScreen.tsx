import { IconCalendarEvent } from "@tabler/icons-react";
import { Btn, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable } from "@/components/admin/DataTable";
import { a, preciseDateTime, dayKey, digits, option } from "@/components/admin/format";
import { go } from "@/components/admin/route";
import s from "@/i18n/system.fa.json";
import { t } from "@/i18n";
import { useDb } from "@/services/store";
import { areas } from "@/types/admin";

export function AdminAuditScreen() {
  const db = useDb();
  const managers = db.users.filter((u) => u.role === "admin");
  const today = dayKey(db.serverTime);
  return (
    <Page
      action={
        <Btn icon={IconCalendarEvent} tone="solid" onClick={() => go("audit", { from: today, to: today })}>
          {t("common.today")}
        </Btn>
      }
    >
      <DataTable
        title={s.entries}
        rows={db.audit}
        date={(r) => r.at}
        filters={[
          { key: "actor", label: s.actor, options: managers, value: (r) => r.actorId },
          {
            key: "section",
            label: s.section,
            options: areas.map((k) => option(k, a.nav[k])),
            value: (r) => r.area,
          },
          {
            key: "action",
            label: s.change,
            options: Object.entries(a.auditActions).map(([k, v]) => option(k, v)),
            value: (r) => r.action,
          },
        ]}
        columns={[
          { key: "when", label: s.entryDate, value: (r) => preciseDateTime(r.at), sort: (r) => Date.parse(r.at) },
          {
            key: "user",
            label: s.actor,
            value: (r) => r.actor,
            render: (r) => <Identity name={r.actor} photo={managers.find((u) => u.id === r.actorId)?.avatarUrl} />,
          },
          { key: "area", label: s.section, value: (r) => a.nav[r.area] },
          { key: "action", label: s.change, value: (r) => a.auditActions[r.action] },
          {
            key: "target",
            label: s.target,
            value: (r) => digits(r.target),
            wrap: true,
            render: (r) => <span className="line-clamp-2">{digits(r.target)}</span>,
          },
          {
            key: "summary",
            secondary: true,
            label: s.summary,
            value: (r) => digits(r.description),
            wrap: true,
            render: (r) => <span className="line-clamp-2 text-quiet">{digits(r.description) || a.none}</span>,
          },
        ]}
        name={(r) => a.auditActions[r.action]}
        detail={(r) => (
          <Info
            items={[
              [s.actor, r.actor],
              [s.entryDate, preciseDateTime(r.at)],
              [s.section, a.nav[r.area]],
              [s.change, a.auditActions[r.action]],
              [s.target, digits(r.target)],
              [s.summary, digits(r.description)],
            ]}
          />
        )}
      />
    </Page>
  );
}
