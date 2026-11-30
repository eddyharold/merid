"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "merid.watchlist";
const EMPTY: ReadonlyArray<string> = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedList: ReadonlyArray<string> = EMPTY;

function readList(): ReadonlyArray<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedList;

    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedRaw = raw;
    cachedList = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY;

    return cachedList;
  } catch {
    return EMPTY;
  }
}

function writeList(next: ReadonlyArray<string>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return;
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useWatchlist() {
  const codes = useSyncExternalStore(subscribe, readList, () => EMPTY);

  return {
    codes,
    has: (code: string) => codes.includes(code),
    add: (...added: ReadonlyArray<string>) =>
      writeList([...codes, ...added.filter((code) => !codes.includes(code))]),
    clear: () => writeList(EMPTY),
    toggle: (code: string) =>
      writeList(codes.includes(code) ? codes.filter((item) => item !== code) : [...codes, code]),
  };
}
