import type {
  CompleteSessionResponse,
  ExerciseSearchResponse,
  HistoryResponse,
  RecentExerciseItem,
  RecentSessionNoteItem,
  SessionResponse,
  StartSessionResponse,
  WorkoutListItem,
  WorkoutSessionType,
} from '@/app/(tenant)/_model/workout.types'
import {
  createData,
  deleteData,
  readBlob,
  readData,
  updateData,
} from '@/core/http-service'
import { EXERCISE_LANGUAGE } from '@/lib/exercise-language'




const BASE = 'workout'

const query = (values: Record<string, string | number | undefined | null>) => {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '')
      params.set(key, String(value))
  })
  return params.toString()
}
export type StartWorkoutRequest = {
  mode: 'planned' | 'free'
  assignmentId: string | null
  planDayId: string | null
  title?: string | null
}

export const startWorkout = (payload: StartWorkoutRequest) =>
  createData<StartWorkoutRequest, StartSessionResponse>(BASE, payload)
export const getWorkout = (sessionId: string) =>
  readData<SessionResponse>(`${BASE}/${encodeURIComponent(sessionId)}`)
// type/status are numeric enum values both ways (see workout.types.ts).
export const listMyWorkouts = (
  type?: WorkoutSessionType | '',
  cursor?: string | null,
  pageSize = 20,
  memberId?: string | null,
) =>
  readData<
    | {
        items?: WorkoutListItem[]
        results?: WorkoutListItem[]
        nextCursor?: string | null
      }
    | WorkoutListItem[]
  >(`${BASE}/mine?${query({ type, cursor, pageSize, memberId })}`)
/** Staff dashboard: latest journal notes, read straight from completed workout sessions. */
export const listRecentMemberNotes = (take = 12) =>
  readData<RecentSessionNoteItem[]>(`${BASE}/recent-notes?take=${take}`)
export const updateWorkoutNotes = (sessionId: string, notes: string | null) =>
  updateData<
    { notes: string | null },
    { sessionId: string; notes: string | null }
  >(`${BASE}/${encodeURIComponent(sessionId)}/notes`, { notes })
export const addWorkoutExercise = (
  sessionId: string,
  payload: {
    exerciseId: string
    targetSets?: number
    targetRepsMin?: number
    targetRepsMax?: number
    targetRir?: number
  },
) =>
  createData<typeof payload, { exercise: unknown }>(
    `${BASE}/${encodeURIComponent(sessionId)}/exercises`,
    payload,
  )
export const removeWorkoutExercise = (sessionId: string, exerciseId: string) =>
  deleteData(
    `${BASE}/${encodeURIComponent(sessionId)}/exercises/${encodeURIComponent(exerciseId)}`,
  )
export const logWorkoutSets = (
  sessionId: string,
  payload: {
    sets: Array<{
      exerciseId: string
      planDayExerciseId?: string
      setNumber: number
      reps: number
      weightKg: number
      rir?: number
      rpe?: number
      isWarmup: boolean
      /** Set kind (Domain.Workouts.Enums.SetType). 1 = warm-up. */
      setType: number
      clientRequestId: string
      /** Measured rest before this set, and whether the member skipped the timer. */
      restSeconds?: number
      restSkipped?: boolean
    }>
  },
) =>
  createData<
    typeof payload,
    { results: Array<{ clientRequestId?: string; setId: string }> }
  >(`${BASE}/${encodeURIComponent(sessionId)}/sets`, payload)
export const completeWorkout = (sessionId: string) =>
  createData<Record<string, never>, CompleteSessionResponse>(
    `${BASE}/${encodeURIComponent(sessionId)}/complete`,
    {},
  )
export const abandonWorkout = (sessionId: string) =>
  createData<Record<string, never>, void>(
    `${BASE}/${encodeURIComponent(sessionId)}/abandon`,
    {},
  )
export const updateLoggedSet = (
  setId: string,
  payload: {
    reps: number
    weightKg: number
    rir?: number
    rpe?: number
    isWarmup: boolean
    setType: number
  },
) =>
  updateData<typeof payload, unknown>(
    `${BASE}/sets/${encodeURIComponent(setId)}`,
    payload,
  )
export const deleteLoggedSet = (setId: string) =>
  deleteData(`${BASE}/sets/${encodeURIComponent(setId)}`)

/** Downloads the member's training diary as CSV or JSON. */
export const exportWorkouts = (format: 'csv' | 'json') =>
  readBlob(`${BASE}/export?format=${encodeURIComponent(format)}`)

export interface WorkoutImportResult {
  importedSessions: number
  importedSets: number
  skippedSets: number
  unmatchedExercises: string[]
  warnings: string[]
}

/** Imports a Hevy, Strong, FitNotes or openGym CSV as completed free sessions. */
export const importWorkouts = (payload: {
  content: string
  format?: string | null
  fileName?: string | null
}) => createData<typeof payload, WorkoutImportResult>(`${BASE}/import`, payload)
export const listRecentExercises = (languageCode = EXERCISE_LANGUAGE) =>
  readData<RecentExerciseItem[]>(
    `${BASE}/exercises/recent?${query({ languageCode })}`,
  )
export const searchExercises = (filters: {
  query: string
  muscle?: string
  equipment?: string
  page?: number
  pageSize?: number
  languageCode?: string
}) =>
  readData<ExerciseSearchResponse>(
    `${BASE}/exercises/search?${query({
      page: 1,
      pageSize: 20,
      languageCode: EXERCISE_LANGUAGE,
      ...filters,
    })}`,
  )
export const getExerciseHistory = (
  exerciseId: string,
  cursor?: string | null,
  pageSize = 20,
) =>
  readData<HistoryResponse>(
    `${BASE}/exercises/${encodeURIComponent(exerciseId)}/history?${query({ cursor, pageSize })}`,
  )
export const getExerciseSuggestion = (exerciseId: string) =>
  readData<{
    suggestedWeightKg?: number
    suggestedReps?: number
    reason?: string
    confidence?: string
    source?: string
  }>(`${BASE}/exercises/${encodeURIComponent(exerciseId)}/suggestion`)
export interface NextSessionResponse {
  assignmentId?: string
  planId?: string
  planTitle?: string
  planDayId?: string
  dayNumber?: number
  dayName?: string
  exercises?: Array<{
    exerciseId: string
    exerciseName?: string
    targetSets?: number
    targetRepsMin?: number
    targetRepsMax?: number
    targetRir?: number
  }>
  [key: string]: unknown
}

export const getNextSession = (assignmentId: string) =>
  readData<NextSessionResponse>(
    `${BASE}/assignments/${encodeURIComponent(assignmentId)}/next-session`,
  )

/**
 * Detail of one exercise for the session runner: Persian instructions, the mapped muscles and
 * the media used as the step's demo. Details are cached by the caller per exercise id.
 */
export interface WorkoutExerciseDetail {
  id: string
  name: string
  instructions: Array<{ stepNumber: number; text: string }>
  muscles: Array<{ code: string; name: string; role: number }>
  media?: Array<{
    role: number
    order: number
    isPrimary: boolean
    asset?: {
      variants?: Array<{ variantName: string; url?: string | null }>
    } | null
  }>
}

export const getWorkoutExerciseDetail = (exerciseId: string) =>
  readData<WorkoutExerciseDetail>(
    `exercise/${encodeURIComponent(exerciseId)}?languageCode=${EXERCISE_LANGUAGE}`,
  )
