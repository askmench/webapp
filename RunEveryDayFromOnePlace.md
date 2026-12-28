# Run the work of every day from one place

Operations holds what the work of a day is made of, a tab for each part of it.

- It opens on your tasks: what is overdue, what is due, and what comes next.
- Calendar shows the same tasks on their days, by the month, the week or the day.
- Report what is broken in a home, order supplies for one, say what you paid for it, and see what you are paid, and when.
- Inventory says what every listing has in stock, and asks somebody to count it.
- Tasks and Calendar are apps by themselves too, for whoever wants only those in their menu.

#RunEveryDayFromOnePlace @Operations

## Say what is late, what ends soon and what to look at, by these rules

Each is an intent that references @AttentionRules.

- One line names what it is about, such as tasks or licenses.
- A line that names one of the entities under @AttentionMeasures with a number, such as more than 30, says when it holds. It holds where all of these lines do.
- A line that names one of the entities under @AttentionSays says what follows.
- Change a number in one and what is called late changes within a minute. Write one more, and it holds beside the others, once an administrator wrote it. Delete one, and nothing is said by it any more.

#CallThingsLateByTheseRules

### Call a task late once the day it was due is over

On the day it is due a task is still in time, whatever the hour. From the next day on it stands under what is overdue in Tasks, and in red in the calendar.

- @DaysPastDue >= 1

#CallATaskLateOnceItsDayIsOver @IsLate @AttentionRules @tasks

### Call an invoice late once the day it was due is over

It moves from what is owed to what is late, in the list of your invoices. Nobody is written to.

- @DaysPastDue >= 1

#CallAnInvoiceLateOnceItsDayIsOver @IsLate @AttentionRules @InvoiceFullPaymentDueBy

### Call the work Mench does by itself late once it missed a run

One run may wait until another is done. Once more than two of its paces went by since its last run, something is wrong: a test case fails, and a task is made of it.

- @PacesSinceItsLastRun > 2

#CallItsOwnWorkLateOnceItMissedARun @IsLate @AttentionRules @BackgroundJobs

### Call the work Mench does by itself stuck once a run goes on far too long

A run that copies the whole of Mench takes its time. One that goes on for longer than half an hour, and for longer than two of its paces, hangs.

- @MinutesAtOneRun > 30
- @PacesAtOneRun > 2

#CallItsOwnWorkStuckOnceARunGoesOnTooLong @IsStuck @AttentionRules @BackgroundJobs

### Reset a listing on a channel where its live rating fell too low

One that starts fresh is booked sooner than one that carries a low rating. A channel placed under @ChannelsWithoutReset is left out: it does not allow it.

- @LiveRatingInPercent < 75

#ResetAListingWhoseRatingFell @NeedsAReset @AttentionRules @Channels

### Look at a channel nobody books a listing through any more

It is live there, no reservation came from it for so many days, and none is ahead. Its page, its price or its place in the search may be the reason.

- @DaysWithoutAReservation > 90

#LookAtAChannelNobodyBooksThrough @NobodyBooksThere @AttentionRules @Channels

### Watch a channel that went quiet for a listing

A first sign, before it is one to look at.

- @DaysWithoutAReservation > 30

#WatchAChannelThatWentQuiet @FewerBookThere @AttentionRules @Channels

### Renew a license before it ends

A city may take weeks, and a channel takes a listing down whose license is over.

- @DaysUntilALicenseExpires <= 60

#RenewALicenseBeforeItEnds @EndsSoon @AttentionRules @Licenses

### Suggest a task for every rating below 10

What kept a stay from a 10 is worth a step, however small. One without words asks the guest what it was.

- @RatingOutOfTen < 10

#SuggestATaskForARatingBelowTen @SuggestATask @AttentionRules @Reviews
