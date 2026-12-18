'use client'

import { ChevronLeft, ChevronRight, Loader2, Trophy } from '@/components/icons'
import { useCallback, useEffect, useState } from 'react'

import { getMonthlyRecap } from '@/app/(tenant)/_api/training-api'
import type { MonthlyRecap } from '@/app/(tenant)/_model/training.types'
import { Button } from '@/components/ui/button'

const fa = (value: number) => value.toLocaleString('fa-IR', { maximumFractionDigits: 1 })

const monthLabel = (year: number, month: number) =>
  new Intl.DateTimeFormat('fa-IR', { month: 'long', year: 'numeric' }).format(
    new Date(year, month - 1, 15),
  )

/**
 * The member's monthly recap: sessions, volume, records and weight change for one month. Every
 * value comes from the API; an empty month says so instead of inventing a story.
 */
export function MemberRecap() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [data, setData] = useState<MonthlyRecap | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    try {
      setData(await getMonthlyRecap(year, month))
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [year, month])

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const move = (delta: number) => {
    const next = new Date(year, month - 1 + delta, 15)
    setYear(next.getFullYear())
    setMonth(next.getMonth() + 1)
  }

  return (
    <div className="space-y-5" dir="rtl">
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">مرور ماه</h1>
        <p className="text-muted-foreground text-sm leading-6">
          خلاصه تمرین‌های ماه: جلسه‌ها، حجم، رکوردها و تغییر وزن.
        </p>
      </header>

      <section className="bg-card flex items-center justify-between gap-2 rounded-2xl border p-3 shadow-sm">
        <Button variant="outline" size="sm" onClick={() => move(-1)} aria-label="ماه قبل">
          <ChevronRight className="size-4" />
          ماه قبل
        </Button>
        <p className="text-sm font-extrabold">{monthLabel(year, month)}</p>
        <Button variant="outline" size="sm" onClick={() => move(1)} aria-label="ماه بعد">
          ماه بعد
          <ChevronLeft className="size-4" />
        </Button>
      </section>

      {loading ? (
        <div className="text-muted-foreground flex h-40 items-center justify-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" />
          در حال بارگیری…
        </div>
      ) : failed ? (
        <div className="bg-card rounded-2xl border p-6 text-center">
          <p className="text-sm font-semibold">مرور ماه بارگیری نشد</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
            تلاش دوباره
          </Button>
        </div>
      ) : data ? (
        data.sessions === 0 ? (
          <div className="bg-card flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
            <Trophy className="text-muted-foreground size-9 opacity-60" aria-hidden />
            <p className="text-sm font-semibold">در این ماه هنوز جلسه‌ای ثبت نشده</p>
            <p className="text-muted-foreground max-w-sm text-xs leading-6">
              بعد از اولین جلسهٔ تمرین در این ماه، خلاصه‌اش همین‌جا ساخته می‌شود.
            </p>
          </div>
        ) : (
          <>
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <RecapStat label="جلسه‌ها" value={fa(data.sessions)} />
              <RecapStat label="روزهای فعال" value={fa(data.activeDays)} />
              <RecapStat label="حجم کل" value={`${fa(Math.round(data.volumeKg))} kg`} />
              <RecapStat label="ست‌های کاری" value={fa(data.totalSets)} />
              <RecapStat label="رکورد شخصی" value={`${fa(data.personalRecords)} حرکت`} />
              <RecapStat
                label="میانگین جلسه"
                value={data.averageSessionMinutes != null ? `${fa(data.averageSessionMinutes)} دقیقه` : '—'}
              />
              <RecapStat
                label="تغییر وزن"
                value={
                  data.weightChangeKg != null
                    ? `${data.weightChangeKg > 0 ? '+' : '−'}${fa(Math.abs(data.weightChangeKg))} kg`
                    : '—'
                }
              />
              <RecapStat label="حرکت شاخص" value={data.topExerciseName ?? '—'} />
            </section>

            <section className="bg-card space-y-2 rounded-2xl border p-4 shadow-sm">
              <p className="text-muted-foreground text-xs font-semibold">عضلهٔ پرکار ماه</p>
              <p className="text-lg font-extrabold">{data.topMuscle ?? 'ثبت نشده'}</p>
              <p className="text-muted-foreground text-[11px] leading-5">
                بر اساس حجم تمرین حرکات همین ماه محاسبه شده است.
              </p>
            </section>
          </>
        )
      ) : null}
    </div>
  )
}

function RecapStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card rounded-2xl border p-4 shadow-sm">
      <p className="text-muted-foreground text-xs font-semibold">{label}</p>
      <p className="mt-1 truncate text-lg font-extrabold tabular-nums">{value}</p>
    </div>
  )
}
