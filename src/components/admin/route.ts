import { useSyncExternalStore } from "react";
import type { Area } from "@/types/admin";
import { areas } from "@/types/admin";

export type Params = Record<string, string | number | undefined | null>;

function subscribe(fn: () => void) {
  window.addEventListener("hashchange", fn);
  window.addEventListener("popstate", fn);
  return () => {
    window.removeEventListener("hashchange", fn);
    window.removeEventListener("popstate", fn);
  };
}

function current(hash = location.hash) {
  const [path, query] = hash.split("?");
  const id = path.split("/")[2] as Area;
  return { area: areas.includes(id) ? id : ("overview" as const), query: new URLSearchParams(query) };
}

export const useRoute = () => current(useSyncExternalStore(subscribe, () => location.hash));

export function adminUrl(area: Area, params: Params = {}) {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") query.set(k, String(v));
  }
  return `#/admin/${area}${query.size ? `?${query}` : ""}`;
}

export function go(area: Area, params: Params = {}, replace = false) {
  const next = adminUrl(area, params);
  if (next === location.hash) return;
  history[replace ? "replaceState" : "pushState"](null, "", next);
  window.dispatchEvent(new Event("hashchange"));
}

export function changeQuery(patch: Params, replace = false) {
  const { area, query } = current();
  go(area, { ...Object.fromEntries(query), ...patch }, replace);
}

export function showTab(tab: string, nested = false) {
  const { area, query } = current();
  if (!nested) return go(area, { tab });
  // Keep the parent table intact when opening a different tab in a drawer.
  const outer = [...query].filter(([key]) => !key.startsWith("sub_"));
  go(area, { ...Object.fromEntries(outer), sub_tab: tab });
}
