/** Mirrors Application.Scheduling.Queries.GetSchedule.ScheduleItemResponse. */
export enum SessionKind {
  Training = 0,
  Match = 1,
  Meeting = 2,
}

export enum SessionStatus {
  Scheduled = 0,
  Cancelled = 1,
  Completed = 2,
}

export interface ScheduleItem {
  sessionId: string
  groupId: string
  groupName: string
  title: string
  kind: SessionKind
  status: SessionStatus
  startsAtUtc: string
  durationMinutes: number
  location?: string | null
  coachPersonId?: string | null
  coachName?: string | null
  seriesId?: string | null
  goingCount: number
  notGoingCount: number
  rosterCount: number
}

/** Monday-first, matching the server's WeekdayFlags bit order. */
export enum Weekday {
  Monday = 1 << 0,
  Tuesday = 1 << 1,
  Wednesday = 1 << 2,
  Thursday = 1 << 3,
  Friday = 1 << 4,
  Saturday = 1 << 5,
  Sunday = 1 << 6,
}

export const weekdayLabels: { value: Weekday; label: string }[] = [
  { value: Weekday.Saturday, label: 'شنبه' },
  { value: Weekday.Sunday, label: 'یک‌شنبه' },
  { value: Weekday.Monday, label: 'دوشنبه' },
  { value: Weekday.Tuesday, label: 'سه‌شنبه' },
  { value: Weekday.Wednesday, label: 'چهارشنبه' },
  { value: Weekday.Thursday, label: 'پنج‌شنبه' },
  { value: Weekday.Friday, label: 'جمعه' },
]

export interface CreateSessionInput {
  groupId: string
  title: string
  kind: SessionKind
  startsAtUtc: string
  durationMinutes: number
  location?: string | null
  coachPersonId?: string | null
}

export interface CreateSeriesInput {
  groupId: string
  title: string
  kind: SessionKind
  daysOfWeek: number
  startsOnUtc: string
  endsOnUtc?: string | null
  maxOccurrences?: number | null
  intervalWeeks: number
  durationMinutes: number
  location?: string | null
  coachPersonId?: string | null
  timeZoneId: string
}

export interface SeriesConflict {
  reason: string
  sessionId: string
  title: string
  startsAtUtc: string
}

export interface CreateSeriesResult {
  seriesId: string
  createdCount: number
  warnings: SeriesConflict[]
}

export const kindLabel: Record<SessionKind, string> = {
  [SessionKind.Training]: 'تمرین',
  [SessionKind.Match]: 'مسابقه',
  [SessionKind.Meeting]: 'جلسه',
}
