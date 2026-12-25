import {
  IconArrowLeft,
  IconArrowRight,
  IconCalendarCheck,
  IconCalendarEvent,
  IconChevronDown,
  IconChevronLeft,
  IconChevronUp,
  IconClock,
  IconCoffee,
  IconCreditCard,
  IconInfoCircle,
  IconLocation,
  IconMapPin,
  IconMessagePlus,
  IconParking,
  IconPhoto,
  IconRosetteDiscountCheckFilled,
  IconShare,
  IconUser,
  IconWifi,
  type Icon,
} from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { BrandMark } from "@/components/base/BrandMark";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { FavoriteButton } from "@/components/base/FavoriteButton";
import { IconButton } from "@/components/base/IconButton";
import { ListRow } from "@/components/base/ListRow";
import { Photo } from "@/components/base/Photo";
import { Rating } from "@/components/base/Rating";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Tabs, type TabItem } from "@/components/base/Tabs";
import { Thumb } from "@/components/base/Thumb";
import { FormField } from "@/components/shared/FormField";
import { ListState } from "@/components/shared/ListState";
import { MapPinPicker } from "@/components/shared/MapPinPicker";
import { StarInput } from "@/components/shared/StarInput";
import { TextArea } from "@/components/shared/TextArea";
import { t, type MessageKey } from "@/i18n";
import { formatClockString, formatDecimal, formatJalaliDayMonth, formatNumber, formatPercent } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { useScrolledPast } from "@/lib/useScrolledPast";
import { customerService } from "@/services/api";
import { getBusinessRatingAndCount, isBusinessOpenAt } from "@/services/queries";
import { pushToast, useDb } from "@/services/store";
import type { AmenityKey } from "@/types/domain";
import { cn } from "@/utils/cn";

const amenityIcons: Record<AmenityKey, Icon> = {
  online_booking: IconCalendarCheck,
  card_payment: IconCreditCard,
  refreshments: IconCoffee,
  wifi: IconWifi,
  parking: IconParking,
};

interface BusinessScreenProps {
  businessId: string;
  favorite: boolean;
  onToggleFavorite: () => void;
  onBack: () => void;
  onBook: (serviceId?: string) => void;
}

export function BusinessScreen({ businessId, favorite, onToggleFavorite, onBack, onBook }: BusinessScreenProps) {
  const db = useDb();
  const [tab, setTab] = useState("services");
  const [showAllServices, setShowAllServices] = useState(false);
  const [writingReview, setWritingReview] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [sentinelRef, scrolled] = useScrolledPast<HTMLSpanElement>();

  const business = db.businesses.find((b) => b.id === businessId);
  if (!business) return null;

  const services = db.services.filter((s) => s.businessId === business.id && s.active);
  const visibleServices = showAllServices ? services : services.slice(0, 3);
  const reviews = db.reviews.filter((r) => r.businessId === business.id);
  const staff = db.staff.filter((s) => s.businessId === business.id && s.active);
  const { rating, reviewCount } = getBusinessRatingAndCount(db, business);
  const isOpen = isBusinessOpenAt(business, db.serverTime);

  const province = db.provinces.find((p) => p.id === business.provinceId);
  const city = db.cities.find((c) => c.id === business.cityId);
  const neighborhood = db.neighborhoods.find((n) => n.id === business.neighborhoodId);
  const fullLocation = [province?.name, city?.name, neighborhood?.name].filter(Boolean).join(t("common.separator"));

  const tabs: TabItem[] = [
    { id: "services", label: t("business.tabs.services") },
    { id: "reviews", label: t("business.tabs.reviews", { count: formatNumber(reviewCount) }) },
    { id: "info", label: t("business.tabs.info") },
  ];

  const handleShare = () => {
    navigator.clipboard?.writeText(business.name).catch(() => {});
    pushToast({ title: t("common.shareCopied"), tone: "success" });
  };

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      setReviewError(t("business.reviews.commentRequired"));
      return;
    }
    customerService.submitReview({
      businessId: business.id,
      rating: reviewRating,
      comment: reviewComment,
    });
    setReviewComment("");
    setReviewRating(5);
    setReviewError("");
    setWritingReview(false);
  };

  const policyText =
    business.paymentPolicy === "deposit"
      ? t("business.info.policies.deposit", { percent: formatPercent(business.depositPercent) })
      : business.paymentPolicy === "full"
        ? t("business.info.policies.full")
        : t("business.info.policies.none");

  return (
    <>
      <header className="vt-header enter enter-0 fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-app">
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 border-b border-border bg-glass shadow-float backdrop-blur-glass transition-motion",
            !scrolled && "opacity-0",
          )}
        />
        <div className="relative px-4 pb-2.5 pt-safe">
          <div className="relative flex items-center justify-between">
            <IconButton variant="scrim" onSurface={scrolled} label={t("common.back")} onClick={onBack}>
              <IconArrowRight className="icon-lg" aria-hidden="true" />
            </IconButton>
            <p
              aria-hidden={!scrolled}
              className="pointer-events-none absolute inset-x-28 inset-y-0 flex items-center justify-center"
            >
              <span
                className={cn(
                  "truncate text-section text-text transition-motion",
                  !scrolled && "translate-y-1 opacity-0",
                )}
              >
                {business.name}
              </span>
            </p>
            <div className="flex gap-2">
              <FavoriteButton active={favorite} onToggle={onToggleFavorite} onSurface={scrolled} />
              <IconButton variant="scrim" onSurface={scrolled} label={t("common.share")} onClick={handleShare}>
                <IconShare className="icon-lg" aria-hidden="true" />
              </IconButton>
            </div>
          </div>
        </div>
      </header>

      <div className="vt-cover relative h-72 overflow-hidden">
        <Photo src={mediaUrl(business.coverUrl)} eager className="size-full" imageClassName="parallax" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-cover" />
        <span ref={sentinelRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-26 h-px" />
        <span className="absolute bottom-12 end-4 inline-flex items-center gap-1.5 rounded-full bg-scrim px-3 py-1 text-small font-bold text-on-primary">
          <IconPhoto className="icon-sm" aria-hidden="true" />
          {t("business.imageCounter", {
            current: formatNumber(1),
            total: formatNumber(business.galleryCount),
          })}
        </span>
      </div>

      <main className="vt-panel relative -mt-8 flex flex-col gap-5 rounded-t-xl border-t border-border bg-bg bg-gradient-page px-4 pb-cta pt-5">
        <section className="enter enter-1 flex items-center gap-3">
          <BrandMark />
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1.5 text-title text-text">
              {business.name}
              {business.isVerified && (
                <IconRosetteDiscountCheckFilled
                  className="icon-md text-primary"
                  role="img"
                  aria-label={t("common.verified")}
                />
              )}
            </h1>
            <Rating>
              {t("common.ratingWithReviews", {
                rating: formatDecimal(rating),
                count: formatNumber(reviewCount),
              })}
            </Rating>
            <p className="text-small text-text-muted">{business.category}</p>
          </div>
        </section>

        <div className="enter enter-2 no-scrollbar -mx-4 -my-3 flex gap-1.5 overflow-x-auto px-4 py-3 xs:gap-2">
          <Chip
            className="grow"
            onClick={() => setTab("info")}
            icon={<IconMapPin className="icon-sm text-primary" aria-hidden="true" />}
          >
            {business.address}
          </Chip>
          <Chip
            className="grow"
            onClick={() => setTab("info")}
            icon={<IconLocation className="icon-sm text-primary" aria-hidden="true" />}
          >
            {t("common.distance", { value: formatDecimal(business.distanceKm) })}
          </Chip>
          <Chip
            className="grow"
            tone={isOpen ? "success" : "default"}
            onClick={() => setTab("info")}
            icon={<span className={cn("size-2 rounded-full", isOpen ? "bg-success" : "bg-danger")} />}
            trailing={<IconChevronLeft className="icon-sm hidden text-text-muted xs:block" aria-hidden="true" />}
          >
            {t(isOpen ? "business.open" : "business.closed")}
          </Chip>
        </div>

        <section className="enter enter-3 flex flex-col gap-3">
          <Tabs label={t("business.tabs.label")} items={tabs} value={tab} onChange={setTab} />

          {tab === "services" && (
            <div className="flex flex-col gap-2">
              <ListState
                isEmpty={services.length === 0}
                skeleton="rows"
                emptyTitle={t("business.emptyServicesTitle")}
                emptySubtitle={t("business.emptyServicesSubtitle")}
              >
                <ul className="flex flex-col gap-2">
                  {visibleServices.map((service) => (
                    <li key={service.id}>
                      <button type="button" onClick={() => onBook(service.id)} className="pressable block w-full text-start">
                        <ListRow
                          leading={<Thumb src={mediaUrl(service.imageUrl)} />}
                          title={service.name}
                          subtitle={
                            <>
                              <IconClock className="icon-sm" aria-hidden="true" />
                              {t("common.minutes", { count: formatNumber(service.durationMinutes) })}
                            </>
                          }
                          trailing={
                            <>
                              <IconChevronLeft className="icon-md text-text-muted" aria-hidden="true" />
                              <span className="shrink-0 whitespace-nowrap rounded-full bg-surface-2 px-3 py-1.5 text-small font-bold text-on-soft">
                                {t("common.price", { amount: formatNumber(service.price) })}
                              </span>
                            </>
                          }
                        />
                      </button>
                    </li>
                  ))}
                </ul>
                {services.length > 3 && (
                  <Button
                    variant="soft"
                    block
                    onClick={() => setShowAllServices((v) => !v)}
                    iconEnd={
                      showAllServices ? (
                        <IconChevronUp className="icon-md" aria-hidden="true" />
                      ) : (
                        <IconChevronDown className="icon-md" aria-hidden="true" />
                      )
                    }
                  >
                    {showAllServices
                      ? t("business.lessServices")
                      : t("business.allServices", { count: formatNumber(Math.max(services.length, business.galleryCount)) })}
                  </Button>
                )}
              </ListState>
            </div>
          )}

          {tab === "reviews" && (
            <div className="flex flex-col gap-3">
              <Card className="flex items-center justify-between gap-3 p-4">
                <div>
                  <Rating>
                    {t("business.reviews.summary", {
                      rating: formatDecimal(rating),
                      count: formatNumber(reviewCount),
                    })}
                  </Rating>
                </div>
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => setWritingReview((v) => !v)}
                  iconStart={<IconMessagePlus className="icon-sm" aria-hidden="true" />}
                >
                  {t("business.reviews.addBtn")}
                </Button>
              </Card>

              {writingReview && (
                <Card className="p-4">
                  <form onSubmit={handleReviewSubmit} className="flex flex-col gap-3">
                    <FormField label={t("business.reviews.ratingLabel")}>
                      <StarInput value={reviewRating} onChange={setReviewRating} />
                    </FormField>
                    <FormField label={t("business.reviews.commentLabel")} error={reviewError || undefined}>
                      <TextArea
                        rows={3}
                        placeholder={t("business.reviews.commentPlaceholder")}
                        value={reviewComment}
                        onChange={(e) => {
                          setReviewComment(e.target.value);
                          setReviewError("");
                        }}
                      />
                    </FormField>
                    <div className="flex gap-2">
                      <Button type="submit" variant="primary" size="sm">
                        {t("business.reviews.submit")}
                      </Button>
                      <Button variant="soft" size="sm" onClick={() => setWritingReview(false)}>
                        {t("common.cancel")}
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              <ListState
                isEmpty={reviews.length === 0}
                skeleton="cards"
                emptyTitle={t("business.reviews.emptyTitle")}
                emptySubtitle={t("business.reviews.emptySubtitle")}
              >
                <ul className="flex flex-col gap-2">
                  {reviews.map((rev) => (
                    <li key={rev.id}>
                      <Card className="flex flex-col gap-2 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <Thumb src={mediaUrl(rev.customerAvatarUrl)} size="sm" />
                            <div>
                              <p className="text-body font-bold text-text">{rev.customerName}</p>
                              <p className="text-small text-text-muted">
                                {rev.serviceName ? `${rev.serviceName} • ` : ""}
                                {formatJalaliDayMonth(rev.createdAt)}
                              </p>
                            </div>
                          </div>
                          <Rating>{formatDecimal(rev.rating)}</Rating>
                        </div>
                        <p className="text-pretty text-body text-text-muted">{rev.comment}</p>
                      </Card>
                    </li>
                  ))}
                </ul>
              </ListState>
            </div>
          )}

          {tab === "info" && (
            <div className="flex flex-col gap-3">
              <Card className="flex flex-col gap-2 p-4">
                <h2 className="text-section text-text">{t("business.info.location")}</h2>
                <p className="text-small text-text-muted">{fullLocation}</p>
                <p className="text-body text-text">{business.address}</p>
                <MapPinPicker lat={business.lat} lng={business.lng} label={neighborhood?.name ?? business.address} />
              </Card>

              <Card className="flex flex-col gap-2 p-4">
                <h2 className="text-section text-text">{t("business.info.paymentPolicyTitle")}</h2>
                <div>
                  <StatusBadge tone="primary">{policyText}</StatusBadge>
                </div>
              </Card>

              <Card className="flex flex-col gap-2 p-4">
                <h2 className="text-section text-text">{t("business.info.schedule")}</h2>
                <ul className="flex flex-col gap-1.5">
                  {business.weeklySchedule.map((day) => (
                    <li key={day.dayIndex} className="flex items-center justify-between text-small">
                      <span className="font-bold text-text">{t(`weekdays.d${day.dayIndex}` as MessageKey)}</span>
                      <span className="text-text-muted">
                        {day.open
                          ? `${formatClockString(day.startTime)} - ${formatClockString(day.endTime)}`
                          : t("business.info.closedDay")}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>

              {staff.length > 0 && (
                <Card className="flex flex-col gap-2 p-4">
                  <h2 className="text-section text-text">{t("business.info.staffTitle")}</h2>
                  <ul className="flex flex-col gap-2">
                    {staff.map((member) => (
                      <li key={member.id} className="flex items-center gap-2.5">
                        <Thumb src={mediaUrl(member.avatarUrl)} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-body font-bold text-text">{member.name}</p>
                          <p className="text-small text-text-muted">{member.roleTitle}</p>
                        </div>
                        <IconUser className="icon-sm text-primary" aria-hidden="true" />
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          )}
        </section>

        {tab === "services" && (
          <>
            <Card className="enter enter-4 p-4">
              <h2 className="flex items-center gap-2 text-section text-text">
                <IconInfoCircle className="icon-md text-primary" aria-hidden="true" />
                {t("business.about")}
              </h2>
              <p className="mt-1 text-pretty text-body text-text-muted">{business.about}</p>
            </Card>

            <ul aria-label={t("business.amenitiesTitle")} className="enter enter-5 grid grid-cols-5 gap-2">
              {business.amenities.map((key) => {
                const AmenityIcon = amenityIcons[key];
                return (
                  <li
                    key={key}
                    className="flex flex-col items-center gap-1 rounded-md border border-border bg-gradient-card px-0.5 py-2.5 text-center shadow-card"
                  >
                    <AmenityIcon className="icon-lg text-primary" aria-hidden="true" />
                    <span className="flex min-h-10 items-center text-small text-text xs:min-h-0">
                      {t(`business.amenities.${key}`)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>

      <div className="enter enter-6 pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-app bg-gradient-fade px-4 pb-safe pt-8">
        <Button
          variant="cta"
          size="lg"
          block
          spread
          onClick={() => onBook()}
          className="pointer-events-auto"
          iconStart={<IconCalendarEvent className="icon-lg" aria-hidden="true" />}
          iconEnd={<IconArrowLeft className="icon-lg" aria-hidden="true" />}
        >
          {t("business.book")}
        </Button>
      </div>
    </>
  );
}
