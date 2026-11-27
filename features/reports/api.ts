import { readData } from '@/core/http-service'

import type {
  AttendanceTrendReport,
  ParticipationReport,
  ReadinessReport,
  SquadLoadReport,
} from './types'

const root = 'reports'

export const reportsApi = {
  readiness: (groupId: string, sessionId?: string) => {
    const query = sessionId ? `?sessionId=${sessionId}` : ''
    return readData<ReadinessReport>(`${root}/groups/${groupId}/readiness${query}`)
  },

  attendanceTrend: (groupId: string, weeks: number) =>
    readData<AttendanceTrendReport>(
      `${root}/groups/${groupId}/attendance-trend?weeks=${weeks}`,
    ),

  participation: (groupId: string, weeks: number) =>
    readData<ParticipationReport>(`${root}/groups/${groupId}/participation?weeks=${weeks}`),

  load: (groupId: string) => readData<SquadLoadReport>(`${root}/groups/${groupId}/load`),
}
