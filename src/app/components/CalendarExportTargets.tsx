import { tr } from "@/i18n";
import { cn } from "@/utils/cn";
import type { CalendarTarget } from "../api/types";
import { Icon } from "./icons";

export function CalendarExportTargets({ targets, calendars, onToggle, compact = false }: {
  targets: CalendarTarget[];
  calendars: string[];
  onToggle?: (slug: string) => void;
  compact?: boolean;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1.5">
        <Icon name="calendar" size={13} />
        {tr("Добавить также в", "Also add to")}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {targets.map(({ slug, title }) => {
          const checked = calendars.includes(slug);
          return (
            <label key={slug} className={cn(
              "inline-flex items-center gap-1.5 h-8 rounded-lg select-none ring-1 transition-colors",
              compact ? "px-2 text-xs" : "px-3 text-sm",
              onToggle && "cursor-pointer",
              checked
                ? "bg-sky-500/15 ring-sky-400/50 text-gray-900 dark:text-white"
                : "bg-white/[0.05] dark:bg-white/[0.02] ring-white/20 dark:ring-white/10 text-gray-600 dark:text-gray-300",
            )}>
              <input type="checkbox" checked={checked} disabled={!onToggle} onChange={() => onToggle?.(slug)} />
              {title}
            </label>
          );
        })}
      </div>
      {!compact && <p className="text-[11px] text-gray-500 dark:text-gray-400">
        {calendars.length ? tr("И, как всегда, в Deyla.", "And, as always, to Deyla.") : tr("Только в Deyla.", "Deyla only.")}
      </p>}
    </fieldset>
  );
}
