'use client'

import { useCallback, useEffect, useState } from 'react'

import { listMyWorkouts, updateWorkoutNotes } from '@/app/(tenant)/_api/workout-api'
import type { WorkoutListItem } from '@/app/(tenant)/_model/workout.types'
import { BookOpen, LoaderCircle } from '@/components/icons'
import { toast } from '@/lib/toast'

import { SessionMedia } from './session-media'

const fa = (value: number) => value.toLocaleString('fa-IR')

const dateFmt = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium',
})

const formatDate = (iso?: string | null) => {
  if (!iso) return 'بدون تاریخ'
  try {
    return dateFmt.format(new Date(iso))
  } catch {
    return iso
  }
}

const isCompleted = (status: WorkoutListItem['status']) => {
  if (status === null || status === undefined) return true

  const normalized = String(status).toLowerCase()
  return normalized === '2' || normalized === 'completed'
}

const normalize = (payload: unknown): WorkoutListItem[] => {
  if (Array.isArray(payload)) return payload as WorkoutListItem[]

  if (payload && typeof payload === 'object') {
    const record = payload as { items?: WorkoutListItem[]; results?: WorkoutListItem[] }
    return record.items ?? record.results ?? []
  }

  return []
}

/**
 * The training journal: every completed session with the note the member wrote about it. The note
 * is stored on the session itself, so it travels with the workout and shows up in the console too.
 */
export function MemberJournal() {
  const [sessions, setSessions] = useState<WorkoutListItem[]>([])
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const payload = await listMyWorkouts(undefined, null, 40)

        if (cancelled) return

        const completed = normalize(payload).filter((item) => isCompleted(item.status))

        setSessions(completed)
        setDrafts(
          Object.fromEntries(completed.map((item) => [item.id, item.notes ?? ''])),
        )
      } catch {
        if (!cancelled) setFailed(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => {
    setLoading(true)
    setFailed(false)
    setVersion((current) => current + 1)
  }, [])

  const save = async (sessionId: string) => {
    const value = (drafts[sessionId] ?? '').trim()

    setSavingId(sessionId)

    try {
      const saved = await updateWorkoutNotes(sessionId, value || null)

      setSessions((current) =>
        current.map((item) =>
          item.id === sessionId ? { ...item, notes: saved.notes ?? null } : item,
        ),
      )
      setDrafts((current) => ({ ...current, [sessionId]: saved.notes ?? '' }))

      toast.success('یادداشت جلسه ذخیره شد')
    } catch (error) {
      toast.error('ذخیرهٔ یادداشت ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">دفتر تمرین</h1>
        <p className="text-muted-foreground text-sm leading-6">
          هر جلسه یک یادداشت؛ چه حس بدنی، چه وزنهٔ بعدی. یادداشت روی همان جلسه ذخیره می‌شود و
          مربی هم آن را می‌بیند.
        </p>
      </header>

      {loading && (
        <div className="space-y-3" aria-hidden>
          {[0, 1, 2].map((row) => (
            <div key={row} className="bg-card animate-pulse space-y-3 rounded-2xl border p-4">
              <div className="bg-muted h-4 w-32 rounded" />
              <div className="bg-muted h-20 w-full rounded" />
            </div>
          ))}
        </div>
      )}

      {!loading && failed && (
        <div className="bg-card rounded-2xl border p-6 text-center">
          <p className="text-sm font-semibold">دفتر تمرین بارگیری نشد</p>
          <p className="text-muted-foreground mt-1 text-xs leading-6">
            اتصال اینترنت را بررسی کنید؛ اگر مشکل ادامه داشت با پشتیبانی تماس بگیرید.
          </p>
          <button
            type="button"
            onClick={reload}
            className="border-input mt-3 inline-flex h-10 items-center rounded-lg border px-4 text-sm font-semibold hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            تلاش دوباره
          </button>
        </div>
      )}

      {!loading && !failed && sessions.length === 0 && (
        <div className="bg-card flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
          <BookOpen className="text-muted-foreground size-9 opacity-60" aria-hidden />
          <p className="text-sm font-semibold">هنوز جلسه‌ای ثبت نشده</p>
          <p className="text-muted-foreground max-w-sm text-xs leading-6">
            بعد از اولین جلسهٔ تمرین، همین‌جا می‌توانی دربارهٔ آن بنویسی. یادداشت‌ها با خود جلسه
            می‌مانند.
          </p>
        </div>
      )}

      {!loading && !failed && sessions.length > 0 && (
        <ul className="space-y-3">
          {sessions.map((session) => {
            const draft = drafts[session.id] ?? ''
            const stored = session.notes ?? ''
            const dirty = draft.trim() !== stored.trim()
            const saving = savingId === session.id

            return (
              <li key={session.id} className="bg-card space-y-3 rounded-2xl border p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">
                      {session.title?.trim() || 'جلسهٔ تمرین'}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-[11px]">
                      {formatDate(session.completedAt ?? session.startedAt)}
                      {typeof session.totalSets === 'number' && session.totalSets > 0
                        ? ` · ${fa(session.totalSets)} ست`
                        : ''}
                      {typeof session.totalVolumeKg === 'number' && session.totalVolumeKg > 0
                        ? ` · ${fa(Math.round(session.totalVolumeKg))} کیلوگرم حجم`
                        : ''}
                    </p>
                  </div>

                  {dirty && (
                    <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                      ذخیره‌نشده
                    </span>
                  )}
                </div>

                <label className="block">
                  <span className="sr-only">یادداشت جلسه</span>
                  <textarea
                    value={draft}
                    onChange={(event) =>
                      setDrafts((current) => ({ ...current, [session.id]: event.target.value }))
                    }
                    rows={3}
                    maxLength={2000}
                    placeholder="مثلاً: پرس سینه سبک بود؛ جلسهٔ بعد ۲٫۵ کیلو اضافه کن."
                    className="border-input bg-background focus-visible:ring-ring w-full rounded-lg border px-3 py-2 text-sm leading-6 focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:outline-none"
                  />
                </label>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground text-[11px] tabular-nums">
                    {fa(draft.length)} / ۲۰۰۰
                  </span>
                  <button
                    type="button"
                    onClick={() => void save(session.id)}
                    disabled={!dirty || saving}
                    className="bg-primary text-primary-foreground inline-flex h-10 min-w-24 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold transition-colors hover:opacity-90 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? <LoaderCircle className="size-4 animate-spin" /> : null}
                    {saving ? 'در حال ذخیره…' : 'ذخیرهٔ یادداشت'}
                  </button>
                </div>

                <SessionMedia sessionId={session.id} />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
