function formatDateToShortMonthDay(date: Date): string {
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date`)
  }

  const month = date.toLocaleDateString("en-US", { month: "short" })
  const day = date.getDate()

  return `${month} ${day}`
}

export function formatDateRangeForDisplay(
  checkinDate: Date,
  checkoutDate: Date
): string {
  if (isNaN(checkinDate.getTime()) || isNaN(checkoutDate.getTime())) {
    throw new Error("Invalid date(s) provided")
  }

  if (checkinDate > checkoutDate) {
    throw new Error("Check-in date cannot be after the check-out date.")
  }

  const formattedCheckin = formatDateToShortMonthDay(checkinDate)
  const formattedCheckout = checkoutDate.getDate().toString()
  const year = checkinDate.getFullYear()

  const sameMonthAndYear =
    checkinDate.getMonth() === checkoutDate.getMonth() &&
    checkinDate.getFullYear() === checkoutDate.getFullYear()

  if (sameMonthAndYear) {
    return `${formattedCheckin} – ${formattedCheckout}, ${year}`
  } else {
    const formattedCheckinWithYear = `${formattedCheckin}, ${year}`
    const formattedCheckoutWithYear =
      formatDateToShortMonthDay(checkoutDate) + `, ${checkoutDate.getFullYear()}`
    return `${formattedCheckinWithYear} – ${formattedCheckoutWithYear}`
  }
}
