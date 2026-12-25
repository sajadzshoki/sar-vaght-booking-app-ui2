import { formatNumber } from "@/lib/format";
import labels from "@/i18n/adminData.fa.json";
import { commit, uid } from "./access";
import { balances } from "./reporting";
import { reference } from "./businessAdmin";
import { getCurrentUser, getDb } from "./store";
import { refundDraft } from "./policy";

export function returnPayment(id: string, amount: number, reason: string) {
  const apt = reference(getDb().appointments, id);
  commit(
    "finance",
    "refund",
    `${apt.customerName} / ${apt.serviceName} / ${apt.id.replace(/\D/g, "")}`,
    (db) => {
      refundDraft(db, reference(db.appointments, id), amount, reason, getCurrentUser(db)!.name);
    },
    `${formatNumber(amount)} ${labels.toman} / ${reason}`,
  );
}

export function settle(entries: { id: string; due: number }[]) {
  const names = entries.map((r) => reference(getDb().businesses, r.id).name);
  commit(
    "finance",
    "settle",
    names.join(" / "),
    (db) => {
      const live = balances(db);
      for (const entry of entries) {
        const { due } = reference(live, entry.id);
        if (due <= 0 || due !== entry.due) throw new Error(labels.noPayout);
        db.settlements.unshift({
          id: uid("payout"),
          businessId: entry.id,
          amount: due,
          at: db.serverTime,
          by: getCurrentUser(db)!.name,
          reference: String(Date.now()).slice(-9) + String(db.settlements.length),
        });
      }
    },
    `${formatNumber(entries.reduce((sum, r) => sum + r.due, 0))} ${labels.toman}`,
  );
}
