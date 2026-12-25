import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react";
import { createContext, useContext, useId, useState, type ReactNode, type FormEvent } from "react";
import { toAsciiDigits } from "@/lib/format";
import { t } from "@/i18n";
import { getDb, pushToast, useToasts } from "@/services/store";
import { cn } from "@/utils/cn";
import { Btn, Overlay, Select, Switch, inputClass } from "./Controls";
import { a, digits, fmt, template, type Option } from "./format";

export type Values = Record<string, string>;
type Errors = Partial<Values>;
export type Field = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "phone" | "select" | "multi" | "flag";
  required?: boolean;
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  half?: boolean;
  options?: Option[] | ((values: Values) => Option[]);
  show?: (values: Values) => boolean;
  reset?: string[];
};
export type FormSpec = {
  title: string;
  submit?: string;
  fields: Field[];
  initial?: Values;
  intro?: ReactNode;
  extra?: (values: Values) => ReactNode;
  validate?: (values: Values) => Errors;
  confirm?: ReactNode | ((values: Values) => ReactNode);
  danger?: boolean;
  save: (values: Values) => void;
};
type Question = { title: string; body: ReactNode; run?: () => void; danger?: boolean; label?: string };
type Actions = {
  confirm: (spec: Question) => void;
  edit: (spec: FormSpec) => void;
  execute: (run: () => void) => void;
};
const Context = createContext<Actions | null>(null);
export const useActions = () => useContext(Context)!;
export const asFlag = (v: boolean) => (v ? "1" : "");
export const multi = (value = "") => value.split(",").filter(Boolean);
export const named = (key: string, label: string, required = true): Field => ({ key, label, required });
export const choice = (key: string, label: string, options: Field["options"], required = true): Field => ({
  key,
  label,
  options,
  type: "select",
  required,
});
export const amount = (key: string, label: string, min = 0, max = 100): Field => ({
  key,
  label,
  min,
  max,
  type: "number",
  required: true,
  half: true,
});
export const flag = (key: string, label: string): Field => ({ key, label, type: "flag" });
export function question(action: string, names: string[]) {
  const items =
    names.slice(0, 3).join(t("common.separator")) +
    (names.length > 3 ? ` ${template(a.otherItems, { count: fmt(names.length - 3) })}` : "");
  return template(a.changeQuestion, { action, items });
}

function check(field: Field, input: string, values: Values) {
  if (!input.trim()) return field.required ? a.required : undefined;
  if (field.type === "text" || !field.type) {
    if (input.length > 120) return a.tooLong;
  }
  if (field.type === "textarea" && input.length > 1500) return a.tooLong;
  if (field.type === "phone" && !/^09\d{9}$/.test(input)) return a.invalidPhone;
  if (field.type === "number") {
    const n = Number(input);
    if (!/^\d+$/.test(input) || !Number.isSafeInteger(n)) return a.invalidNumber;
    const { min = 0, max = Number.MAX_SAFE_INTEGER } = field;
    if (n < min || n > max) return template(a.invalidRange, { min: fmt(min), max: fmt(max) });
  }
  if (field.type === "select") {
    const options = typeof field.options === "function" ? field.options(values) : field.options;
    if (!options?.some((item) => item.id === input)) return a.invalid;
  }
}

function FieldInput({
  field,
  values,
  set,
  error,
}: {
  field: Field;
  values: Values;
  set: (value: string) => void;
  error?: string;
}) {
  const id = useId();
  const { label, type, placeholder, required, hint } = field;
  const value = values[field.key] ?? "";
  const options = typeof field.options === "function" ? field.options(values) : (field.options ?? []);
  const numeric = type === "number" || type === "phone";
  const props = {
    id,
    placeholder,
    "aria-invalid": !!error,
    "aria-describedby": error || hint ? `${id}-description` : undefined,
  };
  if (type === "flag")
    return (
      <div className="col-span-full flex items-center justify-between gap-3 rounded-sm border border-line px-3 py-3">
        <span className="text-data font-semibold">{label}</span>
        <Switch label={label} value={!!value} onChange={(v) => set(asFlag(v))} />
      </div>
    );
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", !field.half && "col-span-full")}>
      <label htmlFor={id} className="text-data font-semibold">
        {label}
        {required && (
          <span aria-hidden className="ms-1 text-danger">
            *
          </span>
        )}
      </label>
      {type === "textarea" ? (
        <textarea {...props} rows={3} value={value} className={inputClass} onChange={(e) => set(e.target.value)} />
      ) : type === "select" ? (
        <Select
          {...props}
          label={label}
          placeholder={placeholder ?? a.select}
          options={options}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      ) : type === "multi" ? (
        <div className="grid grid-cols-2 gap-x-2 rounded-sm border border-line bg-canvas px-3 py-2">
          {options.map((opt) => {
            const chosen = multi(value);
            return (
              <label key={opt.id} className="flex min-h-10 cursor-pointer items-center gap-2 text-data">
                <input
                  type="checkbox"
                  className="admin-check"
                  checked={chosen.includes(opt.id)}
                  onChange={(e) =>
                    set((e.target.checked ? [...chosen, opt.id] : chosen.filter((s) => s !== opt.id)).join(","))
                  }
                />
                {opt.name}
              </label>
            );
          })}
          {!options.length && <span className="col-span-full text-small text-quiet">{a.empty}</span>}
        </div>
      ) : (
        <input
          {...props}
          value={numeric ? digits(value) : value}
          className={inputClass}
          inputMode={numeric ? "numeric" : "text"}
          dir={numeric ? "ltr" : undefined}
          onChange={(e) =>
            set(numeric ? toAsciiDigits(e.target.value).replace(/[,\u066c\s]/g, "") : e.target.value)
          }
        />
      )}
      {(error || hint) && (
        <p
          id={`${id}-description`}
          role={error ? "alert" : undefined}
          className={cn("text-small", error ? "text-danger" : "text-quiet")}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function AdminForm({ spec, close, error }: { spec: FormSpec; close?: () => void; error?: string }) {
  const [values, setValues] = useState<Values>(() => ({
    ...Object.fromEntries(spec.fields.map((f) => [f.key, ""])),
    ...spec.initial,
  }));
  const [errors, setErrors] = useState<Errors>({});
  const { confirm, execute } = useActions();
  const formId = useId();
  const fields = spec.fields.filter((f) => !f.show || f.show(values));
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const clean = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
    const issues = spec.validate?.(clean) ?? {};
    for (const f of fields) {
      const error = check(f, clean[f.key], clean);
      if (error) issues[f.key] = error;
    }
    setErrors(issues);
    if (Object.values(issues).some(Boolean)) {
      const node = e.currentTarget;
      requestAnimationFrame(() => node.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const run = () => {
      spec.save(clean);
      close?.();
    };
    if (spec.confirm)
      confirm({
        title: spec.title,
        body: typeof spec.confirm === "function" ? spec.confirm(clean) : spec.confirm,
        run,
        danger: spec.danger,
      });
    else execute(run);
  };
  const buttons = (
    <>
      {error && (
        <p role="alert" className="w-full text-small text-danger">
          {error}
        </p>
      )}
      <Btn type="submit" form={formId} tone={spec.danger ? "danger" : "solid"}>
        {spec.submit ?? a.save}
      </Btn>
      {close && <Btn onClick={close}>{a.cancel}</Btn>}
    </>
  );
  const form = (
    <form id={formId} onSubmit={submit} noValidate className="grid grid-cols-2 gap-4">
      {spec.intro && <div className="col-span-full text-data text-text-muted">{spec.intro}</div>}
      {fields.map((f) => (
        <FieldInput
          key={f.key}
          field={f}
          values={values}
          error={errors[f.key]}
          set={(v) => {
            const reset = Object.fromEntries((f.reset ?? []).map((k) => [k, ""]));
            setValues({ ...values, [f.key]: v, ...reset });
            setErrors({ ...errors, [f.key]: undefined });
          }}
        />
      ))}
      {spec.extra && <div className="col-span-full">{spec.extra(values)}</div>}
      {!close && <div className="col-span-full mt-1 flex gap-2">{buttons}</div>}
    </form>
  );
  return close ? (
    <Overlay title={spec.title} close={close} footer={buttons}>
      {form}
    </Overlay>
  ) : (
    form
  );
}

export function AdminToast() {
  const [toast] = useToasts();
  if (!toast) return null;
  const Glyph = toast.tone === "danger" ? IconAlertTriangle : IconCircleCheck;
  return (
    <div
      role="status"
      key={toast.id}
      className="admin-popup admin-toast pointer-events-none animate-screen fixed inset-x-4 bottom-6 z-50 mx-auto flex w-fit max-w-app items-center gap-2 rounded-sm border border-line bg-paper px-4 py-3 text-data text-text"
    >
      <Glyph className={cn("icon-md", toast.tone === "danger" ? "text-danger" : "text-success")} />
      {toast.title}
    </div>
  );
}

export function ActionProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Question | null>(null);
  const [form, setForm] = useState<FormSpec | null>(null);
  const [failed, setFailed] = useState("");
  const execute = (run: () => void) => {
    try {
      const user = getDb().currentUserId;
      run();
      setAsk(null);
      if (getDb().currentUserId === user) pushToast({ title: a.done, tone: "success" });
    } catch (error) {
      const message = error instanceof Error ? error.message : a.error;
      setFailed(message);
      pushToast({ title: message, tone: "danger" });
    }
  };
  return (
    <Context.Provider
      value={{
        execute,
        edit: (spec) => {
          setForm(spec);
          setFailed("");
        },
        confirm: (spec) => {
          setFailed("");
          setAsk(spec);
        },
      }}
    >
      {children}
      {form && <AdminForm spec={form} close={() => setForm(null)} error={ask ? undefined : failed} />}
      {ask && (
        <Overlay
          size="confirm"
          title={ask.title}
          close={() => setAsk(null)}
          footer={
            <>
              {ask.run && (
                <Btn tone={ask.danger ? "danger" : "solid"} onClick={() => execute(ask.run!)}>
                  {ask.label ?? a.confirm}
                </Btn>
              )}
              <Btn onClick={() => setAsk(null)}>{ask.run ? a.cancel : a.close}</Btn>
            </>
          }
        >
          <div className="text-body text-text-muted">{ask.body}</div>
          {failed && (
            <div role="alert" className="text-data text-danger">
              {failed}
            </div>
          )}
        </Overlay>
      )}
      <AdminToast />
    </Context.Provider>
  );
}
