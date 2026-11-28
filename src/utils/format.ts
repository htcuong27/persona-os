import type { Activity, Weekday } from '../types/models';

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShotCode(shotIndex: number): string {
  return `SH${String(shotIndex + 1).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

export function formatDateParts(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateString(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
    return new Date(y, m - 1, d);
  }
  return new Date();
}

export function getTodayDateString(): string {
  return formatDateParts(new Date());
}

export function shiftDateString(dateStr: string, deltaDays: number): string {
  const base = parseDateString(dateStr);
  base.setDate(base.getDate() + deltaDays);
  return formatDateParts(base);
}

export function shiftMonthString(dateStr: string, deltaMonths: number): string {
  const base = parseDateString(dateStr);
  base.setDate(1);
  base.setMonth(base.getMonth() + deltaMonths);
  return formatDateParts(base);
}

/** Lấy thứ trong tuần (0=CN..6=T7) từ chuỗi YYYY-MM-DD */
export function getWeekdayOfDate(dateStr: string): Weekday {
  return parseDateString(dateStr).getDay() as Weekday;
}

/** Trả về 7 ngày Thứ 2 → Chủ Nhật chứa `anchorDate` */
export function getWeekDates(anchorDate: string): string[] {
  const base = parseDateString(anchorDate);
  const day = base.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  base.setDate(base.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + idx);
    return formatDateParts(d);
  });
}

/** Trả về lưới 42 ngày (6 tuần, bắt đầu Thứ 2) của tháng chứa `anchorDate` */
export function getMonthGridDates(anchorDate: string): Array<{
  date: string;
  inCurrentMonth: boolean;
}> {
  const base = parseDateString(anchorDate);
  const year = base.getFullYear();
  const month = base.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const firstWeekday = firstOfMonth.getDay();
  const leadingDays = firstWeekday === 0 ? 6 : firstWeekday - 1;
  const gridStart = new Date(year, month, 1 - leadingDays);

  return Array.from({ length: 42 }, (_, idx) => {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + idx);
    return {
      date: formatDateParts(d),
      inCurrentMonth: d.getMonth() === month,
    };
  });
}

export function getActivityDurationSec(activity: Activity): number {
  return activity.shots.reduce(
    (acc, shot) => acc + (Number.isFinite(shot.durationSec) ? shot.durationSec : 0),
    0,
  );
}

export function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${min}`;
}
