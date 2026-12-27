"use client";

import { useCallback, useEffect, useState } from "react";
import { useT } from "@/i18n/client";
import { errorText } from "@/lib/utils";

const POLL_MS = 5000;

/**
 * Fetches `url` now and every `intervalMs` while the page is visible.
 * Keeps the last good data when a request fails (patchy 4G) and reports the error.
 * Pass `initial` when the server already sent the first answer with the page.
 */
export function usePoll<T>(url: string, intervalMs = POLL_MS, initial: T | null = null) {
  const [data, setData] = useState<T | null>(initial);
  const [hasInitial] = useState(initial !== null);
  const [error, setError] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const t = useT();

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "");
      setData(json as T);
      setError(null);
      setFetchedAt(Date.now());
    } catch (err) {
      setError(typeof navigator !== "undefined" && !navigator.onLine ? t.common.noInternet : errorText(err, t.err.loadFailed));
    }
  }, [url, t]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    if (!hasInitial) tick();
    const timer = setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
    };
  }, [refresh, intervalMs, hasInitial]);

  return { data, error, fetchedAt, refresh };
}

