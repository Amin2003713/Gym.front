'use client'

import { useMemo, useState } from 'react'

import {
  bmi,
  bmiBand,
  basalMetabolicRate,
  dotsScore,
  estimatedOneRepMax,
  ffmi,
  loadForEffort,
  macroSplit,
  maintenanceCalories,
  navyBodyFat,
  platesPerSide,
  proteinRange,
  warmupSets,
  waterTargetLitres,
  wilksScore,
  type Sex,
} from '@/lib/fitness-formulas'
import { cn } from '@/lib/utils'

const fa = (value: number, digits = 1) =>
  new Intl.NumberFormat('fa-IR', { maximumFractionDigits: digits }).format(
    Number.isFinite(value) ? value : 0,
  )

const TOOLS = [
  { id: 'rm', label: '۱RM', hint: 'بیشترین وزنی که یک بار می‌توانی بلند کنی' },
  { id: 'rpe', label: 'وزن RPE', hint: 'وزن مناسب برای تکرار و شدت هدف' },
  { id: 'warmup', label: 'گرم‌کردن', hint: 'پله‌های گرم‌کردن تا ست کاری' },
  { id: 'plate', label: 'صفحه‌ها', hint: 'صفحه‌های هر طرف هالتر' },
  { id: 'bmi', label: 'BMI', hint: 'شاخص توده بدنی' },
  { id: 'bf', label: 'چربی بدن', hint: 'درصد چربی با متر (روش نیروی دریایی)' },
  { id: 'ffmi', label: 'FFMI', hint: 'شاخص توده بدون چربی' },
  { id: 'cal', label: 'کالری', hint: 'کالری نگهدارنده و درشت‌مغذی‌ها' },
  { id: 'protein', label: 'پروتئین', hint: 'پروتئین روزانه' },
  { id: 'water', label: 'آب', hint: 'آب روزانه' },
  { id: 'dots', label: 'امتیاز DOTS', hint: 'مقایسه قدرت مستقل از وزن بدن' },
  { id: 'wilks', label: 'Wilks', hint: 'امتیاز قدرت پاورلیفتینگ' },
] as const

type ToolId = (typeof TOOLS)[number]['id']

/* --------------------------------- controls -------------------------------- */

function Field({
  label,
  unit,
  value,
  onChange,
  step = '0.5',
  inputMode = 'decimal',
}: {
  label: string
  unit?: string
  value: string
  onChange: (value: string) => void
  step?: string
  inputMode?: 'decimal' | 'numeric'
}) {
  return (
    <label className="block">
      <span className="text-muted-foreground text-[11px]">{label}</span>
      <div className="mt-1 flex items-center gap-1.5">
        <input
          inputMode={inputMode}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="—"
          className="border-input bg-background h-10 w-full rounded-lg border px-3 text-sm tabular-nums"
        />
        {unit && <span className="text-muted-foreground w-10 shrink-0 text-[11px]">{unit}</span>}
      </div>
    </label>
  )
}

function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: ReadonlyArray<{ value: T; label: string }>
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div>
      <span className="text-muted-foreground text-[11px]">{label}</span>
      <div className="bg-muted mt-1 inline-flex w-full gap-1 rounded-lg p-1" role="group">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors',
              option.value === value
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Result({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="bg-muted/40 rounded-xl border p-3">
      <p className="text-muted-foreground text-[11px]">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
      {hint && <p className="text-muted-foreground mt-1 text-[11px] leading-5">{hint}</p>}
    </div>
  )
}

const num = (value: string) => {
  const parsed = Number(value.replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : 0
}

/* ---------------------------------- tools --------------------------------- */

function OneRepMaxTool() {
  const [weight, setWeight] = useState('80')
  const [reps, setReps] = useState('5')
  const max = estimatedOneRepMax(num(weight), num(reps))
  const percentages = [95, 90, 85, 80, 75, 70]

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="وزن ست" unit="kg" value={weight} onChange={setWeight} />
        <Field label="تعداد تکرار" unit="تکرار" value={reps} onChange={setReps} inputMode="numeric" />
      </div>
      <Result label="حداکثر تکرار (تخمینی)" value={`${fa(max)} kg`} />
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {percentages.map((percent) => (
          <li key={percent} className="rounded-lg border px-3 py-2 text-sm">
            <span className="text-muted-foreground text-[11px]">{fa(percent, 0)}٪</span>
            <p className="font-semibold tabular-nums">{fa((max * percent) / 100)} kg</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function RpeTool() {
  const [max, setMax] = useState('100')
  const [reps, setReps] = useState('5')
  const [rpe, setRpe] = useState('8')
  const weight = loadForEffort(num(max), num(reps), num(rpe))

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="۱RM" unit="kg" value={max} onChange={setMax} />
        <Field label="تکرار هدف" unit="تکرار" value={reps} onChange={setReps} inputMode="numeric" />
        <Field label="RPE هدف" unit="۱–۱۰" value={rpe} onChange={setRpe} />
      </div>
      <Result
        label="وزن پیشنهادی"
        value={`${fa(weight)} kg`}
        hint="RPE ۱۰ یعنی تا ناتوانی؛ RPE ۸ یعنی دو تکرار در ذخیره."
      />
    </div>
  )
}

function WarmupTool() {
  const [working, setWorking] = useState('100')
  const sets = warmupSets(num(working))

  return (
    <div className="space-y-4">
      <Field label="وزن ست کاری" unit="kg" value={working} onChange={setWorking} />
      <ol className="divide-y rounded-xl border">
        {sets.map((set) => (
          <li key={set.percent} className="flex items-center justify-between px-3 py-2 text-sm">
            <span className="text-muted-foreground">{fa(set.percent, 0)}٪</span>
            <span className="font-semibold tabular-nums">{fa(set.weightKg)} kg</span>
            <span className="text-muted-foreground text-[11px]">{fa(set.reps, 0)} تکرار</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function PlateTool() {
  const [total, setTotal] = useState('100')
  const [bar, setBar] = useState('20')
  const { plates, leftoverKg } = platesPerSide(num(total), num(bar))
  const perSide = plates.reduce((sum, plate) => sum + plate, 0)

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="وزن کل" unit="kg" value={total} onChange={setTotal} />
        <Field label="وزن هالتر" unit="kg" value={bar} onChange={setBar} />
      </div>
      <Result
        label="هر طرف"
        value={plates.length ? plates.map((plate) => fa(plate)).join(' + ') : 'فقط هالتر'}
        hint={`مجموع هر طرف ${fa(perSide)} kg`}
      />
      {leftoverKg > 0 && (
        <p className="text-[11px] leading-5 text-amber-700 dark:text-amber-400">
          {fa(leftoverKg, 2)} kg با صفحه‌های استاندارد قابل بارگذاری نیست.
        </p>
      )}
    </div>
  )
}

function BmiTool() {
  const [weight, setWeight] = useState('80')
  const [height, setHeight] = useState('180')
  const value = bmi(num(weight), num(height))

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="وزن" unit="kg" value={weight} onChange={setWeight} />
        <Field label="قد" unit="cm" value={height} onChange={setHeight} />
      </div>
      <Result label="شاخص توده بدنی" value={fa(value)} hint={bmiBand(value)} />
    </div>
  )
}

function BodyFatTool() {
  const [sex, setSex] = useState<Sex>('male')
  const [height, setHeight] = useState('180')
  const [neck, setNeck] = useState('38')
  const [waist, setWaist] = useState('85')
  const [hip, setHip] = useState('95')
  const value = navyBodyFat(sex, num(height), num(neck), num(waist), sex === 'female' ? num(hip) : 0)

  return (
    <div className="space-y-4">
      <Segmented
        label="جنسیت"
        value={sex}
        onChange={setSex}
        options={[
          { value: 'male', label: 'مرد' },
          { value: 'female', label: 'زن' },
        ]}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="قد" unit="cm" value={height} onChange={setHeight} />
        <Field label="گردن" unit="cm" value={neck} onChange={setNeck} />
        <Field label="کمر" unit="cm" value={waist} onChange={setWaist} />
        {sex === 'female' && <Field label="باسن" unit="cm" value={hip} onChange={setHip} />}
      </div>
      <Result
        label="درصد چربی بدن"
        value={`${fa(value)}٪`}
        hint="اندازه‌گیری با متر، صبح و ناشتا، دقیق‌تر است."
      />
    </div>
  )
}

function FfmiTool() {
  const [weight, setWeight] = useState('80')
  const [height, setHeight] = useState('180')
  const [bodyFat, setBodyFat] = useState('15')
  const result = ffmi(num(weight), num(height), num(bodyFat))

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="وزن" unit="kg" value={weight} onChange={setWeight} />
        <Field label="قد" unit="cm" value={height} onChange={setHeight} />
        <Field label="چربی بدن" unit="٪" value={bodyFat} onChange={setBodyFat} />
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Result label="FFMI" value={fa(result.raw)} />
        <Result label="نرمال‌شده" value={fa(result.normalized)} />
        <Result label="جرم بدون چربی" value={`${fa(result.leanKg)} kg`} />
      </div>
    </div>
  )
}

const ACTIVITY_OPTIONS = [
  { value: 1.2, label: 'بی‌تحرک' },
  { value: 1.375, label: 'کم' },
  { value: 1.55, label: 'متوسط' },
  { value: 1.725, label: 'زیاد' },
  { value: 1.9, label: 'بسیار زیاد' },
] as const

function CaloriesTool() {
  const [sex, setSex] = useState<Sex>('male')
  const [weight, setWeight] = useState('80')
  const [height, setHeight] = useState('180')
  const [age, setAge] = useState('30')
  const [activity, setActivity] = useState<number>(1.55)

  const bmr = basalMetabolicRate(sex, num(weight), num(height), num(age))
  const maintenance = maintenanceCalories(bmr, activity)
  const macros = macroSplit(maintenance, num(weight))

  return (
    <div className="space-y-4">
      <Segmented
        label="جنسیت"
        value={sex}
        onChange={setSex}
        options={[
          { value: 'male', label: 'مرد' },
          { value: 'female', label: 'زن' },
        ]}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="وزن" unit="kg" value={weight} onChange={setWeight} />
        <Field label="قد" unit="cm" value={height} onChange={setHeight} />
        <Field label="سن" unit="سال" value={age} onChange={setAge} inputMode="numeric" />
      </div>
      <Segmented
        label="سطح فعالیت"
        value={activity}
        onChange={setActivity}
        options={ACTIVITY_OPTIONS}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <Result label="سوخت‌وساز پایه" value={`${fa(bmr, 0)} kcal`} />
        <Result label="کالری نگهدارنده" value={`${fa(maintenance, 0)} kcal`} />
      </div>
      <ul className="grid grid-cols-3 gap-2">
        <li className="rounded-lg border px-3 py-2 text-center text-sm">
          <span className="text-muted-foreground text-[11px]">پروتئین</span>
          <p className="font-semibold tabular-nums">{fa(macros.proteinG, 0)} g</p>
        </li>
        <li className="rounded-lg border px-3 py-2 text-center text-sm">
          <span className="text-muted-foreground text-[11px]">چربی</span>
          <p className="font-semibold tabular-nums">{fa(macros.fatG, 0)} g</p>
        </li>
        <li className="rounded-lg border px-3 py-2 text-center text-sm">
          <span className="text-muted-foreground text-[11px]">کربوهیدرات</span>
          <p className="font-semibold tabular-nums">{fa(macros.carbsG, 0)} g</p>
        </li>
      </ul>
    </div>
  )
}

function ProteinTool() {
  const [weight, setWeight] = useState('80')
  const range = proteinRange(num(weight))

  return (
    <div className="space-y-4">
      <Field label="وزن بدن" unit="kg" value={weight} onChange={setWeight} />
      <Result
        label="پروتئین روزانه"
        value={`${fa(range.minG, 0)}–${fa(range.maxG, 0)} g`}
        hint="۱٫۶ تا ۲٫۲ گرم به ازای هر کیلوگرم؛ برای عضله‌سازی کافی است."
      />
    </div>
  )
}

function WaterTool() {
  const [weight, setWeight] = useState('80')
  const [hours, setHours] = useState('1')
  const litres = waterTargetLitres(num(weight), num(hours))

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="وزن بدن" unit="kg" value={weight} onChange={setWeight} />
        <Field label="ساعت تمرین" unit="ساعت" value={hours} onChange={setHours} />
      </div>
      <Result
        label="آب روزانه"
        value={`${fa(litres, 2)} لیتر`}
        hint="۳۵ میلی‌لیتر به ازای هر کیلوگرم، به‌علاوهٔ نیم لیتر برای هر ساعت تمرین."
      />
    </div>
  )
}

function StrengthScoreTool({ kind }: { kind: 'dots' | 'wilks' }) {
  const [sex, setSex] = useState<Sex>('male')
  const [bodyweight, setBodyweight] = useState('80')
  const [squat, setSquat] = useState('140')
  const [bench, setBench] = useState('100')
  const [deadlift, setDeadlift] = useState('180')

  const total = num(squat) + num(bench) + num(deadlift)
  const score = useMemo(
    () =>
      kind === 'dots'
        ? dotsScore(sex, num(bodyweight), total)
        : wilksScore(sex, num(bodyweight), total),
    [kind, sex, bodyweight, total],
  )

  return (
    <div className="space-y-4">
      <Segmented
        label="جنسیت"
        value={sex}
        onChange={setSex}
        options={[
          { value: 'male', label: 'مرد' },
          { value: 'female', label: 'زن' },
        ]}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="وزن بدن" unit="kg" value={bodyweight} onChange={setBodyweight} />
        <Field label="اسکوات" unit="kg" value={squat} onChange={setSquat} />
        <Field label="پرس سینه" unit="kg" value={bench} onChange={setBench} />
        <Field label="ددلیفت" unit="kg" value={deadlift} onChange={setDeadlift} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Result label="مجموع سه حرکت" value={`${fa(total)} kg`} />
        <Result label={kind === 'dots' ? 'امتیاز DOTS' : 'امتیاز Wilks'} value={fa(score)} />
      </div>
    </div>
  )
}

/* ---------------------------------- page ---------------------------------- */

export function MemberTools() {
  const [active, setActive] = useState<ToolId>('rm')
  const tool = TOOLS.find((item) => item.id === active) ?? TOOLS[0]

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">ابزارها</h1>
        <p className="text-muted-foreground text-sm leading-6">
          دوازده ماشین‌حساب تمرینی و بدنی؛ همه روی دستگاه خودت، بدون ارسال چیزی.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {TOOLS.map((item) => {
          const selected = item.id === active

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setActive(item.id)}
              className={cn(
                'rounded-xl border p-3 text-right transition-colors',
                selected
                  ? 'border-primary/50 bg-primary/10'
                  : 'bg-card hover:border-primary/30',
              )}
            >
              <span className="block text-sm font-bold">{item.label}</span>
              <span className="text-muted-foreground mt-0.5 block text-[11px] leading-5">
                {item.hint}
              </span>
            </button>
          )
        })}
      </div>

      <section className="bg-card rounded-2xl border p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-bold">{tool.label}</h2>
          <span className="text-muted-foreground text-[11px]">{tool.hint}</span>
        </div>

        {active === 'rm' && <OneRepMaxTool />}
        {active === 'rpe' && <RpeTool />}
        {active === 'warmup' && <WarmupTool />}
        {active === 'plate' && <PlateTool />}
        {active === 'bmi' && <BmiTool />}
        {active === 'bf' && <BodyFatTool />}
        {active === 'ffmi' && <FfmiTool />}
        {active === 'cal' && <CaloriesTool />}
        {active === 'protein' && <ProteinTool />}
        {active === 'water' && <WaterTool />}
        {active === 'dots' && <StrengthScoreTool kind="dots" />}
        {active === 'wilks' && <StrengthScoreTool kind="wilks" />}
      </section>

      <p className="text-muted-foreground text-[11px] leading-5">
        این ابزارها تخمینی‌اند و جای مشاورهٔ پزشکی یا مربی را نمی‌گیرند. ساخته‌شده بر اساس
        ماشین‌حساب‌های GymMane (InlitX).
      </p>
    </div>
  )
}
