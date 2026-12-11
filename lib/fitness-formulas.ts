/**
 * Training and body-composition maths, ported from GymMane's twelve on-device calculators.
 *
 * Everything here is pure and unit-agnostic: weights are kilograms, lengths centimetres and the
 * caller converts at the edge. No network calls, matching GymMane's offline behaviour.
 */

export type Sex = 'male' | 'female'

export const round = (value: number, digits = 1) => {
  if (!Number.isFinite(value)) return 0
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

/* ------------------------------- one-rep max ------------------------------- */

/** Epley; the same estimate GymMane's suggestion engine uses for a working set. */
export function estimatedOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0
  if (reps === 1) return weightKg
  return round(weightKg * (1 + reps / 30), 1)
}

/** The load to put on the bar for a target reps/RPE pair, from the same 1RM. */
export function loadForEffort(oneRepMax: number, reps: number, rpe: number): number {
  if (oneRepMax <= 0 || reps <= 0) return 0
  const effectiveReps = Math.max(1, reps + (10 - rpe))
  return round(oneRepMax / (1 + effectiveReps / 30), 1)
}

/* ---------------------------------- BMI ---------------------------------- */

export function bmi(weightKg: number, heightCm: number): number {
  const metres = heightCm / 100
  if (metres <= 0 || weightKg <= 0) return 0
  return round(weightKg / (metres * metres), 1)
}

export function bmiBand(value: number): string {
  if (value <= 0) return '—'
  if (value < 18.5) return 'کمبود وزن'
  if (value < 25) return 'وزن طبیعی'
  if (value < 30) return 'اضافه وزن'
  if (value < 35) return 'چاقی درجه ۱'
  if (value < 40) return 'چاقی درجه ۲'
  return 'چاقی درجه ۳'
}

/* ------------------------------- calories ------------------------------- */

export const ACTIVITY_LEVELS = [
  { key: 1.2, label: 'بی‌تحرک' },
  { key: 1.375, label: 'کم‌تحرک' },
  { key: 1.55, label: 'متوسط' },
  { key: 1.725, label: 'پرتحرک' },
  { key: 1.9, label: 'بسیار پرتحرک' },
] as const

/** Mifflin-St Jeor. */
export function basalMetabolicRate(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  if (weightKg <= 0 || heightCm <= 0 || age <= 0) return 0
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return round(base + (sex === 'male' ? 5 : -161), 0)
}

export function maintenanceCalories(bmr: number, activity: number): number {
  return Math.round((bmr * activity) / 10) * 10
}

export function macroSplit(calories: number, weightKg: number) {
  const proteinG = Math.round(weightKg * 1.8)
  const fatG = Math.round((calories * 0.27) / 9)
  const carbsG = Math.max(0, Math.round((calories - proteinG * 4 - fatG * 9) / 4))
  return { proteinG, fatG, carbsG }
}

/* ------------------------------ body fat % ------------------------------ */

/** US Navy circumference method (tape, not callipers). */
export function navyBodyFat(
  sex: Sex,
  heightCm: number,
  neckCm: number,
  waistCm: number,
  hipCm = 0,
): number {
  if (heightCm <= 0 || neckCm <= 0 || waistCm <= 0) return 0
  const log = Math.log10
  if (sex === 'male') {
    const inner = waistCm - neckCm
    if (inner <= 0) return 0
    return round(495 / (1.0324 - 0.19077 * log(inner) + 0.15456 * log(heightCm)) - 450, 1)
  }
  const inner = waistCm + hipCm - neckCm
  if (inner <= 0) return 0
  return round(495 / (1.29579 - 0.35004 * log(inner) + 0.221 * log(heightCm)) - 450, 1)
}

/* --------------------------------- FFMI --------------------------------- */

export function ffmi(weightKg: number, heightCm: number, bodyFatPercent: number) {
  const metres = heightCm / 100
  if (metres <= 0 || weightKg <= 0) return { raw: 0, normalized: 0, leanKg: 0 }
  const leanKg = weightKg * (1 - Math.min(60, Math.max(0, bodyFatPercent)) / 100)
  const raw = leanKg / (metres * metres)
  const normalized = raw + 6.1 * (1.8 - metres)
  return { raw: round(raw, 1), normalized: round(normalized, 1), leanKg: round(leanKg, 1) }
}

/* ------------------------------ barbell plates ------------------------------ */

export const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5] as const

/** Plates per side for a target total, or null when the target cannot be loaded exactly. */
export function platesPerSide(totalKg: number, barKg = 20): { plates: number[]; leftoverKg: number } {
  let perSide = (totalKg - barKg) / 2
  if (!Number.isFinite(perSide) || perSide <= 0) return { plates: [], leftoverKg: 0 }

  const plates: number[] = []

  for (const plate of KG_PLATES) {
    while (perSide >= plate - 0.001) {
      plates.push(plate)
      perSide -= plate
    }
  }

  return { plates, leftoverKg: round(perSide, 2) }
}

/* -------------------------------- warm-up -------------------------------- */

export const WARMUP_STEPS = [
  { percent: 40, reps: 8 },
  { percent: 55, reps: 5 },
  { percent: 70, reps: 3 },
  { percent: 85, reps: 2 },
  { percent: 100, reps: 1 },
] as const

export function warmupSets(workingKg: number) {
  return WARMUP_STEPS.map((step) => ({
    percent: step.percent,
    reps: step.reps,
    weightKg: round((workingKg * step.percent) / 100 / 0.5) * 0.5,
  }))
}

/* ---------------------------- strength scores ---------------------------- */

/** DOTS (2020) — comparable across bodyweight and sex, used for the leaderboard card. */
export function dotsScore(sex: Sex, bodyweightKg: number, totalKg: number): number {
  if (bodyweightKg <= 0 || totalKg <= 0) return 0
  const [a, b, c, d, e] =
    sex === 'male'
      ? [-0.000001093, 0.0007391293, -0.1918759221, 24.0900756, -307.75076]
      : [-0.0000010706, 0.0005158568, -0.1126655495, 13.6175032, -57.96288]
  const denominator =
    a * bodyweightKg ** 4 + b * bodyweightKg ** 3 + c * bodyweightKg ** 2 + d * bodyweightKg + e
  return denominator > 0 ? round((totalKg * 500) / denominator, 1) : 0
}

/** Wilks (2020). */
export function wilksScore(sex: Sex, bodyweightKg: number, totalKg: number): number {
  if (bodyweightKg <= 0 || totalKg <= 0) return 0
  const coefficients =
    sex === 'male'
      ? [-216.0475144, 16.2606339, -0.002388645, -0.00113732, 7.01863e-6, -1.291e-8]
      : [594.31747775582, -27.23842536447, 0.82112226871, -0.00930733913, 4.731582e-5, -9.005e-8]
  const denominator = coefficients.reduce(
    (sum, coefficient, power) => sum + coefficient * bodyweightKg ** power,
    0,
  )
  return denominator > 0 ? round((totalKg * 500) / denominator, 1) : 0
}

/* ----------------------------- nutrition daily ----------------------------- */

/** 1.6-2.2 g/kg is the evidence-backed hypertrophy range GymMane shows. */
export function proteinRange(weightKg: number) {
  return { minG: Math.round(weightKg * 1.6), maxG: Math.round(weightKg * 2.2) }
}

/** 35 ml/kg baseline plus 500 ml for every training hour. */
export function waterTargetLitres(weightKg: number, trainingHours: number): number {
  if (weightKg <= 0) return 0
  return round((weightKg * 35 + Math.max(0, trainingHours) * 500) / 1000, 2)
}
