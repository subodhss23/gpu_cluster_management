"use client";

export interface ProgressRecord {
  shiftId: string;
  title: string;
  score: number;
  passed: boolean;
  minutes: number;
  completedAt: string;
  simClock?: number;
  handoff: string;
}

export type ProgressMap = Record<string, ProgressRecord>;

const KEY = "goodput.progress.v1";

export function readProgress(): ProgressMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ProgressMap;
  } catch {
    return {};
  }
}

export function writeProgress(map: ProgressMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    // storage full or disabled; progress remains in memory for the session
  }
}

export function saveShiftResult(record: ProgressRecord): ProgressMap {
  const map = readProgress();
  const prev = map[record.shiftId];
  if (!prev || record.score >= prev.score) map[record.shiftId] = record;
  writeProgress(map);
  return map;
}

export function getCompletedCount(): number {
  return Object.keys(readProgress()).length;
}

export function getTotalMinutes(): number {
  return Object.values(readProgress()).reduce((sum, r) => sum + r.minutes, 0);
}

export function clearProgress(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}
