import { format, parse } from "date-fns"
import { SearchParams } from "@/lib/types"

const DATE_FORMAT_URL = "yyyy-MM-dd"

/**
 * Serializes a Date object to a plain date string "yyyy-MM-dd" (local date)
 * for use in URL query parameters. This avoids timezone offset issues
 * caused by toISOString() which converts to UTC.
 * @param date - The Date object to serialize.
 * @returns A date string in the format "yyyy-MM-dd".
 */
export function formatDateForUrl(date: Date): string {
  return format(date, DATE_FORMAT_URL)
}

/**
 * Parses a plain date string "yyyy-MM-dd" (from URL query parameters)
 * back to a Date object at local midnight. Uses the same format as
 * formatDateForUrl to ensure bidirectional consistency.
 * Also supports legacy ISO strings for backward compatibility.
 * @param dateString - The date string in "yyyy-MM-dd" format (or legacy ISO).
 * @returns A Date object representing the local date at midnight.
 */
export function parseDateFromUrl(dateString: string): Date {
  const parsed = parse(dateString, DATE_FORMAT_URL, new Date())
  if (!isNaN(parsed.getTime())) {
    return parsed
  }
  const fallback = new Date(dateString)
  if (!isNaN(fallback.getTime())) {
    return new Date(
      fallback.getFullYear(),
      fallback.getMonth(),
      fallback.getDate()
    )
  }
  return parsed
}

/**
 * Sets or removes check-in and check-out date parameters in a URLSearchParams object.
 * Uses formatDateForUrl internally to ensure consistent date formatting.
 * If a date is undefined, the corresponding parameter is deleted.
 * @param params - The URLSearchParams object to modify.
 * @param checkInDate - The check-in date, or undefined to remove the parameter.
 * @param checkOutDate - The check-out date, or undefined to remove the parameter.
 */
export function setDateParams(
  params: URLSearchParams,
  checkInDate: Date | undefined,
  checkOutDate: Date | undefined
): void {
  if (checkInDate) {
    params.set(SearchParams.CHECKIN, formatDateForUrl(checkInDate))
  } else {
    params.delete(SearchParams.CHECKIN)
  }

  if (checkOutDate) {
    params.set(SearchParams.CHECKOUT, formatDateForUrl(checkOutDate))
  } else {
    params.delete(SearchParams.CHECKOUT)
  }
}

/**
 * Formats a date string into a readable format: "Mon DD"
 * @param dateString - The ISO date string to format.
 * @returns A formatted date string in the format "Mon DD".
 */
function formatDateToShortMonthDay(dateString: string): string {
  const date = new Date(dateString)

  // Check for invalid date
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date string: ${dateString}`)
  }

  const month = date.toLocaleDateString("en-US", { month: "short" })
  const day = date.getDate()

  return `${month} ${day}`
}

/**
 * Formats a date range (check-in to check-out) into a readable format.
 * @param checkinDate - The check-in date string in ISO format.
 * @param checkoutDate - The check-out date string in ISO format.
 * @returns A formatted date range string in the format "Mon DD – DD, YYYY" or "Mon DD, YYYY – Mon DD, YYYY".
 */
export function formatDateRangeForDisplay(
  checkinDate: string,
  checkoutDate: string
): string {
  const checkin = new Date(checkinDate)
  const checkout = new Date(checkoutDate)

  // Check for invalid dates
  if (isNaN(checkin.getTime()) || isNaN(checkout.getTime())) {
    throw new Error(
      `Invalid date string(s): checkin "${checkinDate}", checkout "${checkoutDate}"`
    )
  }

  // Ensure check-in date is before or equal to check-out date
  if (checkin > checkout) {
    throw new Error("Check-in date cannot be after the check-out date.")
  }

  const formattedCheckin = formatDateToShortMonthDay(checkinDate)
  const formattedCheckout = checkout.getDate().toString()
  const year = checkin.getFullYear()

  // Check if both dates share the same month and year
  const sameMonthAndYear =
    checkin.getMonth() === checkout.getMonth() &&
    checkin.getFullYear() === checkout.getFullYear()

  if (sameMonthAndYear) {
    return `${formattedCheckin} – ${formattedCheckout}, ${year}`
  } else {
    const formattedCheckinWithYear = `${formattedCheckin}, ${year}`
    const formattedCheckoutWithYear =
      formatDateToShortMonthDay(checkoutDate) + `, ${checkout.getFullYear()}`
    return `${formattedCheckinWithYear} – ${formattedCheckoutWithYear}`
  }
}
