"use client"

import * as React from "react"
import Link from "next/link"
import { createPaymentIntent } from "@/actions/stripe"
import { checkCarAvailability, createBooking } from "@/actions/bookings"
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js"
import type { StripeError } from "@stripe/stripe-js"

import getStripe from "@/lib/stripe/utils/get-stripejs"
import { formatAmountForStripe } from "@/lib/stripe/utils/stripe-helpers"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { LoadingDots } from "@/components/loading-dots"
import { CircleAlertIcon } from "@/components/icons/circle-alert"

import { CancellationPolicy } from "./cancellation-policy"
import { StripeTestCards } from "./stripe-test-cards"

type AvailabilityStatus = "checking" | "available" | "unavailable"

function CheckoutForm({
  userEmail,
  carId,
  carSlug,
  amount,
  currency,
  checkinDate,
  checkoutDate,
  initialAvailable,
}: {
  userEmail: string
  carId: number
  carSlug: string
  amount: number
  currency: string
  checkinDate: Date
  checkoutDate: Date
  initialAvailable: boolean
}) {
  const [isElementsReady, setIsElementsReady] = React.useState(false)
  const [input, setInput] = React.useState<{
    cardholderName: string
  }>({
    cardholderName: "",
  })
  const [paymentType, setPaymentType] = React.useState<string>("")
  const [payment, setPayment] = React.useState<{
    status: "initial" | "processing" | "error"
  }>({ status: "initial" })
  const [errorMessage, setErrorMessage] = React.useState<string>("")
  const [availability, setAvailability] = React.useState<AvailabilityStatus>(
    initialAvailable ? "available" : "unavailable"
  )
  const isMounted = React.useRef(true)

  const stripe = useStripe()
  const elements = useElements()

  React.useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  const PaymentStatus = ({ status }: { status: string }) => {
    switch (status) {
      case "processing":
      case "requires_payment_method":
      case "requires_confirmation":
        return <span>Processing...</span>

      case "requires_action":
        return <span>Authenticating...</span>

      case "succeeded":
        return <span>Success!</span>

      default:
        return <span>Confirm and pay</span>
    }
  }

  const handleInputChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    setInput({
      ...input,
      [e.currentTarget.name]: e.currentTarget.value,
    })
  }

  const checkAvailabilityBeforePayment = async (): Promise<boolean> => {
    try {
      const result = await checkCarAvailability(
        carId,
        checkinDate.toISOString(),
        checkoutDate.toISOString()
      )
      if (!isMounted.current) return false
      setAvailability(result.available ? "available" : "unavailable")
      return result.available
    } catch (error) {
      console.error("Error checking availability:", error)
      return false
    }
  }

  const handleSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    try {
      e.preventDefault()
      if (!e.currentTarget.reportValidity()) return
      if (!elements || !stripe) return

      setPayment({ status: "processing" })
      setErrorMessage("")

      const isAvailable = await checkAvailabilityBeforePayment()

      if (!isMounted.current) return

      if (!isAvailable) {
        setPayment({ status: "error" })
        setErrorMessage(
          "抱歉，这辆车在您选择的日期已被其他用户预订。请选择其他日期或浏览其他车辆。"
        )
        return
      }

      const bookingResult = await createBooking({
        carId,
        userEmail,
        checkinDate: checkinDate.toISOString(),
        checkoutDate: checkoutDate.toISOString(),
        totalAmount: amount.toString(),
        currency,
      })

      if (!isMounted.current) return

      if (!bookingResult.success || !bookingResult.bookingId) {
        setPayment({ status: "error" })
        setErrorMessage(bookingResult.error || "创建预订时出错，请稍后重试。")
        return
      }

      const bookingId = bookingResult.bookingId

      const { error: submitError } = await elements.submit()

      if (!isMounted.current) return

      if (submitError) {
        setPayment({ status: "error" })
        setErrorMessage(submitError.message ?? "An unknown error occurred")
        return
      }

      const formData = new FormData(e.target as HTMLFormElement)
      formData.append("bookingId", bookingId.toString())

      const { client_secret: clientSecret } = await createPaymentIntent(formData)

      if (!isMounted.current) return

      const { error: confirmError } = await stripe!.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: `${window.location.origin}/reservation/confirmation/result?bookingId=${bookingId}`,
          payment_method_data: {
            billing_details: {
              name: input.cardholderName,
              email: userEmail,
            },
          },
        },
      })

      if (!isMounted.current) return

      if (confirmError) {
        setPayment({ status: "error" })
        setErrorMessage(confirmError.message ?? "An unknown error occurred")
      }
    } catch (err) {
      if (!isMounted.current) return
      const { message } = err as StripeError
      setErrorMessage(message ?? "An unknown error occurred")
    }
  }

  const isSubmitDisabled =
    !["initial", "succeeded", "error"].includes(payment.status) ||
    !stripe ||
    availability === "unavailable"

  return (
    <form onSubmit={handleSubmit}>
      <StripeTestCards />

      {availability === "unavailable" && !errorMessage && (
        <Alert variant="destructive" className="mb-4">
          <CircleAlertIcon className="size-4" />
          <AlertTitle>车辆暂时不可用</AlertTitle>
          <AlertDescription className="mt-2 space-y-3">
            <p>抱歉，这辆车在您选择的日期已被其他用户预订。</p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/cars/${carSlug}`}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
              >
                返回选择其他日期
              </Link>
              <Link
                href="/cars"
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-3"
              >
                浏览其他车辆
              </Link>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {errorMessage && (
        <Alert variant={"destructive"}>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
      <div
        className={cn(
          "flex h-36 w-full items-center justify-center",
          isElementsReady && "hidden"
        )}
      >
        <LoadingDots />
      </div>
      <div className={isElementsReady ? "block" : "hidden"}>
        <div>
          {paymentType === "card" ? (
            <div className="pt-6">
              <Label htmlFor="cardholderName" className="mb-2 block">
                Carholder name
              </Label>
              <Input
                placeholder="John Doe"
                type="text"
                id="cardholderName"
                name="cardholderName"
                onChange={handleInputChange}
                className="h-12 text-base"
                required
              />
            </div>
          ) : null}
          <div className="pt-5">
            <PaymentElement
              onChange={(e) => {
                setPaymentType(e.value.type)
              }}
              onReady={() => setIsElementsReady(true)}
            />
          </div>
          <Input type="hidden" name="currency" value={currency} />
          <Input type="hidden" name="amount" value={amount} />
          <Separator className="mb-7 mt-8" />
          <CancellationPolicy />
          <div className="pt-6">
            <Button
              type="submit"
              size={"lg"}
              className="w-44 text-[16px]"
              disabled={isSubmitDisabled}
            >
              <PaymentStatus status={payment.status} />
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}

export default function ElementsForm({
  userEmail,
  carId,
  carSlug,
  amount,
  currency,
  checkinDate,
  checkoutDate,
  initialAvailable,
}: {
  userEmail: string
  carId: number
  carSlug: string
  amount: number
  currency: string
  checkinDate: Date
  checkoutDate: Date
  initialAvailable: boolean
}): JSX.Element {
  return (
    <Elements
      stripe={getStripe()}
      options={{
        appearance: {
          theme: "flat",
          variables: {
            colorBackground: "#FFFFFF",
            colorDanger: "#dc2626",
            borderRadius: "0.375rem", // Tailwind's md border-radius (6px)
            spacingUnit: "8px",
            fontFamily: "Roboto, Open Sans, Segoe UI, sans-serif",
          },
          rules: {
            ".Input": {
              border: "1px solid rgb(212 212 212)", // border-neutral-300
              padding: "10px 12px",
              borderRadius: "0.375rem",
              boxShadow: "none",
              lineHeight: "26px",
              transition: "border-color 0.15s ease, box-shadow 0.15s ease",
            },
            ".Input:focus, .Input:focus-visible": {
              outline: "2px solid transparent",
              outlineOffset: "2px",
              boxShadow: "0 0 0 2px #fff, 0 0 0 4px rgb(10, 10, 10)",
            },
            ".Input--invalid": {
              boxShadow: "0 0 0 1px var(--colorDanger)",
            },
            ".Label": {
              fontSize: "0.875rem", // Tailwind's sm text size
              fontWeight: "500",
              lineHeight: "1",
              marginBottom: "0.5rem",
            },
            ".Error": {
              color: "#dc2626",
              fontSize: "0.875rem", // Matching the label size
              marginTop: "0.25rem",
            },
          },
        },
        currency: currency,
        mode: "payment",
        amount: formatAmountForStripe(amount, currency),
      }}
    >
      <CheckoutForm
        userEmail={userEmail}
        carId={carId}
        carSlug={carSlug}
        amount={amount}
        currency={currency}
        checkinDate={checkinDate}
        checkoutDate={checkoutDate}
        initialAvailable={initialAvailable}
      />
    </Elements>
  )
}
