'use client'

import { Download, LoaderCircle, RotateCcw, Upload } from '@/components/icons'
import { useRef, useState } from 'react'

import {
  getMeasurementSummary,
  listMyMeasurements,
} from '@/app/(tenant)/_api/training-api'
import {
  exportWorkouts,
  importWorkouts,
  listMyWorkouts,
} from '@/app/(tenant)/_api/workout-api'
import { START_TOUR_EVENT } from '@/app/(tenant)/_components/onboarding/onboarding-tour'
import { DEFAULT_PREFERENCES } from '@/app/(tenant)/_model/preferences'
import { Button } from '@/components/ui/button'
import { toast } from '@/lib/toast'

import type { PanelProps } from './types'

/** Raw view of the settings object plus the one-click return to defaults. */
export function AdvancedPanel({ draft, replace }: PanelProps) {
  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-xs leading-6">
        این همان چیزی است که با دکمه ذخیره به سرور می‌رود. اگر چیزی خراب شد، «بازگردانی پیش‌فرض»
        همه تنظیمات را به حالت اول برمی‌گرداند و بعد ذخیره کن.
      </p>

      <pre
        dir="ltr"
        className="bg-muted/50 max-h-72 overflow-auto rounded-xl p-3 text-[11px] leading-5"
      >
        {JSON.stringify(draft, null, 2)}
      </pre>

      <Button variant="outline" size="sm" onClick={() => replace(DEFAULT_PREFERENCES)}>
        <RotateCcw className="size-4" />
        بازگردانی پیش‌فرض
      </Button>
    </div>
  )
}

/** Everything the member has logged, as one JSON file they can keep or hand to a coach. */
export function DataPanel({ draft }: PanelProps) {
  const [exporting, setExporting] = useState<'json' | 'csv' | 'workout-json' | null>(null)
  const [importing, setImporting] = useState(false)
  const importRef = useRef<HTMLInputElement | null>(null)

  const saveBlob = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    link.click()
    URL.revokeObjectURL(url)
  }

  const download = async () => {
    setExporting('json')

    try {
      const [measurements, summary, workouts] = await Promise.all([
        listMyMeasurements(1, 365),
        getMeasurementSummary(),
        listMyWorkouts('', null, 100).catch(() => null),
      ])

      const payload = {
        exportedAt: new Date().toISOString(),
        preferences: draft,
        measurementSummary: summary,
        measurements,
        workouts,
      }

      saveBlob(
        new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
        `hamowj-data-${new Date().toISOString().slice(0, 10)}.json`,
      )

      toast.success('فایل داده‌ها آماده شد')
    } catch (error) {
      toast.error('دریافت داده‌ها ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setExporting(null)
    }
  }

  const exportDiary = async (format: 'csv' | 'json') => {
    setExporting(format === 'csv' ? 'csv' : 'workout-json')
    try {
      const blob = await exportWorkouts(format)
      saveBlob(blob, `hamowj-workouts-${new Date().toISOString().slice(0, 10)}.${format}`)
      toast.success(format === 'csv' ? 'فایل CSV تمرین‌ها آماده شد' : 'فایل JSON تمرین‌ها آماده شد')
    } catch (error) {
      toast.error('خروجی تمرین‌ها ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setExporting(null)
    }
  }

  const importCsv = async (file: File | null) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast.error('فقط فایل CSV پشتیبانی می‌شود')
      return
    }

    setImporting(true)
    try {
      const content = await file.text()
      const result = await importWorkouts({ content, fileName: file.name })
      const unmatched =
        result.unmatchedExercises.length > 0
          ? ` · ${result.unmatchedExercises.slice(0, 3).join('، ')}${result.unmatchedExercises.length > 3 ? ' و …' : ''} پیدا نشد`
          : ''
      toast.success(
        `${result.importedSessions.toLocaleString('fa-IR')} جلسه و ${result.importedSets.toLocaleString('fa-IR')} ست وارد شد${unmatched}`,
      )
    } catch (error) {
      toast.error('ورود فایل ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setImporting(false)
      if (importRef.current) importRef.current.value = ''
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-xs leading-6">
        فایل شامل جلسات تمرین، ست‌ها، اندازه‌گیری‌ها و تنظیمات توست. می‌توانی آن را نگه داری یا
        برای مربی بفرستی.
      </p>

      <div className="space-y-2">
        <p className="text-xs font-semibold">خروجی</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void download()} disabled={!!exporting}>
            <Download className="size-4" />
            {exporting === 'json' ? 'در حال آماده‌سازی…' : 'دریافت کامل JSON'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void exportDiary('csv')}
            disabled={!!exporting}
          >
            <Download className="size-4" />
            {exporting === 'csv' ? 'در حال آماده‌سازی…' : 'CSV تمرین‌ها'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void exportDiary('json')}
            disabled={!!exporting}
          >
            <Download className="size-4" />
            {exporting === 'workout-json' ? 'در حال آماده‌سازی…' : 'JSON تمرین‌ها'}
          </Button>
        </div>
      </div>

      <div className="space-y-2 border-t pt-3">
        <p className="text-xs font-semibold">ورود از اپ‌های دیگر</p>
        <p className="text-muted-foreground text-[11px] leading-5">
          خروجی CSV اپ‌های Hevy، Strong، FitNotes یا openGym را انتخاب کن. ست‌ها به‌عنوان جلسه‌های
          آزاد تکمیل‌شده وارد می‌شوند و حرکت‌های ناشناس جدا گزارش می‌شوند.
        </p>
        <input
          ref={importRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          id="workout-import-csv"
          onChange={(event) => void importCsv(event.target.files?.[0] ?? null)}
        />
        <Button asChild variant="outline" size="sm" disabled={importing}>
          <label htmlFor="workout-import-csv" className="cursor-pointer">
            {importing ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}
            {importing ? 'در حال ورود…' : 'انتخاب فایل CSV'}
          </label>
        </Button>
      </div>
    </div>
  )
}

/** Static facts about the app; no settings are edited here. */
export function AboutPanel() {
  return (
    <div className="space-y-3 text-sm leading-7">
      <p>
        <span className="font-bold">هم‌اوج</span> دفترچه تمرین و همراه برنامه‌ریزی توست: کتابخانه
        حرکات، برنامه هفتگی، ثبت ست‌ها، تحلیل عضلات و اندازه‌گیری بدن در یک جا.
      </p>
      <p className="text-muted-foreground text-xs leading-6">
        داده‌های تمرین در پایگاه‌داده همین باشگاه نگه‌داری می‌شود؛ مربی فقط چیزهایی را می‌بیند که
        برای نوشتن برنامه لازم است. برای پیشنهاد یا مشکل با مربی باشگاه حرف بزن.
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))}
      >
        <RotateCcw className="size-4" />
        نمایش دوباره راهنمای صفحه
      </Button>

      <p className="text-muted-foreground text-xs">نسخه ۱.۰</p>
    </div>
  )
}
