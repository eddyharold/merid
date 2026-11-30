"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "merid.preferences";

export type Preferences = {
  emojis: boolean;
  defaultCountry: string;
};

const DEFAULTS: Preferences = { emojis: false, defaultCountry: "" };
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedValue: Preferences = DEFAULTS;

function readPreferences(): Preferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedValue;

    const parsed: unknown = raw ? JSON.parse(raw) : {};
    const record = typeof parsed === "object" && parsed !== null ? parsed : {};
    cachedRaw = raw;
    cachedValue = {
      emojis: "emojis" in record && record.emojis === true,
      defaultCountry:
        "defaultCountry" in record && typeof record.defaultCountry === "string"
          ? record.defaultCountry
          : "",
    };

    return cachedValue;
  } catch {
    return DEFAULTS;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function usePreferences() {
  const preferences = useSyncExternalStore(subscribe, readPreferences, () => DEFAULTS);

  return {
    preferences,
    reset: () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        return;
      }
      for (const listener of listeners) listener();
    },
    update: (patch: Partial<Preferences>) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...preferences, ...patch }));
      } catch {
        return;
      }
      for (const listener of listeners) listener();
    },
  };
}
