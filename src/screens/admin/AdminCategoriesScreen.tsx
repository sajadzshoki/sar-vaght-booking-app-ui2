import {
  IconArrowDown,
  IconArrowUp,
  IconBarbell,
  IconCar,
  IconEdit,
  IconHeart,
  IconLayoutGrid,
  IconPlus,
  IconPower,
  IconScissors,
} from "@tabler/icons-react";
import { amount, asFlag, choice, flag, named, question, useActions } from "@/components/admin/Actions";
import { ActiveBadge, Btn, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type RowAction } from "@/components/admin/DataTable";
import { a, activeOptions, activeValue, fmt, normalize, option } from "@/components/admin/format";
import { go } from "@/components/admin/route";
import c from "@/i18n/catalog.fa.json";
import { useCan } from "@/services/access";
import { saveCategory, toggleCategories } from "@/services/geography";
import { useDb } from "@/services/store";
import type { Category, CategoryIcon } from "@/types/domain";

const icons = {
  barbell: IconBarbell,
  heart: IconHeart,
  car: IconCar,
  scissors: IconScissors,
  grid: IconLayoutGrid,
};
export function AdminCategoriesScreen() {
  const db = useDb();
  const canEdit = useCan("categories");
  const companies = useCan("businesses", false);
  const { edit, confirm } = useActions();
  const rows = db.categories.filter((r) => r.id !== "all");
  const linked = (item: Category) => db.businesses.filter((b) => b.categoryId === item.id);
  const open = (r?: Category) =>
    edit({
      title: r ? c.editCategory : c.addCategory,
      fields: [
        named("name", c.name),
        choice(
          "icon",
          c.icon,
          Object.entries(c.icons).map(([k, n]) => option(k, n)),
        ),
        { ...amount("order", c.order, 1, rows.length + (r ? 0 : 1)), half: false, hint: c.positionHint },
        flag("active", a.enabled),
      ],
      initial: {
        name: r?.name ?? "",
        order: String(r?.order ?? rows.length + 1),
        icon: r?.icon ?? "grid",
        active: asFlag(r?.active !== false),
      },
      validate: (v) => ({
        name: db.categories.some((item) => item.id !== r?.id && normalize(v.name) === normalize(item.name))
          ? a.duplicate
          : undefined,
      }),
      confirm: r ? c.saveOrder : undefined,
      save: (v) => saveCategory(v.name, v.icon as CategoryIcon, +v.order, !!v.active, r?.id),
    });
  const toggle = (items: Category[]): RowAction[] =>
    [true, false].flatMap((active) => {
      const targets = items.filter((r) => r.active !== active);
      const title = active ? a.enable : a.disable;
      return !canEdit || !targets.length
        ? []
        : [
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
                        targets.map((r) => r.name),
                      )}
                      {!active && <p className="mt-2">{c.disableNotice}</p>}
                    </>
                  ),
                  run: () => toggleCategories(targets, active),
                }),
            },
          ];
    });
  const move = (r: Category, delta: number) =>
    confirm({
      title: c.order,
      body: c.saveOrder,
      run: () => saveCategory(r.name, r.icon, r.order! + delta, r.active !== false, r.id),
    });
  return (
    <Page
      action={
        canEdit && (
          <Btn tone="solid" icon={IconPlus} onClick={() => open()}>
            {c.addCategory}
          </Btn>
        )
      }
    >
      <DataTable
        title={a.nav.categories}
        rows={rows}
        pageSize={10}
        filters={[{ key: "status", label: a.status, options: activeOptions, value: (r) => activeValue(r.active) }]}
        columns={[
          {
            key: "name",
            label: a.category,
            value: (r) => r.name,
            render: (r) => <Identity name={r.name} icon={icons[r.icon]} square />,
          },
          {
            key: "order",
            label: c.order,
            value: (r) => r.order!,
            render: (r) => (
              <div className="flex items-center gap-1">
                <span className="w-8">{fmt(r.order!)}</span>
                {canEdit && (
                  <>
                    <Btn
                      icon={IconArrowUp}
                      small
                      tone="quiet"
                      aria-label={c.moveUp}
                      disabled={r.order === 1}
                      onClick={() => move(r, -1)}
                    />
                    <Btn
                      icon={IconArrowDown}
                      small
                      tone="quiet"
                      aria-label={c.moveDown}
                      disabled={r.order === rows.length}
                      onClick={() => move(r, 1)}
                    />
                  </>
                )}
              </div>
            ),
          },
          { key: "count", label: a.nav.businesses, value: (r) => linked(r).length, align: "center" },
          {
            key: "status",
            label: a.status,
            value: (r) => (r.active ? a.enabled : a.disabled),
            render: (r) => <ActiveBadge active={r.active} />,
          },
        ]}
        actions={
          canEdit ? (r) => [{ label: a.edit, icon: IconEdit, run: () => open(r) }, ...toggle([r])] : undefined
        }
        bulk={toggle}
        detail={(r) => (
          <>
            <Info
              items={[
                [c.name, r.name],
                [c.icon, c.icons[r.icon]],
                [c.order, fmt(r.order!)],
                [a.nav.businesses, fmt(linked(r).length)],
                [a.status, <ActiveBadge active={r.active} />],
              ]}
            />
            {companies && <Btn onClick={() => go("businesses", { category: r.id })}>{a.nav.businesses}</Btn>}
          </>
        )}
      />
      <p className="text-data text-quiet">{c.categoryHint}</p>
    </Page>
  );
}
