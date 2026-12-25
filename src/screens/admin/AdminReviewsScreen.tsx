import { IconCheck, IconEyeOff, IconStarFilled } from "@tabler/icons-react";
import { named, question, useActions } from "@/components/admin/Actions";
import { Badge, Btn, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import { businessName, businessFilter } from "@/components/admin/Records";
import { a, dateTime, digits, fmt, option } from "@/components/admin/format";
import { go } from "@/components/admin/route";
import e from "@/i18n/entities.fa.json";
import { useCan } from "@/services/access";
import { moderate } from "@/services/reviews";
import { useDb } from "@/services/store";
import type { Review } from "@/types/domain";

const tones = { hidden: "red", pending: "orange", published: "green" } as const;
export function AdminReviewsScreen() {
  const db = useDb();
  const canEdit = useCan("reviews");
  const { confirm, edit } = useActions();
  const ops = (rows: Review[]) => {
    const commands: RowAction[] = [];
    if (!canEdit) return commands;
    const hidden = rows.filter((item) => item.moderation !== "published");
    const live = rows.filter((item) => item.moderation !== "hidden");
    if (hidden.length)
      commands.push({
        label: a.auditActions.approve,
        icon: IconCheck,
        run: () =>
          confirm({
            title: a.auditActions.approve,
            body: question(
              a.auditActions.approve,
              hidden.map((item) => item.customerName),
            ),
            run: () => moderate(hidden, true),
          }),
      });
    if (live.length)
      commands.push({
        label: a.auditActions.hide,
        danger: true,
        icon: IconEyeOff,
        run: () =>
          edit({
            title: a.auditActions.hide,
            danger: true,
            submit: a.auditActions.hide,
            intro:
              live.length === 1
                ? live[0].comment
                : question(
                    a.auditActions.hide,
                    live.map((r) => r.customerName),
                  ),
            fields: [{ ...named("reason", a.reason), type: "textarea" }],
            confirm: question(
              a.auditActions.hide,
              live.map((item) => item.customerName),
            ),
            save: (v) => moderate(live, false, v.reason),
          }),
      });
    return commands;
  };
  const pending = db.reviews.filter((r) => r.moderation === "pending");
  return (
    <Page
      action={
        <Btn tone="solid" icon={IconCheck} onClick={() => go("reviews", { status: "pending" })}>
          {a.pendingReviews} ({fmt(pending.length)})
        </Btn>
      }
    >
      <DataTable
        title={a.nav.reviews}
        rows={[...db.reviews].sort((x, y) => Date.parse(y.createdAt) - Date.parse(x.createdAt))}
        date={(r) => r.createdAt}
        actions={(r) => ops([r])}
        bulk={ops}
        filters={[
          businessFilter(db),
          {
            key: "status",
            label: a.status,
            value: (r) => r.moderation!,
            options: (["published", "hidden", "pending"] as const).map((k) => option(k, e[k])),
          },
          {
            key: "rating",
            label: e.stars,
            value: (r) => String(r.rating),
            options: [1, 2, 3, 4, 5].map((n) => option(String(n), fmt(n))),
          },
        ]}
        columns={[
          {
            key: "customer",
            label: a.customer,
            value: (r) => r.customerName,
            render: (r) => <Identity name={r.customerName} photo={r.customerAvatarUrl} />,
          },
          { key: "business", label: a.business, value: (r) => businessName(db, r.businessId) },
          { key: "comment", label: e.text, value: (r) => digits(r.comment), wrap: true },
          {
            key: "rating",
            label: e.stars,
            value: (r) => r.rating,
            render: (r) => (
              <span className="inline-flex items-center gap-1">
                <IconStarFilled className="icon-sm text-rating" />
                {fmt(r.rating)}
              </span>
            ),
          },
          {
            key: "status",
            label: a.status,
            value: (r) => e[r.moderation!],
            render: (r) => <Badge tone={tones[r.moderation!]}>{e[r.moderation!]}</Badge>,
          },
          {
            key: "at",
            secondary: true,
            label: a.date,
            value: (r) => dateTime(r.createdAt),
            sort: (r) => Date.parse(r.createdAt),
          },
        ]}
        detail={(r) => (
          <Info
            items={[
              [a.customer, r.customerName],
              [a.business, businessName(db, r.businessId)],
              [a.service, r.serviceName],
              [e.stars, fmt(r.rating)],
              [e.text, r.comment],
              [a.status, e[r.moderation!]],
              [a.reason, r.hideReason],
              [a.created, dateTime(r.createdAt)],
            ]}
          />
        )}
      />
    </Page>
  );
}
