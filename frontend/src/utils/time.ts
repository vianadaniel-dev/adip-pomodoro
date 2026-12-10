/**
 * Returns local calendar date in YYYY-MM-DD format to validate daily statistics resets.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats remaining milliseconds as MM:SS, ceiling to avoid premature 00:00 flashes.
 */
export function formatTime(remainingMs: number, maxSeconds: number): string {
  const safeMs = Math.max(0, remainingMs);
  const totalSeconds = Math.min(maxSeconds, Math.ceil(safeMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Formats accumulated minutes into a concise human-readable duration.
 */
export function formatMinutesSummary(totalMinutes: number): string {
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}
