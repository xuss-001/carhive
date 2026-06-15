import "server-only"

import { createHmac, timingSafeEqual } from "crypto"

const ALGORITHM = "sha256"
const SEPARATOR = "."

function getSigningKey(): string {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured")
  }
  return key
}

function sign(payload: string): string {
  return createHmac(ALGORITHM, getSigningKey()).update(payload).digest("hex")
}

export interface PaymentTokenPayload {
  carSlug: string
  checkin: string
  checkout: string
  amount: number
  currency: string
}

export function createPaymentToken(
  payload: PaymentTokenPayload
): string {
  const data = [
    payload.carSlug,
    payload.checkin,
    payload.checkout,
    payload.amount.toString(),
    payload.currency,
  ].join(SEPARATOR)

  const signature = sign(data)

  return `${data}${SEPARATOR}${signature}`
}

export function verifyPaymentToken(
  token: string
): PaymentTokenPayload {
  const parts = token.split(SEPARATOR)
  const signature = parts.pop()
  const data = parts.join(SEPARATOR)

  if (!signature) {
    throw new Error("Invalid payment token: missing signature")
  }

  const expectedSignature = sign(data)

  if (
    !timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    )
  ) {
    throw new Error("Invalid payment token: signature mismatch")
  }

  const [carSlug, checkin, checkout, amountStr, currency] = parts

  return {
    carSlug,
    checkin,
    checkout,
    amount: Number(amountStr),
    currency,
  }
}
