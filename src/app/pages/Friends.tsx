// src/app/pages/Friends.tsx
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { Friend } from "../api/types";
import { Icon } from "../components/icons";
import { Badge, Button, ConfirmButton, Dialog, ErrorNote, Field, Loading, PageHeader, Switch, useErrorToast, useToast } from "../components/ui";
import { useAction, useAsync } from "../lib/hooks";
import { Link, navigate, useLocation, useTitle } from "../router";
import { GlassCard } from "@/components/dashboard/glass";
import { tr } from "@/i18n";
import { FriendSchedule } from "../components/FriendCalendar";
import { SharedStorage } from "../components/SharedStorage";
import { useUser } from "../auth";

/**
 * Tasks, reminders and explicitly shared plans in the friends calendar.
 * Invitations and assignments also come to the shared website/Telegram assistant.
 */

const AVATAR = "grid size-16 place-items-center rounded-[1.35rem] text-xl font-semibold sm:size-20";
const LINKS = [
  { tab: "", label: () => tr("Совместный календарь и задачи", "Shared calendar and tasks") },
  { tab: "files", label: () => tr("Совместное хранилище файлов", "Shared file storage") },
  { tab: "settings", label: () => tr("Настройки", "Settings") },
];

function friendPath(id: number, tab: string) {
  return `/friends/${id}${tab ? `?tab=${tab}` : ""}`;
}

const PAGE = "relative max-w-3xl mx-auto pt-[1.5vh]";
const INPUT =
  "w-full rounded-lg border border-gray-300 bg-white/70 px-3 py-2 text-sm text-gray-900 dark:border-white/15 dark:bg-white/5 dark:text-white";

export function FriendsPage() {
  useTitle(tr("Друзья", "Friends"));
  const data = useAsync(() => api.friends.list(), []);
  const reportError = useErrorToast();
  const toast = useToast();
  const { pending, run } = useAction(reportError);
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<number>();
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");

  const friends = data.data?.friends ?? [];
  const incoming = friends.filter((item) => item.status === "incoming");
  const accepted = friends.filter((item) => item.status === "accepted");
  const outgoing = friends.filter((item) => item.status === "requested");
  const selected = accepted.find(friend => friend.id === selectedId);

  const invite = async (event: FormEvent) => {
    event.preventDefault();
    const added = await run("invite", () => api.friends.invite(email.trim(), nickname.trim()));
    if (!added) return;
    setEmail("");
    setNickname("");
    setAdding(false);
    toast(
      added.status === "accepted"
        ? tr(`${added.name} теперь в друзьях`, `${added.name} is your friend now`)
        : tr("Приглашение отправлено — друг ответит в чате Deyla или в Telegram", "Invitation sent — your friend answers in the Deyla chat or in Telegram")
    );
    data.reload();
  };

  return (
    <div className={PAGE}>
      <Link
        to="/account#friends"
        className="inline-flex items-center gap-1.5 mb-4 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
      >
        <Icon name="left" size={14} /> {tr("Аккаунт", "Account")}
      </Link>
      <PageHeader
        title={tr("Друзья", "Friends")}
        subtitle={tr(
          "Планируйте вместе: давайте друзьям задачи через ассистента, а они — вам.",
          "Plan together: give friends tasks through the assistant, and they give you theirs."
        )}
      />

      <div className="space-y-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-5">
          {accepted.map(friend => <li key={friend.id} className="w-16 sm:w-20">
            <button type="button" className="group flex w-full flex-col items-center gap-2 rounded-xl text-sm" aria-haspopup="dialog"
              onClick={() => setSelectedId(friend.id)}>
              <span aria-hidden className={`${AVATAR} bg-gradient-to-br from-sky-100 to-indigo-100 text-indigo-800 ring-1 ring-sky-200 group-hover:ring-sky-500 dark:from-sky-900 dark:to-indigo-950 dark:text-sky-100 dark:ring-sky-800`}>
                {Array.from(friend.name.trim())[0]?.toLocaleUpperCase() ?? "?"}
              </span>
              <span className="w-full break-words leading-tight">{friend.name}</span>
            </button>
          </li>)}
          <li className="w-16 sm:w-20">
            <button type="button" aria-haspopup="dialog" className="group flex w-full flex-col items-center gap-2 rounded-xl text-sm" onClick={() => setAdding(true)}>
              <span className={`${AVATAR} border border-dashed border-sky-400 text-sky-700 group-hover:bg-sky-50 dark:text-sky-300 dark:group-hover:bg-sky-900/30`}>
                <Icon name="plus" size={24} />
              </span>
              {tr("Добавить", "Add")}
            </button>
          </li>
        </ul>
        <Dialog open={selected !== undefined} title={selected?.name ?? tr("Друг", "Friend")} onClose={() => setSelectedId(undefined)}>
          {selected && <div className="grid gap-2">
            {LINKS.map(({ tab, label }) => <Link key={tab} to={friendPath(selected.id, tab)}
              className="rounded-xl border border-gray-200 px-4 py-3 text-sm hover:bg-sky-50 dark:border-white/15 dark:hover:bg-sky-900/30">
              {label()}
            </Link>)}
          </div>}
        </Dialog>
        <Dialog open={adding} title={tr("Добавить друга", "Add a friend")} onClose={() => setAdding(false)}>
          <form onSubmit={invite} className="grid gap-3">
            <Field label={tr("Email в Deyla", "Email in Deyla")}>
              <input className={INPUT} type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="friend@example.com" />
            </Field>
            <Field label={tr("Как вы его зовёте (необязательно)", "What you call them (optional)")} hint={tr("Друг должен быть зарегистрирован в Deyla. По имени, которое вы укажете, ассистент поймёт, кому задача.", "Your friend needs a Deyla account. The assistant knows whom a task is for by the name you give.")}>
              <input className={INPUT} value={nickname} maxLength={100} onChange={(event) => setNickname(event.target.value)} placeholder={tr("Маша", "Masha")} />
            </Field>
            <Button type="submit" variant="primary" icon="plus" busy={pending === "invite"} disabled={!email.trim()}>
              {tr("Пригласить", "Invite")}
            </Button>
          </form>
        </Dialog>

        {data.error && <ErrorNote message={data.error} onRetry={data.reload} />}
        {!data.data && data.loading && <Loading />}

        {incoming.length > 0 && (
          <GlassCard title={tr("Хотят добавить вас", "Want to add you")}>
            <ul className="space-y-2">
              {incoming.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{item.name}</span> <span className="text-xs text-gray-500">{item.email}</span>
                  </span>
                  <Button size="sm" variant="primary" icon="check" busy={pending === `accept-${item.id}`} onClick={async () => (await run(`accept-${item.id}`, () => api.friends.answer(item.id, "accept"))) && data.reload()}>
                    {tr("Принять", "Accept")}
                  </Button>
                  <Button size="sm" variant="ghost" busy={pending === `decline-${item.id}`} onClick={async () => (await run(`decline-${item.id}`, () => api.friends.answer(item.id, "decline"))) && data.reload()}>
                    {tr("Отклонить", "Decline")}
                  </Button>
                </li>
              ))}
            </ul>
          </GlassCard>
        )}

        {outgoing.length > 0 && <GlassCard title={tr("Отправленные приглашения", "Sent invitations")}>
          <ul className="space-y-2">
            {outgoing.map(friend => <li key={friend.id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 flex-1 break-words">{friend.name}</span>
              <Badge>{tr("Ждём ответа", "Awaiting reply")}</Badge>
              <ConfirmButton size="sm" label={tr("Отозвать", "Withdraw")} busy={pending === `remove-${friend.id}`}
                onConfirm={async () => {
                  if (await run(`remove-${friend.id}`, async () => (await api.friends.remove(friend.id), true))) data.reload();
                }}>{tr("Отозвать", "Withdraw")}</ConfirmButton>
            </li>)}
          </ul>
        </GlassCard>}
      </div>
    </div>
  );
}

function FriendSettings({ friend, accountCheck, onChanged }: { friend: Friend; accountCheck: boolean; onChanged: () => Promise<void> }) {
  const { pending, run } = useAction(useErrorToast());
  const [nickname, setNickname] = useState(friend.nickname ?? "");
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const save = async (body: Parameters<typeof api.friends.update>[1], key: string) => {
    if (await run(key, () => api.friends.update(friend.id, body))) await onChanged();
  };

  return <GlassCard title={tr("Настройки друга", "Friend settings")}>
    <div className="space-y-4">
      <Switch checked={friend.auto_accept} onChange={value => save({ auto_accept: value }, "auto")}
        label={tr("Принимать задачи без подтверждения", "Accept tasks without confirmation")}
        hint={tr("Задачи от этого друга сразу появятся в вашем календаре.", "Tasks from this friend go straight to your calendar.")} />
      <Switch checked={friend.check_default ?? accountCheck} onChange={value => save({ check_default: value }, "check")}
        label={tr("Контроль выполнения для этого друга", "Execution check for this friend")}
        hint={tr("Дейла спросит друга, начал ли он назначенную вами задачу со временем.", "Deyla asks whether your friend started a timed task you assigned.")} />
      <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
        event.preventDefault();
        void save({ nickname: nickname.trim() || null }, "name");
      }}>
        <Field label={tr("Как вы его зовёте", "What you call them")}>
          <input className={INPUT} value={nickname} maxLength={100} placeholder={friend.own_name ?? ""}
            onChange={event => setNickname(event.target.value)} />
        </Field>
        <Button type="submit" size="sm" busy={pending === "name"}>{tr("Сохранить имя", "Save name")}</Button>
      </form>
      {friend.blocked_until && new Date(friend.blocked_until) > new Date() &&
        <Button type="button" size="sm" busy={pending === "unblock"} onClick={() => save({ unblock: true }, "unblock")}>
          {tr("Снять паузу с задач от друга", "Unpause tasks from this friend")}
        </Button>}
      <Button type="button" variant="danger" icon="trash" onClick={() => setConfirmRemoval(true)}>
        {tr("Удалить друга", "Remove friend")}
      </Button>
      <Dialog open={confirmRemoval} title={tr("Удалить друга?", "Remove this friend?")} onClose={() => setConfirmRemoval(false)}>
        <p className="mb-4 text-sm">
          {tr("Общие файлы и папки будут удалены у вас обоих. Сохраните нужные файлы перед удалением друга.",
            "Shared files and folders will be deleted for both of you. Save any files you need before removing this friend.")}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" disabled={pending === "remove"} onClick={() => setConfirmRemoval(false)}>
            {tr("Отмена", "Cancel")}
          </Button>
          <Button type="button" variant="danger" busy={pending === "remove"} data-journey-action="friend.remove" data-journey-target="/app/friends" onClick={async () => {
            if (await run("remove", async () => (await api.friends.remove(friend.id), true))) navigate("/friends");
          }}>{tr("Удалить друга и общие файлы", "Remove friend and shared files")}</Button>
        </div>
      </Dialog>
    </div>
  </GlassCard>;
}

export function FriendPage({ id }: { id: number }) {
  const friends = useAsync(() => api.friends.list(), [id]);
  const account = friends.data;
  const friend = account?.friends.find(item => item.id === id && item.status === "accepted");
  const tab = useLocation().query.get("tab") ?? "";
  const user = useUser();
  useTitle(friend?.name ?? tr("Друг", "Friend"));
  return <div className="mx-auto max-w-6xl">
    <Link to="/friends" className="mb-4 inline-block text-sm underline">{tr("Друзья", "Friends")}</Link>
    {friends.loading && <Loading />}
    {friends.error && <ErrorNote message={friends.error} onRetry={friends.reload} />}
    {!friends.loading && friends.data && !friend && <p>{tr("Друг не найден", "Friend not found")}</p>}
    {account && friend && !friends.error && <>
      <PageHeader title={friend.name} actions={<nav className="flex flex-wrap gap-3 text-sm">
        {LINKS.map(item => <Link key={item.tab} to={friendPath(id, item.tab)} aria-current={tab === item.tab ? "page" : undefined}
          className="underline">{item.label()}</Link>)}
      </nav>} />
      {tab === "files" ? <GlassCard><SharedStorage key={id} scope="friends" ownerId={id} /></GlassCard> :
        tab === "settings" ? <FriendSettings key={id} friend={friend} accountCheck={account.check_default} onChanged={friends.reload} /> :
          <FriendInteraction key={`${user.id}:${id}`} friend={friend} preference={`deyla:friend-photo:${user.id}:${id}`} />}
    </>}
  </div>;
}

function FriendInteraction({ friend, preference }: { friend: Friend; preference: string }) {
  const layout = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(false);
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(preference) === "1"; }
    catch { return false; }
  });
  useEffect(() => {
    const node = layout.current;
    if (!node) return;
    const update = () => setRoom(node.clientWidth >= 1000);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div ref={layout} className="flex items-start gap-6">
    <div className="w-full min-w-0 max-w-3xl">
      <GlassCard title={tr("Общие планы", "Shared plans")}>
        <Switch checked={enabled} onChange={value => {
          setEnabled(value);
          try { localStorage.setItem(preference, value ? "1" : "0"); } catch { /* Storage is optional. */ }
        }} label={tr("Показывать случайное фото, если есть место", "Show a random photo when there is room")} />
        <div className="mt-4"><FriendSchedule friend={friend} /></div>
      </GlassCard>
    </div>
    {enabled && room && <RandomFriendPhoto id={friend.id} />}
  </div>;
}

function RandomFriendPhoto({ id }: { id: number }) {
  const base = `/api/shared-storage/friends/${id}`;
  const photo = useAsync(() => api.sharedStorage.randomPhoto(base), [id]);
  if (!photo.data) return null;
  return <aside className="hidden w-48 shrink-0 min-[1000px]:block">
    <img src={`${base}/files/${photo.data.id}?preview=true`} alt={photo.data.name} className="max-h-64 w-full rounded-xl object-contain" />
  </aside>;
}
