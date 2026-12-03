import { useEffect, useState } from "react";

const OFFER_AFTER_MS = 60_001;
const visitTime = new Map<number, number>();

function readTime(account: number) {
  const cached = visitTime.get(account) ?? 0;
  try {
    const stored = Number(localStorage.getItem(`deyla.assistant.dwell.${account}`));
    return Number.isFinite(stored) ? Math.min(OFFER_AFTER_MS, Math.max(cached, stored)) : cached;
  } catch {
    return cached;
  }
}

function addTime(account: number, elapsed: number) {
  const total = Math.min(OFFER_AFTER_MS, readTime(account) + elapsed);
  visitTime.set(account, total);
  try {
    localStorage.setItem(`deyla.assistant.dwell.${account}`, String(total));
  } catch {
    // Keep counting between visits while this copy of the app stays open.
  }
}

/** Counts foreground time on the assistant page across visits and reloads in this browser. */
export function useAssistantDwell(account: number | undefined) {
  const [reached, setReached] = useState<number>();

  useEffect(() => {
    if (account === undefined) return;
    const accountId = account;
    let started: number | undefined;
    let timer: number | undefined;
    let pageOpen = true;

    function stop() {
      window.clearTimeout(timer);
      if (started === undefined) return;
      addTime(accountId, performance.now() - started);
      started = undefined;
    }

    function check() {
      stop();
      const remaining = OFFER_AFTER_MS - readTime(accountId);
      if (remaining <= 0) {
        setReached(accountId);
      } else if (pageOpen && !document.hidden && document.hasFocus()) {
        started = performance.now();
        timer = window.setTimeout(check, Math.ceil(remaining));
      }
    }

    function pageHide() {
      pageOpen = false;
      stop();
    }

    function pageShow() {
      pageOpen = true;
      check();
    }

    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    window.addEventListener("blur", stop);
    window.addEventListener("pagehide", pageHide);
    window.addEventListener("pageshow", pageShow);
    check();
    return () => {
      stop();
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.removeEventListener("blur", stop);
      window.removeEventListener("pagehide", pageHide);
      window.removeEventListener("pageshow", pageShow);
    };
  }, [account]);

  return account !== undefined && reached === account;
}
