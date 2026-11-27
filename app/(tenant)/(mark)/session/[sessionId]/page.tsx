'use client'

import { Check, ChevronRight, Loader2 } from 'lucide-react'
import { useParams } from 'next/navigation'
import { useMemo, useState } from 'react'

import {
  nextStatus,
  statusLabel,
  AttendanceStatus,
  type RosterEntry,
} from '@/features/attendance/types'
import {
  toMarkInputs,
  useMarkAttendance,
  useSessionAttendance,
} from '@/features/attendance/use-attendance'
import { cn } from '@/lib/utils'

const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
const fa = (value: number | string) => String(value).replace(/\d/g, (d) => FA[Number(d)])

/**
 * The 30-second screen. Everyone starts present, so the coach taps only the exceptions and the
 * common case is zero taps. Status cycles present → absent → late → present.
 */
export default function MarkAttendancePage() {
  const params = useParams<{ sessionId: string }>()
  const sessionId = params?.sessionId ?? ''

  const { data, isLoading, isError } = useSessionAttendance(sessionId)
  const markAttendance = useMarkAttendance(sessionId)

  const [overrides, setOverrides] = useState<Map<string, AttendanceStatus>>(new Map())
  const [saved, setSaved] = useState(false)

  const roster = useMemo(() => {
    if (!data) return []
    return data.roster.map((entry) => ({
      ...entry,
      status: overrides.get(entry.athleteId) ?? entry.status,
    }))
  }, [data, overrides])

  const counts = useMemo(() => {
    const tally = { present: 0, absent: 0, late: 0, excused: 0 }
    roster.forEach((entry) => {
      if (entry.status === AttendanceStatus.Present) tally.present++
      else if (entry.status === AttendanceStatus.Absent) tally.absent++
      else if (entry.status === AttendanceStatus.Late) tally.late++
      else tally.excused++
    })
    return tally
  }, [roster])

  const cycle = (entry: RosterEntry) => {
    const current = overrides.get(entry.athleteId) ?? entry.status
    const next = nextStatus(current)

    setOverrides((previous) => {
      const updated = new Map(previous)
      if (next === entry.status) updated.delete(entry.athleteId)
      else updated.set(entry.athleteId, next)
      return updated
    })

    setSaved(false)
  }

  const submit = () => {
    if (!data || overrides.size === 0) return

    markAttendance.mutate(toMarkInputs(roster, overrides), {
      onSuccess: () => {
        setSaved(true)
        setOverrides(new Map())
      },
    })
  }

  if (isLoading) {
    return (
      <div className="grid min-h-svh place-items-center">
        <Loader2 className="text-muted-foreground size-6 animate-spin" aria-label="در حال بارگذاری" />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="grid min-h-svh place-items-center p-6 text-center">
        <p className="text-muted-foreground text-sm">این جلسه پیدا نشد یا دسترسی ندارید.</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-3 px-4 pt-5 pb-2">
        <div className="min-w-0">
          <p className="text-muted-foreground text-xs font-semibold">{data.groupName}</p>
          <h1 className="truncate text-lg font-extrabold">{data.title}</h1>
        </div>
        <span className="bg-muted rounded-full px-3 py-1 text-xs font-bold tabular-nums">
          {fa(data.roster.length)} نفر
        </span>
      </header>

      <p className="text-muted-foreground px-4 pb-3 text-xs leading-6">
        همه حاضر ثبت شده‌اند. فقط کسانی را بزنید که غایب یا دیرکرده‌اند.
      </p>

      <div className="grid flex-1 grid-cols-4 content-start gap-1.5 px-4 pb-4">
        {roster.map((entry) => {
          const absent = entry.status === AttendanceStatus.Absent
          const late = entry.status === AttendanceStatus.Late
          const excused = entry.status === AttendanceStatus.Excused

          return (
            <button
              key={entry.athleteId}
              type="button"
              onClick={() => cycle(entry)}
              aria-pressed={entry.status !== AttendanceStatus.Present}
              aria-label={`${entry.fullName}، ${statusLabel[entry.status]}`}
              className={cn(
                'flex h-20 flex-col items-center justify-center gap-0.5 rounded-xl border-[1.5px] px-1 transition-colors',
                'focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none',
                absent && 'border-destructive bg-destructive/10 text-destructive',
                late && 'border-warning bg-warning/10 text-warning',
                excused && 'border-info bg-info/10 text-info',
                !absent && !late && !excused && 'bg-card hover:border-primary/40 border-border',
              )}
            >
              <span className="max-w-full truncate text-[11px] font-bold">
                {entry.fullName.split(' ')[0]}
              </span>
              <span className="text-muted-foreground max-w-full truncate text-[10px]">
                {entry.fullName.split(' ').slice(1).join(' ')}
              </span>
              {entry.status !== AttendanceStatus.Present && (
                <span className="text-[9px] font-extrabold">{statusLabel[entry.status]}</span>
              )}
            </button>
          )
        })}
      </div>

      <footer className="bg-background/95 sticky bottom-0 flex items-center gap-3 border-t px-4 py-3 backdrop-blur">
        <div className="flex-1">
          <p className="text-sm font-extrabold">{fa(counts.present)} حاضر</p>
          <p className="text-muted-foreground text-[11px]">
            {counts.absent || counts.late
              ? [counts.absent && `${fa(counts.absent)} غایب`, counts.late && `${fa(counts.late)} دیرکرد`]
                  .filter(Boolean)
                  .join(' · ')
              : 'بدون استثنا'}
          </p>
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={overrides.size === 0 || markAttendance.isPending}
          className={cn(
            'flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-bold transition-opacity',
            'bg-primary text-primary-foreground disabled:opacity-40',
          )}
        >
          {markAttendance.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : saved ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <ChevronRight className="size-4" aria-hidden="true" />
          )}
          {saved ? 'ثبت شد' : 'تأیید'}
        </button>
      </footer>
    </div>
  )
}
