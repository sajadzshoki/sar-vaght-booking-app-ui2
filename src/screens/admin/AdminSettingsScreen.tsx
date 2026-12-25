import { IconAdjustments, IconArrowBackUp, IconEdit, IconPercentage } from "@tabler/icons-react";
import { AdminForm, amount, choice, question, useActions, type FormSpec } from "@/components/admin/Actions";
import { AdminTabs, Badge, Btn, Heading, Identity, Info, Page, Panel } from "@/components/admin/Controls";
import { DataTable } from "@/components/admin/DataTable";
import { a, fmt, option, percent, template } from "@/components/admin/format";
import { showTab, useRoute } from "@/components/admin/route";
import s from "@/i18n/system.fa.json";
import e from "@/i18n/entities.fa.json";
import { useCan } from "@/services/access";
import { overrideCommission } from "@/services/businessAdmin";
import { rateFor } from "@/services/policy";
import { savePolicy } from "@/services/settings";
import { useDb } from "@/services/store";
import type { Business } from "@/types/domain";

const tabs = [option("policy", s.policy), option("overrides", s.overrides)];
function Policies() {
  const { terms } = useDb();
  const edit = useCan("settings");
  const initial = Object.fromEntries(Object.entries(terms).map(([k, v]) => [k, String(v)]));
  const cancellation: FormSpec = {
    title: s.cancel,
    initial,
    fields: [
      { ...amount("windowHours", s.threshold, 0, 8760), half: false },
      amount("earlyRefund", s.early),
      amount("lateRefund", s.late),
    ],
    validate: (v) => ({ lateRefund: +v.lateRefund > +v.earlyRefund ? s.lateLimit : undefined }),
    extra: (v) => (
      <p className="rounded-sm bg-canvas p-3 text-data text-text-muted">
        {template(s.rule, {
          time: fmt(+v.windowHours || 0),
          early: percent(+v.earlyRefund || 0),
          late: percent(+v.lateRefund || 0),
        })}
      </p>
    ),
    confirm: s.explain,
    save: (v) =>
      savePolicy({
        ...terms,
        windowHours: +v.windowHours,
        earlyRefund: +v.earlyRefund,
        lateRefund: +v.lateRefund,
      }),
  };
  const payments: FormSpec = {
    title: s.payments,
    initial,
    fields: [
      amount("minDeposit", s.minimum, 1, 99),
      amount("maxDeposit", s.maximum, 1, 99),
      amount("defaultDeposit", s.deposit, 1, 99),
      amount("commission", s.commission),
    ],
    validate: (v) => ({
      maxDeposit: +v.minDeposit > +v.maxDeposit ? s.badLimits : undefined,
      defaultDeposit:
        +v.defaultDeposit < +v.minDeposit || +v.defaultDeposit > +v.maxDeposit ? s.badDefault : undefined,
    }),
    extra: () => <p className="rounded-sm bg-canvas p-3 text-data text-text-muted">{s.commissionHint}</p>,
    confirm: s.explain,
    save: (v) =>
      savePolicy({
        ...terms,
        minDeposit: +v.minDeposit,
        maxDeposit: +v.maxDeposit,
        defaultDeposit: +v.defaultDeposit,
        commission: +v.commission,
      }),
  };
  return (
    <>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {[cancellation, payments].map((spec) => (
          <Panel key={spec.title} className="space-y-4 p-5">
            <Heading title={spec.title} />
            {edit ? (
              <AdminForm spec={spec} />
            ) : (
              <Info
                items={spec.fields.map((field) => [
                  field.label,
                  field.key === "windowHours" ? fmt(+initial[field.key]) : percent(+initial[field.key]),
                ])}
              />
            )}
          </Panel>
        ))}
      </div>
      <p className="text-data text-text-muted">{s.explain}</p>
    </>
  );
}
export function AdminSettingsScreen() {
  const db = useDb();
  const write = useCan("settings");
  const { query } = useRoute();
  const tab = query.get("tab") === "overrides" ? "overrides" : "policy";
  const { edit, confirm } = useActions();
  const open = (b?: Business) =>
    edit({
      title: s.newOverride,
      intro: s.commissionHint,
      fields: [
        choice("company", a.business, db.businesses),
        { ...amount("percent", e.commissionOverride), half: false },
      ],
      initial: { company: b?.id ?? "", percent: b ? String(rateFor(b, db.terms)) : "" },
      confirm: (v) =>
        question(s.changePercent, [
          `${db.businesses.find((b) => b.id === v.company)!.name} (${percent(+v.percent)})`,
        ]),
      save: (v) => overrideCommission(v.company, +v.percent),
    });
  const restore = (b: Business) =>
    confirm({
      title: s.defaultRate,
      body: question(s.defaultRate, [b.name]),
      run: () => overrideCommission(b.id, null),
    });
  const mode = (b: Business) => (b.commissionOverride == null ? a.default : s.custom);
  return (
    <Page
      title={a.settingsTitle}
      action={
        write && (
          <Btn tone="solid" icon={IconPercentage} onClick={() => open()}>
            {s.newOverride}
          </Btn>
        )
      }
    >
      <AdminTabs items={tabs} active={tab} onChange={showTab} />
      {tab === "policy" ? (
        <Policies />
      ) : (
        <>
          <div className="flex items-center gap-2 text-data text-text-muted">
            <IconAdjustments className="icon-md text-primary" />
            {s.commission}: <b>{percent(db.terms.commission)}</b>
          </div>
          <DataTable
            title={s.overrides}
            rows={db.businesses}
            filters={[
              {
                key: "source",
                label: s.feeType,
                options: [option("default", a.default), option("custom", s.custom)],
                value: (b) => (b.commissionOverride == null ? "default" : "custom"),
              },
            ]}
            columns={[
              {
                key: "company",
                label: a.business,
                value: (b) => b.name,
                render: (b) => <Identity name={b.name} photo={b.thumbnailUrl ?? b.coverUrl} square />,
              },
              { key: "policy", label: e.paymentPolicy, value: (b) => e[b.paymentPolicy] },
              {
                key: "rate",
                label: e.rate,
                value: (b) => percent(rateFor(b, db.terms)),
                sort: (b) => rateFor(b, db.terms),
              },
              {
                key: "type",
                label: s.feeType,
                value: mode,
                render: (b) => <Badge tone={b.commissionOverride == null ? "muted" : "primary"}>{mode(b)}</Badge>,
              },
            ]}
            actions={
              write
                ? (b) => [
                    { label: a.edit, icon: IconEdit, run: () => open(b) },
                    ...(b.commissionOverride == null
                      ? []
                      : [{ label: s.defaultRate, icon: IconArrowBackUp, run: () => restore(b) }]),
                  ]
                : undefined
            }
            detail={(b) => (
              <Info
                items={[
                  [a.business, b.name],
                  [e.paymentPolicy, e[b.paymentPolicy]],
                  [s.feeType, mode(b)],
                  [e.rate, percent(rateFor(b, db.terms))],
                  [s.commission, percent(db.terms.commission)],
                ]}
              />
            )}
          />
        </>
      )}
    </Page>
  );
}
