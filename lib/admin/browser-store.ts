"use client";

import { useSyncExternalStore } from "react";

/**
 * A tiny JSON value kept in localStorage or sessionStorage, read through
 * useSyncExternalStore so every component sees the same value, updates
 * arrive in all open tabs (localStorage), and the server render uses
 * `fallback` without a hydration mismatch.
 */
export function createBrowserStore<T>(options: { key: string; storage: "local" | "session"; fallback: T }) {
  const { key, fallback } = options;
  const changeEvent = `${key}:changed`;
  let cachedRaw: string | null | undefined;
  let cachedValue: T = fallback;

  function storage(): Storage | null {
    if (typeof window === "undefined") return null;
    try {
      return options.storage === "local" ? window.localStorage : window.sessionStorage;
    } catch {
      return null;
    }
  }

  function get(): T {
    const raw = storage()?.getItem(key) ?? null;
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    try {
      cachedValue = raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      cachedValue = fallback;
    }
    return cachedValue;
  }

  function set(value: T | null) {
    const s = storage();
    if (!s) return;
    try {
      if (value === null) s.removeItem(key);
      else s.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: the change is lost for this demo store.
    }
    window.dispatchEvent(new Event(changeEvent));
  }

  function subscribe(onChange: () => void) {
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) onChange();
    };
    window.addEventListener(changeEvent, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(changeEvent, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }

  function useValue(): T {
    return useSyncExternalStore(subscribe, get, () => fallback);
  }

  return { get, set, useValue };
}

const noopSubscribe = () => () => {};

/** false during the server render and hydration, true once on the client. */
export function useIsClient(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
