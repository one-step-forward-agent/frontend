import { createContext, useCallback, useContext, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, X } from "lucide-react";
import { GLASS_CHIP } from "@/components/dashboard/glass";
import { tr } from "@/i18n";
import { recordStartAction } from "@/lib/JourneyTracking";
import { cn } from "@/utils/cn";

type Offer = (id: string, text: string, content?: ReactNode) => void;
type DeylaMessage = { id: string; role: "deyla"; text: string; content?: ReactNode };
const LandingAction = createContext<Offer>(() => {});
const controls = "a[href],button,input[type=checkbox],input[type=radio],summary,[role=button]";
const safeCode = (value: string) => value.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");

export function useLandingAction() {
  return useContext(LandingAction);
}

export function DeylaAvatar() {
  return <img src="/images/MaskotGirl.webp" alt="Deyla" width={32} height={32}
    className="size-8 shrink-0 rounded-full object-cover shadow-md ring-1 ring-white/40" />;
}

export function RegisterButton({ actionId }: { actionId: string }) {
  const id = `${actionId}.register`;
  return <Link to="/register" id={`landing-${id}`}
    data-landing-managed="" data-journey-action={`landing.${id}`} data-journey-target="/register"
    onClick={() => recordStartAction(`landing.${id}`)}
    className={cn(GLASS_CHIP, "inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-sm font-medium")}>
    {tr("Зарегистрироваться", "Register")} <ArrowRight size={14} aria-hidden="true" />
  </Link>;
}

function controlAction(control: HTMLElement, root: HTMLElement) {
  const scope = control.closest<HTMLElement>("[data-use-case],[data-landing-section],section[id],header,footer") ?? root;
  const section = safeCode(scope.dataset.useCase || scope.dataset.landingSection || scope.id || scope.tagName) || "page";
  if (control.dataset.landingId) return control.dataset.landingId;
  if (control.dataset.journeyAction) {
    const code = control.dataset.journeyAction.replace(/^landing\./, "");
    return scope.dataset.useCase ? `${section}.${code}` : code;
  }
  if (control instanceof HTMLAnchorElement) {
    const url = new URL(control.href);
    const target = url.origin === location.origin ? safeCode(url.pathname === "/" ? url.hash : url.pathname) : safeCode(url.hostname || url.protocol);
    return `${section}.link.${target || "home"}`.slice(0, 100);
  }
  const position = Array.from(scope.querySelectorAll(controls)).indexOf(control) + 1;
  return `${section}.${safeCode(control.tagName)}.${position}`;
}

export function LandingActions({ children }: { children: ReactNode }) {
  const [dynamicMessages, setDynamicMessages] = useState<DeylaMessage[]>([]);
  const offer = useCallback<Offer>((id, text, content) => {
    recordStartAction(`landing.${id}`, `landing.${id}.response`);
    setDynamicMessages(previous => {
      const next = [...previous.slice(-9)];
      next.push({ id, role: "deyla", text, content: <>{content}<RegisterButton actionId={id} /></> });
      return next;
    });
  }, []);

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const control = event.target instanceof Element ? event.target.closest<HTMLElement>(controls) : null;
    if (!control || !event.currentTarget.contains(control) || control.closest("[data-landing-managed]") ||
        control.matches(":disabled,[aria-disabled=true]")) return;
    if (control instanceof HTMLButtonElement && control.type === "submit" && control.form) return;
    const id = controlAction(control, event.currentTarget);
    const route = control.dataset.journeyTarget;
    const link = control instanceof HTMLAnchorElement ? new URL(control.href) : null;
    if (route || (link && (!control.getAttribute("target") || control.getAttribute("target") === "_self") &&
        !link.hash && ["http:", "https:"].includes(link.protocol))) {
      recordStartAction(`landing.${id}`);
      return;
    }
    const label = (control.getAttribute("aria-label") || control.innerText || control.getAttribute("title") || "").trim();
    offer(id, label
      ? tr(`Помогу с действием «${label}». Продолжим в Deyla?`, `I can help with “${label}”. Continue in Deyla?`)
      : tr("Помогу продолжить в Deyla.", "I can help you continue in Deyla."));
  };

  const last = dynamicMessages.at(-1);
  const dismiss = useCallback((id: string) => {
    recordStartAction(`landing.${id}.dismiss`);
    setDynamicMessages([]);
  }, []);
  useEffect(() => {
    if (!last) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) dismiss(last.id);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dismiss, last]);

  return <LandingAction.Provider value={offer}>
    <div onClick={onClick}>{children}</div>
    {last && <section key={last.id} id={`landing-${last.id}.response`} data-landing-message={last.id}
      aria-label={tr("Сообщение от Deyla", "Message from Deyla")}
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-h-[75dvh] max-w-md overflow-auto rounded-2xl border border-sky-200 bg-white p-3 text-slate-900 shadow-xl dark:border-sky-900 dark:bg-slate-900 dark:text-white sm:bottom-5 sm:left-auto sm:right-5">
      <div className="flex items-start gap-2.5">
        <DeylaAvatar />
        <div className="min-w-0 flex-1 space-y-2 pr-7">
          <p role="status" className="text-sm">{last.text}</p>
          {last.content}
        </div>
        <button type="button" aria-label={tr("Закрыть сообщение", "Close message")}
          className="absolute right-2 top-2 rounded-lg p-1.5 hover:bg-slate-500/10"
          onClick={() => dismiss(last.id)}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </section>}
  </LandingAction.Provider>;
}
