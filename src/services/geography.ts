import type { Category, CategoryIcon, SarVaghtDb } from "@/types/domain";
import { commit, uid } from "./access";
import { reference } from "./businessAdmin";
import { getDb } from "./store";
import a from "@/i18n/admin.fa.json";
import labels from "@/i18n/adminData.fa.json";
import { formatNumber } from "@/lib/format";

export type RegionType = "provinces" | "cities" | "neighborhoods";
export function regions(db: SarVaghtDb, type: RegionType) {
  return db[type].map((row) => {
    const province = "provinceId" in row ? db.provinces.find((p) => p.id === row.provinceId) : undefined;
    const city = "cityId" in row ? db.cities.find((c) => c.id === row.cityId) : undefined;
    const parent = city ?? province;
    const provinceId = city?.provinceId ?? province?.id;
    const inherited = !!parent && (!parent.active || !db.provinces.find((p) => p.id === provinceId)?.active);
    const children =
      type === "provinces"
        ? db.cities.filter((c) => c.provinceId === row.id)
        : type === "cities"
          ? db.neighborhoods.filter((n) => n.cityId === row.id)
          : [];
    const linked = db.businesses.filter(
      (b) => b[type === "provinces" ? "provinceId" : type === "cities" ? "cityId" : "neighborhoodId"] === row.id,
    );
    const accounts = db.users.filter((u) =>
      type === "cities" ? u.cityId === row.id : type === "neighborhoods" && u.neighborhoodId === row.id,
    );
    return {
      ...row,
      parent,
      provinceId,
      inherited,
      children,
      linked,
      accounts,
      inUse: !!(children.length || linked.length || accounts.length),
    };
  });
}
export type Region = ReturnType<typeof regions>[number];
const same = (s: string) => s.trim().replace(/[\u200c\s]/g, "");
export function saveRegion(type: RegionType, name: string, parent: string, id?: string) {
  commit(
    "locations",
    id ? "update" : "create",
    name,
    (db) => {
      const list = regions(db, type);
      if (!name.trim()) throw new Error(a.required);
      if (list.some((r) => r.id !== id && same(r.name) === same(name) && (r.parent?.id ?? "") === parent))
        throw new Error(a.duplicate);
      const row = { id: id ?? uid("region"), name, active: true };
      if (id) {
        const old = reference(list, id);
        if ((old.parent?.id ?? "") !== parent && old.inUse) throw new Error(labels.inUse);
        const target = reference<{ id: string; name: string }>(db[type], id);
        target.name = name;
        if (type === "cities") reference(db.cities, id).provinceId = reference(db.provinces, parent).id;
        if (type === "neighborhoods") reference(db.neighborhoods, id).cityId = reference(db.cities, parent).id;
      } else if (type === "provinces") db.provinces.unshift(row);
      else if (type === "cities") db.cities.unshift({ ...row, provinceId: reference(db.provinces, parent).id });
      else db.neighborhoods.unshift({ ...row, cityId: reference(db.cities, parent).id });
    },
    type === "provinces" ? a.province : type === "cities" ? a.city : a.neighborhood,
  );
}
export function changeRegions(type: RegionType, rows: Region[], action: "enable" | "disable" | "delete") {
  commit("locations", action, rows.map((r) => r.name).join(" / "), (db) => {
    const list = regions(db, type);
    for (const r of rows) {
      const item = reference(list, r.id);
      if (action === "delete") {
        if (item.inUse) throw new Error(labels.inUse);
        db[type].splice(
          db[type].findIndex((region) => region.id === item.id),
          1,
        );
      } else reference<{ id: string; active: boolean }>(db[type], r.id).active = action === "enable";
    }
    const valid = db.cities.filter((c) => c.active && db.provinces.find((p) => p.id === c.provinceId)?.active);
    if (!valid.some((c) => c.id === db.selectedCityId)) db.selectedCityId = valid[0]?.id ?? "";
    if (
      !db.neighborhoods.some(
        (n) => n.active && n.cityId === db.selectedCityId && n.id === db.selectedNeighborhoodId,
      )
    )
      db.selectedNeighborhoodId = null;
  });
}

export function saveCategory(name: string, icon: CategoryIcon, order: number, active: boolean, id?: string) {
  const old = getDb().categories.find((c) => c.id === id);
  const move = old && old.name === name && old.order !== order;
  commit(
    "categories",
    move ? "order" : id ? "update" : "create",
    name,
    (db) => {
      if (id === "all") throw new Error(labels.protected);
      if (db.categories.some((c) => c.id !== id && same(c.name) === same(name))) throw new Error(a.duplicate);
      const categories = db.categories.filter((c) => c.id !== id);
      categories.splice(Math.max(1, order), 0, { id: id ?? uid("category"), name, icon, active, order });
      db.categories = categories.map((c, i) => ({ ...c, order: i }));
      if (id && old?.name !== name)
        db.businesses.filter((b) => b.categoryId === id).forEach((b) => (b.category = name));
    },
    formatNumber(order),
  );
}
export function toggleCategories(categories: Category[], active: boolean) {
  commit("categories", active ? "enable" : "disable", categories.map((c) => c.name).join(" / "), (db) => {
    for (const item of categories) {
      if (item.id === "all") throw new Error(labels.protected);
      reference(db.categories, item.id).active = active;
    }
  });
}
