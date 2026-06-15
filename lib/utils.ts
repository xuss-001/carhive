import { ReadonlyURLSearchParams } from "next/navigation"
import clsx, { ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export const TAX_RATE = 0.16

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const setCSSVariable = (name: string, value: string): void => {
  if (typeof window !== "undefined") {
    document.documentElement?.style.setProperty(name, value)
  }
}

export const slugify = (str: string): string =>
  str
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")

export const constructUrlWithParams = (
  pathname: string,
  params: URLSearchParams | ReadonlyURLSearchParams
): string => {
  const queryString = params.toString()
  return queryString ? `${pathname}?${queryString}` : pathname
}

export function absoluteUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_APP_URL}${path}`
}

export const convertImageUrlToDataUrl = async (
  imageUrl: string
): Promise<string | null> => {
  try {
    const response = await fetch(imageUrl)
    if (!response.ok)
      throw new Error(`Failed to fetch image: ${response.statusText}`)

    const arrayBuffer = await response.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString("base64")
    const contentType =
      response.headers.get("content-type") ?? "application/octet-stream"

    return `data:${contentType};base64,${base64}`
  } catch (error) {
    console.error("Error converting image URL to data URL:", error)
    return null
  }
}

export const formatAmountForDisplay = (
  amount: number,
  currency: string,
  removeCents: boolean = false
): string => {
  if (isNaN(amount)) return ""
  let numberFormat = new Intl.NumberFormat(["en-US"], {
    style: "currency",
    currency: currency,
    currencyDisplay: "symbol",
    minimumFractionDigits: removeCents ? 0 : 2,
    maximumFractionDigits: removeCents ? 0 : 2,
  })
  return numberFormat.format(amount)
}

export function formatDateToParam(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function parseDateFromParam(value: string): Date {
  const [y, m, d] = value.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function isDateBeforeOrSame(a: Date, b: Date): boolean {
  const ay = a.getFullYear()
  const am = a.getMonth()
  const ad = a.getDate()
  const by = b.getFullYear()
  const bm = b.getMonth()
  const bd = b.getDate()
  return (
    ay < by ||
    (ay === by && am < bm) ||
    (ay === by && am === bm && ad <= bd)
  )
}

export function validateDateRange(
  checkin: Date | undefined,
  checkout: Date | undefined
): "ok" | "missing" | "same-day" | "inverted" {
  if (!checkin || !checkout) return "missing"
  if (isSameDay(checkin, checkout)) return "same-day"
  if (!isDateBeforeOrSame(checkin, checkout)) return "inverted"
  return "ok"
}

export function calculateRentalDays(checkin: Date, checkout: Date): number {
  const status = validateDateRange(checkin, checkout)
  if (status === "missing") {
    throw new Error("Both check-in and check-out dates are required")
  }
  if (status === "same-day") {
    throw new Error("Check-in and check-out dates cannot be the same day")
  }
  if (status === "inverted") {
    throw new Error("Check-in date must be before check-out date")
  }
  const start = Date.UTC(checkin.getFullYear(), checkin.getMonth(), checkin.getDate())
  const end = Date.UTC(checkout.getFullYear(), checkout.getMonth(), checkout.getDate())
  return Math.round((end - start) / 86400000)
}

export function calculateSubtotal(pricePerDay: number, days: number): number {
  return Number((pricePerDay * days).toFixed(2))
}

export function calculateTaxes(
  subtotal: number,
  taxRate: number = TAX_RATE
): number {
  return Number((subtotal * taxRate).toFixed(2))
}

export function calculateTotal(subtotal: number, taxes: number): number {
  return Number((subtotal + taxes).toFixed(2))
}

export interface PriceBreakdown {
  days: number
  subtotal: number
  taxes: number
  total: number
  currency: string
}

export function calculatePriceBreakdown(
  pricePerDay: number,
  currency: string,
  checkin: Date,
  checkout: Date,
  taxRate: number = TAX_RATE
): PriceBreakdown {
  const days = calculateRentalDays(checkin, checkout)
  const subtotal = calculateSubtotal(pricePerDay, days)
  const taxes = calculateTaxes(subtotal, taxRate)
  const total = calculateTotal(subtotal, taxes)
  return { days, subtotal, taxes, total, currency }
}
