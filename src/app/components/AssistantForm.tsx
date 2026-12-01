import { useState } from "react";
import { tr } from "@/i18n";
import type { AssistantForm as Form } from "../api/types";
import { CalendarConnectionForm } from "../pages/Integrations";
import { NewTaskForm } from "../pages/EventPage";
import { Link } from "../router";
import { Button } from "./ui";

type Deadline = Extract<Form, { kind: "deadline" }>;

function readSavedTask(key: string | null) {
  if (!key) return null;
  try {
    const id = Number(sessionStorage.getItem(key));
    if (Number.isSafeInteger(id) && id > 0) return id;
  } catch { /* The form also works without storage. */ }
  return null;
}

function DeadlineForm({ form, messageId, send, close }: {
  form: Deadline;
  messageId?: number;
  send?: (input: string) => void;
  close: () => void;
}) {
  const key = messageId ? `deyla-assistant-task-${messageId}` : null;
  const [saved, setSaved] = useState(() => readSavedTask(key));
  if (saved) return (
    <div className="space-y-2" role="status">
      <p className="font-medium">{tr("Дедлайн сохранён", "Deadline saved")}</p>
      <p>{tr("После входа в Deyla нажми «Новая задача» в боковом меню или «Задача» вверху на телефоне. В форме открой «Дедлайн и детали».", "After signing in to Deyla, select “New task” in the sidebar or “Task” at the top on mobile. Open “Deadline and details” in the form.")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Link className="text-sky-700 underline dark:text-sky-300" to={`/events/${saved}`}>{tr("Открыть задачу", "Open task")}</Link>
        <Link className="text-sky-700 underline dark:text-sky-300" to="/events/new">{tr("Новая задача", "New task")}</Link>
        <Button size="sm" onClick={() => send?.(`/step ${saved}`)} disabled={!send}>
          {tr("Разобрать, как успеть к дедлайну", "Plan how to meet the deadline")}
        </Button>
      </div>
    </div>
  );
  return (
    <NewTaskForm
      day={form.date}
      prefill={{ title: form.title, deadlineDate: form.date, deadlineTime: form.time, description: form.description }}
      onSaved={event => {
        if (key) {
          try { sessionStorage.setItem(key, String(event.id)); } catch { /* Keep the completion in the current card. */ }
        }
        setSaved(event.id);
      }}
      onCancel={close}
    />
  );
}

export function AssistantForm({ form, messageId, active, send }: {
  form: Form;
  messageId?: number;
  active: boolean;
  send?: (input: string) => void;
}) {
  const [opened, setOpened] = useState<boolean | null>(null);
  const expanded = opened ?? active;
  if (!expanded) return <Button size="sm" onClick={() => setOpened(true)}>
    {form.kind === "calendar" ? tr("Открыть подключение", "Open calendar connection") : tr("Открыть форму дедлайна", "Open deadline form")}
  </Button>;
  return (
    <div className="rounded-xl border border-sky-500/25 p-3">
      {form.kind === "calendar"
        ? <CalendarConnectionForm provider={form.provider} onPlan={send ? () => send("/week") : undefined} />
        : <DeadlineForm form={form} messageId={messageId} send={send} close={() => setOpened(false)} />}
    </div>
  );
}
