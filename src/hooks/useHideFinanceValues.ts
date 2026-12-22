"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "academia-finance-values-hidden";
const listeners = new Set<() => void>();

/** null = ainda não leu o navegador. Depois disso, o valor em memória manda na sessão. */
let cachedHidden: boolean | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function readStoredHidden(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getSnapshot(): boolean {
  if (cachedHidden === null) cachedHidden = readStoredHidden();
  return cachedHidden;
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribe(onStoreChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    cachedHidden = readStoredHidden();
    onStoreChange();
  };
  listeners.add(onStoreChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Valores financeiros visíveis por padrão. Preferência de ocultar persiste no navegador. */
export function useHideFinanceValues() {
  const hidden = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = useCallback(() => {
    const next = !getSnapshot();
    cachedHidden = next;
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      /* privado / indisponível */
    }
    emit();
  }, []);

  return { hidden, toggle };
}

export function maskFinanceDisplay(formatted: string, hidden: boolean): string {
  return hidden ? "••••" : formatted;
}
