import { Fragment, useMemo, useState } from "react";
import { tr } from "@/i18n";
import { api } from "../api/client";
import type { CalendarEvent, DraftItem } from "../api/types";
import { addDays, browserTimezone, dayKey, dayTitle, eventTimeRange, formatDate, lastDay, occursOn, parseDayKey, startOfWeek, toLocalInput } from "../lib/format";
import { useAsync, useTasksChanged } from "../lib/hooks";
import { TimeGrid } from "./TimeGrid";
import { Button, Dialog } from "./ui";
import { EventForm } from "./events";
import { ItineraryDetails } from "./ItineraryDetails";
import { GoalStepSupport } from "./GoalStepSupport";

// Build preview blocks from the edited wall-clock fields. The server timestamps still refer to the original draft.
function previewEvent(item: DraftItem, position: number): CalendarEvent {
  const start = new Date(`${item.date}T${item.time || "00:00"}`);
  let end = item.time
    ? item.end_time ? new Date(`${item.end_date || item.date}T${item.end_time}`) : new Date(start.getTime() + 3600000)
    : addDays(new Date(`${item.end_date || item.date}T00:00`), 1);
  if (end <= start) end = addDays(end, 1);
  return {
    id: -(position + 1), calendar_id: 0, user_id: 0, title: item.title, description: item.description,
    start_at: start.toISOString(), end_at: end.toISOString(), timezone: browserTimezone(), all_day: !item.time,
    priority: "medium", location: item.location, reminder_minutes: item.reminder_minutes, status: "draft",
    source: "assistant", sync_status: "", external_id: null, series_id: null, completed_at: null,
    deadline_at: item.deadline, is_fixed: item.fixed, tag_ids: item.tag_ids ?? [], color: "blue",
  };
}

function slot(start: Date, end: Date): Partial<DraftItem> {
  const date = dayKey(start);
  return { date, time: toLocalInput(start).slice(-5), end_time: toLocalInput(end).slice(-5), end_date: dayKey(end) === date ? null : dayKey(end) };
}

const draftPosition = (event: CalendarEvent) => -event.id - 1;
const isDraft = (event: CalendarEvent) => event.id < 0;

export function GoalPlan({ items, originalItems = items, change, edit, preview }: {
  items: DraftItem[];
  originalItems?: DraftItem[];
  change?: (items: DraftItem[]) => void;
  edit?: (position: number) => void;
  preview?: { days: Date[]; hours: readonly [number, number]; rowCount: number; onOpenDay?: (day: Date) => void };
}) {
  const originalByIndex = useMemo(() => new Map(originalItems.map(item => [item.index, item])), [originalItems]);
  const drafts = useMemo(() => items.map(previewEvent), [items]);
  const first = items.map(item => item.date).sort()[0];
  const last = drafts.map(event => dayKey(lastDay(event))).sort().at(-1) ?? first;
  const weekly = first !== last;
  const firstWeek = dayKey(startOfWeek(parseDayKey(first)!));
  const lastWeek = dayKey(startOfWeek(parseDayKey(last)!));
  const [pickedWeek, setPickedWeek] = useState(firstWeek);
  const week = pickedWeek < firstWeek ? firstWeek : pickedWeek > lastWeek ? lastWeek : pickedWeek;
  const start = weekly ? week : first;
  const days = useMemo(() => preview?.days ?? Array.from({ length: weekly ? 7 : 1 }, (_, index) => addDays(parseDayKey(start)!, index)), [preview, start, weekly]);
  const [showExisting, setShowExisting] = useState(false);
  const [calendarEdit, setCalendarEdit] = useState<CalendarEvent | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const existing = useAsync(async () => showExisting ? api.events.list({
    start: days[0].toISOString(), end: addDays(days[days.length - 1], 1).toISOString(), limit: 500,
  }) : [], [days, showExisting]);
  useTasksChanged(existing.reload);
  const calendar = showExisting && !existing.loading && !existing.error ? existing.data ?? [] : [];
  const visible = drafts.filter(event => days.some(day => occursOn(event, day)));
  const editEvent = (event: CalendarEvent) => {
    if (isDraft(event)) edit?.(draftPosition(event));
    else setCalendarEdit(calendar.find(item => item.id === event.id) ?? null);
  };
  const move = (event: CalendarEvent, from: Date, to: Date) => {
    if (!isDraft(event)) {
      const current = calendar.find(item => item.id === event.id);
      if (current) setCalendarEdit({ ...current, start_at: from.toISOString(), end_at: to.toISOString(), all_day: false });
      return;
    }
    const position = draftPosition(event);
    change?.(items.map((item, index) => index === position ? { ...item, ...slot(from, to) } : item));
    setPickedWeek(dayKey(startOfWeek(from)));
  };

  // In the day list the drop exchanges the two start slots. Each timed task keeps its duration.
  const exchange = (from: number, to: number) => {
    if (from === to) return;
    const next = [...items];
    for (const [source, target] of [[from, to], [to, from]]) {
      const item = items[source];
      const at = new Date(drafts[target].start_at);
      const duration = item.time ? Date.parse(drafts[source].end_at) - Date.parse(drafts[source].start_at) : 3600000;
      const timing = items[target].time ? slot(at, new Date(at.getTime() + duration)) : { date: items[target].date, time: null, end_time: null, end_date: null };
      next[target] = { ...item, ...timing };
    }
    change?.(next);
  };

  const itinerary = items.some(item => item.itinerary_detail);
  const rows = [...visible, ...(!weekly ? calendar.filter(event => occursOn(event, days[0])) : [])]
    .sort((a, b) => (itinerary ? dayKey(new Date(a.start_at)).localeCompare(dayKey(new Date(b.start_at))) : 0) || Number(a.all_day) - Number(b.all_day) || Date.parse(a.start_at) - Date.parse(b.start_at));
  const displayedRows = preview ? rows.slice(0, preview.rowCount) : rows;
  const visibleItems = displayedRows.filter(isDraft).map(event => items[draftPosition(event)]);
  const explanation = (item: DraftItem) => item.explanation !== item.step_support?.text && item.explanation !== item.itinerary_detail?.guidance ? item.explanation : null;
  const hasExplanation = visibleItems.some(item => explanation(item) || (!item.itinerary_detail && item.step_support));
  const hasBenefit = visibleItems.some(item => item.benefit);
  const columns = 1 + Number(hasExplanation) + Number(hasBenefit);

  return (
    <section className="goal-plan space-y-3" aria-label={tr("План достижения цели", "Goal plan")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="schedule-heading">
          {weekly ? `${formatDate(days[0])} – ${formatDate(days[days.length - 1])}` : dayTitle(days[0])}
        </h3>
        {!preview && weekly && firstWeek !== lastWeek && <div className="flex gap-1">
          <Button size="sm" icon="left" aria-label={tr("Предыдущая неделя", "Previous week")} disabled={week === firstWeek} onClick={() => setPickedWeek(dayKey(addDays(days[0], -7)))} />
          <Button size="sm" icon="right" aria-label={tr("Следующая неделя", "Next week")} disabled={week === lastWeek} onClick={() => setPickedWeek(dayKey(addDays(days[0], 7)))} />
        </div>}
      </div>
      {!preview && <Button variant="ghost" size="sm" icon="calendar" aria-expanded={showExisting} onClick={() => setShowExisting(!showExisting)}>
        {showExisting ? tr("Скрыть существующие задачи", "Hide existing tasks") : tr("Показать существующие задачи", "Show existing tasks")}
      </Button>}
      {showExisting && existing.loading && <p role="status">{tr("Загружаем календарь…", "Loading calendar…")}</p>}
      {showExisting && existing.error && <div role="status">{existing.error} <Button size="sm" onClick={existing.reload}>{tr("Повторить", "Retry")}</Button></div>}
      {showExisting && !existing.loading && !existing.error && !calendar.length && <p className="text-xs">{tr("На эти даты других задач нет.", "No other tasks on these dates.")}</p>}
      {weekly && <TimeGrid days={days}
        events={[...drafts, ...calendar.map(event => ({ ...event, color: null, tag_ids: [], assignment: null }))]}
        previewHours={preview?.hours} onOpenDay={preview?.onOpenDay} onMove={preview ? undefined : move}
        draftPreview={preview && !edit ? undefined : { isDraft, edit: editEvent }} />}
      {rows.length > 0 && <div className="goal-rows">
        {(!preview || columns > 1) && <div className="goal-columns goal-column-head" data-columns={columns} aria-hidden="true">
          <span>{tr("Шаг и время", "Step and time")}</span>
          {hasExplanation && <span>{tr("Пояснение", "Explanation")}</span>}
          {hasBenefit && <span>{tr("Что даст этот шаг", "What you gain")}</span>}
        </div>}
        <ul className="event-list is-cards">{displayedRows.map((event, rowIndex) => {
          const position = draftPosition(event);
          const item = isDraft(event) ? items[position] : null;
          const time = event.all_day ? tr("Без времени", "Untimed") : eventTimeRange(event);
          if (!item) return <li key={event.id} className="event-item goal-existing-row">
            <button type="button" className="goal-step-button" onClick={() => editEvent(event)}><span className="event-time">{time}</span><span>{event.title}</span></button>
            <small>{tr("В календаре", "In calendar")}</small>
          </li>;
          const original = originalByIndex.get(item.index);
          const rescheduled = original && (item.date !== original.date || item.time !== original.time || item.end_time !== original.end_time || item.end_date !== original.end_date);
          const startsDay = weekly && itinerary && (!rowIndex || dayKey(new Date(rows[rowIndex - 1].start_at)) !== item.date);
          return <Fragment key={item.goal_step_id ?? item.index}>
            {startsDay && <li><h4 className="schedule-heading pt-2">{dayTitle(parseDayKey(item.date)!)}</h4></li>}
            <li className="event-item goal-columns goal-step" data-columns={columns}
            draggable={!preview && !weekly} onDragStart={e => { setDragged(position); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", item.title); }}
            onDragEnd={() => setDragged(null)} onDragOver={e => { if (dragged !== null) e.preventDefault(); }}
            onDrop={e => { if (dragged === null) return; e.preventDefault(); exchange(dragged, position); setDragged(null); }}>
            <button type="button" className="goal-step-button" disabled={!edit} onClick={() => edit?.(position)}
              aria-label={`${tr("Редактировать шаг", "Edit step")}: ${item.title}`}>
              <span className="event-time">{weekly && !itinerary && `${formatDate(parseDayKey(item.date)!, { weekday: "short", day: "numeric", month: "short" })} · `}{time}</span>
              <span className="event-title">{item.title || tr("Без названия", "Untitled")}</span>
            </button>
            {hasExplanation && <div className="goal-note space-y-1.5">
              {(explanation(item) || (!item.itinerary_detail && item.step_support)) && <small>{tr("Пояснение", "Explanation")}</small>}
              {explanation(item) && <p>{item.explanation}</p>}
              {!item.itinerary_detail && <GoalStepSupport support={item.step_support} />}
            </div>}
            {hasBenefit && <span className="goal-note">{item.benefit && <><small>{tr("Что даст этот шаг", "What you gain")}</small>{item.benefit}</>}</span>}
            {item.itinerary_detail && <ItineraryDetails detail={item.itinerary_detail} title={item.title} support={item.step_support} block={rescheduled ? event : undefined} />}
          </li></Fragment>;
        })}</ul>
      </div>}
      <Dialog open={!!calendarEdit} title={tr("Редактировать задачу календаря", "Edit calendar task")} onClose={() => setCalendarEdit(null)}>
        {calendarEdit && <div className="max-h-[70dvh] overflow-y-auto"><EventForm event={calendarEdit}
          onSaved={() => setCalendarEdit(null)} onCancel={() => setCalendarEdit(null)} /></div>}
      </Dialog>
    </section>
  );
}
