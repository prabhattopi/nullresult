import { SEEDED_RECORDS } from "@/data/seeded-records";
import type { NullResultRecord } from "@/types/nullresult";

const STORAGE_KEY = "nullresult:records:v1";

/**
 * Safely reads user-created NullResult records stored in browser localStorage.
 * Returns [] during SSR so Next.js hydration never mismatches.
 */
export function getUserRecords(): NullResultRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as NullResultRecord[]) : [];
  } catch {
    return [];
  }
}

/**
 * Saves or updates a NullResultRecord (matched by id or sha256) in localStorage.
 */
export function saveUserRecord(record: NullResultRecord): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getUserRecords();
    const filtered = existing.filter(
      (r) => r.id !== record.id && r.sha256 !== record.sha256
    );
    const next = [record, ...filtered].slice(0, 30);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("nullresult:records-updated"));
  } catch {
    // Ignore quota errors gracefully
  }
}

/**
 * Merges live user records (prioritized first) with pre-verified seeded records.
 */
export function getAllRecords(): NullResultRecord[] {
  const userRecords = getUserRecords();
  const seen = new Set<string>();
  const combined: NullResultRecord[] = [];

  for (const rec of [...userRecords, ...SEEDED_RECORDS]) {
    const key = `${rec.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(rec);
    }
  }
  return combined;
}
