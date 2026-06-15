import { NextRequest, NextResponse } from "next/server"
import { differenceInDays, isValid } from "date-fns"
import Stripe from "stripe"

import { TAX_RATE } from "@/lib/constants"
import {
  createBooking,
  getBookingByStripePaymentIntentId,
} from "@/db/queries/booking-repository"
import { getCarBySlug } from "@/db/queries/car-repository"
import { stripe } from "@/lib/stripe"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get("stripe-signature")

  if (!signature) {
    return NextResponse.json(
      { error: "Missing Stripe signature" },
      { status: 400 }
    )
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured")
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    )
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error"
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${message}` },
      { status: 400 }
    )
  }

  switch (event.type) {
    case "payment_intent.succeeded":
      await handlePaymentIntentSucceeded(
        event.data.object as Stripe.PaymentIntent
      )
      break

    case "payment_intent.payment_failed":
      await handlePaymentIntentFailed(
        event.data.object as Stripe.PaymentIntent
      )
      break

    default:
      break
  }

  return NextResponse.json({ received: true })
}

async function handlePaymentIntentSucceeded(
  paymentIntent: Stripe.PaymentIntent
) {
  const existing = await getBookingByStripePaymentIntentId(paymentIntent.id)

  if (existing) {
    return
  }

  const metadata = paymentIntent.metadata
  const carSlug = metadata.carSlug
  const checkin = metadata.checkin
  const checkout = metadata.checkout
  const userId = metadata.userId

  if (!carSlug || !checkin || !checkout || !userId) {
    console.error(
      `Missing metadata in PaymentIntent ${paymentIntent.id}`,
      metadata
    )
    return
  }

  const car = await getCarBySlug(carSlug)

  if (!car) {
    console.error(`Car not found for slug: ${carSlug}`)
    return
  }

  const checkinDate = new Date(checkin)
  const checkoutDate = new Date(checkout)

  if (!isValid(checkinDate) || !isValid(checkoutDate)) {
    console.error("Invalid dates in metadata")
    return
  }

  const days = differenceInDays(checkoutDate, checkinDate)

  if (days <= 0) {
    console.error("Invalid date range in metadata")
    return
  }

  const pricePerDay = Number(car.pricePerDay)
  const subtotal = pricePerDay * days
  const taxes = subtotal * TAX_RATE
  const total = subtotal + taxes

  const latestCharge =
    typeof paymentIntent.latest_charge === "string"
      ? paymentIntent.latest_charge
      : paymentIntent.latest_charge?.id

  const userEmail =
    paymentIntent.receipt_email ??
    typeof paymentIntent.charges.data[0]?.billing_details?.email ===
      "string"
      ? paymentIntent.charges.data[0].billing_details.email
      : undefined

  try {
    await createBooking({
      userId,
      carId: car.id,
      carSlug,
      carName: car.name,
      carImageUrl: car.imageUrl,
      checkin,
      checkout,
      days,
      pricePerDay,
      subtotal,
      taxes,
      total,
      currency: car.currency,
      status: "confirmed",
      stripePaymentIntentId: paymentIntent.id,
      stripeChargeId: latestCharge,
      userEmail,
    })
  } catch (error) {
    console.error("Failed to create booking:", error)
    throw error
  }
}

async function handlePaymentIntentFailed(
  paymentIntent: Stripe.PaymentIntent
) {
  console.log(
    `PaymentIntent failed: ${paymentIntent.id}`,
    paymentIntent.last_payment_error
  )
}
