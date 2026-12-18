'use client'

import { Droplet, Loader2, Plus, RefreshCw, Search, Trash2, Utensils } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  MealType,
  addNutritionEntry,
  addWater,
  createFoodItem,
  deleteNutritionEntry,
  getNutritionDay,
  searchFoods,
  updateNutritionGoal,
  type FoodOption,
  type NutritionDay,
  type NutritionGoal,
} from '@/app/(tenant)/_api/nutrition-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/lib/toast'

const fa = (value: number) => value.toLocaleString('fa-IR', { maximumFractionDigits: 1 })
const todayIso = () => new Date().toISOString().slice(0, 10)

const MEALS: Array<{ value: MealType; label: string }> = [
  { value: MealType.Breakfast, label: 'صبحانه' },
  { value: MealType.Lunch, label: 'ناهار' },
  { value: MealType.Dinner, label: 'شام' },
  { value: MealType.Snack, label: 'میان‌وعده' },
]

const emptyFood = {
  name: '',
  serving: '۱ وعده',
  calories: '',
  proteinG: '',
  carbsG: '',
  fatG: '',
}

/**
 * The member's daily nutrition diary: food search (built-in + custom), meal entries, macros against
 * the daily goal, water and goal editing. Every number on screen comes from the API.
 */
export function MemberNutrition() {
  const [date, setDate] = useState(todayIso())
  const [day, setDay] = useState<NutritionDay | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [meal, setMeal] = useState<MealType>(MealType.Breakfast)
  const [food, setFood] = useState(emptyFood)
  const [servings, setServings] = useState('1')
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<FoodOption[]>([])
  const [searching, setSearching] = useState(false)
  const [goalEdit, setGoalEdit] = useState<NutritionGoal | null>(null)
  const [savingGoal, setSavingGoal] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setFailed(false)

    try {
      const data = await getNutritionDay(date)
      setDay(data)
      setGoalEdit(data.goal)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [date])

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const runSearch = async () => {
    setSearching(true)
    try {
      setResults(await searchFoods(query.trim()))
    } catch (error) {
      toast.error('جستجوی غذا ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setSearching(false)
    }
  }

  const pickFood = (option: FoodOption) => {
    setFood({
      name: option.name,
      serving: option.serving,
      calories: String(option.calories),
      proteinG: String(option.proteinG),
      carbsG: String(option.carbsG),
      fatG: String(option.fatG),
    })
    setResults([])
  }

  const addEntry = async () => {
    const name = food.name.trim()
    const kcal = Number(food.calories)
    const portions = Number(servings)

    if (!name || !Number.isFinite(kcal) || kcal < 0 || !Number.isFinite(portions) || portions <= 0) {
      toast.error('نام غذا، کالری و تعداد وعده باید معتبر باشند')
      return
    }

    setSaving(true)
    try {
      await addNutritionEntry({
        date,
        meal,
        name,
        servings: portions,
        calories: kcal,
        proteinG: Number(food.proteinG) || 0,
        carbsG: Number(food.carbsG) || 0,
        fatG: Number(food.fatG) || 0,
      })
      setFood(emptyFood)
      setServings('1')
      toast.success('وعده ثبت شد')
      await load()
    } catch (error) {
      toast.error('ثبت وعده ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  const removeEntry = async (id: string) => {
    try {
      await deleteNutritionEntry(id)
      toast.success('وعده حذف شد')
      await load()
    } catch (error) {
      toast.error('حذف وعده ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    }
  }

  const changeWater = async (ml: number) => {
    try {
      const updated = await addWater(date, ml)
      setDay(updated)
    } catch (error) {
      toast.error('ثبت آب ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    }
  }

  const saveGoal = async () => {
    if (!goalEdit) return
    setSavingGoal(true)
    try {
      await updateNutritionGoal(goalEdit)
      toast.success('هدف روزانه ذخیره شد')
      await load()
    } catch (error) {
      toast.error('ذخیره هدف ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setSavingGoal(false)
    }
  }

  const saveCustomFood = async () => {
    const name = food.name.trim()
    if (!name) {
      toast.error('نام غذا را وارد کن')
      return
    }

    try {
      await createFoodItem({
        name,
        serving: food.serving,
        calories: Number(food.calories) || 0,
        proteinG: Number(food.proteinG) || 0,
        carbsG: Number(food.carbsG) || 0,
        fatG: Number(food.fatG) || 0,
      })
      toast.success('غذا به لیست من اضافه شد')
    } catch (error) {
      toast.error('ذخیره غذای من ناموفق بود', {
        description: error instanceof Error ? error.message : undefined,
      })
    }
  }

  const grouped = useMemo(() => {
    const entries = day?.entries ?? []
    return MEALS.map((item) => ({
      ...item,
      entries: entries.filter((entry) => entry.meal === item.value),
    }))
  }, [day?.entries])

  const progress = (value: number, target: number) =>
    Math.min(100, Math.round((value / Math.max(1, target)) * 100))

  return (
    <div className="space-y-5" dir="rtl">
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">تغذیه</h1>
        <p className="text-muted-foreground text-sm leading-6">
          وعده‌های روزانه، کالری و درشت‌مغذی‌ها را ثبت کن و مصرف آب را ببین؛ هدف‌ها را هم خودت تعیین
          می‌کنی.
        </p>
      </header>

      <section className="bg-card flex flex-wrap items-end gap-3 rounded-2xl border p-4 shadow-sm">
        <label className="space-y-1 text-xs">
          <span className="text-muted-foreground">تاریخ</span>
          <Input
            type="date"
            value={date}
            max={todayIso()}
            onChange={(event) => setDate(event.target.value || todayIso())}
          />
        </label>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          تازه‌سازی
        </Button>
      </section>

      {loading && !day ? (
        <div className="text-muted-foreground flex h-40 items-center justify-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" />
          در حال بارگیری…
        </div>
      ) : failed ? (
        <div className="bg-card rounded-2xl border p-6 text-center">
          <p className="text-sm font-semibold">دفتر تغذیه بارگیری نشد</p>
          <p className="text-muted-foreground mt-1 text-xs leading-6">
            اتصال اینترنت را بررسی کن و دوباره تلاش کن.
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
            تلاش دوباره
          </Button>
        </div>
      ) : day ? (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MacroCard
              label="کالری"
              value={day.totals.calories}
              target={day.goal.calories}
              unit="کیلوکالری"
              percent={progress(day.totals.calories, day.goal.calories)}
            />
            <MacroCard
              label="پروتئین"
              value={day.totals.proteinG}
              target={day.goal.proteinG}
              unit="گرم"
              percent={progress(day.totals.proteinG, day.goal.proteinG)}
            />
            <MacroCard
              label="کربوهیدرات"
              value={day.totals.carbsG}
              target={day.goal.carbsG}
              unit="گرم"
              percent={progress(day.totals.carbsG, day.goal.carbsG)}
            />
            <MacroCard
              label="چربی"
              value={day.totals.fatG}
              target={day.goal.fatG}
              unit="گرم"
              percent={progress(day.totals.fatG, day.goal.fatG)}
            />
          </section>

          <section className="bg-card rounded-2xl border p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Droplet className="text-primary size-5" aria-hidden />
                <div>
                  <p className="text-sm font-bold">آب</p>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {fa(day.waterMl)} از {fa(day.goal.waterMl)} میلی‌لیتر
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => void changeWater(250)}>
                  + یک لیوان (۲۵۰)
                </Button>
                <Button variant="outline" size="sm" onClick={() => void changeWater(500)}>
                  + بطری (۵۰۰)
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void changeWater(-250)}>
                  − ۲۵۰
                </Button>
              </div>
            </div>
            <div className="bg-muted mt-3 h-2 w-full overflow-hidden rounded-full">
              <div
                className="bg-primary h-full rounded-full transition-all"
                style={{ width: `${progress(day.waterMl, day.goal.waterMl)}%` }}
              />
            </div>
          </section>

          <section className="bg-card space-y-3 rounded-2xl border p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <Utensils className="text-primary size-5" aria-hidden />
              <h2 className="text-sm font-bold">ثبت وعده</h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MEALS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setMeal(item.value)}
                  aria-pressed={meal === item.value}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    meal === item.value
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="جستجوی غذا (مثلاً سینه مرغ)"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void runSearch()
                  }
                }}
              />
              <Button variant="outline" onClick={() => void runSearch()} disabled={searching}>
                <Search className="size-4" />
                جستجو
              </Button>
            </div>

            {results.length > 0 && (
              <ul className="divide-y rounded-xl border">
                {results.map((option) => (
                  <li key={`${option.id ?? option.name}-${option.serving}`}>
                    <button
                      type="button"
                      onClick={() => pickFood(option)}
                      className="hover:bg-muted flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm"
                    >
                      <span>
                        <span className="block font-medium">{option.name}</span>
                        <span className="text-muted-foreground text-[11px]">
                          {option.serving}
                          {option.isCustom ? ' · غذای من' : ''}
                        </span>
                      </span>
                      <span className="text-muted-foreground shrink-0 text-[11px] tabular-nums">
                        {fa(option.calories)} کالری
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <label className="space-y-1 text-xs sm:col-span-3 lg:col-span-2">
                <span className="text-muted-foreground">نام غذا</span>
                <Input
                  value={food.name}
                  onChange={(event) => setFood({ ...food, name: event.target.value })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">تعداد وعده</span>
                <Input
                  type="number"
                  min="0.25"
                  step="0.25"
                  value={servings}
                  onChange={(event) => setServings(event.target.value)}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">کالری</span>
                <Input
                  type="number"
                  min="0"
                  value={food.calories}
                  onChange={(event) => setFood({ ...food, calories: event.target.value })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">پروتئین (g)</span>
                <Input
                  type="number"
                  min="0"
                  value={food.proteinG}
                  onChange={(event) => setFood({ ...food, proteinG: event.target.value })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">کربوهیدرات (g)</span>
                <Input
                  type="number"
                  min="0"
                  value={food.carbsG}
                  onChange={(event) => setFood({ ...food, carbsG: event.target.value })}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">چربی (g)</span>
                <Input
                  type="number"
                  min="0"
                  value={food.fatG}
                  onChange={(event) => setFood({ ...food, fatG: event.target.value })}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void addEntry()} disabled={saving}>
                <Plus className="size-4" />
                {saving ? 'در حال ثبت…' : 'ثبت وعده'}
              </Button>
              <Button variant="outline" onClick={() => void saveCustomFood()}>
                ذخیره به عنوان غذای من
              </Button>
            </div>
          </section>

          <section className="grid gap-3 md:grid-cols-2">
            {grouped.map((group) => (
              <div key={group.value} className="bg-card rounded-2xl border p-4 shadow-sm">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-bold">{group.label}</h3>
                  <span className="text-muted-foreground text-[11px] tabular-nums">
                    {fa(group.entries.reduce((sum, item) => sum + item.calories, 0))} کالری
                  </span>
                </div>

                {group.entries.length === 0 ? (
                  <p className="text-muted-foreground text-xs">هنوز چیزی برای این وعده ثبت نشده.</p>
                ) : (
                  <ul className="divide-y">
                    {group.entries.map((entry) => (
                      <li key={entry.id} className="flex items-start justify-between gap-2 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {entry.name}
                            {entry.servings !== 1 ? ` × ${fa(entry.servings)}` : ''}
                          </p>
                          <p className="text-muted-foreground text-[11px] tabular-nums">
                            {fa(entry.calories)} کالری · پروتئین {fa(entry.proteinG)} · کربو{' '}
                            {fa(entry.carbsG)} · چربی {fa(entry.fatG)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeEntry(entry.id)}
                          aria-label={`حذف ${entry.name}`}
                          className="text-destructive hover:bg-destructive/10 rounded-lg p-1.5"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>

          {goalEdit && (
            <section className="bg-card space-y-3 rounded-2xl border p-4 shadow-sm">
              <h2 className="text-sm font-bold">هدف روزانه</h2>
              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                <GoalField
                  label="کالری"
                  value={goalEdit.calories}
                  onChange={(value) => setGoalEdit({ ...goalEdit, calories: value })}
                />
                <GoalField
                  label="پروتئین (g)"
                  value={goalEdit.proteinG}
                  onChange={(value) => setGoalEdit({ ...goalEdit, proteinG: value })}
                />
                <GoalField
                  label="کربوهیدرات (g)"
                  value={goalEdit.carbsG}
                  onChange={(value) => setGoalEdit({ ...goalEdit, carbsG: value })}
                />
                <GoalField
                  label="چربی (g)"
                  value={goalEdit.fatG}
                  onChange={(value) => setGoalEdit({ ...goalEdit, fatG: value })}
                />
                <GoalField
                  label="آب (ml)"
                  value={goalEdit.waterMl}
                  onChange={(value) => setGoalEdit({ ...goalEdit, waterMl: value })}
                />
              </div>
              <Button size="sm" onClick={() => void saveGoal()} disabled={savingGoal}>
                {savingGoal ? 'در حال ذخیره…' : 'ذخیره هدف'}
              </Button>
            </section>
          )}
        </>
      ) : null}
    </div>
  )
}

function MacroCard({
  label,
  value,
  target,
  unit,
  percent,
}: {
  label: string
  value: number
  target: number
  unit: string
  percent: number
}) {
  return (
    <div className="bg-card rounded-2xl border p-4 shadow-sm">
      <p className="text-muted-foreground text-xs font-semibold">{label}</p>
      <p className="mt-1 text-xl font-extrabold tabular-nums">
        {fa(value)}
        <span className="text-muted-foreground text-xs font-medium"> / {fa(target)} {unit}</span>
      </p>
      <div className="bg-muted mt-2 h-1.5 w-full overflow-hidden rounded-full">
        <div className="bg-primary h-full rounded-full transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

function GoalField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="space-y-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input
        type="number"
        min="0"
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
      />
    </label>
  )
}
