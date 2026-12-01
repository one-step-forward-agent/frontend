// src/pages/IntegrationsPage.tsx
import { useState, useEffect, useRef, useMemo, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { TelegramPrompt } from "../components/TelegramPrompt";
// Temporarily off: "Перенос из чатов с нейросетями" only kept links, it never read the chats
// import { AiChatTransfer } from "../components/AiChatTransfer";
import { Icon } from "../components/icons";
import type { AssistantForm, Integration } from "../api/types";
import {
  Badge,
  Button,
  ConfirmButton,
  Dialog,
  ErrorNote,
  Field,
  Loading,
  PageHeader,
  Switch,
  useErrorToast,
  useToast,
} from "../components/ui";
import { errorText, formatDateTime } from "../lib/format";
import { notifyTasksChanged, useAction, useAsync } from "../lib/hooks";
import { useGoogleNotice } from "../components/GoogleNotice";
import { Link, useTitle } from "../router";
import { cn } from "@/utils/cn";
import { GlassCard, GLASS_BODY_FLAT } from "@/components/dashboard/glass";
import { tr } from "@/i18n";

const GLASS_BODY = GLASS_BODY_FLAT;

/* ─── OAuth-провайдеры ─── */

type OAuthProvider = "google" | "yandex" | "notion" | "jira";

const OAUTH_INTEGRATIONS: Record<
  OAuthProvider,
  {
    title: string;
    description: string;
    src: string;
  }
> = {
  google: {
    title: "Google Calendar",
    description:
      tr("Двусторонняя синхронизация событий Google Calendar с Deyla.", "Two-way sync of Google Calendar events with Deyla."),
    src: "/images/google-calendar.png",
  },
  yandex: {
    title: tr("Яндекс Календарь", "Yandex Calendar"),
    description:
      tr("Импорт событий Яндекс Календаря в Deyla и экспорт обратно.", "Import Yandex Calendar events into Deyla and export them back."),
    src: "/images/yandexcalendar.png",
  },
  notion: {
    title: "Notion",
    description:
      tr("Записи появляются в календаре Deyla, а задачи Deyla можно отправить в Notion.", "Entries with dates appear in the Deyla calendar, and Deyla tasks can be sent to Notion."),
    src: "/images/Notion.webp",
  },
  jira: {
    title: "Jira",
    description:
      tr("Ваши задачи появляются в календаре Deyla и обновляются при синхронизации.", "Your Jira issues with a due date appear in the Deyla calendar and update on every sync."),
    src: "/images/Jira_Software_Logo.svg",
  },
};

// Logos of services connected with a form rather than OAuth
const OTHER_LOGOS: Record<string, string> = {
  apple: "/images/apple-calendar.webp",
};

const isOAuth = (slug: string): slug is OAuthProvider =>
  slug in OAUTH_INTEGRATIONS;

// Not open for connecting yet: the card says "Coming soon" instead of the Connect button
const COMING_SOON = new Set<string>(["notion"]);

const PROVIDER_LABELS: Record<string, string> = {
  google: "Google Calendar",
  yandex: tr("Яндекс Календарь", "Yandex Calendar"),
  notion: "Notion",
  jira: "Jira",
};

const PAGE = "relative max-w-5xl mx-auto pt-[1.5vh]";

/* ─── Merge: OAuth из фронта + всё остальное с бэка ────── */

function mergeIntegrations(fromBackend: Integration[]): Integration[] {
  const bySlug = new Map<string, Integration>(
    fromBackend.map((item) => [item.slug, item]),
  );

  // Гарантируем, что все OAuth-провайдеры присутствуют на странице,
  // даже если бэкенд их пока не зарегистрировал (например, yandex).
  for (const slug of Object.keys(OAUTH_INTEGRATIONS) as OAuthProvider[]) {
    if (bySlug.has(slug)) continue;
    const meta = OAUTH_INTEGRATIONS[slug];
    bySlug.set(slug, {
      slug,
      title: meta.title,
      description: meta.description,
      auth_type: "oauth",
      supports_push: slug === "google" || slug === "yandex",
      fields: [],
      connection: null,
    } as unknown as Integration);
  }

  // Стабильный порядок: сначала OAuth (в порядке из OAUTH_INTEGRATIONS),
  // потом всё остальное.
  const ordered: Integration[] = [];
  for (const slug of Object.keys(OAUTH_INTEGRATIONS) as OAuthProvider[]) {
    const item = bySlug.get(slug);
    if (item) ordered.push(item);
    bySlug.delete(slug);
  }
  ordered.push(...bySlug.values());
  return ordered;
}

/* ─── Страница ──────────────────────────────────────────── */

export function IntegrationsPage() {
  useTitle(tr("Интеграции", "Integrations"));
  const integrations = useAsync(() => api.integrations.list(), []);
  const [editing, setEditing] = useState<Integration | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const merged = useMemo(
    () => (integrations.data ? mergeIntegrations(integrations.data) : []),
    [integrations.data],
  );

  // Возврат с OAuth: ?connected=<slug> или ?error=<сообщение>.
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    const connected = searchParams.get("connected");
    const errorParam = searchParams.get("error");
    if (!connected && !errorParam) return;

    const key = connected ?? errorParam ?? "";
    if (handledRef.current === key) return;
    handledRef.current = key;

    if (connected) {
      toast(`${PROVIDER_LABELS[connected] ?? connected} ${tr("подключён", "connected")}`);
      integrations.reload();
    }
    if (errorParam) {
      toast(decodeURIComponent(errorParam));
    }

    const next = new URLSearchParams(searchParams);
    next.delete("connected");
    next.delete("error");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <div className={PAGE}>
      <Link
        to="/account#integrations"
        className={cn(
          "inline-flex items-center gap-1.5 mb-4 text-sm",
          "text-gray-500 dark:text-gray-400",
          "hover:text-gray-800 dark:hover:text-gray-200 transition-colors",
        )}
      >
        <Icon name="left" size={14} /> {tr("Аккаунт", "Account")}
      </Link>

      <PageHeader
        title={tr("Интеграции", "Integrations")}
      />

      <div className="mb-4">
        <TelegramPrompt place="integrations" closable={false} />
      </div>

      {integrations.error && (
        <div className="mb-4">
          <ErrorNote message={integrations.error} onRetry={integrations.reload} />
        </div>
      )}

      {!integrations.data ? (
        integrations.loading && <Loading />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {merged.map((item) => (
            <IntegrationCard
              key={item.slug}
              item={item}
              onEdit={() => setEditing(item)}
              onChanged={integrations.reload}
            />
          ))}
          <SamsungCard />
        </div>
      )}

      {/* Temporarily off, see the import above
      {integrations.data && (
        <div className="mt-4">
          <AiChatTransfer />
        </div>
      )}
      */}

      <Dialog
        open={editing !== null}
        title={editing ? `${editing.title}: ${tr("подключение", "connection")}` : ""}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <ConnectForm
            item={editing}
            onDone={() => {
              setEditing(null);
              integrations.reload();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

type CalendarProvider = Extract<AssistantForm, { kind: "calendar" }>["provider"];

export function CalendarConnectionForm({ provider, onPlan }: {
  provider: CalendarProvider;
  onPlan?: () => void;
}) {
  const integrations = useAsync(() => api.integrations.list(), []);
  if (integrations.error) return <ErrorNote message={integrations.error} onRetry={integrations.reload} />;
  if (!integrations.data) return <Loading />;
  // Apple Calendar displays events from the same Google account Deyla connects to.
  const slug = provider === "apple" ? "google" : provider;
  const items = mergeIntegrations(integrations.data);
  const item = items.find(entry => entry.slug === slug);
  if (!item) return null;
  const connected = item.connection?.status === "connected";
  return (
    <section className="space-y-3">
      {provider === "apple" && <div>
        <h3 className="mb-1 font-semibold">Apple Calendar</h3>
        <AppleViaGoogle />
      </div>}
      <IntegrationCard item={item} onChanged={integrations.reload} embedded />
      <p className="text-xs text-gray-600 dark:text-gray-300">
        {tr("Где найти на сайте", "Where to find it")} · <Link className="underline" to="/account#integrations">
          {tr("Профиль → Интеграции", "Account → Integrations")}
        </Link> · <Link className="underline" to="/integrations">{tr("Настроить подключения", "Manage connections")}</Link>
      </p>
      {connected && onPlan && <Button variant="primary" size="sm" onClick={onPlan}>
        {tr("Посмотреть ближайшие задачи", "Show upcoming tasks")}
      </Button>}
    </section>
  );
}

/* ─── Samsung Calendar ──────────────────────────────────── */

// Samsung Calendar has no API of its own: it shows the calendars of the phone's accounts (Google) and subscriptions.
// So Deyla reaches it through the phone's Google account; the feed link is for apps that subscribe (Outlook, Apple).
function SamsungCard() {
  const toast = useToast();
  const { pending, run } = useAction(useErrorToast());
  const [path, setPath] = useState<string | null>(null);
  const url = path ? `${window.location.origin}${path}` : null;

  return (
    <GlassCard>
      <div className="flex items-center gap-3 mb-3">
        <span
          aria-hidden="true"
          className={cn(
            "relative shrink-0 w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden",
            "bg-white/[0.04] dark:bg-white/[0.02] backdrop-blur-xl",
            "ring-1 ring-white/30 dark:ring-white/10",
          )}
        >
          <img
            src="/images/samsung-calendar.webp"
            alt=""
            className="w-6 h-6 object-contain select-none pointer-events-none"
            loading="lazy"
          />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium text-gray-900 dark:text-white truncate">Samsung Calendar</h2>
          <div className="mt-1">
            <Badge>{ tr("через Google", "via Google")}</Badge>
          </div>
        </div>
      </div>

      <p className="mb-2 text-xs text-gray-700 dark:text-gray-200 leading-relaxed">
        {tr("Через Google-аккаунт:", "Through the Google account:")}
      </p>
      <ol className="mb-3 space-y-1.5 text-xs text-gray-500 dark:text-gray-400 leading-relaxed list-decimal pl-4">
        <li>{tr("Подключите Google Calendar.", "Connect Google Calendar.")}</li>
        <li>
          {tr(
            "В Samsung Calendar: ☰ → ⚙ Настройки → Управление календарями (или «Календари») → включите календарь вашего Google-аккаунта.",
            "In Samsung Calendar: ☰ → ⚙ Settings → Manage calendars (or “Calendars”) → turn on your Google account's calendar."
          )}
        </li>
        <li>{tr("Если аккаунта нет — Настройки телефона → Учётные записи → Добавить → Google.", "No account there? Phone Settings → Accounts → Add → Google.")}</li>
      </ol>

      {url && (
        <input
          readOnly
          value={url}
          aria-label={tr("Ссылка на календарь Deyla", "Deyla calendar link")}
          onFocus={(e) => e.currentTarget.select()}
          className="mb-3 w-full rounded-lg px-2.5 py-2 text-xs bg-white/50 dark:bg-white/5 ring-1 ring-white/30 dark:ring-white/10 text-gray-900 dark:text-white"
        />
      )}

    </GlassCard>
  );
}

// Laid out like the Samsung card: Apple Calendar is reached through the Google account too
function AppleViaGoogle() {
  return (
    <>
      <p className="mb-2 text-xs text-gray-700 dark:text-gray-200 leading-relaxed">
        {tr("Через Google-аккаунт:", "Through the Google account:")}
      </p>
      <ol className="mb-3 space-y-1.5 text-xs text-gray-500 dark:text-gray-400 leading-relaxed list-decimal pl-4">
        <li>{tr("Подключите Google Calendar — задачи Deyla попадут в ваш Google-календарь.", "Connect Google Calendar — Deyla tasks will go to your Google calendar.")}</li>
        <li>
          {tr(
            "Настройки → Календарь → Учётные записи → Добавить учётную запись → Google. Войдите тем же Google-аккаунтом и включите «Календари».",
            "Settings → Calendar → Accounts → Add Account → Google. Sign in with the same Google account and turn on “Calendars”."
          )}
        </li>
        <li>
          {tr(
            "Mac: Календарь → Настройки → Учётные записи → «+» → Google.",
            "Mac: Calendar → Settings → Accounts → “+” → Google."
          )}
        </li>
        <li>
          {tr(
            "Чтобы события, созданные на iPhone, тоже попадали в Deyla: Настройки → Календарь → Календарь по умолчанию → выберите Google-календарь.",
            "So that events you create on the iPhone reach Deyla too: Settings → Calendar → Default Calendar → pick the Google calendar."
          )}
        </li>
      </ol>
    </>
  );
}

/* ─── IntegrationCard ───────────────────────────────────── */

function IntegrationCard({
  item,
  onEdit,
  onChanged,
  embedded = false,
}: {
  item: Integration;
  onEdit?: () => void;
  onChanged: () => void;
  embedded?: boolean;
}) {
  const connection = item.connection;
  const toast = useToast();
  const { pending, run } = useAction(useErrorToast());
  const [purge, setPurge] = useState(false);

  // OAuth by the page's own list (google, yandex, notion, jira); the others are connected with a form
  const oauth = isOAuth(item.slug);

  const google = useGoogleNotice();
  const connectOAuth = () =>
    run("connect", async () => {
      if (item.slug === "google" && !(await google.confirm())) return;
      const result = await api.integrations.connect(
        item.slug,
        {},
        embedded ? "/app/assistant" : window.location.pathname,
      );
      if ("authorization_url" in result) {
        window.location.assign(result.authorization_url);
        return;
      }
      onChanged();
    });

  const status = !connection && item.slug === "apple" ? (
    <Badge>{tr("через Google", "via Google")}</Badge>
  ) : !connection ? (
    <Badge>{tr("не подключено", "not connected")}</Badge>
  ) : connection.status === "connected" ? (
    <Badge tone="ok">{tr("подключено", "connected")}</Badge>
  ) : (
    <Badge tone="bad">{tr("ошибка", "error")}</Badge>
  );

  const logoSrc = isOAuth(item.slug)
    ? OAUTH_INTEGRATIONS[item.slug].src
    : OTHER_LOGOS[item.slug];
  // The page's own wording for OAuth services: the backend's mentions signing in with them, which is off
  const description = isOAuth(item.slug) ? OAUTH_INTEGRATIONS[item.slug].description : item.description;

  return (
    <GlassCard>
      {google.notice}
      <div className="flex items-center gap-3 mb-3">
        <span
          aria-hidden="true"
          className={cn(
            "relative shrink-0 w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden",
            "bg-white/[0.04] dark:bg-white/[0.02] backdrop-blur-xl",
            "ring-1 ring-white/30 dark:ring-white/10",
          )}
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt=""
              className="w-6 h-6 object-contain select-none pointer-events-none"
              loading="lazy"
            />
          ) : (
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {item.title.charAt(0)}
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium text-gray-900 dark:text-white truncate">
            {item.title}
          </h2>
          <div className="mt-1">{status}</div>
        </div>
      </div>

      {item.slug !== "apple" && (
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-3">
          {description}
        </p>
      )}

      {item.slug === "apple" && <AppleViaGoogle />}

      {connection && (
        <dl className="mb-3 space-y-1.5 text-xs">
          {connection.account_email && (
            <div className="flex gap-2 min-w-0">
              <dt className="shrink-0 text-gray-500 dark:text-gray-400">
                {tr("Аккаунт", "Account")}
              </dt>
              <dd className="truncate text-gray-900 dark:text-white">
                {connection.account_email}
              </dd>
            </div>
          )}
          <div className="flex gap-2 min-w-0">
            <dt className="shrink-0 text-gray-500 dark:text-gray-400">
              {tr("Синхронизация", "Sync")}
            </dt>
            <dd className="text-gray-900 dark:text-white">
              {connection.last_sync_at
                ? formatDateTime(connection.last_sync_at)
                : tr("ещё не было", "not yet")}
            </dd>
          </div>
        </dl>
      )}

      {connection?.last_sync_error && (
        <p className="mb-3 text-xs text-red-600 dark:text-red-400">
          {connection.last_sync_error}
        </p>
      )}

      {/* Apple Calendar is set up through Google, like Samsung: no Connect button until it is connected */}
      {(connection || item.slug !== "apple") && (
      <div className="mt-3 flex flex-wrap gap-2">
        {!connection && COMING_SOON.has(item.slug) ? (
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {tr("Скоро", "Coming soon")}
          </span>
        ) : !connection ? (
          <Button
            variant="primary"
            size="sm"
            busy={pending === "connect"}
            onClick={oauth ? connectOAuth : onEdit}
          >
            {tr("Подключить", "Connect")}
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              icon="sync"
              busy={pending === "sync"}
              onClick={() =>
                run("sync", async () => {
                  const result = await api.integrations.sync(item.slug);
                  toast(
                    tr(
                      `Получено ${result.fetched}: новых ${result.created}, обновлено ${result.updated}, удалено ${result.deleted ?? 0}`,
                      `Fetched ${result.fetched}: ${result.created} new, ${result.updated} updated, ${result.deleted ?? 0} deleted`,
                    ),
                  );
                  notifyTasksChanged();
                  onChanged();
                })
              }
            >
              {tr("Синхронизировать", "Sync")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              busy={pending === "test"}
              onClick={() =>
                run("test", async () => {
                  const result = await api.integrations.test(item.slug);
                  toast(`${tr("Работает", "Working")}: ${result.account}`);
                  onChanged();
                })
              }
            >
              {tr("Проверить", "Test")}
            </Button>
            {oauth ? (
              <Button
                size="sm"
                variant="ghost"
                busy={pending === "connect"}
                onClick={connectOAuth}
              >
                {tr("Переподключить", "Reconnect")}
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={onEdit}>
                {tr("Настройки", "Settings")}
              </Button>
            )}
          </>
        )}
      </div>
      )}

      {connection && !embedded && (
        <div className="mt-4 pt-3 border-t border-white/20 dark:border-white/10 flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={purge}
              onChange={(e) => setPurge(e.target.checked)}
              className="w-3.5 h-3.5 rounded accent-sky-500"
            />
            {tr("удалить импортированные", "delete imported")}
          </label>
          <ConfirmButton
            size="sm"
            confirmLabel={tr("Отключить?", "Disconnect?")}
            busy={pending === "disconnect"}
            onConfirm={() =>
              run("disconnect", async () => {
                await api.integrations.disconnect(item.slug, purge);
                toast(`${item.title} ${tr("отключён", "disconnected")}`);
                onChanged();
              })
            }
          >
            {tr("Отключить", "Disconnect")}
          </ConfirmButton>
        </div>
      )}
    </GlassCard>
  );
}

/* ─── ConnectForm (только для manual-провайдеров) ─────── */

function ConnectForm({
  item,
  onDone,
}: {
  item: Integration;
  onDone: () => void;
}) {
  const config = item.connection?.config ?? {};
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(
      item.fields.map((field) => [
        field.name,
        field.secret
          ? ""
          : config[field.name] ??
            field.default ??
            (field.type === "checkbox" ? false : ""),
      ]),
    ),
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  
  // Состояния для списка календарей
  const [calendars, setCalendars] = useState<{ id: string; name: string }[]>([]);
  const [loadingCalendars, setLoadingCalendars] = useState(false);
  
  const toast = useToast();

  // Функция загрузки календарей
  const fetchCalendars = async () => {
    setLoadingCalendars(true);
    setError("");
    try {
      const result = await api.integrations.getCalendars(item.slug, values);
      setCalendars(result.calendars);
      toast(tr("Список календарей загружен", "Calendar list loaded"));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoadingCalendars(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.integrations.connect(item.slug, values);
      toast(`${item.title} ${tr("подключён", "connected")}`);
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-3" onSubmit={submit}>
      <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
        {item.description}
      </p>

      {item.fields.map((field) => {
        // Если это поле для календаря (или если бэкенд прислал type="select")
        if (field.name === "calendar_name" || field.type === "select") {
          return (
            <Field key={field.name} label={field.label}>
              <div className="flex gap-2 items-center">
                <select
                  value={String(values[field.name] ?? "")}
                  onChange={(e) =>
                    setValues((current) => ({
                      ...current,
                      [field.name]: e.target.value,
                    }))
                  }
                  className={cn(
                    "w-full h-9 px-3 text-sm rounded-lg",
                    "bg-white/[0.05] dark:bg-white/[0.02]",
                    "ring-1 ring-white/20 dark:ring-white/10",
                    "outline-none focus:ring-sky-400/50",
                    "text-gray-900 dark:text-white",
                  )}
                >
                  <option value="">{tr("По умолчанию (первый доступный)", "Default (first available)")}</option>
                  {calendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  busy={loadingCalendars}
                  onClick={fetchCalendars}
                >
                  {tr("Загрузить", "Load")}
                </Button>
              </div>
            </Field>
          );
        }

        // Стандартный рендер чекбокса
        if (field.type === "checkbox") {
          return (
            <Switch
              key={field.name}
              label={field.label}
              hint={field.help}
              checked={Boolean(values[field.name])}
              onChange={(checked) =>
                setValues((current) => ({ ...current, [field.name]: checked }))
              }
            />
          );
        }

        // Стандартный рендер текстовых полей
        return (
          <Field
            key={field.name}
            label={field.label + (field.required ? "" : tr(" (необязательно)", " (optional)"))}
            hint={field.help || undefined}
          >
            <input
              type={
                field.type === "password"
                  ? "password"
                  : field.type === "url"
                    ? "url"
                    : "text"
              }
              value={String(values[field.name] ?? "")}
              placeholder={
                field.secret && item.connection
                  ? tr("Сохранено — оставьте пустым, чтобы не менять", "Saved — leave empty to keep it")
                  : field.placeholder
              }
              required={field.required && !(field.secret && item.connection)}
              autoComplete={field.secret ? "new-password" : "off"}
              onChange={(e) =>
                setValues((current) => ({
                  ...current,
                  [field.name]: e.target.value,
                }))
              }
              className={cn(
                "w-full h-9 px-3 text-sm rounded-lg",
                "bg-white/[0.05] dark:bg-white/[0.02]",
                "ring-1 ring-white/20 dark:ring-white/10",
                "outline-none focus:ring-sky-400/50",
                "text-gray-900 dark:text-white",
                "placeholder:text-gray-400 dark:placeholder:text-gray-500",
              )}
            />
          </Field>
        );
      })}

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <div className="flex justify-end pt-2">
        <Button
          type="submit"
          variant="primary"
          size="sm"
          busy={busy}
          icon="check"
        >
          {item.connection ? tr("Сохранить", "Save") : tr("Подключить", "Connect")}
        </Button>
      </div>
    </form>
  );
}
