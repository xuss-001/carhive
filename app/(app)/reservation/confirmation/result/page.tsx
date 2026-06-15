import { currentUser } from "@clerk/nextjs/server"
import { format } from "date-fns"
import type { Stripe } from "stripe"

import { stripe } from "@/lib/stripe"
import { formatAmountFromStripe } from "@/lib/stripe/utils/stripe-helpers"

export default async function ResultPage({
  searchParams,
}: {
  searchParams: { payment_intent: string }
}): Promise<JSX.Element> {
  const user = await currentUser()

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center p-5">
        <div className="text-center">
          <h2 className="text-xl font-semibold">Please sign in</h2>
          <p className="mt-2 text-sm text-neutral-500">
            You must be signed in to view payment details.
          </p>
        </div>
      </div>
    )
  }

  if (!searchParams.payment_intent) {
    return (
      <div className="flex min-h-screen items-center justify-center p-5">
        <div className="text-center">
          <h2 className="text-xl font-semibold">Missing payment reference</h2>
          <p className="mt-2 text-sm text-neutral-500">
            No payment_intent parameter was provided.
          </p>
        </div>
      </div>
    )
  }

  const paymentIntent: Stripe.PaymentIntent =
    await stripe.paymentIntents.retrieve(searchParams.payment_intent, {
      expand: ["payment_method"],
    })

  if (paymentIntent.metadata.userId !== user.id) {
    return (
      <div className="flex min-h-screen items-center justify-center p-5">
        <div className="text-center">
          <h2 className="text-xl font-semibold">Access denied</h2>
          <p className="mt-2 text-sm text-neutral-500">
            This payment does not belong to your account.
          </p>
        </div>
      </div>
    )
  }

  const amount = formatAmountFromStripe(
    paymentIntent.amount,
    paymentIntent.currency
  )
  const currency = paymentIntent.currency.toUpperCase()
  const carSlug = paymentIntent.metadata.carSlug
  const checkin = paymentIntent.metadata.checkin
  const checkout = paymentIntent.metadata.checkout

  const paymentMethod = paymentIntent.payment_method as Stripe.PaymentMethod | null
  const cardLast4 = paymentMethod?.card?.last4
  const cardBrand = paymentMethod?.card?.brand

  const succeeded = paymentIntent.status === "succeeded"

  return (
    <div className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-md rounded-xl border p-6">
        <div className="mb-6 text-center">
          <div
            className={`mx-auto mb-3 flex size-12 items-center justify-center rounded-full ${
              succeeded ? "bg-green-100" : "bg-yellow-100"
            }`}
          >
            <span className="text-2xl">{succeeded ? "✓" : "⏳"}</span>
          </div>
          <h2 className="text-xl font-semibold capitalize">
            {paymentIntent.status.replace("_", " ")}
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            {succeeded
              ? "Your payment was successful."
              : "Your payment is being processed."}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-neutral-500">Amount</span>
            <span className="font-medium">
              {currency} {amount.toFixed(2)}
            </span>
          </div>

          {carSlug && (
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Vehicle</span>
              <span className="font-medium capitalize">
                {carSlug.replace(/-/g, " ")}
              </span>
            </div>
          )}

          {checkin && checkout && (
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Rental period</span>
              <span className="font-medium">
                {format(new Date(checkin), "MMM d, yyyy")} —{" "}
                {format(new Date(checkout), "MMM d, yyyy")}
              </span>
            </div>
          )}

          {cardLast4 && (
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Paid with</span>
              <span className="font-medium capitalize">
                {cardBrand} •••• {cardLast4}
              </span>
            </div>
          )}

          <div className="flex justify-between text-sm">
            <span className="text-neutral-500">Payment ID</span>
            <span className="font-mono text-xs">
              {paymentIntent.id.slice(0, 12)}...
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
