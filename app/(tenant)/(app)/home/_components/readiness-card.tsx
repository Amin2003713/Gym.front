'use client'

import { Activity, Loader2 } from '@/components/icons'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { getReadiness } from '@/app/(tenant)/_api/training-api'
import type { MemberReadiness } from '@/app/(tenant)/_model/training.types'
import { Button } from '@/components/ui/button'

const fa = (value: number) => value.toLocaleString('fa-IR')

const BAND_TONE: Record<string, string> = {
  high: 'bg-success/10 text-success',
  medium: 'bg-warning/10 text-warning',
  low: 'bg-destructive/10 text-destructive',
  unknown: 'bg-muted text-muted-foreground',
}

const STATE_TONE: Record<string, string> = {
  good: 'bg-success',
  watch: 'bg-warning',
  low: 'bg-destructive',
}

/**
 * The member's own readiness card: a coarse score built from the vitals they already log plus
 * recent training load. No vitals means an honest "not enough data" state, never a fake score.
 */
export function ReadinessCard() {
  const [data, setData] = useState<MemberReadiness | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    void getReadiness()
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="bg-card rounded-2xl border p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Activity className="text-primary size-4" aria-hidden />
            آمادگی امروز
          </h2>
          <p className="text-muted-foreground mt-0.5 text-[11px]">
            از خواب، انرژی، ضربان استراحت و بار تمرین — راهنمای سبک، نه تشخیص پزشکی.
          </p>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href="/measurements">ثبت اندازه‌گیری</Link>
        </Button>
      </div>

      {loading ? (
        <div className="text-muted-foreground flex h-16 items-center gap-2 text-xs">
          <Loader2 className="size-4 animate-spin" />
          در حال محاسبه…
        </div>
      ) : failed ? (
        <p className="text-muted-foreground text-xs leading-6">
          امتیاز آمادگی بارگیری نشد. بعداً دوباره سر بزن.
        </p>
      ) : data ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-3xl font-extrabold tabular-nums">
              {data.score != null ? fa(data.score) : '—'}
              {data.score != null && (
                <span className="text-muted-foreground text-xs font-medium"> از ۱۰۰</span>
              )}
            </p>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                BAND_TONE[data.band] ?? BAND_TONE.medium
              }`}
            >
              {data.label}
            </span>
          </div>

          {data.factors.length > 0 && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {data.factors.map((factor) => (
                <li key={factor.name} className="bg-muted/40 rounded-xl px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{factor.name}</span>
                    <span
                      className={`size-2.5 rounded-full ${
                        STATE_TONE[factor.state] ?? 'bg-muted-foreground'
                      }`}
                      aria-hidden
                    />
                  </div>
                  <p className="text-muted-foreground mt-0.5 text-[11px] leading-5">
                    {factor.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <p className="text-muted-foreground text-xs leading-6">{data.advice}</p>
        </div>
      ) : null}
    </section>
  )
}
