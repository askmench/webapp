# Say what is late, what ends soon, what is pending and what to look at, by these rules

Each is an intent that references @AttentionRules.

- A line names what it is about, such as tasks, licenses, or conversations with guests. One rule can be about several.
- A line that names one of the entities under @AttentionMeasures with a number, such as more than 30, says when it holds. It holds where all of these lines do.
- A line that names one of the entities under @AttentionSays says what follows.
- Change a number in one, and what is called late or pending changes at once. Write one more, and it holds beside the others, once an administrator wrote it. Delete one, and nothing is said by it any more.

#CallThingsLateByTheseRules

## Call a task late once the day it was due is over

On the day it is due a task is still in time, whatever the hour. From the next day on it stands under what is overdue in Tasks, and in red in the calendar.

- @DaysPastDue >= 1

#CallATaskLateOnceItsDayIsOver @IsLate @AttentionRules @tasks

## Call an invoice late once the day it was due is over

It moves from what is owed to what is late, in the list of your invoices. Nobody is written to.

- @DaysPastDue >= 1

#CallAnInvoiceLateOnceItsDayIsOver @IsLate @AttentionRules @InvoiceFullPaymentDueBy

## Call the work Mench does by itself late once it missed a run

One run may wait until another is done. Once more than two of its paces went by since its last run, something is wrong: a test of Mench Tests fails, and a task is made of it.

- @PacesSinceItsLastRun > 2

#CallItsOwnWorkLateOnceItMissedARun @IsLate @AttentionRules @BackgroundJobs

## Call the work Mench does by itself stuck once a run goes on far too long

A run that copies the whole of Mench takes its time. One that goes on for longer than half an hour, and for longer than two of its paces, hangs.

- @MinutesAtOneRun > 30
- @PacesAtOneRun > 2

#CallItsOwnWorkStuckOnceARunGoesOnTooLong @IsStuck @AttentionRules @BackgroundJobs

## Reset a listing on a channel where its live rating fell too low

One that starts fresh is booked sooner than one that carries a low rating. A channel placed under @ChannelsWithoutReset is left out: it does not allow it.

- @LiveRatingInPercent < 75

#ResetAListingWhoseRatingFell @NeedsAReset @AttentionRules @Channels

## Look at a channel nobody books a listing through any more

It is live there, no reservation came from it for so many days, and none is ahead. Its page, its price or its place in the search may be the reason.

- @DaysWithoutAReservation > 90

#LookAtAChannelNobodyBooksThrough @NobodyBooksThere @AttentionRules @Channels

## Watch a channel that went quiet for a listing

A first sign, before it is one to look at.

- @DaysWithoutAReservation > 30

#WatchAChannelThatWentQuiet @FewerBookThere @AttentionRules @Channels

## Renew a license before it ends

A city may take weeks, and a channel takes a listing down whose license is over.

- @DaysUntilALicenseExpires <= 60

#RenewALicenseBeforeItEnds @EndsSoon @AttentionRules @Licenses

## Suggest a task for every rating below 10

What kept a stay from a 10 is worth a step, however small. One without words asks the guest what it was.

- @RatingOutOfTen < 10

#SuggestATaskForARatingBelowTen @SuggestATask @AttentionRules @Reviews

## Call a conversation pending until whoever wrote last is answered

With a person or a few people, by email, by text or on WhatsApp: what somebody wrote waits until it is answered, or said to be done.

- @NotAnsweredYet >= 1

#CallAConversationPendingUntilItIsAnswered @MessagesPending @AttentionRules @MessagesWithPeople @MessagesWithGroups @PMSEmails @TextsAndCalls @WhatsAppChats

## Call a guest pending until they are answered, for as long as an answer still helps them

A question from months ago needs no answer any more. After as many days as this rule says its conversation counts as done, until the guest writes again.

- @NotAnsweredYet >= 1
- @DaysNotAnswered <= 30

#CallAGuestPendingUntilTheyAreAnswered @MessagesPending @AttentionRules @Conversations

## Call what an AI model or the group of a project said pending until you looked at it

An answer you asked for, and what is written to everybody in a project, asks for nothing more once you read it.

- @NotAnsweredYet >= 1
- @NotLookedAtYet >= 1

#CallWhatAnAIModelOrAProjectSaidPendingUntilYouLook @MessagesPending @AttentionRules @MessagesWithAI @MessagesWithProjects

## Call a message that names you pending until you answer it

Most of what is written in the group of a project asks nobody in particular. What names you asks you.

- @NamesYouThere >= 1

#CallAMessageThatNamesYouPending @MessagesPending @AttentionRules @MessagesWithProjects

## Call a conversation pending while something in it asks for you

A task you were given, somebody who wants to join, a question of an AI model, a review, a task made from what a guest wrote that is done: which of these ask for you is said by a list of its own, @ActionsThatCount. Each waits until it was seen to, or until you say that the conversation is done.

- @ThingsThatAskForYou >= 1

#CallAConversationPendingWhileItAsksForYou @MessagesPending @AttentionRules @MessagesWithPeople @MessagesWithGroups @MessagesWithAI @MessagesWithProjects @MessagesWithApps @Conversations @GuestReviews @PMSEmails @TextsAndCalls @WhatsAppChats

## Call a conversation pending when somebody said so

Marked as pending or as unread by hand, or snoozed until a time that came, it waits until it is answered or done.

- @SaidToBePending >= 1

#CallAConversationPendingWhenSomebodySaidSo @MessagesPending @AttentionRules @MessagesWithPeople @MessagesWithGroups @MessagesWithAI @MessagesWithProjects @MessagesWithApps @Conversations @PMSEmails @TextsAndCalls @WhatsAppChats

## Call a payout overdue once its time is up

A payout has as many days to arrive as the rule of its channel gives it. On the last of them it is still in time. From the next day on it stands under what is overdue in Payout Monitor, in red, and is counted beside it and in Today.

- @DaysPastDue >= 1

#CallAPayoutOverdueOnceItsTimeIsUp @IsLate @AttentionRules @PayoutMonitor
