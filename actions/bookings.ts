"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@clerk/nextjs/server"

import {
  isCarAvailable,
  createBooking as dbCreateBooking,
  updateBookingStatus,
} from "@/db/queries/car-repository"
import { InsertBooking } from "@/db/schema"

export async function checkCarAvailability(
  carId: number,
  checkinDate: string,
  checkoutDate: string
): Promise<{ available: boolean; message?: string }> {
  try {
    const checkin = new Date(checkinDate)
    const checkout = new Date(checkoutDate)

    const available = await isCarAvailable(carId, checkin, checkout)

    if (!available) {
      return {
        available: false,
        message:
          "这辆车在所选日期已被预订。请选择其他日期或查看其他车辆。",
      }
    }

    return { available: true }
  } catch (error) {
    console.error("Error checking car availability:", error)
    return {
      available: false,
      message: "检查车辆可用性时出错，请稍后重试。",
    }
  }
}

export async function createBooking(
  data: Omit<InsertBooking, "userId" | "status">
): Promise<{ success: boolean; bookingId?: number; error?: string }> {
  try {
    const { userId } = await auth()

    if (!userId) {
      return { success: false, error: "请先登录后再预订" }
    }

    const checkin = new Date(data.checkinDate)
    const checkout = new Date(data.checkoutDate)

    const available = await isCarAvailable(data.carId, checkin, checkout)

    if (!available) {
      return {
        success: false,
        error: "抱歉，这辆车在所选日期已被其他用户预订。",
      }
    }

    const booking = await dbCreateBooking({
      ...data,
      userId,
      status: "pending",
    })

    revalidatePath(`/reservation/cars`)

    return { success: true, bookingId: booking.id }
  } catch (error) {
    console.error("Error creating booking:", error)
    return { success: false, error: "创建预订时出错，请稍后重试。" }
  }
}

export async function confirmBooking(
  bookingId: number,
  paymentIntentId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await updateBookingStatus(bookingId, "confirmed", paymentIntentId)
    return { success: true }
  } catch (error) {
    console.error("Error confirming booking:", error)
    return { success: false, error: "确认预订时出错。" }
  }
}

export async function cancelBooking(
  bookingId: number
): Promise<{ success: boolean; error?: string }> {
  try {
    await updateBookingStatus(bookingId, "cancelled")
    return { success: true }
  } catch (error) {
    console.error("Error cancelling booking:", error)
    return { success: false, error: "取消预订时出错。" }
  }
}
