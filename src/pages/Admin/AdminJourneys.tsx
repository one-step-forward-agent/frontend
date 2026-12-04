import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, Route as RouteIcon } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { ApiError, api } from "@/app/api/client";
import { errorText } from "@/app/lib/format";
import { LOCALE, tr } from "@/i18n";
import { JOURNEY_PAGES, UTM_KEYS } from "@/lib/journeyPages";
import type { Journey, JourneyCoverage, JourneyFilters, JourneyPattern, JourneyPatternMode, JourneyReport, JourneySort } from "@/lib/journeyTypes";
import { useAuthStore } from "@/store/authStore";
import { LanguageToggle, ThemeToggle } from "@/theme";

const URL = "/dashboard/analytics/journeys";
const panel = "min-w-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-gray-900";
const control = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-white/15 dark:bg-gray-900 dark:text-gray-100";
const muted = "text-xs leading-5 text-gray-600 dark:text-gray-400";
const button = "rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50";
const number = new Intl.NumberFormat(LOCALE);
const percent = new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 1 });
const sortOptions: [JourneySort, string][] = [
  ["recent", tr("Сначала новые", "Newest first")],
  ["duration_asc", tr("Активное время ↑", "Active time ↑")],
  ["duration_desc", tr("Активное время ↓", "Active time ↓")],
  ["steps_asc", tr("Число визитов ↑", "Visit count ↑")],
  ["steps_desc", tr("Число визитов ↓", "Visit count ↓")],
];
const patternModes: Record<JourneyPatternMode, { title: string; detail: string }> = {
  similar: {
    title: tr("Похожие маршруты", "Similar journeys"),
    detail: tr("Маршруты с отклонением до 30% от одного опорного пути в каждой группе.",
      "Journeys within 30% deviation from a reference path in each group."),
  },
  transition: {
    title: tr("Переходы между двумя страницами", "Transitions between two pages"),
    detail: tr("Две страницы подряд в путях как минимум двух аккаунтов или гостевых сессий.",
      "Two consecutive pages found in the journeys of at least two accounts or guest sessions."),
  },
  fragment: {
    title: tr("Фрагменты из трёх страниц", "Three-page sequences"),
    detail: tr("Три страницы подряд в путях как минимум двух аккаунтов или гостевых сессий.",
      "Three consecutive pages found in the journeys of at least two accounts or guest sessions."),
  },
  exact: {
    title: tr("Полные совпадения", "Exact full paths"),
    detail: tr("Весь порядок страниц должен совпасть у двух и более аккаунтов или гостевых сессий.",
      "The complete page order must match across at least two accounts or guest sessions."),
  },
};

const namedActions: Record<string, string> = {
  "landing.sign_in": tr("Войти", "Sign in"),
  "landing.header": tr("Начать бесплатно · меню", "Start for free · header"),
  "landing.hero": tr("Начать бесплатно · первый экран", "Start for free · hero"),
  "landing.voice": tr("Попробовать голосом", "Try with voice"),
  "landing.use_case": tr("Начать бесплатно · сценарии", "Start for free · use cases"),
  "landing.final": tr("Начать бесплатно · нижний блок", "Start for free · final section"),
  "landing.delegation.do_for_me": tr("Сделай за меня", "Do it for me"),
  "landing.operations.open_digest": tr("Открыть сводку по заказам", "Open order digest"),
  "landing.operations.review_emails": tr("Проверить письма поставщикам", "Review supplier emails"),
  "landing.team.task.programme": tr("Согласовать программу", "Approve the programme"),
  "landing.team.task.slides": tr("Подготовить презентацию", "Prepare the slides"),
  "landing.team.task.invites": tr("Отправить приглашения", "Send the invitations"),
  "landing.team.project.webinar": tr("Проект «Запуск вебинара»", "Webinar launch project"),
  "landing.team.project.interviews": tr("Проект «Серия интервью»", "Interview series project"),
  "landing.week.friday.slot": tr("Свободное окно в пятницу", "Free slot on Friday"),
  "landing.week.friday.recommendation": tr("Рекомендация про пятницу", "Friday recommendation"),
  "landing.friends.file.boarding": tr("Посадочные талоны", "Boarding passes"),
  "landing.friends.file.concert": tr("Билеты на концерт", "Concert tickets"),
  "auth.sign_in": tr("Войти", "Sign in"),
  "auth.sign_up": tr("Зарегистрироваться", "Sign up"),
  "auth.email_code": tr("Получить код на email", "Get a code by email"),
  "auth.login_google": tr("Войти через Google", "Sign in with Google"),
  "auth.login_yandex": tr("Войти с Яндекс ID", "Sign in with Yandex ID"),
  "auth.register_google": tr("Регистрация через Google", "Sign up with Google"),
  "auth.register_yandex": tr("Регистрация с Яндекс ID", "Sign up with Yandex ID"),
  "calendar.tomorrow": tr("Завтра", "Tomorrow"),
  "calendar.week": tr("Неделя", "Week"),
  "calendar.by_hour": tr("По часам", "By the hour"),
  "assistant.task": tr("Задача", "Task"),
  "assistant.full_screen": tr("Открыть чат на весь экран", "Open the chat full screen"),
  "assistant.week": tr("Неделя в календаре", "Week in the calendar"),
  "assistant.settings": tr("Время и остальные настройки", "Times and other settings"),
  "friend.remove": tr("Удалить друга и общие файлы", "Remove friend and shared files"),
  "team.leave": tr("Подтвердить выход из команды", "Confirm leaving the team"),
  "team.remove": tr("Подтвердить удаление команды", "Confirm team deletion"),
  "task.remove": tr("Удалить?", "Delete?"),
  "task.remove_one": tr("Только эту", "Only this one"),
  "task.remove_following": tr("Эту и следующие", "This and following"),
  "task.remove_all": tr("Всю серию", "The whole series"),
  "calendar.pick_time": tr("Выбрать время в календаре", "Pick a calendar time"),
  "team.create": tr("Создать команду", "Create a team"),
  "team.join": tr("Вступить", "Join"),
  "task.create": tr("Создать", "Create"),
  "task.open": tr("Открыть задачу", "Open task"),
  "task.retry_upload": tr("Повторить загрузку", "Retry uploads"),
};
const pageActions = new Map<string, string>(JOURNEY_PAGES.map(([, page, ru, en]) => [`link.${page}`, tr(ru, en)]));
pageActions.set("link.AccountPage", tr("Профиль", "Profile"));
const weekTaskNames = [
  tr("Планёрка", "Stand-up"), tr("Документы", "Paperwork"), tr("Дизайн", "Design"),
  tr("Бриф", "Brief"), tr("Аналитика", "Analytics"), tr("Бюджет", "Budget"),
  tr("Почта", "Inbox"), tr("Интервью", "Interview"), tr("Отчёт", "Report"),
  tr("Проект", "Project"), tr("Демо", "Demo"), tr("Звонки", "Calls"),
  tr("Учёба", "Study"), tr("Итоги", "Recap"),
];

function actionLabel(action: string) {
  if (Object.hasOwn(namedActions, action)) return namedActions[action];
  if (action.startsWith("landing.") && action.endsWith(".register")) {
    const source = action.slice(0, -".register".length);
    if (Object.hasOwn(namedActions, source)) return tr("Регистрация", "Register") + " · " + namedActions[source];
  }
  const task = /^landing\.week\.task\.(\d+)\.(open|save)$/.exec(action);
  if (task && weekTaskNames[Number(task[1]) - 1]) {
    const operation = task[2] === "save" ? tr("Сохранить задачу", "Save task") : tr("Открыть задачу", "Open task");
    return `${operation} · ${weekTaskNames[Number(task[1]) - 1]}`;
  }
  return pageActions.get(action) ?? action;
}

function duration(ms: number) {
  if (ms > 0 && ms < 1000) return tr("< 1 с", "< 1 s");
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return [
    hours ? `${number.format(hours)} ${tr("ч", "h")}` : "",
    minutes ? `${minutes} ${tr("мин", "m")}` : "",
    `${seconds % 60} ${tr("с", "s")}`,
  ].filter(Boolean).join(" ");
}

function defaultFilters(timezone: string): JourneyFilters {
  const end = new Date().toLocaleDateString("en-CA", { timeZone: timezone });
  const start = new Date(`${end}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 13);
  return {
    start_date: start.toISOString().slice(0, 10), end_date: end, timezone,
    mode: "all", sort: "recent", limit: "20", cohort: "all", pattern_mode: "transition",
  };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className={`grid min-w-0 gap-1 ${muted}`}>{label}{children}</label>;
}

function CoverageSummary({ coverage, date }: { coverage: JourneyCoverage; date: Intl.DateTimeFormat }) {
  const groups = [
    {
      label: tr("Начались за период", "Started in date range"),
      total: coverage.period_journeys,
      accounts: coverage.period_linked_users,
      linked: coverage.period_linked_journeys,
      guests: coverage.period_guest_journeys,
    },
    {
      label: tr("После фильтров ID и UTM", "After ID and UTM filters"),
      total: coverage.matched_journeys,
      accounts: coverage.matched_linked_users,
      linked: coverage.matched_linked_journeys,
      guests: coverage.matched_guest_journeys,
    },
  ];
  return <section className={panel} aria-label={tr("Статистика сбора путей", "Journey collection statistics")}>
    <dl className="grid gap-3 sm:grid-cols-2">
      {groups.map(group => <div key={group.label}>
        <dt className="text-sm font-medium">{group.label}</dt>
        <dd className={`mt-1 ${muted}`}>
          <strong className="text-sm">{number.format(group.total)}</strong> {tr("путей", "journeys")}
          {" · "}{tr("С аккаунтом", "Linked to an account")} {number.format(group.linked)}
          {" · "}{tr("Гостевых", "Guest")} {number.format(group.guests)}
          {" · "}{tr("Аккаунтов", "Accounts")} {number.format(group.accounts)}
        </dd>
      </div>)}
    </dl>
    {coverage.first_recorded_at && <p className={`mt-2 ${muted}`}>
      {tr("Самый ранний записанный путь", "Earliest recorded journey")} {date.format(new Date(coverage.first_recorded_at))}
    </p>}
  </section>;
}

function emptyMessage(report: JourneyReport, filters: JourneyFilters) {
  const { coverage } = report;
  if (filters.mode === "individual" && filters.user_id && coverage) {
    if (coverage.user_exists === false) return tr(
      "Аккаунт с таким ID не найден. Используйте users.id из таблицы пользователей.",
      "No account has that ID. Use users.id from the users table.",
    );
    if (coverage.user_total_journeys === 0) return tr(
      "Для этого аккаунта пока нет записанных веб-путей. Сбор начинается при посещении сайта после подключения аналитики.",
      "No web journeys have been recorded for this account yet. Collection starts with a site visit after journey tracking is enabled.",
    );
    if (coverage.user_period_journeys === 0) return tr(
      "У этого аккаунта есть записанные пути за другие даты. Расширьте период.",
      "This account has journeys on other dates. Expand the date range.",
    );
  }
  if (coverage?.period_journeys === 0) return tr("За этот период веб-пути не записаны.", "No web journeys were recorded in this date range.");
  if (coverage?.matched_journeys === 0) return tr("По выбранным UTM-меткам путей нет.", "No journeys match the selected UTM tags.");
  if (filters.mode !== "cohorts") return tr("За этот период по выбранным фильтрам путей пока нет.", "No recorded journeys match these filters and dates.");
  if (report.pattern_mode === "similar") return tr(
    "По этим фильтрам нет групп похожих путей у двух или более аккаунтов или гостевых сессий.",
    "No groups of similar journeys span two or more accounts or guest sessions in this selection.",
  );
  return (report.pattern_mode ?? "exact") === "exact"
    ? tr("Полных совпадений пока нет. Проверьте переходы между страницами или фрагменты из трёх страниц.",
      "There are no exact full matches yet. Try transitions or three-page sequences.")
    : tr("Этот фрагмент должен встретиться у двух аккаунтов или гостевых сессий. За выбранный период таких совпадений нет.",
      "A sequence must occur for at least two accounts or guest sessions. No matches meet that threshold in the selected range.");
}

type GraphNode = {
  page: string;
  route: string;
  active_ms: number;
  entered_at?: string;
  first_seen_at?: string;
  last_seen_at?: string;
  visit_index?: number;
  support?: number | null;
  actions: { action: string; count?: number }[];
  start_actions?: { action: string; count: number }[];
};

function JourneyGraph({ nodes, date, endLabel, supportTotal }: {
  nodes: GraphNode[];
  date: Intl.DateTimeFormat;
  endLabel?: string;
  supportTotal?: number;
}) {
  const [selected, setSelected] = useState(0);
  const node = nodes[selected];
  if (!node) return null;
  const next = nodes[selected + 1];
  const missingSteps = Boolean(next && node.visit_index != null && next.visit_index != null && next.visit_index > node.visit_index + 1);
  const visits = new Map<string, number>();
  const details = (
    <section className={panel} aria-live="polite">
      <h3 className="break-all font-mono text-sm font-semibold">{node.page}</h3>
      <p className={`mt-1 ${muted}`}>{node.route}</p>
      <h4 className="mt-4 text-sm font-medium">{tr("Кнопки и ссылки для перехода", "Buttons and links used to navigate")}</h4>
      {!next && <p className={`mt-2 ${muted}`}>{endLabel ?? tr("Это последняя записанная страница пути.", "This is the last recorded page in the journey.")}</p>}
      {next && <p className={`mt-2 break-all ${muted}`}>→ <code>{next.page}</code></p>}
      {next && (missingSteps || !node.actions.length) && (
        <p className={`mt-2 ${muted}`}>{missingSteps
          ? tr("Часть визитов не дошла до сервера.", "Some visits did not reach the server.")
          : tr("Кнопка или ссылка для этого перехода не зафиксирована.", "No button or link was recorded for this transition.")}</p>
      )}
      {next && !missingSteps && node.actions.length > 0 && (
        <ul className="mt-2 space-y-2 text-sm">
          {node.actions.map(({ action, count }) => (
            <li key={action} className="flex justify-between gap-3 rounded-md border border-gray-200 px-3 py-2 dark:border-white/10">
              <span className="break-words">{actionLabel(action)}</span>
              {count != null && <span className="tabular-nums">{number.format(count)}</span>}
            </li>
          ))}
        </ul>
      )}
      {node.page === "Start" && <>
        <h4 className="mt-4 text-sm font-medium">{tr("Действия на лендинге", "Landing actions")}</h4>
        {node.start_actions?.length ? <ul className="mt-2 space-y-2 text-sm">
          {node.start_actions.map(({ action, count }) => {
            const type = action.endsWith(".response") ? tr("Показ ответа Deyla", "Deyla response shown")
              : action.endsWith(".register") ? tr("Регистрация из ответа", "Register from response")
              : action.endsWith(".dismiss") ? tr("Закрытие ответа", "Response dismissed")
              : tr("Нажатие", "Click");
            const label = actionLabel(action.replace(/\.(response|register|dismiss)$/, ""));
            return <li key={action} className="flex items-start justify-between gap-3 rounded-md border border-gray-200 px-3 py-2 dark:border-white/10">
              <span className="min-w-0">
                <span className="block">{type}{label.startsWith("landing.") ? "" : ` · ${label}`}</span>
                <code className="block break-all text-xs">{action}</code>
              </span>
              <strong className="tabular-nums">{number.format(count)}</strong>
            </li>;
          })}
        </ul> : <p className={`mt-2 ${muted}`}>{tr("Действия не зафиксированы.", "No actions recorded.")}</p>}
      </>}
    </section>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <ol aria-label={tr("Направленный граф переходов", "Directed journey graph")} className="min-w-0">
        {nodes.map((visit, index) => {
          const times = (visits.get(visit.page) ?? 0) + 1;
          visits.set(visit.page, times);
          const following = nodes[index + 1];
          const gap = following?.visit_index != null && visit.visit_index != null && following.visit_index > visit.visit_index + 1;
          return (
            <li key={index}>
              <button
                type="button"
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
                className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-lg border p-3 text-left sm:p-4 ${index === selected ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60" : "border-gray-200 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-white/5"}`}
              >
                <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs tabular-nums text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100">
                  {(visit.visit_index ?? index) + 1}
                </span>
                <span className="grid gap-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <strong className="break-all font-mono text-sm">{visit.page}</strong>
                    <span className="text-sm tabular-nums">{duration(visit.active_ms)}</span>
                  </span>
                  <span className={muted}>{visit.route}{times > 1 && ` · ${tr("Возврат", "Return")} ×${times}`}</span>
                  {visit.support != null && supportTotal ? <span className={muted}>
                    {tr("Совпадение шага", "Step match")} <strong>{percent.format(visit.support / supportTotal)}</strong>
                    {" "}({number.format(visit.support)} {tr("из", "of")} {number.format(supportTotal)})
                  </span> : null}
                  {visit.entered_at && <time className={muted} dateTime={visit.entered_at}>{date.format(new Date(visit.entered_at))}</time>}
                  {visit.first_seen_at && visit.last_seen_at && (
                    <span className={muted}>
                      {date.format(new Date(visit.first_seen_at))}
                      {visit.first_seen_at !== visit.last_seen_at && ` → ${date.format(new Date(visit.last_seen_at))}`}
                    </span>
                  )}
                </span>
              </button>
              {index === selected && <div className="mt-2 lg:hidden">{details}</div>}
              {following && (
                <div className={`flex min-h-8 items-center gap-2 pl-4 ${muted}`}>
                  <ArrowDown aria-hidden="true" size={17} className={gap ? "text-amber-600" : "text-emerald-700 dark:text-emerald-400"} />
                  {gap ? tr("Пропущенные события", "Missing events") : visit.actions.length === 1 ? actionLabel(visit.actions[0].action) : null}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="sticky top-4 hidden lg:block">{details}</div>
    </div>
  );
}

function journeyNodes(journey: Journey): GraphNode[] {
  return journey.visits.map(visit => ({
    ...visit, actions: visit.transition_action ? [{ action: visit.transition_action }] : [],
  }));
}

function patternNodes(pattern: JourneyPattern): GraphNode[] {
  return pattern.visits.map(visit => ({ ...visit, actions: visit.transition_actions }));
}

function SimilarityDetails({ pattern }: { pattern: JourneyPattern }) {
  if (pattern.mean_deviation == null || pattern.max_deviation == null) return null;
  return <section className="mt-4 rounded-lg border border-gray-200 px-3 py-2 dark:border-white/10">
    <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
      <div>
        <dt>{tr("Среднее отклонение", "Mean deviation")}</dt>
        <dd className="font-semibold">{percent.format(pattern.mean_deviation)}</dd>
      </div>
      <div>
        <dt>{tr("Максимальное отклонение", "Maximum deviation")}</dt>
        <dd className="font-semibold">{percent.format(pattern.max_deviation)}</dd>
      </div>
    </dl>
    <p className={`mt-2 ${muted}`}>{tr(
      "Опорная последовательность — реальный маршрут из группы. Отклонение равно числу вставок, удалений и замен страниц, делённому на длину более длинного маршрута. Время усреднено по совпавшим шагам.",
      "The reference is a recorded journey in the group. Deviation is the number of page insertions, deletions and substitutions divided by the length of the longer journey. Time is averaged over matching steps.",
    )}</p>
    {pattern.deviations?.length ? <details className="mt-2 text-sm">
      <summary className="w-fit cursor-pointer font-medium">{tr("Распределение отклонений", "Deviation distribution")}</summary>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {pattern.deviations.map(({ deviation, count }) => <li key={deviation} className={muted}>
          <strong>{percent.format(deviation)}</strong> · {number.format(count)} {tr("путей", "journeys")}
        </li>)}
      </ul>
    </details> : null}
  </section>;
}

function JourneysContent({ timezone }: { timezone: string }) {
  const [filters, setFilters] = useState(() => defaultFilters(timezone));
  const [applied, setApplied] = useState(filters);
  const [report, setReport] = useState<JourneyReport | null>(null);
  const [selection, setSelection] = useState(0);
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const update = <K extends keyof JourneyFilters>(key: K, value: JourneyFilters[K]) =>
    setFilters(current => ({ ...current, [key]: value }));

  async function load(next: JourneyFilters, stack: (string | undefined)[] = [undefined], paging = false) {
    const id = ++requestId.current;
    setBusy(true);
    setError("");
    if (!paging) setReport(null);
    const trimmed = { ...next, timezone: next.timezone.trim(), cursor: next.mode === "all" ? stack.at(-1) : undefined };
    for (const key of UTM_KEYS) trimmed[key] = next[key]?.trim();
    if (trimmed.mode !== "individual") trimmed.user_id = undefined;
    if (trimmed.mode === "all") trimmed.sort = "recent";
    if (trimmed.mode === "cohorts") {
      trimmed.pattern_mode ??= "transition";
    } else {
      trimmed.pattern_mode = undefined;
    }
    try {
      // Validate before the request so an invalid zone never reaches date rendering.
      new Intl.DateTimeFormat(LOCALE, { timeZone: trimmed.timezone });
      if (!trimmed.start_date || !trimmed.end_date || trimmed.start_date > trimmed.end_date) {
        setError(tr("Укажите даты начала и окончания в правильном порядке.", "Enter the start and end dates in order."));
        return;
      }
      if (trimmed.mode === "individual" && !trimmed.user_id) {
        setError(tr("Введите ID пользователя.", "Enter a user ID."));
        return;
      }
      const result = await api.admin.journeys(trimmed);
      if (id !== requestId.current) return;
      setApplied(trimmed);
      setCursors(stack);
      setSelection(0);
      setReport(result);
    } catch (reason) {
      if (id === requestId.current) setError(reason instanceof RangeError
        ? tr("Укажите часовой пояс в формате Europe/Moscow или UTC.", "Use an IANA timezone such as Europe/Moscow or UTC.")
        : reason instanceof ApiError && reason.status === 403
          ? tr("Раздел только для администраторов", "Administrators only")
          : errorText(reason));
    } finally { if (id === requestId.current) setBusy(false); }
  }

  useEffect(() => {
    document.title = tr("Пути пользователей — Deyla", "User journeys — Deyla");
    void load(filters);
    return () => { ++requestId.current; };
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    void load(filters);
  }

  const cohortMode = filters.mode === "cohorts";
  const cohortResults = applied.mode === "cohorts";
  const allResults = applied.mode === "all";
  const displayedMode = report?.pattern_mode ?? "exact";
  const hasUtm = UTM_KEYS.some(key => Boolean(applied[key]));

  function clearUtm() {
    const next = { ...applied };
    for (const key of UTM_KEYS) delete next[key];
    setFilters(next);
    void load(next);
  }
  const date = new Intl.DateTimeFormat(LOCALE, { timeZone: applied.timezone, dateStyle: "medium", timeStyle: "medium" });
  const journey = report?.journeys[selection];
  const pattern = report?.patterns[selection];
  const count = cohortResults ? report?.patterns.length : report?.journeys.length;
  const nextCursor = report?.next_cursor;

  return (
    <div className="min-h-dvh bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-4 sm:px-8 dark:border-white/10 dark:bg-gray-900">
        <div className="flex items-center gap-3">
          <Link to="/dashboard/analytics" className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-white/10" aria-label={tr("К аналитике", "Back to analytics")}><ArrowLeft size={18} /></Link>
          <RouteIcon size={20} aria-hidden="true" className="text-emerald-700 dark:text-emerald-400" />
          <h1 className="text-lg font-semibold">{tr("Пути пользователей", "User journeys")}</h1>
        </div>
        <div className="flex items-center gap-2"><LanguageToggle /><ThemeToggle /></div>
      </header>
      <main className="mx-auto max-w-[1500px] space-y-5 p-4 sm:p-8">
        <form className={panel} onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={tr("Отчёт", "Report")}>
              <select className={control} value={filters.mode} onChange={event => update("mode", event.target.value as JourneyFilters["mode"])}>
                <option value="all">{tr("Все пути", "All journeys")}</option>
                <option value="individual">{tr("Отдельные пути", "Individual journeys")}</option>
                <option value="cohorts">{tr("Популярные пути по когортам", "Popular journeys by cohort")}</option>
              </select>
            </Field>
            <Field label={tr("С даты начала пути", "Journey started from")}>
              <input className={control} type="date" required value={filters.start_date} onChange={event => update("start_date", event.target.value)} />
            </Field>
            <Field label={tr("По дату включительно", "Through date inclusive")}>
              <input className={control} type="date" required value={filters.end_date} onChange={event => update("end_date", event.target.value)} />
            </Field>
            <Field label={tr("Часовой пояс", "Timezone")}>
              <input className={control} required maxLength={80} value={filters.timezone} onChange={event => update("timezone", event.target.value)} />
            </Field>
            {cohortMode ? (
              <>
                <Field label={tr("Как искать совпадения", "Match by")}>
                  <select className={control} value={filters.pattern_mode ?? "transition"} onChange={event => update("pattern_mode", event.target.value as JourneyPatternMode)}>
                    {Object.entries(patternModes).map(([mode, option]) => <option key={mode} value={mode}>{option.title}</option>)}
                  </select>
                </Field>
                <Field label={tr("Группировать по", "Group by")}>
                  <select className={control} value={filters.cohort} onChange={event => update("cohort", event.target.value as JourneyFilters["cohort"])}>
                    <option value="all">{tr("Все посетители", "All visitors")}</option>
                    {UTM_KEYS.map(key => <option key={key}>{key}</option>)}
                  </select>
                </Field>
              </>
            ) : filters.mode === "individual" ? (
              <>
                <Field label={tr("ID пользователя", "User ID")}>
                  <input className={control} type="number" step={1} min={1} max={2147483647} required value={filters.user_id ?? ""} placeholder={tr("Например, 42", "For example, 42")} onChange={event => update("user_id", event.target.value)} />
                </Field>
                <Field label={tr("Сортировка", "Sort")}>
                  <select className={control} value={filters.sort} onChange={event => update("sort", event.target.value as JourneySort)}>
                    {sortOptions.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                  </select>
                </Field>
              </>
            ) : null}
            <Field label={cohortMode ? tr("Результатов на когорту", "Results per cohort") : filters.mode === "all" ? tr("Путей на странице", "Journeys per page") : tr("Число последних путей", "Number of latest journeys")}>
              <input className={control} type="number" min={1} max={100} required value={filters.limit} onChange={event => update("limit", event.target.value)} />
            </Field>
          </div>
          <details className="mt-4" open={UTM_KEYS.some(key => Boolean(filters[key])) || undefined}>
            <summary className="w-fit cursor-pointer text-sm font-medium">{tr("UTM при входе на лендинг", "Landing UTM filters")}</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {UTM_KEYS.map(key => (
                <Field key={key} label={key}>
                  <input className={control} maxLength={key === "utm_term" ? 500 : 200} value={filters[key] ?? ""} onChange={event => update(key, event.target.value)} />
                </Field>
              ))}
            </div>
          </details>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" className={button} disabled={busy}>{tr("Показать пути", "Show journeys")}</button>
            {cohortMode && <p className={muted}>{patternModes[filters.pattern_mode ?? "transition"].detail}</p>}
            {filters.mode === "all" && <p className={muted}>{tr("Сначала самые свежие пути по времени начала.", "Newest journeys by start time first.")}</p>}
            {filters.mode === "individual" && <p className={muted}>{tr("После отбора последних записей применяется сортировка.", "Sorting applies to the latest selected records.")}</p>}
            {busy && <span className={muted} role="status">{tr("Загружаем пути…", "Loading journeys…")}</span>}
          </div>
        </form>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">{error}</p>}
        {report?.coverage && <CoverageSummary coverage={report.coverage} date={date} />}
        {report?.patterns_truncated && <p className={panel} role="status">{tr(
          "Показаны 100 самых частых путей. Уточните даты или UTM, чтобы увидеть больше путей выбранной когорты.",
          "Showing the 100 most common paths. Narrow the dates or UTM filters to see more paths in the selected cohort.",
        )}</p>}
        {report && !count && (
          <section className={panel}>
            <p>{emptyMessage(report, applied)}</p>
            {hasUtm && report.coverage?.matched_journeys === 0 &&
              Boolean(report.coverage.user_period_journeys ?? report.coverage.period_journeys) && (
              <button type="button" className="mt-2 text-sm text-emerald-800 underline dark:text-emerald-300" onClick={clearUtm}>
                {tr("Сбросить UTM-метки", "Clear UTM filters")}
              </button>
            )}
          </section>
        )}
        {report && (Boolean(count) || (allResults && cursors.length > 1)) && (
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
            <section className={panel}>
              <h2 className="mb-3 text-sm font-semibold">{cohortResults ? tr("Популярные последовательности", "Popular sequences") : allResults ? tr("Свежие пути", "Recent journeys") : tr("Записанные пути", "Recorded journeys")}</h2>
              <ol className="max-h-96 space-y-1 overflow-y-auto">
                {(cohortResults ? report.patterns : report.journeys).map((item, index) => (
                  <li key={"id" in item ? item.id : index}>
                    <button type="button" aria-pressed={index === selection} onClick={() => setSelection(index)} className={`w-full rounded-lg p-2.5 text-left text-sm ${index === selection ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "hover:bg-gray-100 dark:hover:bg-white/5"}`}>
                      <strong className="block break-words font-medium">
                        {"id" in item ? item.user_id === null ? tr("Гость", "Guest") : `${tr("Пользователь", "User")} #${item.user_id}`
                          : item.visits.slice(0, 4).map(visit => visit.page).join(" → ") + (item.visits.length > 4 ? " → …" : "")}
                      </strong>
                      {!("id" in item) && applied.cohort !== "all" && <span className={`block break-words ${muted}`}>{item.cohort ?? tr("Без метки", "Untagged")}</span>}
                      <span className={`block ${muted}`}>
                        {"id" in item
                          ? `${date.format(new Date(item.started_at))} · ${duration(item.duration_ms)} · ${item.visits.length} ${tr("виз.", "visits")}`
                          : `${item.count} ${tr("путей", "journeys")} · ${percent.format(item.share)} · ${item.visits.length} ${tr("виз.", "visits")}`}
                      </span>
                      {!("id" in item) && item.mean_deviation != null && <span className={`block ${muted}`}>
                        {tr("Среднее отклонение", "Mean deviation")} {percent.format(item.mean_deviation)}
                      </span>}
                    </button>
                  </li>
                ))}
              </ol>
              {allResults && (cursors.length > 1 || nextCursor) && (
                <nav aria-label={tr("Страницы списка путей", "Journey pages")} className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button type="button" className={`${control} !w-auto disabled:opacity-50`} disabled={busy || cursors.length === 1}
                    onClick={() => void load(applied, cursors.slice(0, -1), true)}>
                    {tr("Назад", "Previous")}
                  </button>
                  <span className={muted}>{tr("Страница", "Page")} {number.format(cursors.length)}</span>
                  <button type="button" className={`${control} !w-auto disabled:opacity-50`} disabled={busy || !nextCursor}
                    onClick={() => nextCursor && void load(applied, [...cursors, nextCursor], true)}>
                    {tr("Далее", "Next")}
                  </button>
                </nav>
              )}
            </section>
            {(journey || pattern) && <section className={panel}>
              {journey && (
                <>
                  <h2 className="font-semibold">{tr("Граф пути", "Journey graph")}</h2>
                  <p className={`mt-2 ${muted}`}>{date.format(new Date(journey.started_at))} → {date.format(new Date(journey.ended_at))} · {applied.timezone}</p>
                  <p className={`mt-1 ${muted}`}>{tr("Активное время", "Active time")} <strong>{duration(journey.duration_ms)}</strong> · {tr("От начала до конца", "Elapsed")} <strong>{duration(Date.parse(journey.ended_at) - Date.parse(journey.started_at))}</strong></p>
                  {Object.keys(journey.utm).length > 0 && (
                    <dl className={`mt-2 flex flex-wrap gap-2 ${muted}`}>
                      {Object.entries(journey.utm).map(([key, value]) => <div key={key} className="max-w-full break-all rounded bg-gray-100 px-2 py-1 dark:bg-white/5"><dt className="inline font-medium">{key} </dt><dd className="inline">{value}</dd></div>)}
                    </dl>
                  )}
                </>
              )}
              {pattern && (
                <>
                  <h2 className="font-semibold">{displayedMode === "similar" ? tr("Усреднённый путь группы", "Average journey for the group")
                    : displayedMode === "exact" ? tr("Граф популярного пути", "Popular journey graph") : tr("Граф популярного фрагмента", "Popular sequence graph")}</h2>
                  <p className={`mt-2 ${muted}`}>{tr("Первый и последний случай", "First and last occurrence")} {date.format(new Date(pattern.first_seen_at))} → {date.format(new Date(pattern.last_seen_at))} · {applied.timezone}</p>
                  <p className={`mt-1 ${muted}`}>
                    {pattern.linked_users == null || pattern.guest_journeys == null
                      ? <>{tr("Посетителей", "Visitors")} <strong>{number.format(pattern.users)}</strong></>
                      : <>{tr("Аккаунтов", "Accounts")} <strong>{number.format(pattern.linked_users)}</strong>{" · "}{tr("Гостевых путей", "Guest journeys")} <strong>{number.format(pattern.guest_journeys)}</strong></>}
                    {" · "}{tr("Доля путей в когорте", "Share of cohort journeys")} <strong>{percent.format(pattern.share)}</strong>
                    {pattern.cohort_journeys != null && <> ({number.format(pattern.count)} {tr("из", "of")} {number.format(pattern.cohort_journeys)})</>}
                    {" · "}{tr("В вершинах среднее активное время", "Nodes show average active time")}
                  </p>
                  {displayedMode === "similar" && <SimilarityDetails pattern={pattern} />}
                </>
              )}
              <div className="mt-4">
                {journey && <JourneyGraph key={journey.id} nodes={journeyNodes(journey)} date={date} />}
                {pattern && <JourneyGraph key={selection} nodes={patternNodes(pattern)} date={date}
                  endLabel={displayedMode === "similar" ? tr("Конец опорного пути.", "End of the reference journey.")
                    : displayedMode === "exact" ? undefined : tr("Конец выбранного фрагмента.", "End of this sequence.")}
                  supportTotal={displayedMode === "similar" ? pattern.count : undefined} />}
              </div>
            </section>}
          </div>
        )}
      </main>
    </div>
  );
}

export default function AdminJourneys() {
  const { isAuthenticated, isLoading, user } = useAuthStore();
  if (isLoading) return <p role="status" className="p-10 text-center">{tr("Загрузка…", "Loading…")}</p>;
  if (!isAuthenticated) return <Navigate to={`/login?next=${encodeURIComponent(URL)}`} replace />;
  if (!user?.is_admin) return <p role="alert" className="p-10 text-center">{tr("Раздел только для администраторов", "Administrators only")}</p>;
  return <JourneysContent timezone={user.timezone || "Europe/Berlin"} />;
}
