import {
  IconBell,
  IconCheck,
  IconEdit,
  IconList,
  IconMail,
  IconPlus,
  IconPower,
  IconRefresh,
  IconSend,
} from "@tabler/icons-react";
import {
  asFlag,
  choice,
  flag,
  multi,
  named,
  question,
  useActions,
  type FormSpec,
  type Values,
} from "@/components/admin/Actions";
import { ActiveBadge, AdminTabs, Badge, Btn, Heading, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import { a, activeOptions, activeValue, dateTime, digits, fmt, option, template } from "@/components/admin/format";
import { go, showTab, useRoute } from "@/components/admin/route";
import m from "@/i18n/messaging.fa.json";
import { t } from "@/i18n";
import { useCan } from "@/services/access";
import {
  events,
  hasConflict,
  markRead,
  messageFor,
  NOTIFICATION_EVENTS,
  reachable,
  renderTemplate,
  retryFailed,
  roles,
  saveTemplate,
  sendManual,
  toggleMessaging,
  validText,
} from "@/services/notificationRegistry";
import { getCurrentUser, useDb } from "@/services/store";
import type { MessageTemplate } from "@/types/admin";
import type { AppNotification, NotificationEventType, Role, SarVaghtDb, User } from "@/types/domain";

const tabs = (["events", "templates", "recipients", "log"] as const).map((k) => option(k, m[k]));
const labels = events.map((k) => option(k, m.labels[k]));
const groupOptions = roles.map((k) => option(k, m.groups[k]));
const variableNames = (event: NotificationEventType) =>
  NOTIFICATION_EVENTS[event].variables.map((k) => `{${m.tokens[k]}}`).join("  ");
const groupText = (groups: Role[]) => groups.map((g) => m.groups[g]).join(t("common.separator"));
const translated = (text: string) =>
  renderTemplate(
    text,
    Object.fromEntries(Object.entries(m.tokens).map(([k, v]) => [k, `{${v}}`])) as typeof m.sample,
  );

function templateForm(db: SarVaghtDb, item?: MessageTemplate, forEvent?: NotificationEventType): FormSpec {
  const initialEvent = item?.event ?? forEvent ?? events[0];
  const read = (v: Values): MessageTemplate => ({
    id: item?.id ?? "",
    event: v.event as NotificationEventType,
    title: v.subject,
    body: v.body,
    active: !!v.active,
    recipients: multi(v.roles) as Role[],
  });
  return {
    title: item ? m.editTemplate : m.newTemplate,
    initial: {
      event: initialEvent,
      subject: translated(item?.title ?? ""),
      body: translated(item?.body ?? ""),
      active: asFlag(item?.active !== false),
      roles: item?.recipients.join(",") ?? "",
    },
    fields: [
      {
        ...choice(
          "event",
          m.event,
          labels.filter((opt) => opt.id !== "manual.sent"),
        ),
        reset: ["roles"],
      },
      {
        key: "roles",
        label: m.recipients,
        required: true,
        type: "multi",
        options: (v) =>
          (NOTIFICATION_EVENTS[v.event as NotificationEventType]?.roles ?? []).map((r) => option(r, m.groups[r])),
      },
      named("subject", a.title),
      { ...named("body", m.body), type: "textarea" },
      flag("active", a.enabled),
    ],
    extra: (v) => (
      <div className="flex flex-col gap-2 rounded-sm bg-canvas p-4 text-data">
        <span className="text-quiet">{m.variables}</span>
        <p className="font-bold text-primary">{v.event && variableNames(v.event as NotificationEventType)}</p>
        <b className="mt-2">{m.preview}</b>
        <p>{renderTemplate(v.subject)}</p>
        <p className="whitespace-pre-wrap wrap-anywhere text-quiet">{renderTemplate(v.body)}</p>
      </div>
    ),
    validate: (v) => {
      const row = read(v);
      if (!row.event) return {};
      return {
        subject: validText(v.subject, row.event) ? undefined : m.invalidVariable,
        body: validText(v.body, row.event) ? undefined : m.invalidVariable,
        roles: hasConflict(db.templates, row) ? m.duplicate : undefined,
      };
    },
    confirm: m.disableWarning,
    save: (v) => saveTemplate(read(v)),
  };
}

function sendForm(db: SarVaghtDb, targets?: User[]): FormSpec {
  const eligible = (targets ?? db.users).filter((u) => reachable(u, db));
  const audience = (v: Values) =>
    eligible.filter((u) => targets || (u.role === v.group && (v.to === "all" || v.to === u.id)));
  return {
    title: m.send,
    submit: m.send,
    initial: { group: "customer", to: "all" },
    fields: [
      ...(targets
        ? []
        : [
            { ...choice("group", m.audience, groupOptions), reset: ["to"] },
            choice("to", m.recipient, (v) => [
              option("all", m.everyone),
              ...eligible
                .filter((u) => u.role === v.group)
                .map((u) => option(u.id, `${u.name} / ${digits(u.phone)}`)),
            ]),
          ]),
      named("subject", a.title),
      { ...named("body", m.body), type: "textarea" },
    ],
    intro: targets?.map((u) => u.name).join(t("common.separator")),
    validate: (v) => ({ to: audience(v).length ? undefined : a.empty }),
    confirm: (v) => (
      <>
        {template(m.sendConfirm, { count: fmt(audience(v).length) })}
        <p className="mt-3 font-bold">{v.subject}</p>
        <p className="wrap-anywhere">{v.body}</p>
      </>
    ),
    save: (v) =>
      sendManual(
        audience(v).map((u) => u.id),
        v.subject,
        v.body,
      ),
  };
}

function SendLog({ user }: { user?: User }) {
  const db = useDb();
  const write = useCan("notifications");
  const { confirm, execute } = useActions();
  const own = getCurrentUser(db)!;
  const rows = user ? db.notifications.filter((n) => messageFor(n, user)) : db.notifications;
  const status = (r: AppNotification) => (r.status === "failed" ? "failed" : r.read ? "read" : "sent");
  const recipient = (r: AppNotification) =>
    db.users.find((u) => messageFor(r, u))?.name ?? m.groups[r.recipientRole];
  const ops = (items: AppNotification[]): RowAction[] => {
    if (!write) return [];
    const failed = items.filter((r) => r.status === "failed");
    const unread = items.filter((r) => !r.read && messageFor(r, own) && r.status !== "failed");
    const actions: RowAction[] = [];
    if (failed.length)
      actions.push({
        label: m.retry,
        icon: IconRefresh,
        run: () =>
          confirm({
            title: m.retry,
            body: question(m.retry, failed.map(recipient)),
            run: () => retryFailed(failed),
          }),
      });
    if (unread.length)
      actions.push({
        label: m.read,
        icon: IconCheck,
        run: () => execute(() => markRead(unread.map((n) => n.id))),
      });
    return actions;
  };
  return (
    <DataTable
      prefix={user ? "sub_" : ""}
      title={m.log}
      rows={rows}
      pageSize={user ? 5 : 10}
      date={(r) => r.createdAt}
      actions={(r) => ops([r])}
      bulk={ops}
      search={(r) => r.body}
      filters={[
        { key: "event", label: m.event, options: labels, value: (r) => r.eventType },
        { key: "recipient", label: m.audience, options: groupOptions, value: (r) => r.recipientRole },
        {
          key: "status",
          label: a.status,
          options: [option("sent", m.sent), option("failed", m.failed), option("read", m.read)],
          value: status,
        },
      ]}
      columns={[
        { key: "title", label: a.title, value: (r) => r.title, wrap: true },
        { key: "event", label: m.event, value: (r) => m.labels[r.eventType] },
        {
          key: "recipient",
          label: m.recipient,
          value: recipient,
          render: (r) => (
            <span>
              {recipient(r)}
              <small className="block text-small text-quiet">{m.groups[r.recipientRole]}</small>
            </span>
          ),
        },
        { key: "date", label: a.date, value: (r) => dateTime(r.createdAt), sort: (r) => Date.parse(r.createdAt) },
        {
          key: "status",
          label: a.status,
          value: (r) => m[status(r)],
          render: (r) => (
            <Badge tone={status(r) === "failed" ? "red" : r.read ? "blue" : "green"}>{m[status(r)]}</Badge>
          ),
        },
      ]}
      detail={(r) => (
        <Info
          items={[
            [a.title, r.title],
            [m.body, r.body],
            [m.event, m.labels[r.eventType]],
            [m.audience, m.groups[r.recipientRole]],
            [m.recipient, recipient(r)],
            [a.status, m[status(r)]],
            [a.date, dateTime(r.createdAt)],
          ]}
        />
      )}
    />
  );
}

export function AdminNotificationsScreen() {
  const db = useDb();
  const actor = getCurrentUser(db)!;
  const { query } = useRoute();
  const tab = tabs.find((r) => r.id === query.get("tab"))?.id ?? "events";
  const write = useCan("notifications");
  const { edit, confirm, execute } = useActions();
  const unread = db.notifications.filter((r) => !r.read && messageFor(r, actor) && r.status !== "failed");
  const manual = !db.mutedEvents.includes("manual.sent");
  function toggles(
    table: "templates" | "events" | "recipients",
    items: { id: string; title: string; active: boolean }[],
  ): RowAction[] {
    if (!write) return [];
    return [true, false].flatMap((active) => {
      const rows = items.filter((r) => r.active !== active);
      const title = active ? a.enable : a.disable;
      return rows.length
        ? [
            {
              label: title,
              icon: IconPower,
              danger: !active,
              run: () =>
                confirm({
                  title,
                  danger: !active,
                  body: (
                    <>
                      {question(
                        title,
                        rows.map((r) => r.title),
                      )}
                      <p className="mt-2">{m.disableWarning}</p>
                    </>
                  ),
                  run: () =>
                    toggleMessaging(
                      table,
                      rows.map((r) => r.id),
                      active,
                      rows.map((r) => r.title).join(" / "),
                    ),
                }),
            },
          ]
        : [];
    });
  }
  const eventRows = events.map((id) => {
    const templates = db.templates.filter((r) => r.event === id);
    return {
      id,
      title: m.labels[id],
      active: !db.mutedEvents.includes(id),
      templates,
      recipients:
        id === "manual.sent"
          ? roles
          : [...new Set(templates.filter((r) => r.active).flatMap((r) => r.recipients))],
      messages: db.notifications.filter((n) => n.eventType === id),
    };
  });
  const recipientOps = (users: User[]): RowAction[] => {
    const recipients = users.filter((u) => reachable(u, db));
    return !write
      ? []
      : [
          ...(manual && recipients.length
            ? [{ label: m.send, icon: IconSend, run: () => edit(sendForm(db, recipients)) }]
            : []),
          ...toggles(
            "recipients",
            users.filter((u) => !u.blocked).map((u) => ({ id: u.id, title: u.name, active: !u.muteMessages })),
          ),
        ];
  };
  const audience = db.users.filter(
    (u) =>
      !u.blocked && (u.role !== "staff" || db.staff.some((member) => member.userId === u.id && member.active)),
  );
  const eventId = events.find((k) => k === query.get("event") && k !== "manual.sent");
  return (
    <Page
      action={
        write && (
          <>
            {!!unread.length && (
              <Btn icon={IconCheck} onClick={() => execute(() => markRead(unread.map((n) => n.id)))}>
                {m.readAll}
              </Btn>
            )}
            {tab === "templates" && (
              <Btn icon={IconPlus} tone="solid" onClick={() => edit(templateForm(db, undefined, eventId))}>
                {m.newTemplate}
              </Btn>
            )}
            {manual && (
              <Btn
                icon={IconSend}
                tone={tab === "templates" ? "plain" : "solid"}
                onClick={() => edit(sendForm(db))}
              >
                {m.send}
              </Btn>
            )}
          </>
        )
      }
    >
      <AdminTabs items={tabs} active={tab} onChange={showTab} />
      {tab === "events" && (
        <DataTable
          key="events"
          title={m.events}
          rows={eventRows}
          filters={[
            { key: "status", label: a.status, options: activeOptions, value: (r) => activeValue(r.active) },
          ]}
          actions={(r) => [
            ...(r.id !== "manual.sent"
              ? [
                  {
                    label: m.templates,
                    icon: IconMail,
                    run: () => go("notifications", { tab: "templates", event: r.id }),
                  },
                ]
              : []),
            { label: m.log, icon: IconList, run: () => go("notifications", { tab: "log", event: r.id }) },
            ...toggles("events", [r]),
          ]}
          bulk={(items) => toggles("events", items)}
          columns={[
            {
              key: "event",
              label: m.event,
              value: (r) => r.title,
              render: (r) => <Identity name={r.title} square icon={IconBell} />,
            },
            { key: "templates", label: m.templates, value: (r) => r.templates.length, align: "center" },
            { key: "recipients", label: m.recipients, value: (r) => groupText(r.recipients), wrap: true },
            {
              key: "sent",
              label: m.messages,
              value: (r) => r.messages.filter((n) => n.status !== "failed").length,
              align: "center",
            },
            {
              key: "status",
              label: a.status,
              value: (r) => (r.active ? a.enabled : a.disabled),
              render: (r) => <ActiveBadge active={r.active} />,
            },
          ]}
          detail={(r) => (
            <Info
              items={[
                [m.event, r.title],
                [a.status, <ActiveBadge active={r.active} />],
                [m.recipients, groupText(r.recipients)],
                [m.variables, variableNames(r.id)],
                [m.templates, r.templates.map((item) => translated(item.title)).join("\n")],
                [m.lastSent, r.messages[0] && dateTime(r.messages[0].createdAt)],
              ]}
            />
          )}
        />
      )}
      {tab === "templates" && (
        <DataTable
          key="templates"
          title={m.templates}
          rows={db.templates}
          filters={[
            { key: "event", label: m.event, options: labels, value: (r) => r.event },
            { key: "status", label: a.status, options: activeOptions, value: (r) => activeValue(r.active) },
          ]}
          columns={[
            { key: "name", label: m.template, value: (r) => translated(r.title), wrap: true },
            { key: "event", label: m.event, value: (r) => m.labels[r.event] },
            { key: "body", secondary: true, label: m.body, value: (r) => translated(r.body), wrap: true },
            { key: "recipients", label: m.recipients, value: (r) => groupText(r.recipients), wrap: true },
            {
              key: "status",
              label: a.status,
              value: (r) => (r.active ? a.enabled : a.disabled),
              render: (r) => <ActiveBadge active={r.active} />,
            },
          ]}
          actions={
            write
              ? (r) => [
                  { label: a.edit, icon: IconEdit, run: () => edit(templateForm(db, r)) },
                  ...toggles("templates", [r]),
                ]
              : undefined
          }
          bulk={(items) => toggles("templates", items)}
          detail={(r) => (
            <Info
              items={[
                [m.event, m.labels[r.event]],
                [a.title, translated(r.title)],
                [m.body, translated(r.body)],
                [m.preview, renderTemplate(r.body)],
                [m.recipients, groupText(r.recipients)],
                [a.status, <ActiveBadge active={r.active} />],
              ]}
            />
          )}
        />
      )}
      {tab === "recipients" && (
        <DataTable
          key="recipients"
          title={m.recipients}
          rows={audience}
          wide
          filters={[
            { key: "role", label: m.audience, value: (u) => u.role, options: groupOptions },
            {
              key: "status",
              label: m.allowed,
              options: activeOptions,
              value: (u) => activeValue(reachable(u, db)),
            },
          ]}
          columns={[
            {
              key: "name",
              label: m.recipient,
              value: (u) => u.name,
              render: (u) => <Identity name={u.name} photo={u.avatarUrl} />,
            },
            { key: "phone", label: a.phone, value: (u) => digits(u.phone) },
            { key: "role", label: a.role, value: (u) => t(`auth.roles.${u.role}`) },
            {
              key: "count",
              label: m.messages,
              value: (u) => db.notifications.filter((n) => messageFor(n, u) && n.status !== "failed").length,
            },
            {
              key: "status",
              label: m.allowed,
              value: (u) => (reachable(u, db) ? a.enabled : a.disabled),
              render: (u) => <ActiveBadge active={reachable(u, db)} />,
            },
          ]}
          actions={(u) => recipientOps([u])}
          bulk={recipientOps}
          detail={(u) => (
            <>
              <Identity name={u.name} sub={digits(u.phone)} photo={u.avatarUrl} />
              <Heading title={m.log} />
              <SendLog user={u} />
            </>
          )}
        />
      )}
      {tab === "log" && <SendLog />}
    </Page>
  );
}
