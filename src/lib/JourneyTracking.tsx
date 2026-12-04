import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { api } from "@/app/api/client";
import { DEV_AUTH_BYPASS } from "@/config/devAuth";
import { useAuthStore } from "@/store/authStore";
import { journeyPage, landingUtm, type JourneyUtm } from "./journeyPages";
import type { JourneySnapshot } from "./journeyTypes";

const STORAGE = "deyla-journey-v1";
const IDLE_MS = 5 * 60_000;
const BREAK_MS = 30 * 60_000;
const MAX_ACTIVE_MS = 24 * 60 * 60_000;
const HEARTBEAT_MS = 20_000;

type Page = NonNullable<ReturnType<typeof journeyPage>>;
type Transition = { action: string; target: string; visit: JourneySnapshot; expires: number };
type TabState = {
  owner?: number;
  journey?: { id: string; index: number; lastActivity: number; utm: JourneyUtm };
  transition?: Transition;
  queue: JourneySnapshot[];
};

function restore(): TabState {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE) ?? "null") as TabState | null;
    if (Array.isArray(saved?.queue)) return saved;
  } catch { /* Storage can be disabled. */ }
  return { queue: [] };
}

const keyOf = (snapshot: JourneySnapshot) => `${snapshot.journey_id}:${snapshot.visit_index}`;

class JourneyRecorder {
  private state = restore();
  private view?: { path: string; snapshot: JourneySnapshot; measuredAt: number };
  private sending = false;
  private campaignKey = "";
  private retryAt = 0;

  private save() {
    try { sessionStorage.setItem(STORAGE, JSON.stringify(this.state)); } catch { /* Keep recording in memory. */ }
  }

  private enqueue(snapshot: JourneySnapshot) {
    const key = keyOf(snapshot);
    const index = this.state.queue.findIndex(item => keyOf(item) === key);
    if (index >= 0) this.state.queue[index] = { ...snapshot };
    else this.state.queue.push({ ...snapshot });
    if (this.state.queue.length > 200) this.state.queue.shift();
    this.save();
  }

  private recoverConflict(journeyId: string) {
    // Browsers can clone sessionStorage when a tab is duplicated. The first
    // stored visit wins for an index. Continue the other tab with a new journey.
    this.state.queue = this.state.queue.filter(item => item.journey_id !== journeyId);
    if (this.state.journey?.id === journeyId) {
      this.state.transition = undefined;
      const view = this.view;
      if (view?.snapshot.journey_id === journeyId) {
        const id = crypto.randomUUID();
        this.state.journey = { ...this.state.journey, id, index: 0 };
        view.snapshot = { ...view.snapshot, journey_id: id, visit_index: 0 };
        this.enqueue(view.snapshot);
        return;
      }
      this.state.journey = undefined;
    }
    this.save();
  }

  private async flush(urgent = false) {
    if (this.sending || (!urgent && Date.now() < this.retryAt)) return;
    this.sending = true;
    try {
      while (this.state.queue.length) {
        const item = this.state.queue[0];
        const result = await api.journeys.record(item);
        if (result === "retry") {
          this.retryAt = Date.now() + HEARTBEAT_MS;
          break;
        }
        if (result === "conflict") {
          this.recoverConflict(item.journey_id);
          continue;
        }
        // While the write was in flight a newer snapshot may have replaced it.
        if (this.state.queue[0] === item) this.state.queue.shift();
        this.save();
      }
    } catch { this.retryAt = Date.now() + HEARTBEAT_MS; }
    finally { this.sending = false; }
  }

  private measure(now: number) {
    if (!this.view || !this.state.journey) return;
    const { snapshot, measuredAt } = this.view;
    const until = Math.min(now, this.state.journey.lastActivity + IDLE_MS);
    if (measuredAt && until > measuredAt) {
      snapshot.active_ms = Math.min(MAX_ACTIVE_MS, snapshot.active_ms + until - measuredAt);
      snapshot.observed_at = new Date(until).toISOString();
    }
    if (measuredAt) this.view.measuredAt = now;
  }

  private begin(path: string, page: Page, now: number, utm: JourneyUtm = {}) {
    const existing = this.state.journey;
    const journey = existing && existing.index < 199 && now - existing.lastActivity < BREAK_MS
      ? existing
      : { id: crypto.randomUUID(), index: -1, lastActivity: now, utm };
    const journeyContinues = journey === existing;
    const transition = this.state.transition;
    // A redirect or a click that never navigated must not be reported as a transition.
    if (journeyContinues && transition?.expires && transition.expires >= now &&
      transition.visit.journey_id === journey.id && transition.visit.visit_index === journey.index &&
      (transition.target === page.route || (transition.target === "/app/*" && page.route.startsWith("/app")))) {
      this.enqueue({ ...transition.visit, transition_action: transition.action });
    }
    this.state.transition = undefined;
    this.state.journey = journey;
    journey.lastActivity = now;
    const entered = new Date(now).toISOString();
    const snapshot = {
      journey_id: journey.id, visit_index: ++journey.index, page: page.page, route: page.route,
      entered_at: entered, observed_at: entered, active_ms: 0, utm: journey.utm, expect_authenticated: Boolean(this.state.owner),
    };
    this.view = { path, snapshot, measuredAt: document.visibilityState === "visible" ? now : 0 };
    this.enqueue(snapshot);
    void this.flush();
  }

  route(path: string, search: string, owner: number | undefined, loading: boolean) {
    if (loading) return;
    const now = Date.now();
    const page = journeyPage(path);
    const isApp = page?.route.startsWith("/app");
    const visiblePage = (isApp && !owner) || (page?.route === "/" && owner) ? null : page;
    const tags = page?.route === "/" ? landingUtm(search) : {};
    const campaign = JSON.stringify(tags);
    const newCampaign = Object.keys(tags).length > 0 && campaign !== this.campaignKey &&
      campaign !== JSON.stringify(this.state.journey?.utm);
    this.campaignKey = campaign;
    const previousOwner = this.state.owner;
    const ownerChanged = previousOwner !== undefined && owner !== previousOwner;
    this.state.owner = owner;
    if (this.view && this.view.path === path && !ownerChanged && !newCampaign && visiblePage) {
      if (previousOwner !== owner && this.state.journey) {
        this.view.snapshot.expect_authenticated = Boolean(owner);
        this.enqueue(this.view.snapshot);
        void this.flush();
      }
      return;
    }
    this.measure(now);
    if (this.view) {
      this.enqueue(this.view.snapshot);
      // The persisted candidate must include the final measurement of the source visit.
      if (this.state.transition && keyOf(this.state.transition.visit) === keyOf(this.view.snapshot)) {
        this.state.transition.visit = { ...this.view.snapshot };
      }
    }
    this.view = undefined;
    if (ownerChanged) {
      this.state.queue = [];
      this.state.journey = this.state.transition = undefined;
    } else if (newCampaign || (!visiblePage && !isApp && page?.route !== "/")) {
      this.state.journey = this.state.transition = undefined;
    }
    if (visiblePage) {
      this.begin(path, visiblePage, now, tags);
    } else {
      if (page?.route === "/" && Object.keys(tags).length && !this.state.journey) {
        this.state.journey = { id: crypto.randomUUID(), index: -1, lastActivity: now, utm: tags };
      }
      this.save();
      void this.flush();
    }
  }

  private interact = () => {
    if (!this.view || !this.state.journey || document.visibilityState !== "visible") return;
    const now = Date.now();
    this.measure(now);
    if (now - this.state.journey.lastActivity >= BREAK_MS) {
      const { path, snapshot } = this.view;
      const page = journeyPage(path);
      if (page) {
        this.enqueue(snapshot);
        this.begin(path, page, now);
      }
    } else {
      this.state.journey.lastActivity = now;
    }
  };

  private pause = () => {
    if (!this.view) return;
    this.measure(Date.now());
    this.view.measuredAt = 0;
    this.enqueue(this.view.snapshot);
    if (this.state.transition && keyOf(this.state.transition.visit) === keyOf(this.view.snapshot)) {
      this.state.transition.visit = { ...this.view.snapshot };
      this.save();
    }
    // A keepalive snapshot can finish after pagehide. A queued retry remains in the tab.
    void this.flush(true);
  };

  private resume = () => {
    if (!this.view || this.view.measuredAt) return;
    this.interact();
    this.view.measuredAt = Date.now();
  };

  private visibility = () => {
    if (document.visibilityState === "visible") this.resume();
    else this.pause();
  };

  private setTransition(action: string, target: string, ttl = 3_000) {
    if (!this.view) return;
    this.state.transition = { action, target, visit: { ...this.view.snapshot }, expires: Date.now() + ttl };
    this.save();
  }

  recordStartActions(actions: string[]) {
    if (this.view?.snapshot.page !== "Start") return;
    this.interact();
    const snapshot = this.view?.snapshot;
    if (!snapshot) return;
    const counts = { ...snapshot.start_actions };
    for (const action of actions) {
      if (!/^[a-zA-Z][a-zA-Z0-9._-]{0,119}$/.test(action)) continue;
      if (!Object.hasOwn(counts, action) && Object.keys(counts).length >= 256) continue;
      counts[action] = Math.min(1_000_000, (counts[action] ?? 0) + 1);
    }
    snapshot.start_actions = counts;
    this.enqueue(snapshot);
    void this.flush();
  }

  private click = (event: MouseEvent) => {
    if (!event.isTrusted || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    this.interact();
    if (!(event.target instanceof Element) || !this.view) return;
    const control = event.target.closest<HTMLElement>("a[href], button, [data-journey-action]");
    if (!control) return;
    // Submit actions are tracked on submit, including keyboard submission and form validation.
    if (control instanceof HTMLButtonElement && control.type === "submit" && control.form) {
      this.state.transition = undefined;
      this.save();
      return;
    }
    this.state.transition = undefined;
    this.save();
    const action = control.dataset.journeyAction;
    const target = control.dataset.journeyTarget;
    if (action && target) {
      this.setTransition(action, target, control.hasAttribute("data-journey-redirect") ? BREAK_MS : 60_000);
    } else if (control instanceof HTMLAnchorElement && (!control.target || control.target === "_self") && !control.download) {
      const url = new URL(control.href);
      const page = url.origin === location.origin ? journeyPage(url.pathname) : null;
      if (page && url.pathname.replace(/\/+$/, "") !== this.view.path.replace(/\/+$/, "")) {
        this.setTransition(action || `link.${page.page}`, page.route);
      }
    }
  };

  private submit = (event: SubmitEvent) => {
    if (!event.isTrusted || !(event.target instanceof HTMLFormElement)) return;
    const { journeyAction, journeyTarget } = event.target.dataset;
    if (journeyAction && journeyTarget) this.setTransition(journeyAction, journeyTarget, 60_000);
  };

  private heartbeat = () => {
    if (this.view?.measuredAt && this.state.journey) {
      const previous = this.view.snapshot.active_ms;
      this.measure(Date.now());
      if (this.view.snapshot.active_ms !== previous) this.enqueue(this.view.snapshot);
    }
    void this.flush();
  };

  listen() {
    const activities = ["pointerdown", "keydown", "scroll"] as const;
    for (const event of activities) document.addEventListener(event, this.interact, { capture: true, passive: true });
    document.addEventListener("click", this.click, true);
    document.addEventListener("submit", this.submit, true);
    document.addEventListener("visibilitychange", this.visibility);
    window.addEventListener("pagehide", this.pause);
    window.addEventListener("pageshow", this.resume);
    const timer = window.setInterval(this.heartbeat, HEARTBEAT_MS);
    return () => {
      for (const event of activities) document.removeEventListener(event, this.interact, true);
      document.removeEventListener("click", this.click, true);
      document.removeEventListener("submit", this.submit, true);
      document.removeEventListener("visibilitychange", this.visibility);
      window.removeEventListener("pagehide", this.pause);
      window.removeEventListener("pageshow", this.resume);
      window.clearInterval(timer);
    };
  }
}

let recorder: JourneyRecorder | undefined;

export function recordStartAction(...actions: string[]) {
  recorder?.recordStartActions(actions);
}

export function JourneyTracking() {
  const { pathname, search } = useLocation();
  const owner = useAuthStore(state => state.user?.id);
  const loading = useAuthStore(state => state.isLoading);
  useLayoutEffect(() => {
    if (DEV_AUTH_BYPASS || !globalThis.crypto?.randomUUID) return;
    recorder ??= new JourneyRecorder();
    return recorder.listen();
  }, []);
  useLayoutEffect(() => { recorder?.route(pathname, search, owner, loading); }, [pathname, search, owner, loading]);
  return null;
}
