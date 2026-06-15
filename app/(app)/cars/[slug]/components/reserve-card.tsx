"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { SelectCar } from "@/db/schema"
import { addDays, format } from "date-fns"
import { DateRange } from "react-day-picker"

import { SearchParams } from "@/lib/types"
import {
  cn,
  constructUrlWithParams,
  formatAmountForDisplay,
  calculatePriceBreakdown,
  formatDateToParam,
  parseDateFromParam,
  validateDateRange,
} from "@/lib/utils"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface ReserveCardProps {
  car: SelectCar
}

export function ReserveCard({ car }: ReserveCardProps) {
  const { push } = useRouter()
  const searchParams = useSearchParams()
  const [date, setDate] = useState<DateRange | undefined>(undefined)

  useEffect(() => {
    const checkinParam = searchParams.get(SearchParams.CHECKIN)
    const checkoutParam = searchParams.get(SearchParams.CHECKOUT)

    const checkinDate = checkinParam ? parseDateFromParam(checkinParam) : undefined
    const checkoutDate = checkoutParam ? parseDateFromParam(checkoutParam) : undefined

    if (checkinDate || checkoutDate) {
      setDate({ from: checkinDate, to: checkoutDate })
    } else {
      setDate(undefined)
    }

    return () => {
      setDate(undefined)
    }
  }, [searchParams])

  const dateValidation = useMemo(
    () => validateDateRange(date?.from, date?.to),
    [date?.from, date?.to]
  )

  const priceBreakdown = useMemo(() => {
    if (dateValidation === "ok") {
      return calculatePriceBreakdown(
        Number(car.pricePerDay),
        car.currency,
        date!.from!,
        date!.to!
      )
    }
    return null
  }, [dateValidation, date, car.pricePerDay, car.currency])

  const handleClick = () => {
    const newParams = new URLSearchParams(searchParams.toString())

    if (date?.from) {
      newParams.set(SearchParams.CHECKIN, formatDateToParam(date.from))
    }
    if (date?.to) {
      newParams.set(SearchParams.CHECKOUT, formatDateToParam(date.to))
    }

    push(constructUrlWithParams(`/reservation/cars/${car.slug}`, newParams))
  }

  return (
    <div className="rounded-xl border shadow-[0_6px_16px_rgba(0,0,0,0.12)]">
      <div className="p-6">
        {priceBreakdown ? (
          <>
            <span className="block text-xl font-semibold tabular-nums">
              {formatAmountForDisplay(priceBreakdown.subtotal, car.currency)}
            </span>
            <span className="text-[14px] text-neutral-800">
              Total before taxes
            </span>
          </>
        ) : dateValidation === "inverted" ? (
          <div>
            <span className="block text-xl font-medium">
              Check-in date must be before check-out
            </span>
            <span className="text-[14px] text-neutral-600">
              Please select valid dates
            </span>
          </div>
        ) : dateValidation === "same-day" ? (
          <div>
            <span className="block text-xl font-medium">
              Minimum 1 day rental
            </span>
            <span className="text-[14px] text-neutral-600">
              Check-out must be after check-in date
            </span>
          </div>
        ) : (
          <span className="text-xl font-medium">Add dates for prices</span>
        )}
        <div className="pt-6">
          <div className={"grid gap-2"}>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={"outline"}
                  className={cn(
                    "h-auto w-full justify-start border-neutral-400 p-0 text-left font-normal",
                    !date && "text-muted-foreground",
                    (dateValidation === "inverted" ||
                      dateValidation === "same-day") &&
                      "border-red-500 focus-visible:ring-red-500"
                  )}
                >
                  <div className="grid w-full grid-cols-2">
                    <div className="flex flex-col border-r border-neutral-400 px-3 py-2">
                      <span className="text-[13px] font-medium text-black">
                        Check in
                      </span>
                      {date?.from ? (
                        <span>{format(date.from, "dd/MM/yyyy")}</span>
                      ) : (
                        <span className="text-neutral-600">Add date</span>
                      )}
                    </div>
                    <div className="flex flex-col px-3 py-2">
                      <span className="text-[13px] font-medium text-black">
                        Check out
                      </span>
                      {date?.to ? (
                        <span>{format(date.to, "dd/MM/yyyy")}</span>
                      ) : (
                        <span className="text-neutral-600">Add date</span>
                      )}
                    </div>
                  </div>
                </Button>
              </PopoverTrigger>
              <PopoverContent
                collisionPadding={20}
                className="w-auto p-0"
                align="start"
              >
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={setDate}
                  numberOfMonths={2}
                  disabled={(date) => date <= addDays(new Date(), 1)}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
        {dateValidation === "inverted" && (
          <div className="pt-4">
            <Alert variant="destructive">
              <AlertDescription>
                Your check-in date is after your check-out date. Please adjust your dates.
              </AlertDescription>
            </Alert>
          </div>
        )}
        {dateValidation === "same-day" && (
          <div className="pt-4">
            <Alert variant="destructive">
              <AlertDescription>
                The minimum rental period is 1 day. Please select a later check-out date.
              </AlertDescription>
            </Alert>
          </div>
        )}
        <div className="pt-6">
          <Button
            size={"lg"}
            className="w-full text-[15px]"
            disabled={dateValidation !== "ok"}
            onClick={handleClick}
          >
            Reserve
          </Button>
        </div>
        {dateValidation === "ok" && (
          <div className="pt-4">
            <p className="text-center text-sm text-neutral-600">
              You won&apos;t be charged yet
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
