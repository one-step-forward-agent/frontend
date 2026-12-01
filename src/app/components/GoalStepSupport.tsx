import { useState } from "react";
import { tr } from "@/i18n";
import { Button } from "./ui";

type Topic = {
  match: RegExp;
  help: string;
  links?: readonly { label: string; url: string }[];
};

const topics: readonly Topic[] = [
  {
    match: /авиабил|перел[её]т|выл[её]т|номер рейса|(?<!\p{L})(?:flight|airfare|fly)(?!\p{L})/iu,
    help: tr("Сверьте аэропорты, багаж и правила обмена. Сравните итоговые цены с багажом и оставьте время на дорогу в аэропорт.", "Check the airports, baggage and change terms. Compare the total fares with baggage and allow time to get to the airport."),
    links: [
      { label: tr("Туту", "Tutu"), url: "https://avia.tutu.ru/" },
      { label: "Ozon Travel", url: "https://www.ozon.ru/travel/flight/" },
      { label: "Aviasales", url: "https://www.aviasales.ru/" },
    ],
  },
  {
    match: /засел[её]н|отел|гостиниц|размещени|маршрут|поезд|паром|(?<!\p{L})(?:hotel|lodging|route|train|check-in)(?!\p{L})/iu,
    help: tr("Сверьте адрес, время прибытия и условия отмены. Сохраните подтверждение и запишите запасной вариант на случай задержки.", "Check the address, arrival time and cancellation terms. Save the confirmation and note a backup in case of delays."),
  },
  {
    match: /трениров|разминк|подход|бег|восстановлен|(?<!\p{L})(?:workouts?|training|warm-up|recovery)(?!\p{L})/iu,
    help: tr("Заранее выберите место и подготовьте снаряжение. Оставьте время на разминку и восстановление. После занятия отметьте, что получилось и что изменить в следующий раз.", "Pick a place and get your equipment ready. Allow time to warm up and recover. After the session, note what went well and what to change next time."),
  },
  {
    match: /экзамен|уч[её]б|конспект|практик|(?<!\p{L})(?:study|exam|revision|practice)(?!\p{L})/iu,
    help: tr("Выберите конкретную тему и одно задание для самопроверки. Разберите ошибки и назначьте короткое повторение.", "Pick a specific topic and one exercise to test yourself. Review mistakes and schedule a short revision."),
  },
  {
    match: /работ[аыу]|клиент|проект|встреч|доклад|отч[её]т|презентац|дедлайн|(?<!\p{L})(?:work|client|project|meeting|report|presentation|deadline)(?!\p{L})/iu,
    help: tr("Уточните, что должно быть готово к концу шага. Проверьте, чьи данные или согласование нужны. Заложите время на проверку и исправления.", "Define what should be ready by the end of the step. Check whose input or approval you need. Allow time for review and revisions."),
  },
  {
    match: /записаться|при[её]м|документ|заявлени|(?<!\p{L})(?:appointment|documents?|application)(?!\p{L})/iu,
    help: tr("Сверьте требования и часы работы у организации. Запишите, что взять с собой, и сохраните подтверждение записи или подачи.", "Check requirements and hours with the organisation. Note what to bring and save the booking or submission confirmation."),
  },
  {
    match: /покупк|закуп|ремонт|доставк|(?<!\p{L})(?:shopping|groceries|repair|delivery)(?!\p{L})/iu,
    help: tr("Составьте список необходимого, проверьте наличие и срок. Отдельно отметьте, что можно заменить, если нужного варианта нет.", "List what you need and check availability and timing. Mark acceptable substitutes if something is unavailable."),
  },
];

const fallback = tr("Опишите результат, по которому поймёте, что шаг завершён. Выберите первое действие и проверьте, что может его заблокировать.", "Describe how you will know the step is complete. Pick the first action and check what could block it.");

export function GoalStepSupport({ title, explanation }: { title: string; explanation?: string | null }) {
  const [expanded, setExpanded] = useState(false);
  const source = `${title}\n${explanation ?? ""}`;
  const topic = topics.find(rule => rule.match.test(source));
  return (
    <div className="mt-1.5 space-y-1.5">
      {topic?.links && <ul className="flex flex-wrap gap-2">
        {topic.links.map(link => <li key={link.url}>
          <a className="text-xs text-sky-700 underline dark:text-sky-300" href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a>
        </li>)}
      </ul>}
      <Button size="sm" variant="ghost" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? tr("Свернуть разбор", "Hide breakdown") : tr("Разобрать шаг", "Break down this step")}
      </Button>
      {expanded && <p className="text-xs leading-relaxed">{topic?.help ?? fallback}</p>}
    </div>
  );
}
