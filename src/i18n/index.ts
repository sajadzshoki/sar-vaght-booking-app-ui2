import fa from "./fa.json";

type Messages = typeof fa;

/** Dot-paths of every string in fa.json, e.g. "home.hero.subtitle". */
type Leaves<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Leaves<T[K]>}`;
}[keyof T & string];

export type MessageKey = Leaves<Messages>;

type Params = Record<string, string | number>;

/** Looks up a message and fills `{placeholders}`. Persian is the only locale. */
export function t(key: MessageKey, params?: Params): string {
  let node: unknown = fa;
  for (const part of key.split(".")) {
    node = (node as Record<string, unknown> | undefined)?.[part];
  }
  if (typeof node !== "string") return key;
  if (!params) return node;
  return node.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
