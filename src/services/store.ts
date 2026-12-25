import { useSyncExternalStore } from "react";
import { initialDbSeed } from "@/data";
import { workspace } from "@/data/workspace";
import { activePackage, enabledBusiness } from "./policy";
import a from "@/i18n/admin.fa.json";
import type { Role, SarVaghtDb } from "@/types/domain";

const STORAGE_KEY = "sarvaght_db_v1";

export type ListSimMode = "normal" | "loading" | "error";

export interface ToastMessage {
  id: string;
  title: string;
  body?: string;
  tone?: "primary" | "success" | "danger";
}

function loadInitialDb(): SarVaghtDb {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(initialDbSeed);
    const parsed = JSON.parse(raw) as Partial<SarVaghtDb>;
    if (!parsed || !Array.isArray(parsed.businesses) || !Array.isArray(parsed.provinces)) {
      return structuredClone(initialDbSeed);
    }
    const saved = workspace(parsed);
    for (const business of saved.businesses) {
      if (business.packageStatus === "active" && !activePackage(business, saved.serverTime)) {
        business.packageStatus = "expired";
        business.billingModel = "commission";
      }
    }
    return saved;
  } catch {
    return structuredClone(initialDbSeed);
  }
}

let db: SarVaghtDb = loadInitialDb();
let view = project(db);
let listSimMode: ListSimMode = "normal";
let toasts: ToastMessage[] = [];
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

// Mobile views share the raw records but must not offer suspended or disabled inventory.
function project(source: SarVaghtDb): SarVaghtDb {
  const user = getCurrentUser(source);
  if (user?.role === "admin") return source;
  const provinces = source.provinces.filter((p) => p.active);
  const cities = source.cities.filter((c) => c.active && provinces.some((p) => p.id === c.provinceId));
  const neighborhoods = source.neighborhoods.filter((n) => n.active && cities.some((c) => c.id === n.cityId));
  const city = cities.find((c) => c.id === source.selectedCityId) ?? cities[0];
  const businesses = source.businesses.map((b) =>
    enabledBusiness(source, b) ? b : { ...b, status: "inactive" as const },
  );
  const categories = source.categories
    .filter((c) => c.active !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const campaigns = source.campaigns.filter(
    (c) =>
      c.active &&
      c.usedCount < c.maxRedemptions &&
      !c.usedBy?.includes(user?.id ?? "") &&
      categories.some((k) => k.id === c.categoryId),
  );
  return {
    ...source,
    businesses,
    provinces,
    cities,
    neighborhoods,
    categories,
    campaigns,
    selectedCityId: city?.id ?? "",
    selectedNeighborhoodId:
      neighborhoods.find((n) => n.id === source.selectedNeighborhoodId && n.cityId === city?.id)?.id ?? null,
    reviews: source.reviews.filter((r) => r.moderation === "published"),
    staff: source.staff.map((s) =>
      source.users.some((u) => u.id === s.userId && u.blocked) ? { ...s, active: false } : s,
    ),
    notifications: source.notifications.filter((n) => n.status !== "failed"),
    favoriteBusinessIds: source.favoriteBusinessIds.filter((id) =>
      businesses.some((b) => b.id === id && b.status === "active"),
    ),
  };
}

function publish(next: SarVaghtDb) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    pushToast({ title: a.error, tone: "danger" });
    throw new Error(a.error);
  }
  if (db.currentUserId !== next.currentUserId) toasts = [];
  db = next;
  view = project(next);
  notify();
}

window.addEventListener("storage", (e) => {
  if (e.key !== STORAGE_KEY) return;
  db = loadInitialDb();
  view = project(db);
  notify();
});

export function getDb(): SarVaghtDb {
  return db;
}

export function updateDb(updater: (current: SarVaghtDb) => SarVaghtDb): void {
  publish(updater(db));
}

export function resetDb(): void {
  listSimMode = "normal";
  toasts = [];
  publish(structuredClone(initialDbSeed));
}

export function getListSimMode(): ListSimMode {
  return listSimMode;
}

export function setListSimMode(mode: ListSimMode): void {
  listSimMode = mode;
  notify();
}

export function getToasts(): ToastMessage[] {
  return toasts;
}

export function pushToast(toast: Omit<ToastMessage, "id">): void {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  toasts = [{ id, ...toast }, ...toasts].slice(0, 3);
  notify();
  window.setTimeout(() => {
    dismissToast(id);
  }, 3800);
}

export function dismissToast(id: string): void {
  if (!toasts.some((item) => item.id === id)) return;
  toasts = toasts.filter((item) => item.id !== id);
  notify();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDb(): SarVaghtDb {
  return useSyncExternalStore(
    subscribe,
    () => view,
    () => view,
  );
}

/** Unfiltered snapshot, so an author can still see a review while moderation holds it back. */
export function useRawDb(): SarVaghtDb {
  return useSyncExternalStore(subscribe, getDb, getDb);
}

export function useListSimMode(): ListSimMode {
  return useSyncExternalStore(subscribe, getListSimMode, getListSimMode);
}

export function useToasts(): ToastMessage[] {
  return useSyncExternalStore(subscribe, getToasts, getToasts);
}

export function getCurrentUser(state: SarVaghtDb) {
  if (!state.currentUserId) return null;
  return state.users.find((u) => u.id === state.currentUserId && !u.blocked) ?? null;
}

export function getCurrentRole(state: SarVaghtDb): Role | null {
  return getCurrentUser(state)?.role ?? null;
}
