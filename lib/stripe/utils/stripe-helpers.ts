function isZeroDecimalCurrency(currency: string): boolean {
  let numberFormat = new Intl.NumberFormat(["en-US"], {
    style: "currency",
    currency: currency,
    currencyDisplay: "symbol",
  })
  const parts = numberFormat.formatToParts(1)
  for (let part of parts) {
    if (part.type === "decimal") {
      return false
    }
  }
  return true
}

export function formatAmountForStripe(
  amount: number,
  currency: string
): number {
  return isZeroDecimalCurrency(currency)
    ? amount
    : Math.round(amount * 100)
}

export function formatAmountFromStripe(
  amount: number,
  currency: string
): number {
  return isZeroDecimalCurrency(currency) ? amount : amount / 100
}
