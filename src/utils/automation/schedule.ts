export const intervals = ['15', '30', '60'] as const;

export function nextCycle(schedule: string, now: number): number | null {
  const next = new Date(now);
  const minutes = intervals.find((value) => value === schedule);
  if (minutes) {
    const step = Number(minutes);
    return next.setMinutes(next.getMinutes() + step - next.getMinutes() % step, 0, 0);
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule)) return null;
  const [hour, minute] = schedule.split(':').map(Number);
  if (next.setHours(hour, minute, 0, 0) <= now) {
    next.setDate(next.getDate() + 1);
    next.setHours(hour, minute, 0, 0);
  }
  return next.getTime();
}

export function scheduleKey(userId: string, personaId: string) {
  return 'autopilot:' + JSON.stringify([userId, personaId]);
}

export function recordCycle(userId: string, personaId: string, now: number) {
  try {
    localStorage.setItem(scheduleKey(userId, personaId) + ':last', String(now));
    window.dispatchEvent(new Event('autopilot-change'));
  } catch {
    // The in-memory summary remains available when browser storage is disabled.
  }
}
