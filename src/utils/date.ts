import {
  addDays,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns'

export function toDateOnlyIso(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function fromDateOnlyIso(iso: string): Date {
  // Treat as local date at midnight
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function getMonthGrid(referenceDate: Date): {
  start: Date
  end: Date
  days: Date[] // always length 42 (6 weeks * 7)
} {
  const monthStart = startOfMonth(referenceDate)
  const monthEnd = endOfMonth(referenceDate)
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 })
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 })

  const days: Date[] = []
  let cursor = startOfDay(gridStart)
  while (!isAfter(cursor, gridEnd)) {
    days.push(cursor)
    cursor = addDays(cursor, 1)
  }

  // ensure 6 weeks grid
  while (days.length < 42) {
    days.push(cursor)
    cursor = addDays(cursor, 1)
  }

  return { start: gridStart, end: gridEnd, days }
}

export function clampDateToOrder(a: Date, b: Date): { start: Date; end: Date } {
  return isAfter(a, b) ? { start: b, end: a } : { start: a, end: b }
}

export function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return !(isBefore(aEnd, bStart) || isAfter(aStart, bEnd))
}

export function taskDurationDays(startIso: string, endIso: string): number {
  const s = fromDateOnlyIso(startIso)
  const e = fromDateOnlyIso(endIso)
  return Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1)
}

export function moveRangeKeepDuration(targetStart: Date, durationDays: number): { start: Date; end: Date } {
  const start = startOfDay(targetStart)
  const end = addDays(start, Math.max(1, durationDays) - 1)
  return { start, end }
}

export function isWithinWeeksFromToday(startIso: string, endIso: string, weeks: 0 | 1 | 2 | 3): boolean {
  if (weeks === 0) return true
  const today = startOfDay(new Date())
  const horizonEnd = endOfWeek(addWeeks(today, weeks), { weekStartsOn: 0 })
  const taskStart = fromDateOnlyIso(startIso)
  const taskEnd = fromDateOnlyIso(endIso)
  return rangesOverlap(taskStart, taskEnd, today, horizonEnd)
}

export function isSameDayIso(a: string, b: string): boolean {
  return isSameDay(fromDateOnlyIso(a), fromDateOnlyIso(b))
}

export function getMonthLabel(date: Date): string {
  return format(date, 'LLLL yyyy')
}

export function isInMonth(date: Date, monthRef: Date): boolean {
  return isSameMonth(date, monthRef)
}


