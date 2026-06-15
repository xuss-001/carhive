import { and, eq, lt, gt, not } from "drizzle-orm"

import { db } from ".."
import {
  SelectCar,
  InsertBooking,
  SelectBooking,
  bookingsTable,
} from "../schema"

export async function getCars() {
  return db.query.carsTable.findMany()
}

export async function getCarBySlug(slug: SelectCar["slug"]) {
  return db.query.carsTable.findFirst({
    where: (fields, operators) => eq(fields.slug, slug),
  })
}

export async function isCarAvailable(
  carId: number,
  checkinDate: Date,
  checkoutDate: Date,
  excludeBookingId?: number
): Promise<boolean> {
  const conditions = [
    eq(bookingsTable.carId, carId),
    not(eq(bookingsTable.status, "cancelled")),
    lt(bookingsTable.checkinDate, checkoutDate),
    gt(bookingsTable.checkoutDate, checkinDate),
  ]

  if (excludeBookingId) {
    conditions.push(not(eq(bookingsTable.id, excludeBookingId)))
  }

  const overlappingBookings = await db
    .select({ id: bookingsTable.id })
    .from(bookingsTable)
    .where(and(...conditions))
    .limit(1)

  return overlappingBookings.length === 0
}

export async function createBooking(
  data: InsertBooking
): Promise<SelectBooking> {
  const [booking] = await db.insert(bookingsTable).values(data).returning()
  return booking
}

export async function updateBookingStatus(
  bookingId: number,
  status: SelectBooking["status"],
  paymentIntentId?: string
): Promise<SelectBooking | undefined> {
  const updateData: Partial<InsertBooking> = { status }
  if (paymentIntentId) {
    updateData.paymentIntentId = paymentIntentId
  }

  const [updated] = await db
    .update(bookingsTable)
    .set(updateData)
    .where(eq(bookingsTable.id, bookingId))
    .returning()

  return updated
}

export async function getBookingById(
  bookingId: number
): Promise<SelectBooking | undefined> {
  return db.query.bookingsTable.findFirst({
    where: eq(bookingsTable.id, bookingId),
  })
}

export async function getBookingByPaymentIntentId(
  paymentIntentId: string
): Promise<SelectBooking | undefined> {
  return db.query.bookingsTable.findFirst({
    where: eq(bookingsTable.paymentIntentId, paymentIntentId),
  })
}
