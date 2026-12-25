import { IconCheck } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { FormField } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { SelectField } from "@/components/shared/SelectField";
import { ToggleSwitch } from "@/components/shared/ToggleSwitch";
import { t, type MessageKey } from "@/i18n";
import { formatClockString, formatNumber } from "@/lib/format";
import { businessService } from "@/services/api";
import { useDb } from "@/services/store";
import type { DaySchedule } from "@/types/domain";

const timeOptions = [
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
];

interface ScheduleManageScreenProps {
  businessId: string;
  isStaff: boolean;
  canModify: boolean;
  onBack: () => void;
}

export function ScheduleManageScreen({ businessId, isStaff, canModify, onBack }: ScheduleManageScreenProps) {
  const db = useDb();
  const business = db.businesses.find((b) => b.id === businessId);
  const [interval, setInterval] = useState(business?.slotIntervalMinutes ?? 30);
  const [schedule, setSchedule] = useState<DaySchedule[]>(() => structuredClone(business?.weeklySchedule ?? []));

  if (!business) return null;

  const updateDay = (dayIndex: number, patch: Partial<DaySchedule>) => {
    setSchedule((prev) => prev.map((d) => (d.dayIndex === dayIndex ? { ...d, ...patch } : d)));
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!canModify) return;
    businessService.updateSchedule(businessId, schedule, interval);
  };

  return (
    <main className="flex flex-col gap-5 px-4 pb-nav">
      <PageHeader title={t(isStaff ? "manage.schedulePage.staffTitle" : "manage.schedulePage.title")} onBack={onBack} />

      <form onSubmit={handleSave} className="flex flex-col gap-4">
        {!isStaff && (
          <Card className="p-4">
            <FormField label={t("manage.schedulePage.intervalLabel")}>
              <div className="flex flex-wrap gap-2">
                {[15, 30, 45, 60].map((mins) => (
                  <Chip key={mins} selected={interval === mins} onClick={() => setInterval(mins)}>
                    {t("common.minutes", { count: formatNumber(mins) })}
                  </Chip>
                ))}
              </div>
            </FormField>
          </Card>
        )}

        <ul className="flex flex-col gap-2">
          {schedule.map((day) => (
            <li key={day.dayIndex}>
              <Card className="flex flex-col gap-3 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body font-bold text-text">{t(`weekdays.d${day.dayIndex}` as MessageKey)}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-small text-text-muted">
                      {t(day.open ? "manage.schedulePage.openDay" : "business.info.closedDay")}
                    </span>
                    {canModify && (
                      <ToggleSwitch
                        checked={day.open}
                        onChange={(open) => updateDay(day.dayIndex, { open })}
                        label={t(`weekdays.d${day.dayIndex}` as MessageKey)}
                      />
                    )}
                  </div>
                </div>

                {day.open && (
                  <div className="grid grid-cols-2 gap-2">
                    <FormField label={t("manage.schedulePage.startTime")}>
                      <SelectField
                        disabled={!canModify}
                        value={day.startTime}
                        onChange={(e) => updateDay(day.dayIndex, { startTime: e.target.value })}
                      >
                        {timeOptions.map((tm) => (
                          <option key={tm} value={tm}>
                            {formatClockString(tm)}
                          </option>
                        ))}
                      </SelectField>
                    </FormField>
                    <FormField label={t("manage.schedulePage.endTime")}>
                      <SelectField
                        disabled={!canModify}
                        value={day.endTime}
                        onChange={(e) => updateDay(day.dayIndex, { endTime: e.target.value })}
                      >
                        {timeOptions.map((tm) => (
                          <option key={tm} value={tm}>
                            {formatClockString(tm)}
                          </option>
                        ))}
                      </SelectField>
                    </FormField>
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>

        {canModify && (
          <Button
            type="submit"
            variant="cta"
            size="lg"
            block
            iconStart={<IconCheck className="icon-md" aria-hidden="true" />}
          >
            {t("common.save")}
          </Button>
        )}
      </form>
    </main>
  );
}
