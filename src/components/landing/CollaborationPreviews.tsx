import { useState } from "react";
import { GlassCard } from "@/components/dashboard/glass";
import { FriendAvatar, FriendCalendarDays, SharedEventRow, SharedFileInfo } from "@/app/components/FriendPlanViews";
import { TeamAssistantBubble, TeamProjectCard, TeamTaskTitle, TeamUserBubble } from "@/app/components/TeamProjectViews";
import { useLandingAction } from "./LandingActions";
import { tr } from "@/i18n";

const week = Array.from({ length: 7 }, (_, i) => new Date(2027, 0, 11 + i, 12));
const sharedEvents = [
  { day: "2027-01-14", title: tr("Перелёт в Сочи", "Flight to Sochi"), when: tr("14 января · 10:40 · Москва → Сочи", "14 January · 10:40 · Moscow → Sochi") },
  { day: "2027-01-15", title: tr("Концерт в Зимнем театре", "Concert at the Winter Theatre"), when: tr("15 января · 19:00 · Сочи", "15 January · 19:00 · Sochi") },
  { day: "2027-01-17", title: tr("Обратный перелёт", "Return flight"), when: tr("17 января · 18:20 · Сочи → Москва", "17 January · 18:20 · Sochi → Moscow") },
];

export function FriendsLandingPreview() {
  const act = useLandingAction();
  const [selected, setSelected] = useState(sharedEvents[0].day);
  const event = sharedEvents.find(item => item.day === selected);
  const name = tr("Аня", "Anna");
  return <div data-landing-managed className="w-full space-y-3 text-left text-gray-900 dark:text-white">
    <GlassCard>
      <button type="button" onClick={() => act("friends.profile", tr("Покажу общие планы с Аней и помогу добавить друзей в ваш календарь.", "I can show your plans with Anna and invite friends to your calendar."))} className="mb-4 flex items-center gap-3 text-left">
        <FriendAvatar name={name} />
        <div><h3 className="font-semibold">{name}</h3><p className="text-sm text-gray-500 dark:text-gray-400">{tr("Совместный календарь · январь", "Shared calendar · January")}</p></div>
      </button>
      <FriendCalendarDays days={week} month={week[0]} selected={selected}
        countFor={day => sharedEvents.filter(item => item.day === day).length} onSelect={day => {
          setSelected(day);
          const shared = sharedEvents.find(item => item.day === day);
          act(`friends.day.${day}`, shared ? shared.title + " · " + shared.when : tr("В этот день вы оба свободны. Помогу назначить встречу.", "You are both free that day. I can arrange a meeting."));
        }} />
      <div className="mt-3" aria-live="polite">
        {event ? <ul><SharedEventRow title={<button type="button" className="text-left" onClick={() => act(`friends.event.${event.day}`, event.title + " · " + event.when)}>{event.title}</button>} when={event.when} /></ul>
          : <p className="py-3 text-center text-sm text-gray-500">{tr("На этот день общих событий нет", "No shared events on this day")}</p>}
      </div>
    </GlassCard>
    <GlassCard title={tr("Общие файлы", "Shared files")}>
      <ul className="space-y-2 text-sm">{[
        [tr("Посадочные талоны.pdf", "Boarding passes.pdf"), 241664],
        [tr("Билеты на концерт.pdf", "Concert tickets.pdf"), 110592],
      ].map(([file, size], index) => <li key={file} className="rounded-xl border border-gray-200 px-3 py-2 dark:border-white/15">
        <button type="button" className="block w-full text-left" onClick={() => act(index === 0 ? "friends.file.boarding" : "friends.file.concert", index === 0 ? tr("Сохраню посадочные талоны рядом с перелётом, чтобы они были под рукой в аэропорту.", "I can keep the boarding passes with the flight for easy access at the airport.") : tr("Прикреплю билеты к концерту, чтобы друзья могли открыть их у входа.", "I can attach tickets to the concert so friends can open them at the door."))}><SharedFileInfo size={Number(size)}><span className="min-w-0 flex-1 break-words">{file}</span></SharedFileInfo></button>
      </li>)}</ul>
    </GlassCard>
  </div>;
}

const tasks = [
  { title: tr("Согласовать программу", "Approve the programme"), owner: tr("Анастасия", "Anasteysha") },
  { title: tr("Подготовить презентацию", "Prepare the slides"), owner: tr("Софья", "Sofia") },
  { title: tr("Отправить приглашения", "Send the invitations"), owner: tr("Арина", "Arina") },
];

export function TeamLandingPreview() {
  const act = useLandingAction();
  const [checked, setChecked] = useState([true, true, false]);
  const done = checked.filter(Boolean).length;
  const next = tasks.findIndex((_, index) => !checked[index]);
  const title = tr("Запуск вебинара", "Webinar launch");
  return <div data-landing-managed className="w-full space-y-3 text-left text-gray-900 dark:text-white">
    <TeamProjectCard compact onOpen={() => act("team.project.webinar", tr(`По вебинару выполнено ${done} из 3 задач. Покажу, что осталось у каждого участника.`, `${done} of 3 webinar tasks are complete. I can show what each teammate has left.`))} project={{ name: title, description: null, color: "indigo", status: "active", tasks: tasks.length, done, progress: Math.round(done / tasks.length * 100) }}>
      <ul className="mt-2 divide-y divide-gray-200/70 dark:divide-white/10">
        {tasks.map((task, index) => <li key={task.title} className="py-1.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm">
            <input className="size-4 shrink-0 accent-indigo-500" type="checkbox" checked={checked[index]} onChange={() => {
              setChecked(values => values.map((value, i) => i === index ? !value : value));
              const replies = [
                ["programme", tr("Помогу согласовать программу с тем, кто принимает решение.", "I’ll help get the programme approved by the decision-maker.")],
                ["slides", tr("Приготовлю презентацию прямо сейчас.", "I’ll prepare the presentation right now.")],
                ["invites", tr("Подготовлю приглашения и напомню команде об отправке.", "I’ll draft invitations and remind the team to send them.")],
              ];
              act("team.task." + replies[index][0], replies[index][1]);
            }} />
            <span className="min-w-0 flex-1"><TeamTaskTitle title={task.title} status={checked[index] ? "done" : "todo"} /></span>
            <span className="text-xs text-gray-500 dark:text-gray-400">{task.owner}</span>
          </label>
        </li>)}
      </ul>
    </TeamProjectCard>
    <TeamProjectCard compact onOpen={() => act("team.project.interviews", tr("Готово одно из четырёх интервью. Помогу согласовать даты остальных встреч.", "One of four interviews is complete. I can coordinate the remaining dates."))} project={{ name: tr("Серия интервью", "Interview series"), description: null,
      color: "indigo", status: "active", tasks: 4, done: 1, progress: 25 }} />
    <GlassCard className="[&>div]:!p-3 [&>div>div:first-child]:!mb-2" title={tr("Ассистент команды @studio", "Team assistant @studio")}>
      <div className="space-y-2">
        <TeamUserBubble onOpen={() => act("team.assistant.ask", tr(`По вебинару готово ${done} из 3 задач.`, `${done} of 3 webinar tasks are complete.`))} text={tr("Как продвигается вебинар?", "How is the webinar coming along?")} />
        <TeamAssistantBubble><button type="button" className="text-left" onClick={() => act("team.assistant.next", next < 0 ? tr("Помогу запланировать следующий вебинар.", "I can plan the next webinar.") : tr(`Помогу с задачей «${tasks[next].title}».`, `I can help with “${tasks[next].title}”.`))} aria-live="polite">{next < 0
          ? tr("Все три задачи выполнены. Команда готова к вебинару.", "All three tasks are done. The team is ready for the webinar.")
          : tr(`Готово ${done} из 3. Следующий шаг — «${tasks[next].title}». Этим занимается ${tasks[next].owner}.`, `${done} of 3 tasks are done. ${tasks[next].owner} is working on “${tasks[next].title}”.`)}</button></TeamAssistantBubble>
      </div>
    </GlassCard>
  </div>;
}
