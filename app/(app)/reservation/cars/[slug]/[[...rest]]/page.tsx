import { Metadata } from "next"
import Link from "next/link"
import { getCarBySlug } from "@/db/queries/car-repository"
import { SignedIn, SignedOut } from "@clerk/nextjs"
import { isValid } from "date-fns"

import { SearchParams } from "@/lib/types"
import {
  calculatePriceBreakdown,
  parseDateFromParam,
  validateDateRange,
} from "@/lib/utils"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ChevronLeftIcon } from "@/components/icons/chevron-left"
import { LogoLink } from "@/components/logoLink"

import { AuthSection } from "./components/auth-section"
import { BackButton } from "./components/back-button"
import { BookDetails } from "./components/book-details"
import { CarDetails } from "./components/car-details"
import { PaymentDetails } from "./components/payment-details"
import { PriceDetails } from "./components/price-details"

export const metadata: Metadata = {
  title: "Confirm and pay",
}

interface CarReservationPageProps {
  params: { slug: string }
  searchParams: {
    [SearchParams.CHECKIN]: string
    [SearchParams.CHECKOUT]: string
  }
}

function DateValidationError({
  kind,
  carSlug,
}: {
  kind: "missing" | "same-day" | "inverted" | "invalid"
  carSlug: string
}) {
  const title =
    kind === "missing"
      ? "Please select your dates"
      : kind === "same-day"
        ? "Minimum 1 day rental"
        : kind === "inverted"
          ? "Check-in date is after check-out"
          : "Invalid dates"

  const message =
    kind === "missing"
      ? "Both check-in and check-out dates are required to continue."
      : kind === "same-day"
        ? "Check-in and check-out dates cannot be the same. Please choose a later check-out date."
        : kind === "inverted"
          ? "Your check-in date falls after your check-out date. Please adjust your date selection."
          : "The dates you provided could not be recognised. Please try again."

  return (
    <>
      <div className="md:hidden">
        <div className="flex size-full flex-col">
          <header className="sticky top-0 z-40 border-b border-black/10 bg-white">
            <div className="px-5">
              <div className="relative flex h-[var(--site-header-height)] items-center">
                <BackButton className="z-40 -ml-2">
                  <ChevronLeftIcon className="size-5 shrink-0" />
                </BackButton>
                <div className="absolute inset-0 flex items-center justify-center self-center">
                  <h1 className="text-center text-base font-semibold">
                    Confirm and pay
                  </h1>
                </div>
              </div>
            </div>
          </header>
          <main className="px-5 py-8">
            <Alert variant="destructive">
              <AlertTitle>{title}</AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="flex-1">
                <Link href={`/cars/${carSlug}`}>Go back to select dates</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="flex-1">
                <Link href="/cars">Browse all cars</Link>
              </Button>
            </div>
          </main>
        </div>
      </div>
      <div className="hidden md:block">
        <header className="h-[var(--site-header-height)] w-full border-b border-black/10">
          <div className="flex h-full items-center px-5">
            <LogoLink />
          </div>
        </header>
        <main className="px-5 py-16">
          <div className="mx-auto sm:max-w-[90%] sm:px-0 xl:max-w-6xl">
            <div className="flex items-center">
              <BackButton className="-ml-12 mr-2">
                <ChevronLeftIcon className="size-5 shrink-0" />
              </BackButton>
              <h1 className="text-balance text-3xl font-semibold">
                Confirm and pay
              </h1>
            </div>
            <div className="py-12">
              <Alert variant="destructive" className="mb-6">
                <AlertTitle>{title}</AlertTitle>
                <AlertDescription>{message}</AlertDescription>
              </Alert>
              <div className="flex flex-col gap-3 sm:flex-row sm:max-w-md">
                <Button asChild size="lg" className="flex-1">
                  <Link href={`/cars/${carSlug}`}>
                    Go back to select dates
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="flex-1">
                  <Link href="/cars">Browse all cars</Link>
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  )
}

export default async function CarReservationPage({
  params,
  searchParams,
}: CarReservationPageProps) {
  const { checkin, checkout } = searchParams
  const car = await getCarBySlug(params.slug)

  if (!car) {
    throw new Error("Car is missing")
  }

  if (!checkin || !checkout) {
    return <DateValidationError kind="missing" carSlug={car.slug} />
  }

  const checkinDate = parseDateFromParam(checkin)
  const checkoutDate = parseDateFromParam(checkout)

  if (!isValid(checkinDate) || !isValid(checkoutDate)) {
    return <DateValidationError kind="invalid" carSlug={car.slug} />
  }

  const dateStatus = validateDateRange(checkinDate, checkoutDate)
  if (dateStatus === "same-day") {
    return <DateValidationError kind="same-day" carSlug={car.slug} />
  }
  if (dateStatus === "inverted") {
    return <DateValidationError kind="inverted" carSlug={car.slug} />
  }

  const priceBreakdown = calculatePriceBreakdown(
    Number(car.pricePerDay),
    car.currency,
    checkinDate,
    checkoutDate
  )

  const { days, subtotal, taxes, total, currency } = priceBreakdown

  return (
    <>
      {/* Phone and Tablets */}
      <div className="md:hidden">
        <div className="flex size-full flex-col">
          {/* header */}
          <header className="sticky top-0 z-40 border-b border-black/10 bg-white">
            <div className="px-5">
              <div className="relative flex h-[var(--site-header-height)] items-center">
                <BackButton className="z-40 -ml-2">
                  <ChevronLeftIcon className="size-5 shrink-0" />
                </BackButton>
                <div className="absolute inset-0 flex items-center justify-center self-center ">
                  <h1 className="text-center text-base font-semibold">
                    Confirm and pay
                  </h1>
                </div>
              </div>
            </div>
          </header>
          {/* main */}
          <main>
            <div className="pb-10 pt-2">
              <div className="px-5 py-3">
                <CarDetails car={car} />
              </div>
              <Separator className="my-3 h-[6px]" />
              <div className="px-5 py-3">
                <BookDetails
                  checkinDate={checkinDate}
                  checkoutDate={checkoutDate}
                />
              </div>
              <Separator className="my-3 h-[6px]" />
              <div className="px-5 py-3">
                <PriceDetails
                  days={days}
                  currency={currency}
                  subtotal={subtotal}
                  taxes={taxes}
                  total={total}
                />
              </div>
              <Separator className="my-3 h-[6px]" />
              <div className="px-5 py-3">
                <SignedOut>
                  <AuthSection />
                </SignedOut>
                <SignedIn>
                  <PaymentDetails
                    amount={total}
                    currency={currency}
                  />
                </SignedIn>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Desktop */}
      <div className="hidden md:block">
        <header className="h-[var(--site-header-height)] w-full border-b border-black/10">
          <div className="flex h-full items-center px-5">
            <LogoLink />
          </div>
        </header>
        <main>
          <div className="px-5 py-16">
            <div className="mx-auto sm:max-w-[90%] sm:px-0 xl:max-w-6xl">
              <div className="flex items-center">
                <BackButton className="-ml-12 mr-2">
                  <ChevronLeftIcon className="size-5 shrink-0" />
                </BackButton>
                <h1 className="text-balance text-3xl font-semibold">
                  Confirm and pay
                </h1>
              </div>
              <div className="py-12">
                <div className="grid grid-cols-[minmax(400px,560px)_minmax(285px,465px)] items-start justify-between gap-x-14">
                  <div>
                    <BookDetails
                      checkinDate={checkinDate}
                      checkoutDate={checkoutDate}
                    />
                    <Separator className="my-7" />
                    <SignedOut>
                      <AuthSection />
                    </SignedOut>
                    <SignedIn>
                      <PaymentDetails
                        amount={total}
                        currency={currency}
                      />
                    </SignedIn>
                  </div>
                  <aside className="sticky top-[var(--site-header-height)] rounded-xl border">
                    <div className="p-6">
                      <CarDetails car={car} />
                      <Separator className="my-7" />
                      <div className="hidden md:block">
                        <PriceDetails
                          days={days}
                          currency={currency}
                          subtotal={subtotal}
                          taxes={taxes}
                          total={total}
                        />
                      </div>
                    </div>
                  </aside>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  )
}
