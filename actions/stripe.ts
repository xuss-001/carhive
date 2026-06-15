"use server"

import { differenceInDays, isValid } from "date-fns"
import type { Stripe } from "stripe"

import { getCarBySlug } from "@/db/queries/car-repository"
import { stripe } from "@/lib/stripe"
import { formatAmountForStripe } from "@/lib/stripe/utils/stripe-helpers"

const TAX_RATE = 0.16

export async function createPaymentIntent(
  data: FormData
): Promise<{ client_secret: string }> {
  const carSlug = data.get("carSlug") as string
  const checkin = data.get("checkin") as string
  const checkout = data.get("checkout") as string

  const car = await getCarBySlug(carSlug)

  if (!car) {
    throw new Error("Car not found")
  }

  const checkinDate = new Date(checkin)
  const checkoutDate = new Date(checkout)

  if (!isValid(checkinDate) || !isValid(checkoutDate)) {
    throw new Error("Invalid dates")
  }

  const days = differenceInDays(checkoutDate, checkinDate)

  if (days <= 0) {
    throw new Error("Invalid date range")
  }

  const currency = car.currency
  const subtotal = Number(car.pricePerDay) * days
  const total = subtotal + subtotal * TAX_RATE

  const paymentIntent: Stripe.PaymentIntent =
    await stripe.paymentIntents.create({
      amount: formatAmountForStripe(total, currency),
      automatic_payment_methods: { enabled: true },
      currency,
    })

  return { client_secret: paymentIntent.client_secret as string }
}
