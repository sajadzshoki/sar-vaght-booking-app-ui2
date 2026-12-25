import {
  IconBell,
  IconBuildingStore,
  IconCalendarEvent,
  IconChevronLeft,
  IconEdit,
  IconHeadset,
  IconHeart,
  IconInfoCircle,
  IconLock,
  IconLogout,
  IconMapPin,
  IconMoon,
  IconStar,
  IconSun,
  type Icon,
} from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Photo } from "@/components/base/Photo";
import { Thumb } from "@/components/base/Thumb";
import { FormField } from "@/components/shared/FormField";
import { ListState } from "@/components/shared/ListState";
import { MapPinPicker } from "@/components/shared/MapPinPicker";
import { PageHeader } from "@/components/shared/PageHeader";
import { SelectField } from "@/components/shared/SelectField";
import { Sheet } from "@/components/shared/Sheet";
import { TextInput } from "@/components/shared/TextInput";
import { t } from "@/i18n";
import { formatDecimal, formatDigits, formatJalaliDayMonth, formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { Theme } from "@/lib/useTheme";
import { customerService } from "@/services/api";
import { getUnreadNotificationCount } from "@/services/queries";
import { getCurrentUser, useDb, useRawDb } from "@/services/store";
import { cn } from "@/utils/cn";

interface ProfileRow {
  icon: Icon;
  label: string;
  value?: string;
  onClick: () => void;
}

function Section({ title, rows }: { title: string; rows: ProfileRow[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-section text-text">{title}</h2>
      <Card className="overflow-hidden">
        {rows.map((row) => {
          const Glyph = row.icon;
          return (
            <button
              key={row.label}
              type="button"
              onClick={row.onClick}
              className="pressable flex min-h-14 w-full items-center gap-3 px-4 text-start [&+&]:border-t [&+&]:border-border"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-2 text-primary">
                <Glyph className="icon-md" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-bold text-text">{row.label}</span>
                {row.value && <span className="block truncate text-small text-text-muted">{row.value}</span>}
              </span>
              <IconChevronLeft className="icon-sm shrink-0 text-text-muted" aria-hidden="true" />
            </button>
          );
        })}
      </Card>
    </section>
  );
}

interface ProfileScreenProps {
  theme: Theme;
  onToggleTheme: () => void;
  onOpenBusinessPanel: () => void;
  onCreateBusiness: () => void;
  onLoggedOut: () => void;
  onOpenAppointments: () => void;
  onOpenFavorites: () => void;
  onOpenNotifications: () => void;
}

export function ProfileScreen({
  theme,
  onToggleTheme,
  onOpenBusinessPanel,
  onCreateBusiness,
  onLoggedOut,
  onOpenAppointments,
  onOpenFavorites,
  onOpenNotifications,
}: ProfileScreenProps) {
  const db = useDb();
  const raw = useRawDb();
  const [editing, setEditing] = useState(false);
  const [location, setLocation] = useState(false);
  const [password, setPassword] = useState(false);
  const [reviews, setReviews] = useState(false);
  const [support, setSupport] = useState(false);
  const [about, setAbout] = useState(false);

  const user = getCurrentUser(db);
  const [name, setName] = useState(user?.name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [cityId, setCityId] = useState(user?.cityId ?? "");
  const [neighborhoodId, setNeighborhoodId] = useState(user?.neighborhoodId ?? "");
  const [lat, setLat] = useState(user?.lat ?? 35.701);
  const [lng, setLng] = useState(user?.lng ?? 51.391);
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  if (!user) return null;

  const myReviews = raw.reviews.filter((r) => r.customerId === user.id);
  const upcoming = db.appointments.filter(
    (a) => a.customerId === user.id && (a.status === "confirmed" || a.status === "in_progress"),
  ).length;
  const unread = getUnreadNotificationCount(db, "customer", user);
  const city = db.cities.find((c) => c.id === user.cityId);
  const area = db.neighborhoods.find((n) => n.id === user.neighborhoodId);
  const count = (n: number) => (n ? t("profile.values.count", { count: formatNumber(n) }) : undefined);

  const saveLocation = () =>
    customerService.updateProfile({
      name: user.name,
      avatarUrl: user.avatarUrl,
      address,
      cityId,
      neighborhoodId: neighborhoodId || undefined,
      lat,
      lng,
    });

  const saveEdit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    customerService.updateProfile({
      name: name.trim(),
      avatarUrl,
      address: user.address ?? "",
      cityId: user.cityId,
      neighborhoodId: user.neighborhoodId,
      lat: user.lat,
      lng: user.lng,
    });
    setEditing(false);
  };

  const savePassword = (event: FormEvent) => {
    event.preventDefault();
    if (newPassword.trim().length < 4) {
      setPasswordError(t("profile.passwordTooShort"));
      return;
    }
    customerService.setPassword(newPassword.trim());
    setNewPassword("");
    setPasswordError("");
    setPassword(false);
  };

  const neighborhoodOptions = db.neighborhoods.filter((n) => n.active && n.cityId === cityId);

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t("profile.title")} />

      <Card className="flex items-center gap-3 p-4">
        <Photo src={mediaUrl(user.avatarUrl)} className="size-16 shrink-0 rounded-full border-2 border-primary" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-title text-text">{user.name}</h2>
          <p className="text-small text-text-muted">{formatDigits(user.phone)}</p>
        </div>
        <Button
          variant="soft"
          size="sm"
          onClick={() => {
            setName(user.name);
            setAvatarUrl(user.avatarUrl);
            setEditing(true);
          }}
          iconStart={<IconEdit className="icon-sm" aria-hidden="true" />}
        >
          {t("common.edit")}
        </Button>
      </Card>

      <Section
        title={t("profile.sections.activity")}
        rows={[
          { icon: IconCalendarEvent, label: t("home.nav.appointments"), value: count(upcoming), onClick: onOpenAppointments },
          { icon: IconHeart, label: t("profile.rows.favorites"), value: count(db.favoriteBusinessIds.length), onClick: onOpenFavorites },
          { icon: IconStar, label: t("profile.rows.myReviews"), value: count(myReviews.length), onClick: () => setReviews(true) },
        ]}
      />

      <Section
        title={t("profile.sections.account")}
        rows={[
          {
            icon: IconMapPin,
            label: t("profile.addressSection"),
            value: area?.name ?? city?.name ?? t("profile.values.noLocation"),
            onClick: () => setLocation(true),
          },
          {
            icon: IconLock,
            label: t("profile.rows.password"),
            value: t(user.password ? "profile.values.passwordOn" : "profile.values.passwordOff"),
            onClick: () => setPassword(true),
          },
          {
            icon: IconBell,
            label: t("common.notifications"),
            value: unread ? t("profile.values.unread", { count: formatNumber(unread) }) : undefined,
            onClick: onOpenNotifications,
          },
        ]}
      />

      <Section
        title={t("profile.sections.app")}
        rows={[
          {
            icon: theme === "dark" ? IconMoon : IconSun,
            label: t("profile.rows.theme"),
            value: t(theme === "dark" ? "profile.values.dark" : "profile.values.light"),
            onClick: onToggleTheme,
          },
          { icon: IconHeadset, label: t("profile.rows.support"), value: t("profile.supportPhone"), onClick: () => setSupport(true) },
          { icon: IconInfoCircle, label: t("profile.rows.about"), value: t("profile.aboutVersion"), onClick: () => setAbout(true) },
        ]}
      />

      <div className="mt-1 flex flex-col gap-3 border-t border-border pt-5">
        <Card className="flex flex-col gap-2 p-4">
          <h2 className="flex items-center gap-2 text-section text-text">
            <IconBuildingStore className="icon-md text-primary" aria-hidden="true" />
            {t("profile.businessModeTitle")}
          </h2>
          <Button
            variant="primary"
            block
            spread
            onClick={user.businessId ? onOpenBusinessPanel : onCreateBusiness}
            iconEnd={<IconChevronLeft className="icon-md" aria-hidden="true" />}
          >
            {t(user.businessId ? "profile.openBusinessPanel" : "profile.createBusiness")}
          </Button>
        </Card>

        <Button
          variant="soft"
          block
          onClick={onLoggedOut}
          iconStart={<IconLogout className="icon-md text-danger" aria-hidden="true" />}
        >
          {t("profile.logout")}
        </Button>
      </div>

      <Sheet open={editing} onClose={() => setEditing(false)} title={t("profile.editProfile")}>
        <form onSubmit={saveEdit} className="flex flex-col gap-4 pb-4">
          <FormField label={t("profile.avatarLabel")}>
            <div className="flex flex-wrap gap-2">
              {["/media/customers/maryam.jpg", "/media/customers/ali.jpg", "/media/services/makeup.jpg", "/media/services/nails.jpg", "/media/services/hair.jpg"].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAvatarUrl(preset)}
                    className={cn("pressable rounded-full p-0.5", avatarUrl === preset && "ring-2 ring-primary")}
                  >
                    <Thumb src={mediaUrl(preset)} size="sm" />
                  </button>
                ),
              )}
            </div>
          </FormField>
          <FormField label={t("profile.nameLabel")}>
            <TextInput value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <Button type="submit" variant="cta" block>
            {t("common.save")}
          </Button>
        </form>
      </Sheet>

      <Sheet open={location} onClose={() => setLocation(false)} title={t("profile.addressSection")}>
        <div className="flex flex-col gap-4 pb-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t("cityPicker.cityLabel")}>
              <SelectField
                aria-label={t("cityPicker.cityLabel")}
                value={cityId}
                onChange={(e) => {
                  setCityId(e.target.value);
                  setNeighborhoodId("");
                }}
              >
                {db.cities
                  .filter((c) => c.active)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </SelectField>
            </FormField>
            <FormField label={t("cityPicker.neighborhoodLabel")}>
              <SelectField
                aria-label={t("cityPicker.neighborhoodLabel")}
                value={neighborhoodId}
                disabled={!neighborhoodOptions.length}
                onChange={(e) => setNeighborhoodId(e.target.value)}
              >
                <option value="">—</option>
                {neighborhoodOptions.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </SelectField>
            </FormField>
          </div>
          <FormField label={t("profile.addressLabel")}>
            <TextInput
              placeholder={t("profile.addressPlaceholder")}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </FormField>
          <MapPinPicker
            lat={lat}
            lng={lng}
            label={t("profile.mapHint")}
            onChange={(nextLat, nextLng) => {
              setLat(nextLat);
              setLng(nextLng);
            }}
          />
          <Button variant="cta" block onClick={() => { saveLocation(); setLocation(false); }}>
            {t("common.save")}
          </Button>
        </div>
      </Sheet>

      <Sheet open={password} onClose={() => setPassword(false)} title={t("profile.securityTitle")}>
        <form onSubmit={savePassword} className="flex flex-col gap-4 pb-4">
          <p className="text-small text-text-muted">
            {t(user.password ? "profile.passwordSetHint" : "profile.passwordUnsetHint")}
          </p>
          <FormField label={t("profile.newPasswordLabel")} error={passwordError || undefined}>
            <TextInput
              type="password"
              placeholder={t("profile.newPasswordPlaceholder")}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setPasswordError("");
              }}
            />
          </FormField>
          <Button type="submit" variant="cta" block>
            {t("profile.savePassword")}
          </Button>
        </form>
      </Sheet>

      <Sheet open={reviews} onClose={() => setReviews(false)} title={t("profile.rows.myReviews")}>
        <ListState
          isEmpty={myReviews.length === 0}
          skeleton="cards"
          emptyIcon={IconStar}
          emptyTitle={t("profile.emptyReviewsTitle")}
          emptySubtitle={t("profile.emptyReviewsSubtitle")}
        >
          <ul className="flex flex-col gap-2 pb-4">
            {myReviews.map((review) => {
              const business = db.businesses.find((b) => b.id === review.businessId);
              return (
                <li key={review.id}>
                  <Card className="flex flex-col gap-1.5 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-body font-bold text-text">{business?.name ?? ""}</span>
                      <span className="text-small font-bold text-rating">★ {formatDecimal(review.rating)}</span>
                    </div>
                    <p className="text-pretty text-small text-text-muted">{review.comment}</p>
                    <span className="text-small text-text-muted">{formatJalaliDayMonth(review.createdAt)}</span>
                  </Card>
                </li>
              );
            })}
          </ul>
        </ListState>
      </Sheet>

      <Sheet open={support} onClose={() => setSupport(false)} title={t("profile.supportTitle")}>
        <div className="flex flex-col gap-3 pb-4">
          <p className="text-pretty text-body text-text-muted">{t("profile.supportBody")}</p>
          <Card className="flex flex-col gap-2 p-4 text-body">
            <span className="font-bold text-text">{t("profile.supportPhone")}</span>
            <span className="text-text-muted">{t("profile.supportEmail")}</span>
            <span className="text-text-muted">{t("profile.supportHours")}</span>
          </Card>
        </div>
      </Sheet>

      <Sheet open={about} onClose={() => setAbout(false)} title={t("profile.aboutTitle")}>
        <div className="flex flex-col gap-3 pb-4">
          <p className="text-pretty text-body text-text-muted">{t("profile.aboutBody")}</p>
          <p className="text-small text-text-muted">{t("profile.aboutVersion")}</p>
        </div>
      </Sheet>
    </main>
  );
}
