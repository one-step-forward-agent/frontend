import type { ReactNode } from "react";
import { GLASS_PRIMARY } from "@/components/dashboard/glass";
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
