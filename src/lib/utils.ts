import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind classes cleanly without specificity conflicts.
 * Example: cn("px-4 py-2", isActive && "bg-rose-500", "px-6") -> "py-2 bg-rose-500 px-6"
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Truncates a cryptographic hash for compact UI badges while keeping it recognizable.
 */
export function shortHash(hash: string, length = 10): string {
  if (!hash) return "unverified";
  return `${hash.slice(0, length)}…${hash.slice(-4)}`;
}

/**
 * Formats an ISO date string into a crisp academic label (e.g. "Dec 22, 2026").
 */
export function formatAcademicDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}
