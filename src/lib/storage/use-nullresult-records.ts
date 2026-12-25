"use client";

import { useSyncExternalStore } from "react";
import { SEEDED_RECORDS } from "@/data/seeded-records";
import { getAllRecords } from "@/lib/storage/local-store";
import type { NullResultRecord } from "@/types/nullresult";

let cachedSnapshotKey = "__init__";
let cachedSnapshot: NullResultRecord[] = SEEDED_RECORDS;

function readCachedRecords(): NullResultRecord[] {
  if (typeof window === "undefined") return SEEDED_RECORDS;
  try {
    const raw = window.localStorage.getItem("nullresult:records:v1") ?? "";
    if (raw === cachedSnapshotKey) return cachedSnapshot;
    cachedSnapshotKey = raw;
    cachedSnapshot = getAllRecords();
    return cachedSnapshot;
  } catch {
    return SEEDED_RECORDS;
  }
}

function subscribe(callback: () => void): () => void {
  const handler = () => {
    cachedSnapshotKey = "__dirty__";
    callback();
  };
  window.addEventListener("nullresult:records-updated", handler);
  window.addEventListener("storage", handler);
  window.addEventListener("focus", handler);
  return () => {
    window.removeEventListener("nullresult:records-updated", handler);
    window.removeEventListener("storage", handler);
    window.removeEventListener("focus", handler);
  };
}

/**
 * Hydration-safe, live-syncing hook returning all user + seeded NullResult records.
 * Automatically updates across components/tabs whenever a new autopsy saves.
 */
export function useNullResultRecords(): NullResultRecord[] {
  return useSyncExternalStore(
    subscribe,
    readCachedRecords,
    () => SEEDED_RECORDS
  );
}
