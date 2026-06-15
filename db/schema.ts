import {
  boolean,
  date,
  decimal,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core"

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

export type InsertLocation = typeof locationsTable.$inferInsert
export type SelectLocation = typeof locationsTable.$inferSelect

export type InsertCar = typeof carsTable.$inferInsert
export type SelectCar = typeof carsTable.$inferSelect

export const bookingsTable = pgTable("bookings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  carId: integer("car_id")
    .notNull()
    .references(() => carsTable.id),
  userId: varchar("user_id", { length: 255 }).notNull(),
  userEmail: varchar("user_email", { length: 255 }).notNull(),
  checkinDate: date("checkin_date").notNull(),
  checkoutDate: date("checkout_date").notNull(),
  status: text("status").notNull().default("pending"),
  paymentIntentId: varchar("payment_intent_id", { length: 255 }),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("usd"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
})

export type InsertBooking = typeof bookingsTable.$inferInsert
export type SelectBooking = typeof bookingsTable.$inferSelect
