import {
  IconArrowLeft,
  IconArrowRight,
  IconDeviceMobile,
  IconKey,
  IconLock,
  IconSparkles,
} from "@tabler/icons-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import calendarIllustration from "@/assets/media/illustrations/calendar.webp";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { CloudBackdrop } from "@/components/base/CloudBackdrop";
import { IconButton } from "@/components/base/IconButton";
import { Logo } from "@/components/base/Logo";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Tabs, type TabItem } from "@/components/base/Tabs";
import { FormField } from "@/components/shared/FormField";
import { TextInput } from "@/components/shared/TextInput";
import { StickyHeader } from "@/components/shared/StickyHeader";
import { t } from "@/i18n";
import { formatDigits, formatNumber, toAsciiDigits } from "@/lib/format";
import { authService, TEST_OTP_CODE } from "@/services/api";
import type { Role } from "@/types/domain";

interface AuthScreenProps {
  onAuthenticated: (needsOnboarding: boolean) => void;
  onCancel?: () => void;
}

const selectableRoles: Role[] = ["customer", "business", "staff"];

export function AuthScreen({ onAuthenticated, onCancel }: AuthScreenProps) {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [authMode, setAuthMode] = useState("otp");
  const [role, setRole] = useState<Role>("customer");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [error, setError] = useState("");
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (step !== "otp" || secondsLeft <= 0) return;
    const timer = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [step, secondsLeft]);

  const modeTabs: TabItem[] = [
    { id: "otp", label: t("auth.modeOtp") },
    { id: "password", label: t("auth.modePassword") },
  ];

  const cleanPhone = toAsciiDigits(phone).replace(/\D/g, "");
  const isValidPhone = /^09\d{9}$/.test(cleanPhone);

  const handlePhoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!isValidPhone) {
      setError(t("auth.phoneInvalid"));
      return;
    }
    if (authMode === "password") {
      const res = authService.loginWithPassword(cleanPhone, password);
      if (!res.ok) {
        setError(t("auth.passwordInvalid"));
        return;
      }
      onAuthenticated(res.needsOnboarding);
      return;
    }
    setOtpDigits(["", "", "", ""]);
    setSecondsLeft(60);
    setStep("otp");
    window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
  };

  const handleOtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const code = otpDigits.map(toAsciiDigits).join("");
    const res = authService.verifyOtp(cleanPhone, code, role);
    if (!res.ok) {
      setError(t("auth.otpInvalid"));
      return;
    }
    onAuthenticated(res.needsOnboarding);
  };

  const handleOtpInput = (idx: number, raw: string) => {
    const ascii = toAsciiDigits(raw).replace(/\D/g, "");
    setError("");
    if (ascii.length > 1) {
      const chars = ascii.slice(0, 4).split("");
      const next = ["", "", "", ""].map((_, i) => chars[i] ?? "");
      setOtpDigits(next);
      otpRefs.current[Math.min(chars.length, 3)]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[idx] = ascii;
    setOtpDigits(next);
    if (ascii && idx < 3) otpRefs.current[idx + 1]?.focus();
  };

  const applyQuickFill = (presetPhone: string, presetRole: Role) => {
    setPhone(presetPhone);
    setRole(presetRole);
    setAuthMode("otp");
    setError("");
    if (presetRole === "admin") {
      authService.verifyOtp(presetPhone, TEST_OTP_CODE, "admin");
      onAuthenticated(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col justify-between gap-5 px-4 pb-safe">
      <div className="flex flex-col gap-5">
        <StickyHeader className="-mx-4 flex items-center justify-between px-4">
          {onCancel ? (
            <IconButton label={t("common.back")} onClick={onCancel} className="-ms-2.5">
              <IconArrowRight className="icon-lg" aria-hidden="true" />
            </IconButton>
          ) : (
            <span className="size-11" />
          )}
          <Logo />
          <span className="size-11" />
        </StickyHeader>

        <section className="relative isolate flex flex-row-reverse items-center gap-2">
          <div className="min-w-0 flex-1 text-end">
            <h1 className="text-hero text-text">{t("auth.title")}</h1>
            <p className="mt-1 text-pretty text-body text-text-muted">{t("auth.subtitle")}</p>
          </div>
          <div className="relative shrink-0">
            <CloudBackdrop />
            <img src={calendarIllustration} alt="" width={340} height={350} className="animate-float relative h-auto w-24" />
          </div>
        </section>

        {step === "phone" ? (
          <Card className="flex flex-col gap-4 p-4">
            <Tabs label={t("auth.modeOtp")} items={modeTabs} value={authMode} onChange={(m) => { setAuthMode(m); setError(""); }} />

            <form onSubmit={handlePhoneSubmit} className="flex flex-col gap-4">
              {authMode === "otp" && (
                <FormField label={t("auth.roleLabel")}>
                  <div className="grid grid-cols-3 gap-2">
                    {selectableRoles.map((r) => (
                      <Chip key={r} selected={role === r} onClick={() => setRole(r)}>
                        {t(`auth.roles.${r}`)}
                      </Chip>
                    ))}
                  </div>
                </FormField>
              )}

              <FormField label={t("auth.phoneLabel")} htmlFor="auth-phone" error={error || undefined}>
                <TextInput
                  id="auth-phone"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  placeholder={t("auth.phonePlaceholder")}
                  value={formatDigits(phone)}
                  onChange={(e) => {
                    setPhone(toAsciiDigits(e.target.value));
                    setError("");
                  }}
                  leading={<IconDeviceMobile className="icon-md text-primary" aria-hidden="true" />}
                  className="text-center"
                />
              </FormField>

              {authMode === "password" && (
                <FormField label={t("auth.passwordLabel")} htmlFor="auth-password">
                  <TextInput
                    id="auth-password"
                    type="password"
                    placeholder={t("auth.passwordPlaceholder")}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    leading={<IconLock className="icon-md text-primary" aria-hidden="true" />}
                  />
                </FormField>
              )}

              <Button
                type="submit"
                variant="cta"
                size="lg"
                block
                spread
                iconStart={<IconKey className="icon-lg" aria-hidden="true" />}
                iconEnd={<IconArrowLeft className="icon-lg" aria-hidden="true" />}
              >
                {authMode === "otp" ? t("auth.sendOtp") : t("auth.loginWithPassword")}
              </Button>
            </form>

            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <p className="flex items-center gap-1.5 text-small font-bold text-text-muted">
                <IconSparkles className="icon-sm text-accent" aria-hidden="true" />
                {t("auth.quickFillTitle")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <Chip onClick={() => applyQuickFill("09121112233", "customer")}>
                  {t("auth.quickFill.customer")}
                </Chip>
                <Chip onClick={() => applyQuickFill("09123334455", "business")}>
                  {t("auth.quickFill.business")}
                </Chip>
                <Chip onClick={() => applyQuickFill("09125556677", "staff")}>
                  {t("auth.quickFill.staff")}
                </Chip>
                <Chip onClick={() => applyQuickFill("09129998877", "business")}>
                  {t("auth.quickFill.newBusiness")}
                </Chip>
                <Chip onClick={() => applyQuickFill("09120000000", "admin")}>
                  {t("auth.quickFill.admin")}
                </Chip>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="flex flex-col gap-4 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-section text-text">{t("auth.otpTitle")}</h2>
                <p className="text-small text-text-muted">
                  {t("auth.otpSubtitle", { phone: formatDigits(cleanPhone) })}
                </p>
              </div>
              <StatusBadge tone="info">{t("auth.otpHint")}</StatusBadge>
            </div>

            <form onSubmit={handleOtpSubmit} className="flex flex-col gap-4">
              <FormField label={t("auth.otpLabel")} error={error || undefined}>
                <div dir="ltr" className="grid grid-cols-4 gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      aria-label={`${t("auth.otpLabel")} ${formatNumber(idx + 1)}`}
                      value={formatDigits(digit)}
                      onChange={(e) => handleOtpInput(idx, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
                          otpRefs.current[idx - 1]?.focus();
                        }
                      }}
                      className="min-h-14 w-full rounded-md border border-border bg-gradient-card text-center text-title text-text shadow-card outline-none focus:border-primary"
                    />
                  ))}
                </div>
              </FormField>

              <Button
                type="submit"
                variant="cta"
                size="lg"
                block
                spread
                iconEnd={<IconArrowLeft className="icon-lg" aria-hidden="true" />}
              >
                {t("auth.verifyOtp")}
              </Button>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setError("");
                  }}
                  className="pressable min-h-11 text-small font-bold text-primary"
                >
                  {t("auth.editPhone")}
                </button>
                {secondsLeft > 0 ? (
                  <span className="text-small text-text-muted">
                    {t("auth.resendIn", { seconds: formatNumber(secondsLeft) })}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSecondsLeft(60)}
                    className="pressable min-h-11 text-small font-bold text-primary"
                  >
                    {t("auth.resendOtp")}
                  </button>
                )}
              </div>
            </form>
          </Card>
        )}
      </div>
    </main>
  );
}
