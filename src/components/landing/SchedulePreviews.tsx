import { useState, type FormEvent } from "react";
import { useLandingAction } from "./LandingActions";
import { CalendarExportTargets } from "@/app/components/CalendarExportTargets";
import { ChatUserBubble } from "@/app/components/ChatBubbles";
import { GoalPlan } from "@/app/components/GoalPlan";
import { Button } from "@/app/components/ui";
import { CalendarInsights, CalendarTimeGrid } from "@/app/pages/CalendarPage";
import type { CalendarEvent, DraftItem } from "@/app/api/types";
import { addDays, dayKey, formatDate, toLocalInput } from "@/app/lib/format";
import { GLASS_BODY_FLAT } from "@/components/dashboard/glass";
import { tr } from "@/i18n";
import { cn } from "@/utils/cn";

const week = new Date(2026, 11, 14);
const weekDays = Array.from({ length: 5 }, (_, index) => addDays(week, index));

function stamp(day: Date, time: string) {
  return new Date(`${dayKey(day)}T${time}`).toISOString();
}

function calendarEntry(id: number, index: number, title: string, start: string, end: string, color: CalendarEvent["color"]): CalendarEvent {
  return {
    id, title, start_at: stamp(weekDays[index], start), end_at: stamp(weekDays[index], end), color,
    all_day: false, calendar_id: 0, user_id: 0, description: null, timezone: "Europe/Moscow", priority: "medium",
    location: null, reminder_minutes: null, status: "confirmed", source: "manual", sync_status: "",
    external_id: null, series_id: null, completed_at: null, deadline_at: null, is_fixed: false, tag_ids: [],
  };
}

const weekEvents = [
  calendarEntry(1, 0, tr("Планёрка", "Stand-up"), "09:00", "10:00", "blue"),
  calendarEntry(2, 0, tr("Документы", "Paperwork"), "10:00", "11:00", "violet"),
  calendarEntry(3, 0, tr("Дизайн", "Design"), "11:00", "12:00", "pink"),
  calendarEntry(4, 1, tr("Бриф", "Brief"), "09:00", "10:00", "indigo"),
  calendarEntry(5, 1, tr("Аналитика", "Analytics"), "10:00", "11:00", "green"),
  calendarEntry(6, 1, tr("Бюджет", "Budget"), "11:00", "12:00", "amber"),
  calendarEntry(7, 2, tr("Почта", "Inbox"), "09:00", "10:00", "slate"),
  calendarEntry(8, 2, tr("Интервью", "Interview"), "10:00", "11:00", "pink"),
  calendarEntry(9, 2, tr("Отчёт", "Report"), "11:00", "12:00", "blue"),
  calendarEntry(10, 3, tr("Проект", "Project"), "09:00", "10:00", "violet"),
  calendarEntry(11, 3, tr("Демо", "Demo"), "10:00", "11:00", "amber"),
  calendarEntry(12, 3, tr("Звонки", "Calls"), "11:00", "12:00", "indigo"),
  calendarEntry(13, 4, tr("Учёба", "Study"), "09:00", "10:30", "amber"),
  calendarEntry(14, 4, tr("Итоги", "Recap"), "11:45", "12:00", "green"),
];

type Entry = { title: string; date: string; time: string; end: string };

function EntryEditor({ initial, dates, range, conflicts, save }: {
  initial: Entry; dates: Date[]; range: [string, string]; conflicts: (entry: Entry) => boolean; save: (entry: Entry) => void;
}) {
  const [entry, setEntry] = useState(initial);
  const patch = (value: Partial<Entry>) => setEntry(current => ({ ...current, ...value }));
  const invalidTime = entry.time >= entry.end;
  const overlap = !invalidTime && conflicts(entry);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (entry.title.trim() && !overlap && !invalidTime) save({ ...entry, title: entry.title.trim() });
  };
  const input = "mt-1 block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-gray-900 dark:border-slate-600 dark:bg-gray-900 dark:text-white";
  return <form data-landing-managed onSubmit={submit} className="space-y-2 text-sm">
    <label className="block">{tr("Название", "Title")}<input className={input} value={entry.title} maxLength={100} required onChange={e => patch({title:e.target.value})} /></label>
    <label className="block">{tr("День", "Day")}<select className={input} value={entry.date} onChange={e => patch({date:e.target.value})}>
      {dates.map(day => <option key={dayKey(day)} value={dayKey(day)}>{formatDate(day, { weekday:"short", month:"short", day:"numeric" })}</option>)}
    </select></label>
    <div className="grid grid-cols-2 gap-2">
      <label>{tr("Начало", "Start")}<input className={input} type="time" value={entry.time} min={range[0]} max={range[1]} required onChange={e => patch({time:e.target.value})} /></label>
      <label>{tr("Окончание", "End")}<input className={input} type="time" value={entry.end} min={range[0]} max={range[1]} required onChange={e => patch({end:e.target.value})} /></label>
    </div>
    {(overlap || invalidTime) && <p role="status" className="text-xs text-rose-700 dark:text-rose-300">{overlap ? tr("Это время занято другой задачей.", "Another task is scheduled for this time.") : tr("Окончание должно быть позже начала.", "The end must be after the start.")}</p>}
    <Button size="sm" type="submit" disabled={!entry.title.trim() || overlap || invalidTime}>{tr("Сохранить в примере", "Save in demo")}</Button>
  </form>;
}

const timeOf = (date: string) => toLocalInput(new Date(date)).slice(-5);
const eventEntry = (event: CalendarEvent): Entry => ({
  title: event.title, date: dayKey(new Date(event.start_at)), time: timeOf(event.start_at), end: timeOf(event.end_at),
});
const overlaps = (a: Entry, b: Entry) => a.date === b.date && a.time < b.end && b.time < a.end;
const clockMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

export function WeekLandingPreview() {
  const act = useLandingAction();
  const [events, setEvents] = useState(weekEvents);
  const friday = dayKey(weekDays[4]);
  const free = { title: tr("Работа над презентацией", "Work on slides"), date: friday, time: "10:30", end: "11:45" };
  const available = !events.some(event => overlaps(free, eventEntry(event)));
  const edit = (original?: CalendarEvent, source = "slot") => {
    const task = original ? `week.task.${original.id}` : "week.friday";
    const initial = original ? eventEntry(original) : free;
    act(original ? `${task}.open` : `${task}.${source}`, original
      ? tr(`Помогу перенести «${initial.title}» и проверю, свободно ли новое время.`, `I can reschedule “${initial.title}” and check the new slot.`)
      : tr("В пятницу с 10:30 до 11:45 свободны 75 минут. Какую задачу поставить в это окно?", "Friday has 75 minutes free from 10:30 to 11:45. Which task would you like to schedule?"),
      <EntryEditor key={original?.id ?? "free"} initial={initial} dates={weekDays} range={["09:00", "12:00"]}
        conflicts={entry => events.some(event => event.id !== original?.id && overlaps(entry, eventEntry(event)))}
        save={entry => {
          const index = weekDays.findIndex(day => dayKey(day) === entry.date);
          const updated = calendarEntry(original?.id ?? Math.max(...events.map(event => event.id)) + 1, index, entry.title, entry.time, entry.end, original?.color ?? "blue");
          setEvents(current => original ? current.map(event => event.id === original.id ? updated : event) : [...current, updated]);
          act(`${task}.save`, tr(`В примере «${entry.title}» запланировано на ${formatDate(weekDays[index])}, ${entry.time}–${entry.end}. Могу напомнить о задаче заранее.`, `In the demo, “${entry.title}” is scheduled for ${formatDate(weekDays[index])}, ${entry.time}–${entry.end}. I can remind you beforehand.`));
        }} />);
  };
  return <section data-landing-managed className="space-y-3" aria-label={tr("Недельный календарь", "Weekly calendar")}>
    <h2>{tr("Календарь", "Calendar")} <span className="muted text-xs font-normal">· {formatDate(weekDays[0])} – {formatDate(weekDays[4])}</span></h2>
    <CalendarInsights items={[{ kind: "info", title: available ? tr("В пятницу свободно 10:30–11:45", "Friday is free 10:30–11:45") : tr("Посмотреть планы на пятницу", "Review Friday’s plans"), text: tr("Распланируем пятницу вместе.", "Let’s plan Friday together.") }]}
      onDiscuss={() => available ? edit(undefined, "recommendation") : act("week.friday.review", tr("Покажу задачи пятницы и помогу освободить время.", "I can review Friday’s tasks and help free up time."))} />
    <CalendarTimeGrid days={weekDays} events={events} previewHours={[9, 12]}
      draftPreview={{ isDraft: () => true, edit }} onOpenDay={day => {
        const plan = events.filter(event => dayKey(new Date(event.start_at)) === dayKey(day)).sort((a,b) => a.start_at.localeCompare(b.start_at));
        act(`week.day.${dayKey(day)}`, tr(`На ${formatDate(day)} в календаре: `, `On ${formatDate(day)}, your calendar includes: `) + plan.map(event => `${timeOf(event.start_at)} ${event.title}`).join(", ") + ".");
      }}
      renderDayOverlay={day => dayKey(day) === friday && available && <button type="button" className="absolute inset-x-0.5 z-10 rounded-md border border-dashed border-sky-400/70 bg-sky-500/5 px-0.5 text-[10px] leading-tight text-sky-800 hover:bg-sky-500/15 dark:text-sky-200"
        style={{top:"50%",height:`${(clockMinutes(free.end) - clockMinutes(free.time)) / 180 * 100}%`}} onClick={() => edit()}
        aria-label={tr("Свободное окно в пятницу 10:30–11:45", "Free slot Friday 10:30–11:45")}>{tr("Свободно", "Free")}<span className="block tabular-nums">10:30–11:45</span></button>} />
  </section>;
}

const skiDays = Array.from({ length: 4 }, (_, index) => new Date(2026, 11, 20 + index));

function skiStep(index: number, title: string, time: string, end: string, details?: DraftItem["itinerary_detail"]): DraftItem {
  const day = skiDays[Math.floor(index / 2)];
  return {
    index, goal_step_id: index, title, date: dayKey(day), time, end_time: end, itinerary_detail: details,
    start: stamp(day, time), end: stamp(day, end), fixed: false, all_day: false,
    end_date: null, deadline: null, rrule: null, recurrence: null, location: null, description: null, reminder_minutes: null,
  };
}

const skiSteps = [
  skiStep(0, tr("Дорога и прибытие", "Travel and arrival"), "10:00", "11:15", {
    kind: "arrival", timing: "suggested", place: tr("Шерегеш", "Sheregesh"),
    guidance: tr("Сравните билеты до Новокузнецка и проверьте трансфер до курорта.", "Compare tickets to Novokuznetsk and check the resort transfer."),
    route_url: "https://www.google.com/maps/dir/?api=1&destination=Sheregesh",
    booking_url: "https://www.tutu.ru/",
  }),
  skiStep(1, tr("Ужин", "Dinner"), "19:00", "20:00", {
    kind: "meal", timing: "suggested",
    guidance: tr("Сравните средний чек и часы работы кафе рядом с жильём.", "Compare prices and opening hours near your accommodation."),
  }),
  skiStep(2, tr("Прокат", "Ski rental"), "10:00", "11:00"),
  skiStep(3, tr("Катание", "Skiing"), "11:00", "13:00"),
  skiStep(4, tr("Склоны", "Slopes"), "10:00", "12:00"),
  skiStep(5, tr("Обед", "Lunch"), "13:00", "14:00"),
  skiStep(6, tr("Сдать инвентарь", "Return gear"), "10:00", "11:00"),
  skiStep(7, tr("Трансфер", "Transfer"), "12:00", "13:00"),
];

const skiPreview = { days: skiDays, hours: [10, 13] as const, rowCount: 2 };
const targets = [
  { slug: "google", title: "Google Calendar" },
  { slug: "yandex", title: tr("Яндекс Календарь", "Yandex Calendar") },
  { slug: "apple", title: "Apple Calendar" },
];

export function SkiLandingPreview() {
  const act = useLandingAction();
  const [steps, setSteps] = useState(skiSteps);
  const [calendars, setCalendars] = useState(targets.map(target => target.slug));
  const [showAll, setShowAll] = useState(false);
  const [added, setAdded] = useState(false);

  const edit = (index: number) => {
    const item = steps[index];
    const initial = { title: item.title, date: item.date, time: item.time!, end: item.end_time! };
    act(`ski.step.${item.index + 1}.open`, tr(`Подберём удобное время для шага «${item.title}».`, `Let’s pick a time for “${item.title}”.`),
      <EntryEditor key={index} initial={initial} dates={skiDays} range={["00:00", "23:59"]}
        conflicts={entry => steps.some((other, pos) => pos !== index && overlaps(entry, { title:other.title, date:other.date, time:other.time!, end:other.end_time! }))}
        save={entry => {
          const day = skiDays.find(date => dayKey(date) === entry.date)!;
          setSteps(current => current.map((step,pos) => pos === index ? { ...step, title:entry.title, date:entry.date, time:entry.time, end_time:entry.end, start:stamp(day,entry.time), end:stamp(day,entry.end) } : step));
          setAdded(false);
          act(`ski.step.${item.index + 1}.save`, tr(`Обновила план в примере. «${entry.title}» — ${formatDate(day)}, ${entry.time}–${entry.end}.`, `Demo itinerary updated. “${entry.title}” is on ${formatDate(day)}, ${entry.time}–${entry.end}.`));
        }} />);
  };
  return (
    <section data-landing-managed className="space-y-2.5" aria-label={tr("План горнолыжной поездки", "Ski trip itinerary")} onClick={event => {
      const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
      if (!anchor || !anchor.href.startsWith("https://")) return;
      event.preventDefault();
      const map = anchor.href.includes("google.com/maps");
      act(map ? "ski.route.open" : "ski.tickets.open", map ? tr("Покажу маршрут до Шерегеша и помогу спланировать трансфер.", "I can show the route to Sheregesh and help plan the transfer.") : tr("Помогу сравнить билеты до Новокузнецка на даты поездки.", "I can compare tickets to Novokuznetsk for your travel dates."),
        <a data-landing-managed className="underline" href={anchor.href} target="_blank" rel="noopener noreferrer">{map ? tr("Открыть карту", "Open map") : tr("Посмотреть билеты", "View tickets")}</a>);
    }}>
      <ChatUserBubble>{tr("Придумай, куда съездить на горнолыжку 20–23 декабря", "Where can I go skiing on 20–23 December?")}</ChatUserBubble>
      <div className={cn("space-y-2.5 rounded-2xl p-3 sm:p-4", GLASS_BODY_FLAT)}>
        <h2>{tr("План по вашей цели", "Your goal plan")}</h2>
        <GoalPlan items={steps} originalItems={skiSteps} edit={edit} preview={{ ...skiPreview, rowCount: showAll ? steps.length : 2, onOpenDay: day => {
          const tasks = steps.filter(step => step.date === dayKey(day)).sort((a,b) => a.time!.localeCompare(b.time!));
          act(`ski.day.${dayKey(day)}`, tr(`План на ${formatDate(day)}: `, `Itinerary for ${formatDate(day)}: `) + tasks.map(step => `${step.time} ${step.title}`).join(", ") + ".");
        } }} />
        <Button size="sm" variant="ghost" aria-expanded={showAll} onClick={() => {
          setShowAll(!showAll);
          act("ski.steps.toggle", showAll ? tr("Оставила первые шаги рядом с календарём.", "I’ve left the first steps beside the calendar.") : tr("Открыла все шаги поездки. Выберите любой, чтобы поменять день или время.", "I’ve opened every step. Choose one to change its day or time."));
        }}>{showAll ? tr("Свернуть шаги", "Collapse steps") : tr("Все 8 шагов", "All 8 steps")}</Button>
        <CalendarExportTargets targets={targets} calendars={calendars} compact onToggle={slug => {
          const removing = calendars.includes(slug);
          setCalendars(current => removing ? current.filter(value => value !== slug) : [...current, slug]);
          setAdded(false);
          const title = targets.find(target => target.slug === slug)!.title;
          act(`ski.calendar.${slug}`, removing ? tr(`Убрала ${title} из списка для этого примера.`, `Removed ${title} from the demo selection.`) : tr(`Выбрала ${title}. Помогу перенести туда расписание поездки после подключения календаря.`, `Selected ${title}. Once your calendar is connected, I can add the itinerary there.`));
        }} />
        <div className="flex gap-2">
          <Button size="sm" variant="primary" icon={added ? "check" : "plus"} onClick={() => {
            setAdded(true);
            act("ski.plan.add", tr("Отметила восемь шагов в примере. Добавлю такой маршрут в ваш календарь после регистрации.", "The eight steps are selected in the demo. I can add a trip like this to your calendar after sign-up."));
          }}>{added ? tr("Выбрано 8 шагов", "8 steps selected") : tr("Добавить (8)", "Add (8)")}</Button>
          <Button size="sm" variant="ghost" onClick={() => {
            setAdded(false); setSteps(skiSteps); setCalendars(targets.map(target => target.slug)); setShowAll(false);
            act("ski.plan.cancel", tr("Вернула исходный маршрут в примере. Могу подобрать другие даты или другой курорт.", "I’ve restored the original demo itinerary. I can suggest different dates or another resort."));
          }}>{tr("Отмена", "Cancel")}</Button>
        </div>
      </div>
    </section>
  );
}
