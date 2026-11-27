'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { attendanceApi } from './api'
import {
  AttendanceStatus,
  type AttendanceMarkInput,
  type SessionAttendance,
} from './types'

export const attendanceKeys = {
  session: (sessionId: string) => ['attendance', 'session', sessionId] as const,
}

export function useSessionAttendance(sessionId: string) {
  return useQuery({
    queryKey: attendanceKeys.session(sessionId),
    queryFn: () => attendanceApi.getSession(sessionId),
    enabled: Boolean(sessionId),
  })
}

/**
 * Writes marks and applies them optimistically, so the tap is instant on a bad connection.
 * Only the entries the server rejected are rolled back — never the whole batch, or one bad athlete
 * would erase the coach's work for the other nineteen.
 */
export function useMarkAttendance(sessionId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (marks: AttendanceMarkInput[]) => attendanceApi.mark(sessionId, marks),

    onMutate: async (marks) => {
      await queryClient.cancelQueries({ queryKey: attendanceKeys.session(sessionId) })

      const previous = queryClient.getQueryData<SessionAttendance>(
        attendanceKeys.session(sessionId),
      )

      if (previous) {
        const byAthlete = new Map(marks.map((mark) => [mark.athleteId, mark]))

        queryClient.setQueryData<SessionAttendance>(attendanceKeys.session(sessionId), {
          ...previous,
          roster: previous.roster.map((entry) => {
            const mark = byAthlete.get(entry.athleteId)
            return mark ? { ...entry, status: mark.status } : entry
          }),
        })
      }

      return { previous }
    },

    onError: (_error, _marks, context) => {
      if (context?.previous) {
        queryClient.setQueryData(attendanceKeys.session(sessionId), context.previous)
      }
    },

    onSuccess: (result) => {
      if (result.conflicts.length === 0) return

      // The server held a newer value; adopt it instead of arguing with another coach's device.
      const conflicted = new Map(result.conflicts.map((c) => [c.athleteId, c.serverStatus]))

      queryClient.setQueryData<SessionAttendance>(
        attendanceKeys.session(sessionId),
        (current) =>
          current
            ? {
                ...current,
                roster: current.roster.map((entry) => {
                  const status = conflicted.get(entry.athleteId)
                  return status === undefined ? entry : { ...entry, status }
                }),
              }
            : current,
      )
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: attendanceKeys.session(sessionId) })
    },
  })
}

/** Builds the payload for the marks that actually changed. */
export const toMarkInputs = (
  roster: SessionAttendance['roster'],
  changed: Map<string, AttendanceStatus>,
): AttendanceMarkInput[] => {
  const now = new Date().toISOString()

  return roster
    .filter((entry) => changed.has(entry.athleteId))
    .map((entry) => ({
      athleteId: entry.athleteId,
      status: changed.get(entry.athleteId)!,
      minutesPlayed: entry.minutesPlayed ?? null,
      recordedAtUtc: now,
      clientMutationId: crypto.randomUUID(),
    }))
}
