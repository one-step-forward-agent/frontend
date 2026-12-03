import { useId, useState, type FormEvent } from "react";
import { LOCALE, tr } from "@/i18n";
import type { AssistantPlanningInput } from "../api/types";
import { openPicker } from "../lib/format";
import { Button, Field } from "./ui";

const INPUT = "w-full min-w-0 rounded-lg border border-gray-300 bg-white/70 px-3 py-2 text-sm text-gray-900 dark:border-white/15 dark:bg-white/5 dark:text-white";
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const monthLabel = new Intl.DateTimeFormat(LOCALE, { month: "long", year: "numeric", timeZone: "UTC" });

function upcomingMonths(min: string, max?: string) {
  if (!MONTH.test(min)) return [];
  const first = new Date(`${min}-01T00:00:00Z`);
  const months = [];
  for (let offset = 0; offset < 12; offset++) {
    const current = new Date(first);
    current.setUTCMonth(current.getUTCMonth() + offset);
    const value = current.toISOString().slice(0, 7);
    if (max && value > max) break;
    months.push({ value, label: monthLabel.format(current) });
  }
  return months;
}

export function PlanningInput({ field, send }: { field: AssistantPlanningInput; send?: (value: string) => void }) {
  const hint = useId();
  const options = useId();
  const [value, setValue] = useState(field.purpose ? "" : field.value ?? "");
  const travelLabels = {
    travel_month: tr("Месяц поездки", "Travel month"),
    travel_start: tr("Дата начала поездки", "Trip start date"),
    travel_end: tr("Дата окончания поездки", "Trip end date"),
  };
  const isMonth = field.kind === "month";
  const travelDay = (field.purpose === "travel_start" || field.purpose === "travel_end")
    && DAY.test(field.min) && field.max && DAY.test(field.max) && field.min.slice(0, 7) === field.max.slice(0, 7);
  const month = field.min.slice(0, 7);
  const availableDays = travelDay ? Array.from({ length: Number(field.max!.slice(-2)) - Number(field.min.slice(-2)) + 1 }, (_, index) => Number(field.min.slice(-2)) + index) : [];
  const label = field.purpose ? travelLabels[field.purpose] : isMonth ? tr("Месяц", "Month") : tr("Дата", "Date");
  const valid = (isMonth ? MONTH : DAY).test(value) && value >= field.min && (!field.max || value <= field.max);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (valid) send?.(value);
  }

  return (
    <form className="flex flex-wrap items-end gap-2 rounded-xl border border-sky-500/25 p-3" onSubmit={submit}>
      <Field label={label} className="min-w-0 flex-1">
        {travelDay ? <>
          <select className={INPUT} value={value} onChange={event => setValue(event.target.value)}
            aria-label={label} aria-describedby={hint} required disabled={!send}>
            <option value="" disabled>{tr("Выберите число", "Choose day")}</option>
            {availableDays.map(day => <option key={day} value={`${month}-${String(day).padStart(2, "0")}`}>{day}</option>)}
          </select>
          <span id={hint} className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{monthLabel.format(new Date(`${month}-01T00:00:00Z`))}</span>
        </> : <input
          className={INPUT}
          type={field.kind}
          value={value}
          onChange={event => setValue(event.target.value)}
          min={field.min}
          max={field.max}
          onClick={event => openPicker(event.currentTarget)}
          autoComplete="off"
          required
          disabled={!send}
          list={isMonth ? options : undefined}
          placeholder={isMonth ? "YYYY-MM" : "YYYY-MM-DD"}
          aria-label={label}
          aria-describedby={valid || !value ? undefined : hint}
          aria-invalid={Boolean(value) && !valid}
        />}
        {isMonth && <datalist id={options}>
          {upcomingMonths(field.min, field.max).map(month => <option key={month.value} value={month.value} label={month.label} />)}
        </datalist>}
        {value && !valid && <span id={hint} className="text-xs text-rose-700 dark:text-rose-300">
          {tr("Выберите значение в доступном диапазоне.", "Choose a value within the available range.")}
        </span>}
      </Field>
      <Button type="submit" variant="primary" size="sm" disabled={!valid || !send}>
        {tr("Продолжить", "Continue")}
      </Button>
    </form>
  );
}
