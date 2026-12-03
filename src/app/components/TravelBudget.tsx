import { useId, useState } from "react";
import { LOCALE, isEn, tr } from "@/i18n";
import type { TravelOptions, TravelSelection } from "../api/types";
import { Field } from "./ui";

const tierNames = {
  economy: tr("Эконом", "Economy"),
  standard: tr("Стандарт", "Standard"),
  premium: tr("Премиум", "Premium"),
};
const stays = {
  hostel: tr("Хостел", "Hostel"),
  hotel: tr("Отель", "Hotel"),
  apartment: tr("Апартаменты", "Apartment"),
  none: tr("Без проживания", "No accommodation"),
};
const flights = {
  unspecified: tr("Решу позже", "Decide later"),
  economy: tr("Экономкласс", "Economy class"),
  business: tr("Бизнес-класс", "Business class"),
  none: tr("Без перелёта", "No flights"),
};
const control = "w-full min-w-0 rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-sm text-gray-900 dark:border-white/20 dark:bg-gray-900 dark:text-white";

function options(choices: Record<string, string>) {
  return Object.entries(choices).map(([value, label]) => <option key={value} value={value}>{label}</option>);
}

export function TravelBudget({ travel, disabled, change }: {
  travel: TravelOptions;
  disabled?: boolean;
  change?: (value: TravelSelection) => void;
}) {
  const group = useId();
  const accommodation = travel.nights > 0;
  return (
    <section className="space-y-3 rounded-xl border border-sky-500/25 p-3" aria-label={tr("Бюджет поездки", "Trip budget")}>
      <div>
        <h3 className="font-semibold">{tr("Бюджет поездки", "Trip budget")}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">{[travel.origin, travel.destination].filter(Boolean).join(" → ")}</p>
      </div>
      {change ? <fieldset disabled={disabled} className="min-w-0 space-y-3">
        <legend className="mb-1 text-xs text-gray-500 dark:text-gray-400">
          {tr("Сравнить уровень расходов", "Compare spending levels")}
        </legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {travel.tiers.map(tier => {
            const stay = accommodation ? tier.accommodation : "none";
            const flight = travel.flights === "none" ? "none" : tier.flights;
            return <label key={tier.id} className={`flex min-w-0 cursor-pointer items-start gap-2 rounded-lg border p-2.5 ${travel.tier === tier.id ? "border-sky-500 bg-sky-500/10" : "border-gray-300 dark:border-white/15"}`}>
              <input type="radio" name={group} value={tier.id} checked={travel.tier === tier.id} className="mt-1 shrink-0"
                aria-label={tierNames[tier.id]} onChange={() => change({ tier: tier.id, accommodation: stay, flights: flight })} />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{tierNames[tier.id]}</span>
                <span className="block text-xs text-gray-600 dark:text-gray-300">{stays[stay]} · {flights[flight]}</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">{new Intl.NumberFormat(LOCALE).format(tier.multiplier)}× {tr("базового бюджета", "base budget")}</span>
              </span>
            </label>;
          })}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {accommodation && <Field label={tr("Проживание", "Accommodation")}><select className={control} aria-label={tr("Проживание", "Accommodation")} value={travel.accommodation}
            onChange={e => change({ tier: travel.tier, accommodation: e.target.value as TravelSelection["accommodation"], flights: travel.flights })}>
            {options(stays)}
          </select></Field>}
          <Field label={tr("Перелёт", "Flights")}><select className={control} aria-label={tr("Перелёт", "Flights")} value={travel.flights}
            onChange={e => change({ tier: travel.tier, accommodation: travel.accommodation, flights: e.target.value as TravelSelection["flights"] })}>
            {options(flights)}
          </select></Field>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">{tr("За базовый бюджет принят «Стандарт». Коэффициенты помогают сравнить сценарии. Фактические цены зависят от дат и доступности.", "Standard is the base budget. Multipliers compare the scenarios. Actual prices depend on dates and availability.")}</p>
      </fieldset> : <p className="text-sm">{[tierNames[travel.tier], accommodation && stays[travel.accommodation], flights[travel.flights]].filter(Boolean).join(" · ")}</p>}
      {(travel.accommodation !== "none" && accommodation || travel.flights !== "none") && <TravelEstimate travel={travel} />}
    </section>
  );
}

function TravelEstimate({ travel }: { travel: TravelOptions }) {
  const [currency, setCurrency] = useState(isEn ? "USD" : "RUB");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const stayKey = `${currency}-stay-${travel.accommodation}`;
  const flightKey = `${currency}-flight-${travel.flights}`;
  const needStay = travel.accommodation !== "none" && travel.nights > 0;
  const needFlight = travel.flights !== "none";
  const nightly = prices[stayKey] || "";
  const airfare = prices[flightKey] || "";
  const valid = (value: string) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;
  const ready = (!needStay || valid(nightly)) && (!needFlight || valid(airfare));
  const total = (needStay ? Number(nightly) * travel.nights : 0) + (needFlight ? Number(airfare) : 0);
  const money = new Intl.NumberFormat(LOCALE, { style: "currency", currency });
  const priceInput = (key: string) => <input className={control} type="number" inputMode="decimal" min="0" step="0.01" value={prices[key] ?? ""}
    onChange={event => { const value = event.target.value; setPrices(previous => ({ ...previous, [key]: value })); }} />;
  return <details className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-white/15">
    <summary className="cursor-pointer font-medium">{tr("Посчитать по своим ценам", "Calculate using your prices")}</summary>
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      <Field label={tr("Валюта", "Currency")}><select className={control} aria-label={tr("Валюта", "Currency")} value={currency} onChange={e => setCurrency(e.target.value)}>
        {["RUB", "USD", "EUR", "TRY", "GBP", "CNY"].map(code => <option key={code}>{code}</option>)}
      </select></Field>
      {needStay && <Field label={tr(`Жильё за ночь (ночей: ${travel.nights})`, `Nightly accommodation (${travel.nights} nights)`)}>{priceInput(stayKey)}</Field>}
      {needFlight && <Field label={tr("Билеты туда и обратно", "Round-trip airfare")}>{priceInput(flightKey)}</Field>}
    </div>
    {ready && Number.isFinite(total) && <output className="mt-2 block font-medium">{tr("По вашим ценам", "Using your prices")} · {money.format(total)}</output>}
  </details>;
}
