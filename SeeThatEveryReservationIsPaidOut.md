# See that every reservation is paid out

Payout Monitor shows what your channels still owe you, and which of your past payouts are matched to money that arrived.

- What is outstanding stands first: how much, of how many reservations and listings, and how much of it is overdue. It looks at the last 90 days, by check-in. Choose other days, a tag or a channel over it.
- It needs no bank. What your PMS has on file as paid is taken off, and so is what came into an account you connected.
- Press a number, a listing or a column, and the list below shows the reservations it is made of.
- Say where your money arrives: a spreadsheet of your bank transactions in the format of Tiller, through Google Drive, or your bank itself, through Plaid. What guests pay you directly is read from Stripe.
- Every payout that fits a transaction beyond doubt is matched by itself: by the reservation ID, or by its channel, its amount and the days it was to come. So are several reservations paid in one sum, and one that is paid in parts.
- What fits but for a fee is offered for you to confirm, all at once if you like.
- Match the rest by hand: open a reservation to choose its transaction, or a transaction to tick the reservations it pays for, while the page adds them up.
- Take apart what does not belong together, say that a payout was settled another way, or that a transaction is for no reservation.
- A reservation is counted once its money should have come, so the percentage says what is missing and not what is still on its way.
- Your transactions are shown to you and to whoever runs a project the connection is shared with, and to nobody else.

#SeeThatEveryReservationIsPaidOut @PayoutMonitor

## Know when each channel pays, by these rules

When the money of a reservation should have come, and where Payout Monitor looks for it, is said by these, each an intent that references @PayoutRules.

- A line names each channel the rule is for.
- A line with a number to compare, such as fewer than 28 nights, says for which reservations it holds.
- The other lines name the entities under @PayoutTerms: whether the money comes into the bank or through Stripe, how many days after check-in or check-out it is sent, how long it may take, and how much may come off.
- Change a number in one and the page follows. If your channel pays you once a month, let it take more days. Write one more, and it holds beside the others, once an administrator wrote it.

#ReconcileByTheseRules

### Look for what Airbnb pays the day after check-in

Airbnb sends the money by the end of the business day after check-in, and a bank takes up to seven business days more. Reservations that begin on one day may come as one sum.

- @PMSNights < 28
- @PayoutDaysAfterCheckIn 1
- @PayoutDaysToArrive 11

#LookForWhatAirbnbPaysAfterCheckIn @Airbnb @PayoutIntoTheBank @PayoutRules

### Look for a long Airbnb stay month by month

A stay of 28 nights or more is paid in monthly parts, the first after check-in.

- @PMSNights >= 28
- @PayoutDaysAfterCheckIn 1
- @PayoutInPartsEvery 30
- @PayoutDaysToArrive 11

#LookForALongAirbnbStayMonthByMonth @Airbnb @PayoutIntoTheBank @PayoutRules

### Look for what Booking.com pays after check-out

Booking.com pays by bank transfer each day, each week on Thursday or once a month, as your account there says, or guests are charged through Stripe. It pays the full price and sends an invoice for its commission, or takes its commission and a payment fee off first. If you are paid once a month, let it take 45 days.

- @PMSNights >= 1
- @PayoutDaysAfterCheckOut 1
- @PayoutDaysToArrive 16
- @PayoutPercentOff 20

#LookForWhatBookingComPaysAfterCheckOut @Bookingcom @PayoutIntoTheBank @Stripe @PayoutRules

### Look for what Vrbo pays after check-in

Vrbo sends the money a business day after check-in, and it takes five to seven business days. Where a PMS charges the guest, it comes through Stripe instead, and Vrbo sends an invoice for its commission.

- @PMSNights >= 1
- @PayoutDaysAfterCheckIn 1
- @PayoutDaysToArrive 11
- @PayoutPercentOff 20

#LookForWhatVrboPaysAfterCheckIn @VRBO @PayoutIntoTheBank @Stripe @PayoutRules

### Look for what Hopper pays the day after check-in

Hopper pays the day after check-in, by bank transfer or with a card that is charged through Stripe. Its commission is off already in what the PMS says.

- @PMSNights >= 1
- @PayoutDaysAfterCheckIn 1
- @PayoutDaysToArrive 11

#LookForWhatHopperPaysAfterCheckIn @ChannelHopper @PayoutIntoTheBank @Stripe @PayoutRules

### Look for what a direct guest pays in Stripe

Whoever books on your website, by phone or by email pays you through Stripe, at once or in parts, from the day they book. By check-in it should all be there.

- @PMSNights >= 1
- @PayoutDaysAfterCheckIn 0
- @PayoutDaysToArrive 3

#LookForWhatADirectGuestPaysInStripe @PMSChannelDirect @PMSChannelManual @Stripe @PayoutRules

### Look for what other channels pay after check-out

Their terms differ, so they are given time: up to 45 days after check-out, and up to a quarter off.

- @PMSNights >= 1
- @PayoutDaysAfterCheckOut 1
- @PayoutDaysToArrive 45
- @PayoutPercentOff 25

#LookForWhatOtherChannelsPayAfterCheckOut @Expedia @Agoda @Tripadvisor @RentalsUnited @PayoutIntoTheBank @Stripe @PayoutRules
