import { createData, deleteData, readData, updateData } from '@/core/http-service'

export enum MealType {
  Breakfast = 0,
  Lunch = 1,
  Dinner = 2,
  Snack = 3,
}

export interface FoodOption {
  id: string | null
  name: string
  serving: string
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
  isCustom: boolean
}

export interface NutritionEntry {
  id: string
  date: string
  meal: MealType
  name: string
  servings: number
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

export interface NutritionGoal {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
  waterMl: number
}

export interface NutritionTotals {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

export interface NutritionDay {
  date: string
  goal: NutritionGoal
  totals: NutritionTotals
  waterMl: number
  entries: NutritionEntry[]
}

export interface CreateNutritionEntryInput {
  date: string
  meal: MealType
  name: string
  servings: number
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

const BASE = 'nutrition'

export const searchFoods = (query: string) =>
  readData<FoodOption[]>(`${BASE}/foods?query=${encodeURIComponent(query)}`)

export const getNutritionDay = (date: string) =>
  readData<NutritionDay>(`${BASE}/day?date=${encodeURIComponent(date)}`)

export const addNutritionEntry = (payload: CreateNutritionEntryInput) =>
  createData<CreateNutritionEntryInput, NutritionEntry>(`${BASE}/entries`, payload)

export const deleteNutritionEntry = (id: string) =>
  deleteData(`${BASE}/entries/${encodeURIComponent(id)}`)

export const addWater = (date: string, milliliters: number) =>
  createData<{ date: string; milliliters: number }, NutritionDay>(`${BASE}/water`, {
    date,
    milliliters,
  })

export const updateNutritionGoal = (goal: NutritionGoal) =>
  updateData<NutritionGoal, NutritionGoal>(`${BASE}/goal`, goal)

export const createFoodItem = (payload: Omit<FoodOption, 'id' | 'isCustom'>) =>
  createData<typeof payload, FoodOption>(`${BASE}/foods`, payload)
