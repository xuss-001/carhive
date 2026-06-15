import { currentUser } from "@clerk/nextjs/server"

import ElementsForm from "./elements-form"

export async function PaymentDetails({
  carId,
  carSlug,
  amount,
  currency,
  checkinDate,
  checkoutDate,
  isCarAvailable,
}: {
  carId: number
  carSlug: string
  amount: number
  currency: string
  checkinDate: Date
  checkoutDate: Date
  isCarAvailable: boolean
}) {
  const user = await currentUser()

  return (
    <>
      <h2 className="text-[22px] font-semibold">Pay with</h2>

      <div className="pt-5">
        <ElementsForm
          userEmail={user?.primaryEmailAddress?.emailAddress!}
          carId={carId}
          carSlug={carSlug}
          amount={amount}
          currency={currency}
          checkinDate={checkinDate}
          checkoutDate={checkoutDate}
          initialAvailable={isCarAvailable}
        />
      </div>
    </>
  )
}
