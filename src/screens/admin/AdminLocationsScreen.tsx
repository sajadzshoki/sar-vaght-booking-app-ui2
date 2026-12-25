import {
  IconChevronLeft,
  IconEdit,
  IconLock,
  IconMapPin,
  IconPlus,
  IconPower,
  IconTrash,
} from "@tabler/icons-react";
import { choice, named, question, useActions } from "@/components/admin/Actions";
import { ActiveBadge, AdminTabs, Badge, Btn, Heading, Identity, Info, Page } from "@/components/admin/Controls";
import { DataTable, type Column, type Filter, type RowAction } from "@/components/admin/DataTable";
import { a, activeOptions, activeValue, fmt, normalize, option } from "@/components/admin/format";
import { changeQuery, go, showTab, useRoute } from "@/components/admin/route";
import c from "@/i18n/catalog.fa.json";
import labels from "@/i18n/adminData.fa.json";
import { useCan } from "@/services/access";
import { changeRegions, regions, saveRegion, type Region, type RegionType } from "@/services/geography";
import { useDb } from "@/services/store";

const tabs = [option("provinces", c.provinces), option("cities", c.cities), option("neighborhoods", c.districts)];
export function AdminLocationsScreen() {
  const db = useDb();
  const { query } = useRoute();
  const type: RegionType =
    query.get("tab") === "neighborhoods"
      ? "neighborhoods"
      : query.get("tab") === "cities"
        ? "cities"
        : "provinces";
  const rows = regions(db, type);
  const canEdit = useCan("locations");
  const canCompanies = useCan("businesses", false);
  const { confirm, edit } = useActions();
  const province = type === "provinces",
    city = type === "cities",
    district = type === "neighborhoods";
  const heading = province ? c.addProvince : city ? c.addCity : c.addDistrict;
  const parents = city ? db.provinces : db.cities;
  const children = (r: Region) => go("locations", { tab: province ? "cities" : "neighborhoods", parent: r.id });
  const addOrEdit = (row?: Region) =>
    edit({
      title: row ? a.edit : heading,
      fields: [
        ...(!province ? [choice("parent", city ? a.province : a.city, parents)] : []),
        named("name", c.name),
      ],
      initial: { name: row?.name ?? "", parent: row?.parent?.id ?? query.get("parent") ?? "" },
      validate: (v) => ({
        name: rows.some(
          (el) =>
            el.id !== row?.id &&
            (province || el.parent?.id === v.parent) &&
            normalize(el.name) === normalize(v.name),
        )
          ? a.duplicate
          : undefined,
        parent: row?.inUse && row.parent && row.parent.id !== v.parent ? labels.inUse : undefined,
      }),
      confirm: row ? (v) => question(a.edit, [`${row.name} / ${v.name}`]) : undefined,
      save: (v) => saveRegion(type, v.name, province ? "" : v.parent, row?.id),
    });
  const commands = (items: Region[]): RowAction[] => {
    if (!canEdit) return [];
    const ops: RowAction[] = [];
    const first = items[0];
    if (items.length === 1) ops.push({ label: a.edit, icon: IconEdit, run: () => addOrEdit(first) });
    for (const enabled of [false, true]) {
      const targets = items.filter((r) => r.active !== enabled);
      const title = enabled ? a.enable : a.disable;
      if (targets.length)
        ops.push({
          label: title,
          icon: IconPower,
          danger: !enabled,
          run: () =>
            confirm({
              title,
              danger: !enabled,
              body: (
                <>
                  {question(
                    title,
                    targets.map((r) => r.name),
                  )}
                  {!enabled && <p className="mt-2">{c.disableNotice}</p>}
                </>
              ),
              run: () => changeRegions(type, targets, enabled ? "enable" : "disable"),
            }),
        });
    }
    const inUse = items.find((r) => r.inUse);
    ops.push({
      label: a.remove,
      danger: true,
      icon: inUse ? IconLock : IconTrash,
      run: () =>
        confirm({
          title: inUse ? c.cannotDelete : a.remove,
          danger: true,
          label: inUse ? a.close : a.remove,
          body: inUse ? (
            `${inUse.name}: ${labels.inUse}`
          ) : (
            <>
              {question(
                a.remove,
                items.map((r) => r.name),
              )}
              <p>{a.noUndo}</p>
            </>
          ),
          run: inUse
            ? undefined
            : () => {
                changeRegions(type, items, "delete");
                changeQuery({ detail: null }, true);
              },
        }),
    });
    return ops;
  };
  const columns: Column<Region>[] = [
    {
      key: "name",
      label: province ? a.province : city ? a.city : a.neighborhood,
      value: (r) => r.name,
      render: (r) => <Identity name={r.name} square icon={IconMapPin} />,
    },
  ];
  const filters: Filter<Region>[] = [];
  if (district) {
    columns.push({
      key: "province",
      label: a.province,
      value: (r) => db.provinces.find((p) => p.id === r.provinceId)?.name ?? a.none,
    });
    filters.push({ key: "province", label: a.province, options: db.provinces, value: (r) => r.provinceId ?? "" });
  }
  if (!province) {
    columns.push({ key: "parent", label: city ? a.province : a.city, value: (r) => r.parent?.name ?? a.none });
    filters.push({
      key: "parent",
      label: city ? a.province : a.city,
      options: parents,
      value: (r) => r.parent?.id ?? "",
    });
  }
  if (!district)
    columns.push({
      key: "children",
      label: province ? c.cities : c.districts,
      align: "center",
      value: (r) => r.children.length,
      render: (r) => (
        <button
          className="inline-flex min-h-9 items-center gap-2 font-bold text-primary"
          onClick={() => children(r)}
        >
          {fmt(r.children.length)}
          <IconChevronLeft className="icon-sm" />
        </button>
      ),
    });
  columns.push(
    { key: "biz", label: a.nav.businesses, value: (r) => r.linked.length, align: "center" },
    {
      key: "status",
      label: a.status,
      value: (r) => (r.inherited ? c.dependent : r.active ? a.enabled : a.disabled),
      render: (r) => (r.inherited ? <Badge tone="muted">{c.dependent}</Badge> : <ActiveBadge active={r.active} />),
    },
  );
  filters.push({
    key: "status",
    label: a.status,
    options: activeOptions,
    value: (r) => activeValue(r.active && !r.inherited),
  });
  return (
    <Page
      action={
        canEdit && (
          <Btn icon={IconPlus} tone="solid" disabled={!province && !parents.length} onClick={() => addOrEdit()}>
            {heading}
          </Btn>
        )
      }
    >
      <AdminTabs items={tabs} active={type} onChange={showTab} />
      <DataTable
        key={type}
        title={tabs.find((item) => item.id === type)!.name}
        rows={rows}
        columns={columns}
        filters={filters}
        actions={(r) => commands([r])}
        bulk={commands}
        detail={(r) => (
          <>
            <Info
              items={[
                [c.name, r.name],
                [c.parent, r.parent?.name],
                [a.status, r.inherited ? c.dependent : r.active ? a.enabled : a.disabled],
                [c.subCount, fmt(r.children.length)],
                [a.nav.businesses, fmt(r.linked.length)],
                [a.nav.users, fmt(r.accounts.length)],
              ]}
            />
            {!district && <Btn onClick={() => children(r)}>{province ? c.cities : c.districts}</Btn>}
            {r.inUse && (
              <p className="flex items-center gap-2 text-small text-text-muted">
                <IconLock className="icon-sm" />
                {labels.inUse}
              </p>
            )}
            {canCompanies && r.linked.length > 0 && (
              <>
                <Heading title={a.nav.businesses} />
                <DataTable
                  prefix="sub_"
                  title={a.nav.businesses}
                  rows={r.linked}
                  columns={[
                    { key: "name", label: a.business, value: (b) => b.name },
                    { key: "address", label: a.address, value: (b) => b.address, wrap: true },
                  ]}
                  onOpen={(b) => go("businesses", { detail: b.id })}
                />
              </>
            )}
          </>
        )}
      />
    </Page>
  );
}
