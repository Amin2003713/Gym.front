'use client'

import { useQuery } from '@tanstack/react-query'

import { reportsApi } from './api'

/** R1 is short-lived: readiness is about the next session, so a stale answer is a wrong answer. */
const READINESS_STALE_MS = 60_000

export const reportKeys = {
  readiness: (groupId: string, sessionId?: string) =>
    ['reports', 'readiness', groupId, sessionId ?? 'all'] as const,
  attendanceTrend: (groupId: string, weeks: number) =>
    ['reports', 'attendance-trend', groupId, weeks] as const,
  participation: (groupId: string, weeks: number) =>
    ['reports', 'participation', groupId, weeks] as const,
  load: (groupId: string) => ['reports', 'load', groupId] as const,
}

export function useReadiness(groupId: string, sessionId?: string) {
  return useQuery({
    queryKey: reportKeys.readiness(groupId, sessionId),
    queryFn: () => reportsApi.readiness(groupId, sessionId),
    enabled: Boolean(groupId),
    staleTime: READINESS_STALE_MS,
  })
}

export function useAttendanceTrend(groupId: string, weeks: number) {
  return useQuery({
    queryKey: reportKeys.attendanceTrend(groupId, weeks),
    queryFn: () => reportsApi.attendanceTrend(groupId, weeks),
    enabled: Boolean(groupId),
  })
}

export function useParticipation(groupId: string, weeks: number) {
  return useQuery({
    queryKey: reportKeys.participation(groupId, weeks),
    queryFn: () => reportsApi.participation(groupId, weeks),
    enabled: Boolean(groupId),
  })
}

export function useSquadLoad(groupId: string) {
  return useQuery({
    queryKey: reportKeys.load(groupId),
    queryFn: () => reportsApi.load(groupId),
    enabled: Boolean(groupId),
  })
}
