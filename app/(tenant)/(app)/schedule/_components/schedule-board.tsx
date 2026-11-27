'use client'

import { CalendarPlus, ChevronLeft, ChevronRight, Loader2, MapPin, X } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'

import {
  kindLabel,
  SessionKind,
  SessionStatus,
  weekdayLabels,
  Weekday,
  type ScheduleItem,
} from '@/features/schedule/types'
import {
  useCancelSession,
  useCreateSeries,
  useCreateSession,
  useSchedule,
} from '@/features/schedule/use-schedule'
import { cn } from '@/lib/utils'
import { formatJalaliDate } from '@/utils/date'

const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
const fa = (value: number | string) => String(value).replace(/\d/g, (d) => FA[Number(d)])

const dayKey = (iso: string) => iso.slice(0, 10)
const timeOf = (iso: string) => new Date(iso).toISOString().slice(11, 16)

export function ScheduleBoard() {
  const [weekOffset, setWeekOffset] = useState(0)
  const [sheetOpen, setSheetOpen] = useState(false)

  const range = useMemo(() => {
    const start = new Date()
    start.setUTCHours(0, 0, 0, 0)
    start.setUTCDate(start.getUTCDate() + weekOffset * 7)

    const end = new Date(start)
    end.setUTCDate(end.getUTCDate() + 7)

    return { from: start.toISOString(), to: end.toISOString(), start }
  }, [weekOffset])

  const { data, isLoading, isError } = useSchedule(range.from, range.to)

  const grouped = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>()
    ;(data ?? []).forEach((item) => {
      const key = dayKey(item.startsAtUtc)
      const bucket = map.get(key)
      if (bucket) bucket.push(item)
      else map.set(key, [item])
    })
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [data])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <header className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">برنامه هفته</h1>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {formatJalaliDate(range.start, 'd MMMM yyyy')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="bg-primary text-primary-foreground flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold"
        >
          <CalendarPlus className="size-4" aria-hidden="true" />
          جلسه جدید
        </button>
      </header>

      <nav className="mb-4 flex items-center justify-between" aria-label="تغییر هفته">
        <button
          type="button"
          onClick={() => setWeekOffset((w) => w - 1)}
          className="border-border hover:bg-muted rounded-lg border p-2"
          aria-label="هفته قبل"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setWeekOffset(0)}
          className="text-muted-foreground text-xs font-bold hover:underline"
        >
          این هفته
        </button>

        <button
          type="button"
          onClick={() => setWeekOffset((w) => w + 1)}
          className="border-border hover:bg-muted rounded-lg border p-2"
          aria-label="هفته بعد"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
      </nav>

      {isLoading && (
        <div className="grid place-items-center py-16">
          <Loader2 className="text-muted-foreground size-5 animate-spin" aria-label="بارگذاری" />
        </div>
      )}

      {isError && (
        <p className="text-muted-foreground py-16 text-center text-sm">
          برنامه بارگذاری نشد. اتصال را بررسی کنید.
        </p>
      )}

      {!isLoading && !isError && grouped.length === 0 && (
        <div className="border-border rounded-2xl border border-dashed py-16 text-center">
          <p className="text-sm font-bold">این هفته جلسه‌ای ثبت نشده</p>
          <p className="text-muted-foreground mt-1 text-xs">با «جلسه جدید» یک تمرین یا سری تکرارشونده بسازید.</p>
        </div>
      )}

      <div className="space-y-5">
        {grouped.map(([day, items]) => (
          <section key={day}>
            <h2 className="text-muted-foreground mb-2 text-xs font-extrabold">
              {formatJalaliDate(new Date(day), 'EEEE d MMMM')}
            </h2>

            <ul className="space-y-2">
              {items.map((item) => (
                <ScheduleRow key={item.sessionId} item={item} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {sheetOpen && <CreateSheet onClose={() => setSheetOpen(false)} />}
    </div>
  )
}

function ScheduleRow({ item }: { item: ScheduleItem }) {
  const cancel = useCancelSession()
  const [confirming, setConfirming] = useState(false)
  const cancelled = item.status === SessionStatus.Cancelled

  return (
    <li
      className={cn(
        'bg-card border-border rounded-xl border p-3 transition-opacity',
        cancelled && 'opacity-60',
      )}
    >
      <div className="flex items-start gap-3">
        <div className="w-12 shrink-0 text-center">
          <p className="text-sm font-extrabold tabular-nums">{fa(timeOf(item.startsAtUtc))}</p>
          <p className="text-muted-foreground text-[10px]">{fa(item.durationMinutes)}′</p>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className={cn('truncate text-sm font-bold', cancelled && 'line-through')}>
              {item.title}
            </p>
            <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px] font-bold">
              {kindLabel[item.kind]}
            </span>
            {cancelled && (
              <span className="bg-destructive/10 text-destructive rounded px-1.5 py-0.5 text-[10px] font-bold">
                لغو
              </span>
            )}
          </div>

          <p className="text-muted-foreground mt-0.5 truncate text-[11px]">
            {item.groupName}
            {item.location && (
              <>
                {' · '}
                <MapPin className="mb-0.5 inline size-3" aria-hidden="true" />
                {item.location}
              </>
            )}
          </p>

          <div className="mt-1.5 flex items-center gap-2 text-[10px]">
            <span className="bg-success/10 text-success rounded px-1.5 py-0.5 font-bold">
              {fa(item.goingCount)} می‌آیند
            </span>
            <span className="text-muted-foreground">{fa(item.rosterCount)} نفر در گروه</span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          <Link
            href={`/session/${item.sessionId}`}
            className="border-border hover:bg-muted rounded-lg border px-2.5 py-1 text-[11px] font-bold"
          >
            حضور
          </Link>

          {!cancelled &&
            (confirming ? (
              <button
                type="button"
                onClick={() =>
                  cancel.mutate({ sessionId: item.sessionId, cancelWholeSeries: false })
                }
                disabled={cancel.isPending}
                className="text-destructive text-[11px] font-bold"
              >
                {cancel.isPending ? '...' : 'مطمئنم'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="text-muted-foreground hover:text-destructive text-[11px]"
              >
                لغو
              </button>
            ))}
        </div>
      </div>
    </li>
  )
}

function CreateSheet({ onClose }: { onClose: () => void }) {
  const createOne = useCreateSession()
  const createSeries = useCreateSeries()

  const [mode, setMode] = useState<'single' | 'series'>('single')
  const [title, setTitle] = useState('')
  const [groupId, setGroupId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('18:00')
  const [duration, setDuration] = useState(90)
  const [location, setLocation] = useState('')
  const [days, setDays] = useState<number>(Weekday.Tuesday | Weekday.Thursday)
  const [intervalWeeks, setIntervalWeeks] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const startsAtUtc = date && time ? new Date(`${date}T${time}:00Z`).toISOString() : ''

  const submit = () => {
    setError(null)

    if (!groupId || !title.trim() || !startsAtUtc) {
      setError('گروه، عنوان و زمان لازم است.')
      return
    }

    const onError = (e: unknown) =>
      setError(e instanceof Error ? e.message : 'ثبت نشد. دوباره تلاش کنید.')

    if (mode === 'single') {
      createOne.mutate(
        {
          groupId,
          title: title.trim(),
          kind: SessionKind.Training,
          startsAtUtc,
          durationMinutes: duration,
          location: location || null,
        },
        { onSuccess: onClose, onError },
      )
      return
    }

    createSeries.mutate(
      {
        groupId,
        title: title.trim(),
        kind: SessionKind.Training,
        daysOfWeek: days,
        startsOnUtc: startsAtUtc,
        durationMinutes: duration,
        intervalWeeks,
        location: location || null,
        timeZoneId: 'Asia/Tehran',
      },
      { onSuccess: onClose, onError },
    )
  }

  const busy = createOne.isPending || createSeries.isPending

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="جلسه جدید"
        className="bg-background max-h-[90svh] w-full max-w-md overflow-y-auto rounded-t-2xl p-4 sm:rounded-2xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold">جلسه جدید</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="p-1">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-muted mb-3 grid grid-cols-2 gap-1 rounded-lg p-1">
          {(['single', 'series'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md py-1.5 text-xs font-bold transition-colors',
                mode === m ? 'bg-background shadow-sm' : 'text-muted-foreground',
              )}
            >
              {m === 'single' ? 'یک جلسه' : 'برنامه فصلی'}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          <Field label="عنوان">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="تمرین تاکتیکی"
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </Field>

          <Field label="شناسه گروه">
            <input
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="GUID گروه"
              dir="ltr"
              className="w-full rounded-lg border px-3 py-2 text-xs"
            />
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label="تاریخ شروع">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                dir="ltr"
                className="w-full rounded-lg border px-2 py-2 text-xs"
              />
            </Field>

            <Field label="ساعت (UTC)">
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                dir="ltr"
                className="w-full rounded-lg border px-2 py-2 text-xs"
              />
            </Field>
          </div>

          {mode === 'series' && (
            <>
              <Field label="روزهای هفته">
                <div className="flex flex-wrap gap-1">
                  {weekdayLabels.map(({ value, label }) => {
                    const active = (days & value) !== 0
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() =>
                          setDays((current) =>
                            active ? current & ~value : current | value,
                          )
                        }
                        className={cn(
                          'rounded-md border px-2 py-1 text-[11px] font-bold',
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'border-border',
                        )}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </Field>

              <Field label="هر چند هفته">
                <select
                  value={intervalWeeks}
                  onChange={(e) => setIntervalWeeks(Number(e.target.value))}
                  className="w-full rounded-lg border px-2 py-2 text-xs"
                >
                  <option value={1}>هر هفته</option>
                  <option value={2}>یک هفته در میان</option>
                </select>
              </Field>
            </>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Field label="مدت (دقیقه)">
              <input
                type="number"
                min={10}
                max={600}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                dir="ltr"
                className="w-full rounded-lg border px-2 py-2 text-xs"
              />
            </Field>

            <Field label="محل">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="زمین شماره ۲"
                className="w-full rounded-lg border px-2 py-2 text-xs"
              />
            </Field>
          </div>
        </div>

        {error && <p className="text-destructive mt-2 text-xs font-bold">{error}</p>}

        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="bg-primary text-primary-foreground mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold disabled:opacity-50"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {mode === 'single' ? 'ثبت جلسه' : 'ساخت برنامه'}
        </button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-muted-foreground mb-1 block text-[11px] font-bold">{label}</span>
      {children}
    </label>
  )
}
