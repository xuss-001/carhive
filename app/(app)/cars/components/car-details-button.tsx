"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"

import { constructUrlWithParams } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export function CarDetailsButton({ carSlug }: { carSlug: string }) {
  const searchParams = useSearchParams()
  const newParams = new URLSearchParams(searchParams.toString())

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
