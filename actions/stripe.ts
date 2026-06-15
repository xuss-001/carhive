"use server"

import type { Stripe } from "stripe"

import { stripe } from "@/lib/stripe"
import { formatAmountForStripe } from "@/lib/stripe/utils/stripe-helpers"
import { verifyPaymentToken } from "@/lib/payment-token"

export async function createPaymentIntent(
  data: FormData
): Promise<{ client_secret: string }> {
  const token = data.get("paymentToken") as string

  const payload = verifyPaymentToken(token)

  const paymentIntent: Stripe.PaymentIntent =
    await stripe.paymentIntents.create({
      amount: formatAmountForStripe(payload.amount, payload.currency),
      automatic_payment_methods: { enabled: true },
      currency: payload.currency,
    })

  return { client_secret: paymentIntent.client_secret as string }
}
