'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { scheduleApi } from './api'
import type { CreateSeriesInput, CreateSessionInput } from './types'

export const scheduleKeys = {
  range: (from: string, to: string, groupId?: string) =>
    ['schedule', from, to, groupId ?? 'all'] as const,
}

export function useSchedule(fromUtc: string, toUtc: string, groupId?: string) {
  return useQuery({
    queryKey: scheduleKeys.range(fromUtc, toUtc, groupId),
    queryFn: () => scheduleApi.list(fromUtc, toUtc, groupId),
  })
}

export function useCreateSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSessionInput) => scheduleApi.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schedule'] })
    },
  })
}

export function useCreateSeries() {
  const queryClient = useQueryClient()

  return useMutation({
    // A whole season lands at once, so this is the call that most needs to report back how many
    // sessions were actually generated rather than just "saved".
    mutationFn: (input: CreateSeriesInput) => scheduleApi.createSeries(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schedule'] })
    },
  })
}

export function useCancelSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ sessionId, cancelWholeSeries }: { sessionId: string; cancelWholeSeries: boolean }) =>
      scheduleApi.cancel(sessionId, cancelWholeSeries),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['schedule'] })
    },
  })
}
