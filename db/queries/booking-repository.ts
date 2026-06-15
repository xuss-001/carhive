import { and, eq, desc } from "drizzle-orm"

import { db } from ".."
import {
  bookingsTable,
  InsertBooking,
  SelectBooking,
} from "../schema"

export async function createBooking(
  data: InsertBooking
): Promise<SelectBooking> {
  const [booking] = await db.insert(bookingsTable).values(data).returning()
  return booking
}

export async function getBookingByStripePaymentIntentId(
  stripePaymentIntentId: SelectBooking["stripePaymentIntentId"]
) {
  return db.query.bookingsTable.findFirst({
    where: (fields) => eq(fields.stripePaymentIntentId, stripePaymentIntentId),
  })
}

export async function getBookingsByUserId(
  userId: SelectBooking["userId"]
): Promise<SelectBooking[]> {
  return db.query.bookingsTable.findMany({
    where: (fields) => eq(fields.userId, userId),
    orderBy: (fields) => [desc(fields.createdAt)],
  })
}

export async function getBookingByIdAndUserId(
  id: SelectBooking["id"],
  userId: SelectBooking["userId"]
) {
  return db.query.bookingsTable.findFirst({
    where: (fields) => and(eq(fields.id, id), eq(fields.userId, userId)),
  })
}

export async function updateBookingStatus(
  id: SelectBooking["id"],
  status: SelectBooking["status"]
): Promise<SelectBooking | undefined> {
  const [booking] = await db
    .update(bookingsTable)
    .set({ status })
    .where(eq(bookingsTable.id, id))
    .returning()
  return booking
}
