"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"

import { SearchParams } from "@/lib/types"
import { constructUrlWithParams } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const BOOKING_PARAMS = [
  SearchParams.LOCATION,
  SearchParams.LAT,
  SearchParams.LNG,
  SearchParams.CHECKIN,
  SearchParams.CHECKOUT,
]

export function CarDetailsButton({ carSlug }: { carSlug: string }) {
  const searchParams = useSearchParams()
  const newParams = new URLSearchParams()

  BOOKING_PARAMS.forEach((param) => {
    const values = searchParams.getAll(param)
    values.forEach((value) => newParams.append(param, value))
  })

  const href = constructUrlWithParams(`/cars/${carSlug}`, newParams)

  return (
    <Button
      variant={"outline"}
      className="h-9 w-full hover:border-transparent hover:bg-neutral-900 hover:text-white"
      asChild
    >
      <Link href={href}>View Details</Link>
    </Button>
  )
}
