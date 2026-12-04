import type { ReactNode } from "react";
import { File } from "lucide-react";
import { tr } from "@/i18n";
import { cn } from "@/utils/cn";
import { dayKey, formatSize } from "../lib/format";
import { Badge } from "./ui";

export function FriendAvatar({ name }: { name: string }) {
  return <span aria-hidden className="grid size-16 place-items-center rounded-[1.35rem] bg-gradient-to-br from-sky-100 to-indigo-100 text-xl font-semibold text-indigo-800 ring-1 ring-sky-200 group-hover:ring-sky-500 dark:from-sky-900 dark:to-indigo-950 dark:text-sky-100 dark:ring-sky-800 sm:size-20">
    {Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "?"}
  </span>;
}

export function FriendCalendarDays({ days, month, selected, today, countFor, onSelect }: {
  days: Date[]; month: Date; selected: string | null; today?: string;
  countFor: (key: string) => number; onSelect?: (key: string) => void;
}) {
  return <div className="grid grid-cols-7 gap-1">
    {tr("Пн Вт Ср Чт Пт Сб Вс", "Mon Tue Wed Thu Fri Sat Sun").split(" ").map(label => <span key={label} className="text-center text-xs text-gray-500">{label}</span>)}
    {days.map(date => {
      const key = dayKey(date);
      const count = countFor(key);
      const label = date.toLocaleDateString(tr("ru-RU", "en-US"), { day: "numeric", month: "long", year: "numeric" });
      const style = cn("min-h-12 rounded-lg border text-center text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500", selected === key ? "border-sky-500 bg-sky-500/15" : "border-gray-200 dark:border-white/10", date.getMonth() !== month.getMonth() && "opacity-40", key === today && "font-bold text-sky-600 dark:text-sky-300");
      const content = <>{date.getDate()}<span className="block h-4 text-[10px] text-sky-600 dark:text-sky-300">{count || ""}</span></>;
      return onSelect ? <button key={key} type="button" className={style} aria-pressed={selected === key} aria-label={`${label}: ${count} ${tr("задач", "tasks")}`} onClick={() => onSelect(key)}>{content}</button>
        : <span key={key} className={cn(style, "flex flex-col justify-center")}>{content}</span>;
    })}
  </div>;
}

export function SharedEventRow({ title, completed, when, children }: { title: ReactNode; completed?: boolean; when: string; children?: ReactNode }) {
  return <li className="space-y-2 rounded-lg border border-sky-300/40 bg-sky-500/5 p-3">
    <div className="flex flex-wrap items-center gap-2"><span className="min-w-0 flex-1 break-words font-medium">{title}</span><Badge>{completed ? tr("Выполнено", "Completed") : tr("Общий доступ", "Shared")}</Badge></div>
    <p className="text-xs text-gray-500 dark:text-gray-400">{when}</p>
    {children}
  </li>;
}

export function SharedFileInfo({ image, size, children }: { image?: boolean; size: number | null; children: ReactNode }) {
  return <div className="flex items-center gap-2">
    {!image && <File size={16} aria-hidden />}
    {children}
    {size !== null && <span className="shrink-0 text-xs text-gray-500">{formatSize(size)}</span>}
  </div>;
}
