import type { Review } from "@/types/domain";
import a from "@/i18n/admin.fa.json";
import { reference } from "./businessAdmin";
import { commit } from "./access";

export function moderate(items: Review[], publish: boolean, reason = "") {
  if (!publish && !reason.trim()) throw new Error(a.required);
  commit(
    "reviews",
    publish ? "approve" : "hide",
    items.map((r) => r.customerName).join(" / "),
    (db) => {
      for (const item of items) {
        const r = reference(db.reviews, item.id);
        // A sampled legacy review already contributes to the historical aggregate.
        // Remove its contribution once; subsequent republishes count like any new review.
        if (r.baseline && !publish) {
          const b = reference(db.businesses, r.businessId);
          const sum = b.baseRating * b.baseReviewCount - r.rating;
          b.baseReviewCount = Math.max(0, b.baseReviewCount - 1);
          b.baseRating = b.baseReviewCount ? sum / b.baseReviewCount : 0;
          r.baseline = false;
        }
        r.moderation = publish ? "published" : "hidden";
        r.hideReason = publish ? undefined : reason;
      }
    },
    reason || items.map((r) => r.comment.slice(0, 48)).join(" / "),
  );
}
