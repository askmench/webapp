# See that every reservation is paid out

Payout Monitor shows what your reservations are still to bring in, the past ones and the ones ahead, and which payouts are matched to money that arrived.

- All that is still to come stands first, in one bar: how much of it is overdue, how much is due now, and how much is not due yet. It looks at every reservation from the day you said counting begins, by check-in, and at every one ahead. Where nobody said a day, it looks at the last 90 days. Choose other days, a tag, a channel or a status over it: it opens on the same the next time, on every device.
- What is still owed for a reservation that was canceled late counts too, of the channels a skill names. Press Confirmed or Canceled to see how much of it all is of which.
- When a payout is due is said by skills, one for each channel. Your project can have a payment policy of its own, such as that whoever books directly pays at once: a skill that is kept to the project, which comes before the others.
- A reservation whose stay ended before it got a home is no longer counted. Under the numbers it says how many those are, by which skill, and shows them.
- Say from which day on reservations are counted where you choose the days. What began before it is counted nowhere any more.
- Under it stand what is due by listing, by the days since check-in and by the days ahead, how it went day by day, and what the reservations ahead bring in.
- What the reservations ahead bring in is told from the total payout of your PMS down to what the homeowner gets, each part by itself: what the channel keeps, the taxes, the cleaning fee, what the management keeps, and the rest. By currency, by channel and by listing, and all of it adds up to the total.
- Write down what was done about a payout, right on it: that you asked the channel, or charged the card again. Say by which day it is to come, and it waits until then and is not called overdue. Press Select to write it down for several at once. Each is an intent on the reservation: whoever runs the project reads it, and an AI model they ask about that reservation knows it.
- Over the numbers it says what changed since you last looked: what came, what is overdue now, what was canceled and what is new. Press one to see the reservations it is made of.
- Under each skill that says when a payout is due stands how long its payouts really took, in How payouts work and in Accounts. Where another number of days fits better, whoever may change the skill gives it that number with one press.
- It needs no bank. What your PMS has on file as paid is taken off, and so is what came into an account you connected.
- Press a number, a listing or a column, and the list below shows the reservations it is made of.
- Say where your money arrives: a spreadsheet of your bank transactions in the format of Tiller, through Google Drive, or your bank itself, through Plaid. What guests pay you directly is read from Stripe.
- Or drop a file on the page: a statement of your bank account, or the payout report of a channel, in CSV, Excel or OFX. It says what came in by it before anything is brought in, and you can say otherwise which column is which. Only what came in is kept, never the file, and the same file dropped twice brings in nothing twice.
- Every payout that fits a transaction beyond doubt is matched by itself: by the reservation ID, or by its channel, its amount and the days it was to come. So are several reservations paid in one sum, and one that is paid in parts.
- What fits but for a fee is offered for you to confirm, all at once if you like.
- Match the rest by hand: open a reservation to choose its transaction, or a transaction to tick the reservations it pays for, while the page adds them up.
- Take apart what does not belong together, say that a payout was settled another way, or that a transaction is for no reservation. Press Select to settle several at once, for one reason.
- Of the past payouts it says which share is reconciled. A reservation is counted there once its money should have come, so the share says what is missing and not what is still on its way.
- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.
- A loop that references @PayoutTasks keeps one task for each channel whose payouts are overdue: it names them, is brought up to date each time the loop runs, and is finished once nothing is overdue any more. Payout Monitor links to those tasks.
- A loop that references @DisputeTasks makes a task of each payment somebody disputes at their bank: why, which reservation it was for, and by when Stripe has to have your answer. The task then says how the bank decided. Payout Monitor begins such a loop for you once Stripe is connected.
- The number beside it is how many payouts are overdue, and Today says the same.
- Your transactions are shown to you, to whoever runs a project the connection is shared with, and to members who were given to see what homes earn, as Superpowers says. Those change nothing here. Nobody else sees them.

- @Reservations what each stay is to bring
- @Plaid what came into the bank
- @GoogleDrive a spreadsheet of bank transactions, kept in step
- @tasks one for each channel whose payouts are overdue
- @Guesty what it has on file as paid
- @Stripe what guests pay you directly

#SeeThatEveryReservationIsPaidOut @PayoutMonitor

## Know when each channel pays, by these rules

When the money of a reservation is due, and where Payout Monitor looks for it, is said by these skills, which Monthly Report goes by too, each an intent that references @PayoutRules.

- A line names each channel the rule is for. One that names @WaitingListings is for the reservations that still wait there for a home. One that names a status, such as @PMSReservationCanceled, is for the reservations of that status: nothing is to come of one that was canceled, unless a rule like that counts it.
- A line with a number to compare, such as fewer than 28 nights, says for which reservations it holds. So does a line that names a field you added to your reservations, with = or != and what it says, such as Yes. Where a reservation says nothing there, its listing is asked.
- The other lines name the entities under @PayoutTerms: whether the money comes into the bank or through Stripe, how many days after the booking, after check-in or after check-out it is due, how long it may take, and how much may come off; or that no payout comes.
- Change a number in one and the page follows. If your channel pays you once a month, let it take more days. Write one more, and it holds beside the others, once an administrator wrote it.
- A project can have a payment policy of its own: a rule that is kept to it, with a line such as ;@ and its handle. It holds for the listings of that project once whoever runs it wrote it, and comes before these.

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

### Expect nothing for a stay that never got a home

A reservation on a listing that is no home waits there for one. If its stay is over and it still stands there, nobody stayed, so nothing is owed for it.

- @PayoutDaysAfterCheckOut 1

#ExpectNothingForAStayWithoutAHome @WaitingListings @NoPayoutComes @PayoutRules

### Count what a canceled reservation still owes

When somebody cancels late, Airbnb, Booking.com and Vrbo still pay you a part, or leave it to you to charge the guest. What your PMS says you still get for it counts as money to come: on the day any other reservation of that channel is due, and never before the day it was canceled.

A line names each channel this holds for. A reservation you took yourself is none of them: your PMS keeps its whole price after it is canceled, and nobody owes that.

#CountWhatACanceledReservationStillOwes @Airbnb @Bookingcom @VRBO @PMSReservationCanceled @PayoutRules

## How payouts work

What is still to come of a reservation is what you are to be paid for it, less what is paid already.

- Not due yet: the day its money is due is still to come. A skill for its channel says which day that is: the day it was booked, or so many days after check-in or after check-out.
- Due now: from that day on, and for as many days as the skill gives it to arrive.
- Overdue: those days are over, and it is not here.
- Waiting: it would be overdue, but somebody wrote down by which day it is to come. Once that day is over, it is overdue again.
- Paid is what your PMS has on file as paid, or what came into an account you connected, whichever is more. What a channel kept for itself is not missing, as long as it is no more than the skill lets come off.
- A stay the channel pays for in parts has a part due after each of them.
- A reservation that was canceled has to come what your PMS says you still get for it, where a skill counts that for its channel. Any other that was canceled has nothing to come, and neither has one you said was settled another way, nor one whose stay ended before it got a home.
- A channel no skill speaks of is due from check-in on, and never overdue, since nobody knows by when it pays.
- Sums in several currencies are added up at the average market rate of the day, and say that they are estimated.

#KnowWhatIsOutstanding @PayoutMonitor
