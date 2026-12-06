import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "@/app/api/client";
import { errorText } from "@/app/lib/format";
import { tr } from "@/i18n";
import type { EmailAudience, EmailCampaignHistory, EmailPreview } from "./emailCampaignTypes";

const field = "w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-gray-900";
const button = "rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/10";
const primary = "rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50";

export function EmailCampaigns({ timezone }: { timezone: string }) {
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [email, setEmail] = useState("");
  const testAddress = useRef<HTMLInputElement>(null);
  const [idFrom, setIdFrom] = useState("");
  const [idTo, setIdTo] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [days, setDays] = useState("");
  const [zone, setZone] = useState(timezone);
  const [history, setHistory] = useState<EmailCampaignHistory | null>(null);
  const [preview, setPreview] = useState<EmailPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try { setHistory(await api.admin.emailCampaigns()); setHistoryError(""); }
    catch (err) { setHistoryError(errorText(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const pending = history?.campaigns.some(c => (c.counts.pending || 0) + (c.counts.sending || 0) > 0);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => { void load(); }, 5000);
    return () => window.clearInterval(timer);
  }, [pending, load]);

  function edit(update: () => void) { update(); setPreview(null); setNotice(""); setError(""); }
  const audience: EmailAudience = {
    timezone: zone,
    ...(idFrom ? { id_from: Number(idFrom) } : {}),
    ...(idTo ? { id_to: Number(idTo) } : {}),
    ...(dateFrom ? { registered_from: dateFrom } : {}),
    ...(dateTo ? { registered_to: dateTo } : {}),
    ...(days ? { inactive_days: Number(days) } : {}),
  };
  const invalidRange = !!(idFrom && idTo && Number(idFrom) > Number(idTo) || dateFrom && dateTo && dateFrom > dateTo);
  const ready = !!subject.trim() && !!html.trim() && history?.configured === true;
  async function perform(action: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); } catch (err) {
      setError(err instanceof ApiError && err.status === 502
        ? tr("Доставка теста не подтверждена. Проверьте почту перед повторной отправкой.", "Test delivery could not be confirmed. Check the mailbox before retrying.")
        : errorText(err));
    }
    finally { setBusy(false); }
  }
  async function send() {
    if (!preview || !window.confirm(tr(
      `Отправить «${subject}» выбранным пользователям (${preview.recipients})? Письма начнут отправляться сразу.`,
      `Send “${subject}” to ${preview.recipients} selected users? Delivery will start immediately.`,
    ))) return;
    await perform(async () => {
      const result = await api.admin.sendEmailCampaign(preview.id);
      setNotice(tr(`Писем в очереди: ${result.recipients}.`, `Emails queued: ${result.recipients}.`));
      setPreview(null);
      await load();
    });
  }

  return <section className="space-y-5" aria-label={tr("Рассылка email", "Email distribution")}>
    <div><h2 className="text-xl font-semibold">{tr("Рассылка email", "Email distribution")}</h2>
      <p className="mt-2 text-sm leading-6 text-gray-500">{tr(
        "HTML-письма пользователям Deyla. Сначала отправьте тест, затем проверьте список получателей и подтвердите рассылку. Каждый адресат получает отдельное письмо.",
        "HTML emails to Deyla users. Send a test, review the recipients, then confirm the campaign. Each recipient gets an individual email.",
      )}</p></div>
    {historyError && <p role="alert" className="text-sm text-red-600">{historyError}</p>}
    {history && !history.configured && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">{tr("Отправка недоступна: настройте SMTP на сервере.", "Sending is unavailable: configure SMTP on the server.")}</p>}
    <form onSubmit={e => { e.preventDefault(); if (!invalidRange) void perform(async () => { setPreview(await api.admin.previewEmailCampaign({ subject, html, audience })); }); }}>
      <fieldset disabled={busy} className="space-y-5 disabled:opacity-70">
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-gray-900">
          <label className="grid gap-2 text-sm">{tr("Тема письма", "Subject")}<input className={field} value={subject} maxLength={200} required onChange={e => edit(() => setSubject(e.target.value))} /></label>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <label className="grid min-w-0 gap-2 text-sm">{tr("Сообщение (HTML)", "Message (HTML)")}<textarea aria-label={tr("Сообщение (HTML)", "Message (HTML)")} className={field + " font-mono"} rows={12} value={html} maxLength={100000} required spellCheck={false} placeholder="<h1>Hello!</h1><p>Your message…</p>" onChange={e => edit(() => setHtml(e.target.value))} /></label>
            <div className="min-w-0 space-y-2"><p className="text-sm">{tr("Предпросмотр HTML", "HTML preview")}</p><iframe title={tr("Предпросмотр письма", "Email preview")} sandbox="" referrerPolicy="no-referrer" className="h-72 w-full rounded-lg border border-gray-200 bg-white" srcDoc={'<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'"></head><body>' + html + '</body></html>'} /><p className="text-xs text-gray-500">{tr("Скрипты и внешние ресурсы в предпросмотре отключены. Почтовые клиенты могут отображать HTML иначе.", "Scripts and external resources are disabled in this preview. Email clients may render HTML differently.")}</p></div>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid min-w-0 flex-1 gap-2 text-sm">{tr("Email для теста", "Test email address")}<input ref={testAddress} type="email" className={field} value={email} onChange={e => setEmail(e.target.value)} maxLength={320} /></label>
            <button type="button" className={button} disabled={!ready || !email.trim()} onClick={() => {
              if (!testAddress.current?.reportValidity()) return;
              void perform(async () => { await api.admin.testEmailCampaign({ subject, html, email }); setNotice(tr("Тестовое письмо отправлено. Проверьте почту и папку «Спам».", "Test email sent. Check the inbox and spam folder.")); });
            }}>{tr("Отправить один тест", "Send one test email")}</button>
          </div>
        </div>
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-gray-900">
          <h3 className="font-medium">{tr("Получатели", "Recipients")}</h3>
          <p className="text-sm leading-6 text-gray-500">{tr("Пустые поля — без ограничения. Все заданные фильтры применяются одновременно. Учитываются только включённые аккаунты с почтовым адресом; служебные адреса Telegram исключены.", "Empty fields impose no restriction. All supplied filters apply together. Only enabled accounts with deliverable email addresses are included; synthetic Telegram addresses are excluded.")}</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <label className="grid gap-2 text-sm">{tr("ID от (включительно)", "User ID from (inclusive)")}<input className={field} type="number" min={1} step={1} value={idFrom} onChange={e => edit(() => setIdFrom(e.target.value))} /></label>
            <label className="grid gap-2 text-sm">{tr("ID до (включительно)", "User ID through (inclusive)")}<input className={field} type="number" min={1} step={1} value={idTo} onChange={e => edit(() => setIdTo(e.target.value))} /></label>
            <label className="grid gap-2 text-sm">{tr("Без активности не менее дней", "Inactive for at least (days)")}<input className={field} type="number" min={1} max={36500} step={1} value={days} onChange={e => edit(() => setDays(e.target.value))} /></label>
            <label className="grid gap-2 text-sm">{tr("Регистрация с даты", "Registered from")}<input className={field} type="date" value={dateFrom} onChange={e => edit(() => setDateFrom(e.target.value))} /></label>
            <label className="grid gap-2 text-sm">{tr("Регистрация по дату включительно", "Registered through (inclusive)")}<input className={field} type="date" value={dateTo} onChange={e => edit(() => setDateTo(e.target.value))} /></label>
            <label className="grid gap-2 text-sm">{tr("Часовой пояс дат регистрации", "Registration date timezone")}<input className={field} value={zone} required onChange={e => edit(() => setZone(e.target.value))} /></label>
          </div>
          <p className="text-xs leading-5 text-gray-500">{tr("Активность: записанные действия, сообщения пользователя и входы/обновления сессии. Если их нет, отсчёт идёт от регистрации. Фоновые уведомления и ответы ассистента не учитываются.", "Activity includes recorded actions, user messages, and sign-ins/session refreshes. Registration is used when there is no activity. Background notifications and assistant replies do not count.")}</p>
          {invalidRange && <p role="alert" className="text-sm text-red-600">{tr("Начало диапазона должно быть не больше конца.", "The start of a range must not exceed its end.")}</p>}
          <button type="submit" className={button} disabled={!ready || invalidRange}>{tr("Проверить получателей", "Review recipients")}</button>
        </div>
      </fieldset>
    </form>
    {busy && <p role="status" className="text-sm text-gray-500">{tr("Обработка…", "Working…")}</p>}
    {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">{notice}</p>}
    {preview && <section className="space-y-4 rounded-xl border border-emerald-300 bg-white p-4 sm:p-6 dark:border-emerald-600 dark:bg-gray-900">
      <h3 className="font-medium">{tr("Получателей", "Recipients")}: {preview.recipients}</h3>
      <p className="text-sm text-gray-500">{tr("Список и сообщение сохранены на один час. Любое изменение требует новой проверки.", "This audience and message are saved for one hour. Any edit requires another review.")}</p>
      {preview.recipients === 0 ? <p>{tr("По этим условиям получателей нет.", "No recipients match these filters.")}</p> : <>
        <p className="text-xs text-gray-500">{tr(`Первые ${preview.sample.length} получателей из ${preview.recipients}`, `First ${preview.sample.length} of ${preview.recipients} recipients`)}</p>
        <div className="max-h-64 overflow-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">ID</th><th className="p-2">Email</th><th className="p-2">{tr("Регистрация", "Registered")}</th></tr></thead><tbody>{preview.sample.map(person => <tr key={person.id}><td className="p-2">{person.id}</td><td className="break-all p-2">{person.email}</td><td className="whitespace-nowrap p-2">{new Date(person.registered_at).toLocaleString()}</td></tr>)}</tbody></table></div>
        <button type="button" disabled={busy} className={primary} onClick={() => { void send(); }}>{tr(`Отправить письма: ${preview.recipients}`, `Send emails: ${preview.recipients}`)}</button>
      </>}
    </section>}
    <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-white/10 dark:bg-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-medium">{tr("Последние рассылки", "Recent campaigns")}</h3><button type="button" className={button} disabled={busy} onClick={() => { void load(); }}>{tr("Обновить статус", "Refresh status")}</button></div>
      <p className="text-xs leading-5 text-gray-500">{tr("«Отправлено» означает, что SMTP принял письмо. При неизвестном результате повторов нет — проверьте доставку перед новой рассылкой. Отключённые аккаунты и изменённые адреса пропускаются.", "Sent means SMTP accepted the message. Uncertain deliveries are not retried; verify delivery before starting another campaign. Disabled accounts and changed addresses are skipped.")}</p>
      {history && history.campaigns.length === 0 && <p className="text-sm text-gray-500">{tr("Рассылок пока нет.", "No campaigns yet.")}</p>}
      <div className="overflow-auto"><table className="w-full text-left text-sm"><thead><tr>{[tr("Тема", "Subject"), tr("Время", "Time"), tr("Всего", "Total"), tr("В очереди", "Queued"), tr("Отправлено", "Sent"), tr("Ошибка", "Failed"), tr("Неизвестно", "Uncertain"), tr("Пропущено", "Skipped")].map(label => <th key={label} className="whitespace-nowrap p-2">{label}</th>)}</tr></thead><tbody>{history?.campaigns.map(c => <tr key={c.id} className="border-t border-gray-100 dark:border-white/10"><td className="min-w-40 break-words p-2">{c.subject}</td><td className="whitespace-nowrap p-2">{new Date(c.queued_at).toLocaleString()}</td>{[c.recipients, (c.counts.pending || 0) + (c.counts.sending || 0), c.counts.sent || 0, c.counts.failed || 0, c.counts.unknown || 0, c.counts.skipped || 0].map((n, i) => <td key={i} className="p-2">{n}</td>)}</tr>)}</tbody></table></div>
    </section>
  </section>;
}
