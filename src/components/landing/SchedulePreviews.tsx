import { CalendarExportTargets } from "@/app/components/CalendarExportTargets";
import { ChatUserBubble } from "@/app/components/ChatBubbles";
import { GoalPlan } from "@/app/components/GoalPlan";
import { Button } from "@/app/components/ui";
import { CalendarInsights, CalendarTimeGrid, weekTitle } from "@/app/pages/CalendarPage";
import type { CalendarEvent, DraftItem } from "@/app/api/types";
import { addDays, dayKey } from "@/app/lib/format";
import { GLASS_BODY_FLAT } from "@/components/dashboard/glass";
import { tr } from "@/i18n";
import { cn } from "@/utils/cn";

const week = new Date(2026, 11, 14);
const weekDays = Array.from({ length: 7 }, (_, index) => addDays(week, index));

function stamp(day: Date, time: string) {
  return new Date(`${dayKey(day)}T${time}`).toISOString();
}

function calendarEntry(index: number, title: string, start: string, end: string, color: CalendarEvent["color"]): CalendarEvent {
  return {
    id: index + 1, title, start_at: stamp(weekDays[index], start), end_at: stamp(weekDays[index], end), color,
    all_day: false, calendar_id: 0, user_id: 0, description: null, timezone: "Europe/Moscow", priority: "medium",
    location: null, reminder_minutes: null, status: "confirmed", source: "manual", sync_status: "",
    external_id: null, series_id: null, completed_at: null, deadline_at: null, is_fixed: false, tag_ids: [],
  };
}

const weekEvents = [
  calendarEntry(0, tr("Синк", "Sync"), "09:00", "10:00", "blue"),
  calendarEntry(1, tr("Отчёт", "Docs"), "10:00", "11:30", "violet"),
  calendarEntry(2, tr("Встреча", "Meet"), "09:30", "10:30", "pink"),
  calendarEntry(3, tr("Проект", "Work"), "10:30", "12:00", "indigo"),
  calendarEntry(4, tr("Учёба", "Read"), "09:00", "10:30", "amber"),
  calendarEntry(5, tr("Бег", "Run"), "11:00", "12:00", "green"),
  calendarEntry(6, tr("План", "Plan"), "10:00", "11:00", "slate"),
];

export function WeekLandingPreview() {
  return (
    <section className="space-y-3" aria-label={tr("Недельный календарь", "Weekly calendar")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>{tr("Календарь", "Calendar")} <span className="muted text-xs font-normal">· {weekTitle(week)}</span></h2>
      </div>
      <CalendarInsights items={[{
        kind: "info",
        title: tr("Есть окно в пятницу", "Friday has a free slot"),
        text: tr("В пятницу после 10:30 в календаре есть время для большой задачи.", "On Friday, you have time for a bigger task after 10:30."),
      }]} />
      <CalendarTimeGrid days={weekDays} events={weekEvents} previewHours={[9, 12]} />
    </section>
  );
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
  return (
    <section className="space-y-2.5" aria-label={tr("План горнолыжной поездки", "Ski trip itinerary")}>
      <ChatUserBubble>{tr("Придумай, куда съездить на горнолыжку 20–23 декабря", "Where can I go skiing on 20–23 December?")}</ChatUserBubble>
      <div className={cn("space-y-2.5 rounded-2xl p-3 sm:p-4", GLASS_BODY_FLAT)}>
        <h2>{tr("План по вашей цели", "Your goal plan")}</h2>
        <GoalPlan items={skiSteps} preview={skiPreview} />
        <CalendarExportTargets targets={targets} calendars={targets.map(({ slug }) => slug)} compact />
        <div className="flex gap-2">
          <Button size="sm" variant="primary" icon="plus" disabled>{tr("Добавить (8)", "Add (8)")}</Button>
          <Button size="sm" variant="ghost" disabled>{tr("Отмена", "Cancel")}</Button>
        </div>
      </div>
    </section>
  );
}
