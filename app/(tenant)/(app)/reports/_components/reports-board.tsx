'use client'

import { Download, Loader2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { downloadCsv } from '@/features/reports/csv'
import {
  LoadBand,
  loadBandLabel,
  loadBandTone,
  ReadinessState,
  readinessLabel,
  readinessTone,
  type AttendanceTrendReport,
  type ParticipationReport,
  type ReadinessReport,
  type SquadLoadReport,
} from '@/features/reports/types'
import {
  useAttendanceTrend,
  useParticipation,
  useReadiness,
  useSquadLoad,
} from '@/features/reports/use-reports'
import { cn } from '@/lib/utils'
import { formatJalaliDate } from '@/utils/date'

const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
const fa = (value: number | string) => String(value).replace(/\d/g, (d) => FA[Number(d)])

type Tab = 'readiness' | 'attendance' | 'participation' | 'load'

const tabs: { key: Tab; label: string; hint: string }[] = [
  { key: 'readiness', label: 'آمادگی', hint: 'چه کسی فردا آماده است' },
  { key: 'attendance', label: 'روند حضور', hint: 'نرخ حضور در ۴ تا ۱۲ هفته' },
  { key: 'participation', label: 'مشارکت', hint: 'دقایق بازی و بازیکنان کم‌بازی' },
  { key: 'load', label: 'بار تمرین', hint: 'بار اخیر در برابر محدوده همیشگی' },
]

export function ReportsBoard() {
  const [groupId, setGroupId] = useState('')
  const [tab, setTab] = useState<Tab>('readiness')
  const [weeks, setWeeks] = useState(4)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <header className="mb-5">
        <h1 className="text-xl font-extrabold">گزارش‌های مربی</h1>
        <p className="text-muted-foreground mt-0.5 text-xs">
          همیشه از داده‌ای که ثبت شده ساخته می‌شود؛ چیزی تخمین زده نمی‌شود.
        </p>
      </header>

      <label className="mb-4 block">
        <span className="text-muted-foreground mb-1 block text-[11px] font-bold">گروه</span>
        <input
          value={groupId}
          onChange={(e) => setGroupId(e.target.value.trim())}
          placeholder="GUID گروه"
          dir="ltr"
          className="focus-visible:ring-ring w-full rounded-lg border border-border bg-card px-3 py-2 text-xs focus-visible:ring-2 focus-visible:outline-none"
        />
      </label>

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:grid-cols-4">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            aria-pressed={tab === item.key}
            className={cn(
              'focus-visible:ring-ring rounded-lg px-2 py-2 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none',
              tab === item.key ? 'bg-background shadow-sm' : 'text-muted-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {!groupId && (
        <p className="border-border text-muted-foreground rounded-2xl border border-dashed py-16 text-center text-sm">
          شناسه گروه را وارد کنید تا گزارش‌ها ساخته شوند.
        </p>
      )}

      {groupId && tab === 'readiness' && <ReadinessView groupId={groupId} />}

      {groupId && (tab === 'attendance' || tab === 'participation') && (
        <WeeksPicker weeks={weeks} onChange={setWeeks} />
      )}

      {groupId && tab === 'attendance' && <AttendanceView groupId={groupId} weeks={weeks} />}

      {groupId && tab === 'participation' && (
        <ParticipationView groupId={groupId} weeks={weeks} />
      )}

      {groupId && tab === 'load' && <LoadView groupId={groupId} />}
    </div>
  )
}

function WeeksPicker({ weeks, onChange }: { weeks: number; onChange: (weeks: number) => void }) {
  return (
    <div className="mb-3 flex items-center gap-1" role="group" aria-label="بازه گزارش">
      {[4, 8, 12].map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          aria-pressed={weeks === value}
          className={cn(
            'focus-visible:ring-ring rounded-lg border px-2.5 py-1 text-[11px] font-bold focus-visible:ring-2 focus-visible:outline-none',
            weeks === value
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border text-muted-foreground',
          )}
        >
          {fa(value)} هفته
        </button>
      ))}
    </div>
  )
}

function SectionCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('bg-card border-border rounded-2xl border p-4', className)}>
      {children}
    </div>
  )
}

function Loading() {
  return (
    <div className="grid place-items-center py-16">
      <Loader2 className="text-muted-foreground size-5 animate-spin" aria-label="بارگذاری" />
    </div>
  )
}

function Failed({ message }: { message: string }) {
  return (
    <p className="text-muted-foreground py-16 text-center text-sm" role="alert">
      {message}
    </p>
  )
}

function ExportButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border-border hover:bg-muted focus-visible:ring-ring flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold focus-visible:ring-2 focus-visible:outline-none"
    >
      <Download className="size-3.5" aria-hidden="true" />
      خروجی CSV
    </button>
  )
}

/* ---------- R1 ---------- */

function ReadinessView({ groupId }: { groupId: string }) {
  const { data, isLoading, isError } = useReadiness(groupId)

  if (isLoading) return <Loading />
  if (isError || !data) return <Failed message="گزارش آمادگی بارگذاری نشد." />

  const counts = {
    [ReadinessState.Available]: 0,
    [ReadinessState.Doubt]: 0,
    [ReadinessState.Out]: 0,
  }
  data.rows.forEach((row) => {
    counts[row.state] += 1
  })

  return (
    <ReadinessBody report={data} counts={counts} />
  )
}

function ReadinessBody({
  report,
  counts,
}: {
  report: ReadinessReport
  counts: Record<ReadinessState, number>
}) {
  const exportCsv = () =>
    downloadCsv(
      `readiness-${report.groupName}.csv`,
      ['نام', 'وضعیت', 'دلیل', 'چک‌این'],
      report.rows.map((row) => [
        row.fullName,
        readinessLabel[row.state],
        row.reason,
        row.latestWellnessLine ?? '',
      ]),
    )

  return (
    <div className="space-y-3">
      <SectionCard>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold">{report.groupName}</h2>
            <p className="text-muted-foreground mt-0.5 text-[11px]">
              {report.sessionId
                ? 'برای جلسه انتخاب‌شده'
                : 'برای جلسه بعدی گروه'}{' '}
              · ساخته‌شده {formatJalaliDate(report.generatedAtUtc, 'yyyy/MM/dd HH:mm')}
            </p>
          </div>
          <ExportButton onClick={exportCsv} />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Stat label="آماده" value={counts[ReadinessState.Available]} tone="text-success" />
          <Stat label="مشکوک" value={counts[ReadinessState.Doubt]} tone="text-warning" />
          <Stat label="غایب" value={counts[ReadinessState.Out]} tone="text-destructive" />
        </div>
      </SectionCard>

      {report.rows.length === 0 ? (
        <p className="text-muted-foreground py-12 text-center text-sm">
          عضوی در این گروه ثبت نشده است.
        </p>
      ) : (
        <ul className="space-y-2">
          {report.rows.map((row) => (
            <li key={row.athleteId} className="bg-card border-border rounded-xl border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{row.fullName}</p>
                  <p className="text-muted-foreground mt-0.5 text-[11px]">{row.reason}</p>
                  {row.latestWellnessLine && (
                    <p className="text-muted-foreground mt-1 text-[10px] tabular-nums">
                      {row.latestWellnessLine}
                    </p>
                  )}
                </div>

                <span
                  className={cn(
                    'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold',
                    readinessTone[row.state],
                  )}
                >
                  {readinessLabel[row.state]}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-muted-foreground text-[10px]">
        «آماده» یعنی هشدار ثبت‌شده‌ای وجود ندارد، نه تأیید پزشکی. تصمیم نهایی با مربی است.
      </p>
    </div>
  )
}

/* ---------- R2 ---------- */

function AttendanceView({ groupId, weeks }: { groupId: string; weeks: number }) {
  const { data, isLoading, isError } = useAttendanceTrend(groupId, weeks)

  if (isLoading) return <Loading />
  if (isError || !data) return <Failed message="گزارش حضور بارگذاری نشد." />

  return <AttendanceBody report={data} />
}

function AttendanceBody({ report }: { report: AttendanceTrendReport }) {
  const exportCsv = () =>
    downloadCsv(
      `attendance-${report.groupName}.csv`,
      ['نام', 'جلسه برگزارشده', 'حاضر', 'دیرکرد', 'غایب', 'موجه', 'نرخ', 'بازه قبل', 'تغییر'],
      report.athletes.map((row) => [
        row.fullName,
        row.heldSessions,
        row.present,
        row.late,
        row.absent,
        row.excused,
        row.rate,
        row.previousRate,
        row.delta ?? '—',
      ]),
    )

  const change = Math.round((report.squadRate - report.previousSquadRate) * 10) / 10

  return (
    <div className="space-y-3">
      <SectionCard>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold">{report.groupName}</h2>
            <p className="text-muted-foreground mt-0.5 text-[11px]">
              {fa(report.heldSessions)} جلسه برگزارشده ·{' '}
              {formatJalaliDate(report.fromUtc, 'd MMM')} تا{' '}
              {formatJalaliDate(report.toUtc, 'd MMM')}
            </p>
          </div>
          <ExportButton onClick={exportCsv} />
        </div>

        <div className="flex items-end gap-3">
          <p className="text-3xl font-extrabold tabular-nums">{fa(report.squadRate)}٪</p>
          <p
            className={cn(
              'mb-1 text-[11px] font-bold',
              change > 0 ? 'text-success' : change < 0 ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {change === 0
              ? 'بدون تغییر نسبت به بازه قبل'
              : `${change > 0 ? '+' : ''}${fa(change)} واحد نسبت به بازه قبل`}
          </p>
        </div>
      </SectionCard>

      <ul className="space-y-2">
        {report.athletes.map((row) => (
          <li key={row.athleteId} className="bg-card border-border rounded-xl border p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold">{row.fullName}</p>
              <p className="shrink-0 text-xs font-extrabold tabular-nums">{fa(row.rate)}٪</p>
            </div>

            <div className="bg-muted mt-2 h-1.5 w-full overflow-hidden rounded-full">
              <div
                className={cn(
                  'h-full rounded-full',
                  row.rate >= 75 ? 'bg-success' : row.rate >= 50 ? 'bg-warning' : 'bg-destructive',
                )}
                style={{ width: `${Math.min(100, row.rate)}%` }}
              />
            </div>

            <p className="text-muted-foreground mt-1.5 text-[10px] tabular-nums">
              {fa(row.present)} حاضر · {fa(row.late)} دیرکرد · {fa(row.absent)} غایب ·{' '}
              {fa(row.excused)} موجه
              {row.delta !== null && row.delta !== undefined && (
                <>
                  {' · '}
                  {row.delta > 0 ? '+' : ''}
                  {fa(row.delta)} نسبت به قبل
                </>
              )}
            </p>
          </li>
        ))}
      </ul>

      <p className="text-muted-foreground text-[10px]">
        غیبت موجه جدا شمرده می‌شود و در نرخ حضور به عنوان غیبت غیرموجه حساب نمی‌شود.
      </p>
    </div>
  )
}

/* ---------- R3 ---------- */

function ParticipationView({ groupId, weeks }: { groupId: string; weeks: number }) {
  const { data, isLoading, isError } = useParticipation(groupId, weeks)

  if (isLoading) return <Loading />
  if (isError || !data) return <Failed message="گزارش مشارکت بارگذاری نشد." />

  return <ParticipationBody report={data} />
}

function ParticipationBody({ report }: { report: ParticipationReport }) {
  const exportCsv = () =>
    downloadCsv(
      `participation-${report.groupName}.csv`,
      ['نام', 'جلسه حضور', 'دقیقه', 'سهم درصد', 'کم‌بازی'],
      report.rows.map((row) => [
        row.fullName,
        row.sessionsAttended,
        row.minutesPlayed,
        row.sharePercent,
        row.underPlayed ? 'بله' : 'خیر',
      ]),
    )

  const underPlayed = useMemo(() => report.rows.filter((row) => row.underPlayed), [report.rows])

  return (
    <div className="space-y-3">
      <SectionCard>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold">{report.groupName}</h2>
            <p className="text-muted-foreground mt-0.5 text-[11px]">
              {fa(report.sessionsInWindow)} جلسه · میانه {fa(report.medianMinutes)} دقیقه
            </p>
          </div>
          <ExportButton onClick={exportCsv} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Stat label="کل دقایق ثبت‌شده" value={report.totalMinutes} />
          <Stat label="بازیکن کم‌بازی" value={underPlayed.length} tone="text-warning" />
        </div>
      </SectionCard>

      <div className="bg-warning/10 text-warning rounded-xl px-3 py-2 text-[11px] font-bold">
        این گزارش فقط برای مربی است و نباید در دید والدین قرار بگیرد.
      </div>

      <ul className="space-y-2">
        {report.rows.map((row) => (
          <li key={row.athleteId} className="bg-card border-border rounded-xl border p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold">{row.fullName}</p>
              <p className="shrink-0 text-xs font-extrabold tabular-nums">
                {fa(row.minutesPlayed)}′
              </p>
            </div>

            <div className="bg-muted mt-2 h-1.5 w-full overflow-hidden rounded-full">
              <div
                className={cn('h-full rounded-full', row.underPlayed ? 'bg-warning' : 'bg-primary')}
                style={{ width: `${Math.min(100, row.sharePercent)}%` }}
              />
            </div>

            <p className="text-muted-foreground mt-1.5 text-[10px] tabular-nums">
              {fa(row.sessionsAttended)} جلسه حاضر · سهم {fa(row.sharePercent)}٪
              {row.note && <> · {row.note}</>}
            </p>
          </li>
        ))}
      </ul>

      <p className="text-muted-foreground text-[10px]">
        «کم‌بازی» یک نشانه برای گفتگو است، نه داوری درباره توانایی بازیکن.
      </p>
    </div>
  )
}

/* ---------- R4 ---------- */

function LoadView({ groupId }: { groupId: string }) {
  const { data, isLoading, isError } = useSquadLoad(groupId)

  if (isLoading) return <Loading />
  if (isError || !data) return <Failed message="گزارش بار تمرین بارگذاری نشد." />

  return <LoadBody report={data} />
}

function LoadBody({ report }: { report: SquadLoadReport }) {
  const exportCsv = () =>
    downloadCsv(
      `load-${report.groupName}.csv`,
      ['نام', 'بار ۷ روز', 'میانگین هفتگی ۲۸ روز', 'نسبت', 'بازه', 'توصیه'],
      report.rows.map((row) => [
        row.fullName,
        row.acuteLoad,
        row.chronicWeeklyAverage,
        row.acwr ?? '—',
        loadBandLabel[row.band],
        row.guidance,
      ]),
    )

  return (
    <div className="space-y-3">
      <SectionCard>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold">{report.groupName}</h2>
            <p className="text-muted-foreground mt-0.5 text-[11px]">
              بار ۷ روز اخیر در برابر میانگین ۲۸ روز ·{' '}
              {formatJalaliDate(report.generatedAtUtc, 'yyyy/MM/dd HH:mm')}
            </p>
          </div>
          <ExportButton onClick={exportCsv} />
        </div>

        <p className="text-muted-foreground text-[11px]">
          این گزارش احتمال مصدومیت را پیش‌بینی نمی‌کند. فقط نشان می‌دهد بار اخیر ورزشکار نسبت به
          محدوده همیشگی خودش کجاست.
        </p>
      </SectionCard>

      <ul className="space-y-2">
        {report.rows.map((row) => (
          <li key={row.athleteId} className="bg-card border-border rounded-xl border p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{row.fullName}</p>
                <p className="text-muted-foreground mt-0.5 text-[10px] tabular-nums">
                  {fa(row.acuteLoad)} واحد در {fa(row.sessionsInAcuteWindow)} جلسه · میانگین هفتگی{' '}
                  {fa(row.chronicWeeklyAverage)}
                  {row.acwr !== null && row.acwr !== undefined && (
                    <> · نسبت {fa(row.acwr.toFixed(2))}</>
                  )}
                </p>
              </div>

              <span
                className={cn(
                  'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold',
                  loadBandTone[row.band],
                )}
              >
                {loadBandLabel[row.band]}
              </span>
            </div>

            <p className="text-muted-foreground mt-1.5 text-[11px]">{row.guidance}</p>
          </li>
        ))}
      </ul>

      {report.rows.length === 0 && (
        <p className="text-muted-foreground py-10 text-center text-sm">
          برای این گروه بار تمرینی ثبت نشده است.
        </p>
      )}

      {report.unmeasuredAthletes.length > 0 && (
        <SectionCard className="bg-muted/50">
          <p className="mb-1 text-[11px] font-bold">
            بدون داده بار تمرین ({fa(report.unmeasuredAthletes.length)} نفر)
          </p>
          <p className="text-muted-foreground text-[11px]">
            {report.unmeasuredAthletes.join('، ')}
          </p>
          <p className="text-muted-foreground mt-1 text-[10px]">
            نبود داده «بار صفر» نیست؛ برای این افراد قضاوتی انجام نمی‌شود.
          </p>
        </SectionCard>
      )}

      <p className="text-muted-foreground text-[10px]">
        بازه‌ها بر پایه نسبت بار حاد به مزمن ساخته می‌شوند؛ یک قاعده تجربی برای گفتگو با مربی، نه
        یک معیار پیش‌بین.
      </p>
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="bg-muted/60 rounded-xl px-3 py-2">
      <p className={cn('text-lg font-extrabold tabular-nums', tone)}>{fa(value)}</p>
      <p className="text-muted-foreground text-[10px] font-bold">{label}</p>
    </div>
  )
}
