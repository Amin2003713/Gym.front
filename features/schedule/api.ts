import { createData, readData } from '@/core/http-service'

import type {
  CreateSeriesInput,
  CreateSeriesResult,
  CreateSessionInput,
  ScheduleItem,
} from './types'

const root = 'sessions'

export const scheduleApi = {
  list: (fromUtc: string, toUtc: string, groupId?: string) => {
    const query = new URLSearchParams({ fromUtc, toUtc })
    if (groupId) query.set('groupId', groupId)
    return readData<ScheduleItem[]>(`${root}?${query.toString()}`)
  },

  create: (input: CreateSessionInput) => createData<CreateSessionInput, string>(root, input),

  createSeries: (input: CreateSeriesInput) =>
    createData<CreateSeriesInput, CreateSeriesResult>(`${root}/series`, input),

  cancel: (sessionId: string, cancelWholeSeries = false) =>
    createData<{ reason?: string | null; cancelWholeSeries: boolean }, { cancelledCount: number }>(
      `${root}/${sessionId}/cancel`,
      { cancelWholeSeries },
    ),

  /** Subscribable URL for a calendar app; not fetched by the client. */
  feedUrl: (groupId?: string) => {
    const base = typeof window === 'undefined' ? '' : window.location.origin
    const query = groupId ? `?groupId=${groupId}` : ''
    return `${base}/api/${root}/calendar.ics${query}`
  },
}
