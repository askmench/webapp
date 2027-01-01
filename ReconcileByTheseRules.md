# Know when each channel pays, by these rules

When the money of a reservation is due, and where Payout Monitor looks for it, is said by these skills, which Monthly Report goes by too, each an intent that references @PayoutRules.

- A line names each channel the rule is for. One that names @WaitingListings is for the reservations that still wait there for a home. One that names a status, such as @PMSReservationCanceled, is for the reservations of that status: nothing is to come of one that was canceled, unless a rule like that counts it.
- A line with a number to compare, such as fewer than 28 nights, says for which reservations it holds. So does a line that names a field you added to your reservations, with = or != and what it says, such as Yes. Where a reservation says nothing there, its listing is asked.
- The other lines name the entities under @PayoutTerms: whether the money comes into the bank or through Stripe, how many days after the booking, after check-in or after check-out it is due, how long it may take, and how much may come off; or that no payout comes.
- Change a number in one and the page follows. If your channel pays you once a month, let it take more days. Write one more, and it holds beside the others, once an administrator wrote it.
- A project can have a payment policy of its own: a rule that is kept to it, with a line such as ;@ and its handle. It holds for the listings of that project once whoever runs it wrote it, and comes before these.

#ReconcileByTheseRules

## Look for what Airbnb pays the day after check-in

Airbnb sends the money by the end of the business day after check-in, and a bank takes up to seven business days more. Reservations that begin on one day may come as one sum.

- @PMSNights < 28
- @PayoutDaysAfterCheckIn 1
- @PayoutDaysToArrive 11

#LookForWhatAirbnbPaysAfterCheckIn @Airbnb @PayoutIntoTheBank @PayoutRules

## Look for a long Airbnb stay month by month

A stay of 28 nights or more is paid in monthly parts, the first after check-in.

- @PMSNights >= 28
- @PayoutDaysAfterCheckIn 1
- @PayoutInPartsEvery 30
- @PayoutDaysToArrive 11

#LookForALongAirbnbStayMonthByMonth @Airbnb @PayoutIntoTheBank @PayoutRules

## Look for what Booking.com pays after check-out

Booking.com pays by bank transfer each day, each week on Thursday or once a month, as your account there says, or guests are charged through Stripe. It pays the full price and sends an invoice for its commission, or takes its commission and a payment fee off first. If you are paid once a month, let it take 45 days.

- @PMSNights >= 1
- @PayoutDaysAfterCheckOut 1
- @PayoutDaysToArrive 16
- @PayoutPercentOff 20

#LookForWhatBookingComPaysAfterCheckOut @Bookingcom @PayoutIntoTheBank @Stripe @PayoutRules

## Look for what Vrbo pays after check-in

Vrbo sends the money a business day after check-in, and it takes five to seven business days. Where a PMS charges the guest, it comes through Stripe instead, and Vrbo sends an invoice for its commission.

- @PMSNights >= 1
- @PayoutDaysAfterCheckIn 1
- @PayoutDaysToArrive 11
- @PayoutPercentOff 20

#LookForWhatVrboPaysAfterCheckIn @VRBO @PayoutIntoTheBank @Stripe @PayoutRules

## Look for what Hopper pays the day after check-in

Hopper pays the day after check-in, by bank transfer or with a card that is charged through Stripe. Its commission is off already in what the PMS says.

- @PMSNights >= 1
- @PayoutDaysAfterCheckIn 1
- @PayoutDaysToArrive 11

#LookForWhatHopperPaysAfterCheckIn @ChannelHopper @PayoutIntoTheBank @Stripe @PayoutRules

## Look for what a direct guest pays in Stripe

Whoever books on your website, by phone or by email pays you through Stripe, at once or in parts, from the day they book. By check-in it should all be there.

- @PMSNights >= 1
- @PayoutDaysAfterCheckIn 0
- @PayoutDaysToArrive 3

#LookForWhatADirectGuestPaysInStripe @PMSChannelDirect @PMSChannelManual @Stripe @PayoutRules

## Look for what other channels pay after check-out

Their terms differ, so they are given time: up to 45 days after check-out, and up to a quarter off.

- @PMSNights >= 1
- @PayoutDaysAfterCheckOut 1
- @PayoutDaysToArrive 45
- @PayoutPercentOff 25

#LookForWhatOtherChannelsPayAfterCheckOut @Expedia @Agoda @Tripadvisor @RentalsUnited @PayoutIntoTheBank @Stripe @PayoutRules

## Expect nothing for a stay that never got a home

A reservation on a listing that is no home waits there for one. If its stay is over and it still stands there, nobody stayed, so nothing is owed for it.

- @PayoutDaysAfterCheckOut 1

#ExpectNothingForAStayWithoutAHome @WaitingListings @NoPayoutComes @PayoutRules

## Count what a canceled reservation still owes

When somebody cancels late, Airbnb, Booking.com and Vrbo still pay you a part, or leave it to you to charge the guest. What your PMS says you still get for it counts as money to come: on the day any other reservation of that channel is due, and never before the day it was canceled.

A line names each channel this holds for. A reservation you took yourself is none of them: your PMS keeps its whole price after it is canceled, and nobody owes that.

#CountWhatACanceledReservationStillOwes @Airbnb @Bookingcom @VRBO @PMSReservationCanceled @PayoutRules
