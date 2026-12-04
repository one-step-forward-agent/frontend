import type { ReactNode } from "react";
import { GLASS_BODY_FLAT, GLASS_PRIMARY } from "@/components/dashboard/glass";
import { cn } from "@/utils/cn";

export function ChatUserBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className={cn("relative overflow-hidden rounded-2xl rounded-br-sm px-4 py-2.5 text-sm max-w-[85%]", GLASS_PRIMARY)}>
        {children}
      </div>
    </div>
  );
}


export function ChatAssistantBubble({ children, guided }: { children: ReactNode; guided?: boolean }) {
  return (
    <div className="flex justify-start" data-guided-form={guided ? "" : undefined}>
      <div className={cn("relative w-full max-w-[92%] overflow-hidden rounded-2xl rounded-bl-sm p-4 text-sm text-gray-900 dark:text-white", GLASS_BODY_FLAT)}>
        <div className="relative space-y-3">{children}</div>
      </div>
    </div>
  );
}
