export enum AttendanceStatus {
  Present = 0,
  Absent = 1,
  Late = 2,
  Excused = 3,
}

export interface RosterEntry {
  athleteId: string
  fullName: string
  photoUrl?: string | null
  status: AttendanceStatus
  minutesPlayed?: number | null
}

export interface AttendanceSummary {
  present: number
  absent: number
  late: number
  excused: number
}

export interface SessionAttendance {
  sessionId: string
  groupId: string
  groupName: string
  title: string
  startsAtUtc: string
  durationMinutes: number
  roster: RosterEntry[]
  summary: AttendanceSummary
}

export interface AttendanceMarkInput {
  athleteId: string
  status: AttendanceStatus
  minutesPlayed: number | null
  recordedAtUtc: string
  /** Generated per mark so an offline retry can never write the same row twice. */
  clientMutationId: string
}

export interface AttendanceConflict {
  athleteId: string
  serverStatus: AttendanceStatus
  serverUpdatedAtUtc: string
}

export interface MarkAttendanceResult {
  applied: string[]
  conflicts: AttendanceConflict[]
  serverTimeUtc: string
}

/** present → absent → late → present. Present is the default, so the coach only taps exceptions. */
export const nextStatus = (status: AttendanceStatus): AttendanceStatus => {
  switch (status) {
    case AttendanceStatus.Present:
      return AttendanceStatus.Absent
    case AttendanceStatus.Absent:
      return AttendanceStatus.Late
    default:
      return AttendanceStatus.Present
  }
}

export const statusLabel: Record<AttendanceStatus, string> = {
  [AttendanceStatus.Present]: 'حاضر',
  [AttendanceStatus.Absent]: 'غایب',
  [AttendanceStatus.Late]: 'دیرکرد',
  [AttendanceStatus.Excused]: 'موجه',
}
