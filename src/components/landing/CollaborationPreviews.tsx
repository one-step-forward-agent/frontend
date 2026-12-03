import { useState } from "react";
import { GlassCard } from "@/components/dashboard/glass";
import { FriendAvatar, FriendCalendarDays, SharedEventRow, SharedFileInfo } from "@/app/components/FriendPlanViews";
import { TeamAssistantBubble, TeamProjectCard, TeamTaskTitle, TeamUserBubble } from "@/app/components/TeamProjectViews";
import { tr } from "@/i18n";

const week = Array.from({ length: 7 }, (_, i) => new Date(2027, 0, 11 + i, 12));
const sharedEvents = [
  { day: "2027-01-14", title: tr("Перелёт в Сочи", "Flight to Sochi"), when: tr("14 января · 10:40 · Москва → Сочи", "14 January · 10:40 · Moscow → Sochi") },
  { day: "2027-01-15", title: tr("Концерт в Зимнем театре", "Concert at the Winter Theatre"), when: tr("15 января · 19:00 · Сочи", "15 January · 19:00 · Sochi") },
  { day: "2027-01-17", title: tr("Обратный перелёт", "Return flight"), when: tr("17 января · 18:20 · Сочи → Москва", "17 January · 18:20 · Sochi → Moscow") },
];

export function FriendsLandingPreview() {
  const [selected, setSelected] = useState(sharedEvents[0].day);
  const event = sharedEvents.find(item => item.day === selected);
  const name = tr("Аня", "Anna");
  return <div className="w-full space-y-3 text-left text-gray-900 dark:text-white">
    <GlassCard>
      <div className="mb-4 flex items-center gap-3">
        <FriendAvatar name={name} />
        <div><h3 className="font-semibold">{name}</h3><p className="text-sm text-gray-500 dark:text-gray-400">{tr("Совместный календарь · январь", "Shared calendar · January")}</p></div>
      </div>
      <FriendCalendarDays days={week} month={week[0]} selected={selected}
        countFor={day => sharedEvents.filter(item => item.day === day).length} onSelect={setSelected} />
      <div className="mt-3" aria-live="polite">
        {event ? <ul><SharedEventRow title={event.title} when={event.when} /></ul>
          : <p className="py-3 text-center text-sm text-gray-500">{tr("На этот день общих событий нет", "No shared events on this day")}</p>}
      </div>
    </GlassCard>
    <GlassCard title={tr("Общие файлы", "Shared files")}>
      <ul className="space-y-2 text-sm">{[
        [tr("Посадочные талоны.pdf", "Boarding passes.pdf"), 241664],
        [tr("Билеты на концерт.pdf", "Concert tickets.pdf"), 110592],
      ].map(([file, size]) => <li key={file} className="rounded-xl border border-gray-200 px-3 py-2 dark:border-white/15">
        <SharedFileInfo size={Number(size)}><span className="min-w-0 flex-1 break-words">{file}</span></SharedFileInfo>
      </li>)}</ul>
    </GlassCard>
  </div>;
}

const tasks = [
  { title: tr("Согласовать программу", "Approve the programme"), owner: tr("Ольга", "Olga") },
  { title: tr("Подготовить презентацию", "Prepare the slides"), owner: tr("Антон", "Anton") },
  { title: tr("Отправить приглашения", "Send the invitations"), owner: tr("Ира", "Ira") },
];

export function TeamLandingPreview() {
  const [checked, setChecked] = useState([true, true, false]);
  const done = checked.filter(Boolean).length;
  const next = tasks.findIndex((_, index) => !checked[index]);
  const title = tr("Запуск вебинара", "Webinar launch");
  return <div className="w-full space-y-3 text-left text-gray-900 dark:text-white">
    <TeamProjectCard compact project={{ name: title, description: null, color: "indigo", status: "active", tasks: tasks.length, done, progress: Math.round(done / tasks.length * 100) }}>
      <ul className="mt-2 divide-y divide-gray-200/70 dark:divide-white/10">
        {tasks.map((task, index) => <li key={task.title} className="py-1.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm">
            <input className="size-4 shrink-0 accent-indigo-500" type="checkbox" checked={checked[index]} onChange={() => setChecked(values => values.map((value, i) => i === index ? !value : value))} />
            <span className="min-w-0 flex-1"><TeamTaskTitle title={task.title} status={checked[index] ? "done" : "todo"} /></span>
            <span className="text-xs text-gray-500 dark:text-gray-400">{task.owner}</span>
          </label>
        </li>)}
      </ul>
    </TeamProjectCard>
    <TeamProjectCard compact project={{ name: tr("Серия интервью", "Interview series"), description: null,
      color: "indigo", status: "active", tasks: 4, done: 1, progress: 25 }} />
    <GlassCard className="[&>div]:!p-3 [&>div>div:first-child]:!mb-2" title={tr("Ассистент команды @studio", "Team assistant @studio")}>
      <div className="space-y-2">
        <TeamUserBubble text={tr("Как продвигается вебинар?", "How is the webinar coming along?")} />
        <TeamAssistantBubble><p aria-live="polite">{next < 0
          ? tr("Все три задачи выполнены. Команда готова к вебинару.", "All three tasks are done. The team is ready for the webinar.")
          : tr(`Готово ${done} из 3. Следующий шаг — «${tasks[next].title}». Этим занимается ${tasks[next].owner}.`, `${done} of 3 tasks are done. ${tasks[next].owner} is working on “${tasks[next].title}”.`)}</p></TeamAssistantBubble>
      </div>
    </GlassCard>
  </div>;
}
