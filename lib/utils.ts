import { ReadonlyURLSearchParams } from "next/navigation"
import { differenceInDays, startOfDay } from "date-fns"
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
    .trim() // Trim leading/trailing whitespace
    .toLowerCase()
    .replace(/[^a-z0-9\s-]+/g, "") // Remove non-alphanumeric characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Replace multiple hyphens with a single one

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

export function calculateRentalDays(checkin: Date, checkout: Date): number {
  const start = startOfDay(checkin)
  const end = startOfDay(checkout)
  const days = differenceInDays(end, start)
  return days > 0 ? days : 1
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
