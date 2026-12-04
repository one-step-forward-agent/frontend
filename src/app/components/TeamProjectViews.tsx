import type { ReactNode } from "react";
import { GlassCard } from "@/components/dashboard/glass";
import { tr } from "@/i18n";
import { cn } from "@/utils/cn";
import type { TeamProject, TeamTaskStatus } from "../api/types";
import { Badge } from "./ui";

export function TeamProjectCard({ project, actions, children, compact, onOpen }: {
  project: Pick<TeamProject, "name" | "description" | "color" | "status" | "progress" | "done" | "tasks">;
  actions?: ReactNode; children?: ReactNode; compact?: boolean; onOpen?: () => void;
}) {
  const color = `tag-${project.color ?? "indigo"}`;
  return <GlassCard className={compact ? "[&>div]:!p-3 [&>div>div:first-child]:!mb-2" : undefined} title={<span className={`inline-flex items-center gap-2 ${color}`}><i className="tag-dot size-2 shrink-0 rounded-full bg-[var(--dot,#6366f1)]" aria-hidden="true" />{onOpen ? <button type="button" onClick={onOpen}>{project.name}</button> : project.name}</span>} actions={actions}>
    {project.description && <p className="mb-2 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">{project.description}</p>}
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-500/15" role="progressbar" aria-label={project.name} aria-valuenow={project.progress} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${color}`} style={{ width: `${project.progress}%`, background: "var(--dot, #6366f1)" }} />
      </div>
      <span className="text-xs tabular-nums text-gray-600 dark:text-gray-300">{project.done}/{project.tasks} · {project.progress}%</span>
      {project.status === "archived" && <Badge>{tr("архив", "archived")}</Badge>}
    </div>
    {children}
  </GlassCard>;
}

export function TeamTaskTitle({ title, status }: { title: string; status: TeamTaskStatus }) {
  return <span className={cn("block font-medium text-gray-900 dark:text-white", status === "done" && "line-through opacity-60")}>{title}</span>;
}

export function TeamAssistantBubble({ children }: { children: ReactNode }) {
  return <div className="max-w-[92%] space-y-2 rounded-2xl rounded-bl-sm bg-gray-500/[0.06] px-3.5 py-2.5 text-sm text-gray-900 dark:bg-white/[0.04] dark:text-white">{children}</div>;
}

export function TeamUserBubble({ text, onOpen }: { text: string; onOpen?: () => void }) {
  return <div className="flex justify-end"><p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-sky-500/15 px-3.5 py-2 text-sm text-gray-900 dark:text-white">{onOpen ? <button type="button" onClick={onOpen}>{text}</button> : text}</p></div>;
}
