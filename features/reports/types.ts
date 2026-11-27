/**
 * Read models for the coach reports. The backend never returns a percentage chance or an injury
 * risk figure — load is a band, presence is a count. These types keep it that way.
 */

export enum ReadinessState {
  Available = 0,
  Doubt = 1,
  Out = 2,
}

export interface ReadinessRow {
  athleteId: string
  fullName: string
  state: ReadinessState
  reason: string
  latestWellnessScore?: number | null
  latestWellnessLine?: string | null
  lastMarkedAtUtc?: string | null
}

export interface ReadinessReport {
  groupId: string
  groupName: string
  sessionId?: string | null
  generatedAtUtc: string
  rows: ReadinessRow[]
}

export interface AthleteTrend {
  athleteId: string
  fullName: string
  heldSessions: number
  present: number
  late: number
  absent: number
  excused: number
  rate: number
  previousRate: number
  delta?: number | null
}

export interface AttendanceTrendReport {
  groupId: string
  groupName: string
  fromUtc: string
  toUtc: string
  heldSessions: number
  squadRate: number
  previousSquadRate: number
  athletes: AthleteTrend[]
}

export interface ParticipationRow {
  athleteId: string
  fullName: string
  sessionsAttended: number
  minutesPlayed: number
  sharePercent: number
  underPlayed: boolean
  note?: string | null
}

export interface ParticipationReport {
  groupId: string
  groupName: string
  fromUtc: string
  toUtc: string
  sessionsInWindow: number
  totalMinutes: number
  medianMinutes: number
  underPlayedThresholdPercent: number
  rows: ParticipationRow[]
}

export enum LoadBand {
  Insufficient = 0,
  Low = 1,
  Normal = 2,
  Elevated = 3,
  High = 4,
}

export interface SquadLoadRow {
  athleteId: string
  fullName: string
  acuteLoad: number
  chronicWeeklyAverage: number
  acwr?: number | null
  band: LoadBand
  guidance: string
  sessionsInAcuteWindow: number
  lastLoadRecordedAtUtc?: string | null
}

export interface SquadLoadReport {
  groupId: string
  groupName: string
  generatedAtUtc: string
  rows: SquadLoadRow[]
  unmeasuredAthletes: string[]
}

export const readinessLabel: Record<ReadinessState, string> = {
  [ReadinessState.Available]: 'آماده',
  [ReadinessState.Doubt]: 'مشکوک',
  [ReadinessState.Out]: 'غایب / مصدوم',
}

export const loadBandLabel: Record<LoadBand, string> = {
  [LoadBand.Insufficient]: 'داده ناکافی',
  [LoadBand.Low]: 'کمتر از معمول',
  [LoadBand.Normal]: 'در محدوده معمول',
  [LoadBand.Elevated]: 'بیشتر از معمول',
  [LoadBand.High]: 'افزایش تند',
}

/** Bands are shown as a colour, never as a numeric risk. */
export const loadBandTone: Record<LoadBand, string> = {
  [LoadBand.Insufficient]: 'bg-muted text-muted-foreground',
  [LoadBand.Low]: 'bg-muted text-muted-foreground',
  [LoadBand.Normal]: 'bg-success/10 text-success',
  [LoadBand.Elevated]: 'bg-warning/10 text-warning',
  [LoadBand.High]: 'bg-destructive/10 text-destructive',
}

export const readinessTone: Record<ReadinessState, string> = {
  [ReadinessState.Available]: 'bg-success/10 text-success',
  [ReadinessState.Doubt]: 'bg-warning/10 text-warning',
  [ReadinessState.Out]: 'bg-destructive/10 text-destructive',
}
