import { createData, readData } from '@/core/http-service'

import type {
  AttendanceMarkInput,
  MarkAttendanceResult,
  SessionAttendance,
} from './types'

const root = 'attendance'

export const attendanceApi = {
  getSession: (sessionId: string) =>
    readData<SessionAttendance>(`${root}/sessions/${sessionId}`),

  mark: (sessionId: string, marks: AttendanceMarkInput[]) =>
    createData<AttendanceMarkInput[], MarkAttendanceResult>(
      `${root}/sessions/${sessionId}/marks`,
      marks,
    ),
}
