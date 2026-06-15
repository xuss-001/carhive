import {
  boolean,
  date,
  decimal,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core"
import { relations } from "drizzle-orm"

export const locationsTable = pgTable("locations", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  imageUrl: text("image_url"),
  featured: boolean("featured").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const carsTable = pgTable("cars", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  bodyStyle: text("body_style").notNull(),
  powertrain: text("powertrain").notNull(),
  transmission: text("transmission").notNull(),
  seats: smallint("seats").notNull(),
  description: text("description").notNull(),
  features: text("features").array().notNull(),
  rating: decimal("rating", { precision: 2, scale: 1 }).notNull(),
  reviewCount: decimal("review_count", { precision: 10, scale: 0 }).notNull(),
  unlimitedMileage: boolean("unlimited_mileage").default(false),
  imageUrl: text("image_url").notNull(),
  pricePerDay: decimal("price_per_day", {
    precision: 10,
    scale: 2,
  }).notNull(),
  currency: text("currency").notNull().default("usd"),
  priceId: text("price_id").default(""),
  status: text("status").default("active"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled",
  "refunded",
])

export const bookingsTable = pgTable(
  "bookings",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id").notNull(),
    carId: integer("car_id")
      .notNull()
      .references(() => carsTable.id),
    carSlug: text("car_slug").notNull(),
    carName: text("car_name").notNull(),
    carImageUrl: text("car_image_url").notNull(),
    checkin: date("checkin").notNull(),
    checkout: date("checkout").notNull(),
    days: smallint("days").notNull(),
    pricePerDay: decimal("price_per_day", {
      precision: 10,
      scale: 2,
    }).notNull(),
    subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
    taxes: decimal("taxes", { precision: 10, scale: 2 }).notNull(),
    total: decimal("total", { precision: 10, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("usd"),
    status: bookingStatusEnum("status").notNull().default("pending"),
    stripePaymentIntentId: text("stripe_payment_intent_id").notNull(),
    stripeChargeId: text("stripe_charge_id"),
    userEmail: text("user_email"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => {
    return {
      stripePaymentIntentIdUnique: uniqueIndex(
        "bookings_stripe_payment_intent_id_unique"
      ).on(table.stripePaymentIntentId),
    }
  }
)

export const carsRelations = relations(carsTable, ({ many }) => ({
  bookings: many(bookingsTable),
}))

export const bookingsRelations = relations(bookingsTable, ({ one }) => ({
  car: one(carsTable, {
    fields: [bookingsTable.carId],
    references: [carsTable.id],
  }),
}))

export type InsertLocation = typeof locationsTable.$inferInsert
export type SelectLocation = typeof locationsTable.$inferSelect

export type InsertCar = typeof carsTable.$inferInsert
export type SelectCar = typeof carsTable.$inferSelect

export type InsertBooking = typeof bookingsTable.$inferInsert
export type SelectBooking = typeof bookingsTable.$inferSelect
