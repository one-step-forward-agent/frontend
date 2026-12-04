import { useState } from "react";
import { ChatAssistantBubble, ChatUserBubble } from "@/app/components/ChatBubbles";
import { TeamAssistantBubble, TeamUserBubble } from "@/app/components/TeamProjectViews";
import { Button } from "@/app/components/ui";
import { GLASS_CHIP, GlassCard } from "@/components/dashboard/glass";
import { tr } from "@/i18n";
import { useLandingAction } from "./LandingActions";

export function DelegationLandingPreview() {
  const offer = useLandingAction();
  return <section className="space-y-3" aria-label={tr("Делегирование задачи", "Task delegation")}>
    <ChatAssistantBubble>
      {tr("Егор Андреевич прислал вам задачу «Поднять Production». Хотите, я возьму её на себя?",
        "Egor Andreevich sent you the task “Bring Production back up”. Would you like me to take it on?")}
    </ChatAssistantBubble>
    <button type="button" className={GLASS_CHIP} data-landing-managed=""
      data-landing-id="delegation.do_for_me"
      onClick={() => offer("delegation.do_for_me", tr(
        "Возьму задачу. Соберу текущий статус и составлю порядок проверок перед восстановлением.",
        "I’ll take it on. I’ll gather the current status and draft the checks to run before recovery.",
      ))}>
      {tr("Сделай за меня", "Do it for me")}
    </button>
  </section>;
}

export function OperationsLandingPreview() {
  const offer = useLandingAction();
  return <GlassCard title={tr("Ассистент команды · Поставки", "Team assistant · Fulfilment")}>
    <div className="space-y-3">
      <TeamUserBubble text={tr(
        "Каждое утро проверяй просроченные заказы, уточняй даты у поставщиков и присылай сводку к 10:00.",
        "Every morning, check overdue orders, confirm dates with suppliers, and send a summary by 10:00.",
      )} />
      <TeamAssistantBubble>
        <p>{tr(
          "На сегодня 4 просроченных заказа. По двум поставщики ещё не подтвердили дату. Подготовила реестр и черновики запросов.",
          "Four orders are overdue today. Two suppliers still need to confirm delivery dates. I’ve drafted the register and the follow-up emails.",
        )}</p>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li>{tr("№ 1842 · склад Север · ожидаем ответ", "#1842 · North warehouse · awaiting reply")}</li>
          <li>{tr("№ 1847 · склад Юг · поставка в пятницу", "#1847 · South warehouse · delivery on Friday")}</li>
        </ul>
      </TeamAssistantBubble>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" icon="check" data-landing-managed="" data-landing-id="operations.open_digest"
          onClick={() => offer("operations.open_digest", tr(
            "Соберу сводку с номером заказа, обещанной датой поставки и ответственным.",
            "I’ll put together a digest with the order number, promised delivery date, and owner.",
          ), <dl className="space-y-1 text-xs">
            <div className="flex justify-between gap-2"><dt>{tr("Просрочено", "Overdue")}</dt><dd>4</dd></div>
            <div className="flex justify-between gap-2"><dt>{tr("Ждём ответ от поставщика", "Awaiting a supplier reply")}</dt><dd>2</dd></div>
            <div className="flex justify-between gap-2"><dt>{tr("Дата подтверждена", "Delivery date confirmed")}</dt><dd>2</dd></div>
          </dl>)}>{tr("Открыть сводку", "Open digest")}</Button>
        <Button size="sm" variant="ghost" data-landing-managed="" data-landing-id="operations.review_emails"
          onClick={() => offer("operations.review_emails", tr(
            "Подготовлю два письма поставщикам с номерами заказов и запросом новой даты. Покажу их перед отправкой.",
            "I’ll draft two supplier emails with order numbers and a request for updated dates, then show them for review.",
          ), <ChatAssistantBubble>
            <p className="font-medium">{tr("Тема: новая дата поставки по заказу № 1842", "Subject: revised delivery date for order #1842")}</p>
            <p>{tr("Подтвердите, пожалуйста, когда заказ будет на складе Север. Если дата снова изменится, сообщите нам сегодня.", "Please confirm when the order will reach North warehouse. If the date changes again, please let us know today.")}</p>
          </ChatAssistantBubble>)}>{tr("Проверить письма", "Review emails")}</Button>
      </div>
    </div>
  </GlassCard>;
}

export function PreferencesLandingPreview() {
  const offer = useLandingAction();
  const [time, setTime] = useState("17:00");
  const end = `${String((Number(time.slice(0, 2)) + 1) % 24).padStart(2, "0")}:${time.slice(3)}`;
  return <section className="space-y-3" aria-label={tr("Ассистент Deyla", "Deyla assistant")}>
    <ChatUserBubble>{tr("Помоги выделить время на ролик", "Help me make time for the video")}</ChatUserBubble>
    <ChatAssistantBubble>
      {tr(`Во второй половине дня меньше встреч. Черновик ролика запланирован с ${time} до ${end}.`,
        `You have fewer meetings in the afternoon. The video draft is scheduled from ${time} to ${end}.`)}
    </ChatAssistantBubble>
    <Button size="sm" variant="primary" icon="calendar" data-landing-managed="" data-landing-id="preferences.edit_time"
      onClick={() => offer("preferences.edit_time", tr(
        "Подберу время для ролика с учётом встреч и привычного ритма работы.",
        "I’ll find time for the video around your meetings and work routine.",
      ), <form className="space-y-2" onSubmit={event => {
        event.preventDefault();
        const next = new FormData(event.currentTarget).get("time");
        if (typeof next !== "string" || !/^\d{2}:\d{2}$/.test(next)) return;
        setTime(next);
        offer("preferences.save_time", tr(`В примере перенесла начало работы над роликом на ${next}.`, `I’ve moved the video draft to ${next} in the demo.`));
      }}>
        <label className="block text-xs">
          {tr("Новое время", "New time")}
          <input type="time" name="time" defaultValue={time} required
            className="mt-1 block rounded-md border border-gray-300 bg-transparent px-2 py-1 text-sm dark:border-gray-600" />
        </label>
        <Button type="submit" size="sm">{tr("Сохранить в примере", "Save in demo")}</Button>
      </form>)}>{tr("Изменить время", "Change time")}</Button>
  </section>;
}
