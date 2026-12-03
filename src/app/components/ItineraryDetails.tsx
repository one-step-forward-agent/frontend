import { useAuthStore } from "@/store/authStore";
import { tr } from "@/i18n";
import type { CalendarEvent, ItineraryDetail, ItineraryStop, StepSupport } from "../api/types";
import { GoalStepSupport } from "./GoalStepSupport";
import { formatDate, parseDayKey, toLocalInput } from "../lib/format";

const kinds = {
  arrival: tr("Прибытие", "Arrival"),
  departure: tr("Отправление", "Departure"),
  visit: tr("Посещение", "Visit"),
  event: tr("Мероприятие", "Event"),
  meal: tr("Еда", "Meal"),
  transit: tr("Переезд", "Transfer"),
  rest: tr("Отдых", "Rest"),
};

function WebLink({ href, label, title }: { href?: string | null; label: string; title: string }) {
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} · ${title}`}
    className="text-sky-700 underline underline-offset-2 dark:text-sky-300">{label}</a>;
}

function StopFacts({ stop, title, calendarZone }: { stop: ItineraryStop; title: string; calendarZone: string }) {
  const published = stop.timing === "scheduled";
  const date = parseDayKey(stop.source_date ?? null);
  const listedAt = [date && formatDate(date), stop.source_time, stop.source_timezone].filter(Boolean).join(" · ");
  const destinationDate = parseDayKey(stop.destination_date ?? null);
  const localAt = [destinationDate && formatDate(destinationDate), stop.destination_time, stop.destination_timezone].filter(Boolean).join(" · ");
  const showLocal = stop.destination_time && stop.destination_timezone !== calendarZone && (!published || localAt !== listedAt);
  const location = [stop.place !== title && stop.place, stop.address !== stop.place && stop.address].filter(Boolean).join(" · ");
  const sameSource = !!stop.source_url && stop.source_url === stop.booking_url;
  return <div className="space-y-1 text-xs leading-relaxed">
    {(location || published) && <p className="text-gray-600 dark:text-gray-300">{location}
      {location && published && " · "}{published && <span>{tr("По расписанию организатора", "Organizer’s schedule")}{listedAt && ` · ${listedAt}`}</span>}
    </p>}
    {showLocal && <p className="text-gray-600 dark:text-gray-300">{tr("Местное время", "Destination time")} · {localAt}</p>}
    {stop.guidance && <p>{stop.guidance}</p>}
    {(stop.route_url || stop.source_url || stop.booking_url) && <div className="flex flex-wrap gap-x-3 gap-y-1">
      <WebLink href={stop.route_url} label={tr("Маршрут на карте", "Map directions")} title={title} />
      <WebLink href={stop.source_url} label={sameSource ? tr("Афиша и билеты", "Listing and tickets") : published ? tr("Афиша мероприятия", "Event listing") : tr("Источник", "Source")} title={title} />
      {!sameSource && <WebLink href={stop.booking_url} label={tr("Билеты", "Tickets")} title={title} />}
    </div>}
  </div>;
}

// Draft blocks hold the calendar's wall clock in a browser-local Date. Resolve that wall time before formatting another zone.
function instantFor(wall: Date, calendarZone: string) {
  const target = Date.parse(toLocalInput(wall) + ":00Z");
  let instant = target;
  for (let attempt = 0; attempt < 3; attempt++) {
    const local = new Date(instant);
    const clock = local.toLocaleTimeString("en-GB", { timeZone: calendarZone, hour12: false });
    const day = local.toLocaleDateString("en-CA", { timeZone: calendarZone });
    const adjustment = target - Date.parse(`${day}T${clock}Z`);
    if (!adjustment) break;
    instant += adjustment;
  }
  return new Date(instant);
}

function destinationTime(stop: ItineraryStop, wall: Date, zone: string) {
  if (!stop.destination_timezone) return {};
  const target = { timeZone: stop.destination_timezone };
  try {
    const instant = instantFor(wall, zone);
    return {
      destination_date: instant.toLocaleDateString("en-CA", target),
      destination_time: instant.toLocaleTimeString("en-GB", { ...target, hour: "2-digit", minute: "2-digit" }),
    };
  } catch {
    // A browser may have older timezone data. The edited calendar time remains available.
    return { destination_date: null, destination_time: null };
  }
}

function scheduledStops(detail: ItineraryDetail, calendarZone: string, block?: Pick<CalendarEvent, "start_at" | "end_at" | "all_day">) {
  const stops = detail.stops ?? [];
  if (!block || !stops.length) return stops;
  if (block.all_day) return stops.map(stop => ({ ...stop, time: null, end_time: null, destination_time: null }));
  const weights = stops.map(stop => stop.minutes ?? 0);
  if (weights.some(minutes => minutes <= 0)) return stops;

  const start = Date.parse(block.start_at);
  const totalMinutes = Math.floor((Date.parse(block.end_at) - start) / 60000);
  const totalWeight = weights.reduce((sum, minutes) => sum + minutes, 0);
  let elapsed = 0;
  const at = () => new Date(start + Math.round(totalMinutes * elapsed / totalWeight) * 60000);
  return stops.map((stop, index) => {
    const from = at();
    elapsed += weights[index];
    return { ...stop, time: toLocalInput(from).slice(-5), end_time: toLocalInput(at()).slice(-5), ...destinationTime(stop, from, calendarZone) };
  });
}

export function ItineraryDetails({ detail, title, support, block }: {
  detail: ItineraryDetail;
  title: string;
  support?: StepSupport | null;
  block?: Pick<CalendarEvent, "start_at" | "end_at" | "all_day">;
}) {
  const userZone = useAuthStore(state => state.user?.timezone) || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const stops = scheduledStops(detail, userZone, block);
  const current = !block ? detail : { ...detail, ...(block.all_day ? { destination_time: null } : destinationTime(detail, new Date(block.start_at), userZone)) };
  const itineraryLinks = new Set([detail, ...stops].flatMap(stop => [stop.source_url, stop.booking_url, stop.route_url]));
  const extra = support && {
    ...support,
    text: support.text === detail.guidance ? null : support.text,
    links: support.links.filter(link => !itineraryLinks.has(link.url) && !(detail.route_url && /^https:\/\/(?:www\.)?google\.com\/maps\//.test(link.url))),
  };
  return <div className="col-span-full min-w-0 space-y-2">
    <StopFacts stop={current} title={title} calendarZone={userZone} />
    {!!stops.length && <ol aria-label={tr("Остановки маршрута", "Route stops")} className="space-y-3 border-l border-sky-400/45 pl-3">
      {stops.map((stop, index) => <li key={`${index}-${stop.title}`} className="space-y-1">
        <p className="text-xs tabular-nums text-gray-600 dark:text-gray-300">{[[stop.time, stop.end_time].filter(Boolean).join("–"), kinds[stop.kind]].filter(Boolean).join(" · ")}</p>
        <p className="text-sm font-medium">{stop.title}</p>
        <StopFacts stop={stop} title={stop.title} calendarZone={userZone} />
      </li>)}
    </ol>}
    <GoalStepSupport support={extra} />
  </div>;
}
