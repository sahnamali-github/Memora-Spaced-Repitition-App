/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Converts a Date object to local YYYY-MM-DD string.
 */
export function toDateStr(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date object.
 */
export function parseDateStr(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Adds or subtracts days from a YYYY-MM-DD string and returns a YYYY-MM-DD string.
 */
export function addDays(dateStr: string, days: number): string {
  const date = parseDateStr(dateStr);
  date.setDate(date.getDate() + days);
  return toDateStr(date);
}

/**
 * Formats a YYYY-MM-DD string into a beautiful readable format.
 * E.g., "Tuesday, July 14, 2026"
 */
export function formatReadableDate(dateStr: string): string {
  const date = parseDateStr(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Formats a date to "Jul 14"
 */
export function formatShortDate(dateStr: string): string {
  const date = parseDateStr(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Returns info about days in the month for a given Date object.
 * Returns an array of objects representing calendar slots, including padding.
 */
export interface CalendarCell {
  dateStr: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  date: Date;
}

export function getCalendarMonthGrid(year: number, month: number): CalendarCell[] {
  // month is 0-indexed (0 = Jan, 11 = Dec)
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  
  const numDaysInMonth = lastDayOfMonth.getDate();
  
  // Day of week of the 1st of the month (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
  const startDayOfWeek = firstDayOfMonth.getDay();
  
  const cells: CalendarCell[] = [];
  
  // Previous month's padding
  const prevMonthLastDay = new Date(year, month, 0).getDate();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthLastDay - i);
    cells.push({
      dateStr: toDateStr(d),
      dayNumber: d.getDate(),
      isCurrentMonth: false,
      date: d,
    });
  }
  
  // Current month's days
  for (let i = 1; i <= numDaysInMonth; i++) {
    const d = new Date(year, month, i);
    cells.push({
      dateStr: toDateStr(d),
      dayNumber: i,
      isCurrentMonth: true,
      date: d,
    });
  }
  
  // Next month's padding to fill up the grid (multiples of 7, usually 35 or 42 cells)
  const totalCells = Math.ceil(cells.length / 7) * 7;
  const nextMonthPaddingNeeded = totalCells - cells.length;
  for (let i = 1; i <= nextMonthPaddingNeeded; i++) {
    const d = new Date(year, month + 1, i);
    cells.push({
      dateStr: toDateStr(d),
      dayNumber: i,
      isCurrentMonth: false,
      date: d,
    });
  }
  
  return cells;
}
