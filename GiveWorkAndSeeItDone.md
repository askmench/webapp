# Give work, do it, and see it done

A task is an intent that references @ToDo, so it can be read, answered and changed like any other.

- One list holds what is open, grouped by when it is due, and one what is done. Every project has both of its own, and Unassigned shows what nobody has taken yet.
- What nobody has taken in a project you are in stands in your own list too, under what you have to do. One press takes it, and from then on it is yours.
- To add one, write its title, name who does it, say when it is due and choose its project. What you chose stays for the next task.
- Press a title, and the task opens: what it is, its checklist, its updates, the time on it, and everything that happened to it. A pen beside the title changes it, for whoever may.
- In the list, the status and the day it is due are changed with one press, and so are its people and its project where you may change them. Tick several tasks, and you change them together.
- A task is Cancelled (red), Pending (gray), Working (orange) or Finished (green). Working starts your clock, on one task at a time, and the time adds up for each person.
- Its checklist is the intents it leads to, as deep as you like. Each line is checked with a press, and says when it was checked, and by whom. Once nothing on it is open, you are asked to set the task to Finished. An administrator can do so before that, and what is left on it stays open.
- To ask somebody what is to be done, write @YesOrNo on a line of its own in the task you give them. Each of its steps then has a Yes and a No, and the task opens on the ones that wait for an answer. A No takes the step out of the way.
- Whoever has a task does the work of it: they go through its checklist, set its status, say when it is due, and can step off it. What it says, what it pays, how long it should take, who reads it and who has it are changed by whoever wrote it, by whoever it names as its administrator with _@ before their name, and by whoever runs its project or a project above that one. Nobody else takes a task from somebody who has it.
- When the last one who had a task steps off it, everyone in its project is told in Messages, and one press takes it. On a site with an agent that welcomes you, that agent tells them by email and on their phone too, and again when a task nobody took starts soon.
- A task you write in a project is kept to that project, unless you open its lock for everyone. One in no project is open until you shut the lock: then only you, administrators and the people it names can read it.
- Archive what you no longer want to see, and bring it back when you need it.
- Connect Claude, ChatGPT or another agent to Mench, and it reads your tasks there and sets where each stands, as you.
- See them as a list, or on a calendar by the month, the week or the day. Both are in Tasks.
- A task about a home, such as its cleaning, names its listing right after its status, and has a button for each report that can be made of it: something to fix, supplies to order, an expense, and what is in stock where that is kept track of. Each opens its form over the task, with that home already chosen.

#GiveWorkAndSeeItDone @tasks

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
