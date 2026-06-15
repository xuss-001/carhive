"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import Link from "next/link"
import { formatDateRangeForDisplay } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { checkCarAvailability } from "@/actions/bookings"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CircleCheckIcon } from "@/components/icons/circle-check"
import { CircleAlertIcon } from "@/components/icons/circle-alert"
import { RefreshCwIcon } from "@/components/icons/refresh-cw"
import { CarIcon } from "@/components/icons/car"

interface BookDetailsProps {
  carId: number
  carSlug: string
  checkinDate: Date
  checkoutDate: Date
  initialAvailable: boolean
}

type AvailabilityStatus = "checking" | "available" | "unavailable"

export function BookDetails({
  carId,
  carSlug,
  checkinDate,
  checkoutDate,
  initialAvailable,
}: BookDetailsProps) {
  const [status, setStatus] = useState<AvailabilityStatus>(
    initialAvailable ? "available" : "unavailable"
  )
  const [message, setMessage] = useState<string>("")
  const [lastChecked, setLastChecked] = useState<Date | null>(null)
  const isMounted = useRef(true)

  if (!checkinDate || !checkoutDate) {
    throw new Error("Both check-in and check-out dates must be provided.")
  }

  const checkinStr = checkinDate.toISOString()
  const checkoutStr = checkoutDate.toISOString()

  const checkAvailability = useCallback(
    async (showCheckingState = true) => {
      if (showCheckingState) {
        setStatus("checking")
      }

      const result = await checkCarAvailability(carId, checkinStr, checkoutStr)

      if (!isMounted.current) return

      const newStatus = result.available ? "available" : "unavailable"

      setStatus((prev) =>
        prev === "checking" || prev !== newStatus ? newStatus : prev
      )
      if (result.message) setMessage(result.message)
      setLastChecked(new Date())
    },
    [carId, checkinStr, checkoutStr]
  )

  useEffect(() => {
    isMounted.current = true

    const interval = setInterval(() => {
      checkAvailability(false)
    }, 30000)

    return () => {
      isMounted.current = false
      clearInterval(interval)
    }
  }, [checkAvailability])

  const getStatusBadge = () => {
    switch (status) {
      case "checking":
        return (
          <div className="flex items-center gap-2 text-amber-700 bg-amber-50 px-3 py-2 rounded-lg transition-all duration-300">
            <RefreshCwIcon className="size-4 animate-spin" />
            <span className="text-sm font-medium">正在检查可用性...</span>
          </div>
        )
      case "available":
        return (
          <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg transition-all duration-300">
            <CircleCheckIcon className="size-4" />
            <span className="text-sm font-medium">车辆可用</span>
            {lastChecked && (
              <span className="text-xs text-emerald-600">
                (最后检查: {lastChecked.toLocaleTimeString()})
              </span>
            )}
          </div>
        )
      case "unavailable":
        return (
          <div className="flex items-center gap-2 text-red-700 bg-red-50 px-3 py-2 rounded-lg transition-all duration-300">
            <CircleAlertIcon className="size-4" />
            <span className="text-sm font-medium">车辆已被预订</span>
          </div>
        )
    }
  }

  return (
    <>
      <h2 className="text-[22px] font-semibold">Your trip</h2>
      <div className="pt-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base">
            <strong>Dates</strong>
          </h3>
          <p>
            {formatDateRangeForDisplay(checkinStr, checkoutStr)}
          </p>
        </div>

        <div className="pt-2 min-h-[40px]">
          <div
            className={cn(
              "transition-opacity duration-300 ease-in-out",
              status ? "opacity-100" : "opacity-0"
            )}
          >
            {getStatusBadge()}
          </div>
        </div>

        <div
          className={cn(
            "transition-all duration-300 ease-in-out overflow-hidden",
            status === "unavailable"
              ? "max-h-[300px] opacity-100"
              : "max-h-0 opacity-0"
          )}
        >
          <Alert variant="destructive" className="mt-4">
            <CarIcon className="size-4" />
            <AlertTitle>车辆暂时不可用</AlertTitle>
            <AlertDescription className="mt-2 space-y-3">
              <p>{message || "抱歉，这辆车在您选择的日期已被其他用户预订。"}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => checkAvailability(true)}
                  disabled={status === "checking"}
                >
                  <RefreshCwIcon
                    className={`size-4 mr-2 ${status === "checking" ? "animate-spin" : ""}`}
                  />
                  重新检查
                </Button>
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
        </div>

        <p
          className={cn(
            "text-xs text-neutral-500 pt-1 transition-opacity duration-300",
            status === "available" ? "opacity-100" : "opacity-0"
          )}
        >
          系统每30秒自动检查车辆可用性，如有变动会立即通知您。
        </p>
      </div>
    </>
  )
}
