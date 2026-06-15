"use server"

import { currentUser } from "@clerk/nextjs/server"
import type { Stripe } from "stripe"

import { stripe } from "@/lib/stripe"
import { formatAmountForStripe } from "@/lib/stripe/utils/stripe-helpers"
import { verifyPaymentToken } from "@/lib/payment-token"

export async function createPaymentIntent(
  data: FormData
): Promise<{ client_secret: string }> {
  const token = data.get("paymentToken") as string

  const payload = verifyPaymentToken(token)

  const user = await currentUser()

  if (!user) {
    throw new Error("User must be signed in to create a payment")
  }

  const paymentIntent: Stripe.PaymentIntent =
    await stripe.paymentIntents.create({
      amount: formatAmountForStripe(payload.amount, payload.currency),
      automatic_payment_methods: { enabled: true },
      currency: payload.currency,
      metadata: {
        userId: user.id,
        carSlug: payload.carSlug,
        checkin: payload.checkin,
        checkout: payload.checkout,
      },
    })

  return { client_secret: paymentIntent.client_secret as string }
}
