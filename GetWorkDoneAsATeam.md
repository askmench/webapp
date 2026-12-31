# Get work done as a team

The intent where something is decided is also where it gets done.

#GetWorkDoneAsATeam

## Put people in projects, and projects under projects

Type a name in Projects and you have a project. Type @ and choose an entity that exists, and that one is a project. Drag a project onto another to put it under it, up to five levels deep, or between two to sort them. Press the pictures of several to move them together. On a phone, the menu of a project moves it.
Whoever is in a project opens its intents, tasks and connections, and those of every project under it. Whoever runs a project runs every project under it. Whoever is only in a project below reads the intents kept to the project above, and no more. A project can be closed to the projects above it, for pay or for HR. It has a time zone, its own or that of the one above it: its payroll, its cleanings and its invoices from Genie begin and end their days by it, and a home whose PMS says where it stands by the clock there.

#PutPeopleInProjects @Projects

## Turn an intent into a task

Reference @ToDo and the intent is a task. Give it to somebody with +@ and their name, say when it is due with @DueDate and a date, and lead on to the intents that are its steps. A task is always in one of these states.

@TaskStatus:

- **Cancelled** (@Cancelled): The task was called off: it will not be done.
- **Pending** (@Pending): Nobody has taken the task on yet: where every task starts. On a step of a task, the step is not checked off.
- **Working** (@Working): Someone is on the task.
- **Finished** (@Finished): The task is done. On a step of a task, the step is checked off.

#TurnAnIntentIntoATask

## See your work by its date

Tasks shows your tasks and your projects' by when they are due, and changes several at once. What you choose for one task stays for the next. Calendar shows every date that concerns you.

#SeeYourWorkByItsDate @tasks @calendar

## Let work run by itself

Reference @Loops with a time, and the intent runs again by itself. The time is five fields in UTC: 0 9 * * * is every day at nine. Some work does not wait for its time: a loop that keeps the cleanings of a rental in step changes one within a minute of a change to its reservation, and asks no AI model for it. Each run is written on Mench with what it did.

#LetWorkRunByItself @LoopRun

## Keep everything of yours in one place

Drive holds all of it, and its plus adds any of these.

@Drive:

- **Sheet** (@sheet): Opens an intent's answers as a table: one row for each member who walked it.
- **Documents** (@Documents): An intent and every intent it leads to, as one document with its tree beside it.
- **Presentation** (@presentation): An intent's whole tree as slides, one intent a slide, to step through with the arrow keys or a swipe.
- **Agreements** (@Agreements): The intents of yours that ask for a signature, with every signature collected on each, and the agreements you signed yourself. An intent asks for a signature by referencing @AgreementSign.
- **Entities** (@Entities): An entity: one @Handle, which can be a person, a group, a file, an app or a setting. Also the type of every interaction that writes or changes an entity.
- **Intents** (@Intents): An intent: one #hashtag, written by one entity. Also the type of every interaction that writes or changes an intent.
- **Uploads** (@Uploads): The kinds of file that can be uploaded: images, videos, sound, and PDFs as receipts.
- **Credentials** (@Credentials): Your credentials vault: what you sign in with elsewhere, each one locked in your own browser with a key that only you have. They open in Mench for Chrome, which fills them in where you sign in and brings them over from Apple Passwords, Chrome, LastPass or Bitwarden. For members who were given it, as Superpowers says.
- **Forms** (@Forms): An intent that references @Start is a form: the tree it leads to, one intent a step, filled in from its first step to its last. Which step comes next follows what you pick, so the form changes with the tree. Open one at this address followed by its hashtag.

#KeepYourFilesInOnePlace

## Have people sign

An intent that references @AgreementSign asks its readers for a signature. Agreements shows who signed.

#HavePeopleSign @Agreements

## Look after your guests with Genie

For teams that run short-term rentals. Reservations, guests, messages and reviews come in from your booking system, a checkout becomes a cleaning task, and Genie AI drafts answers to guests from the skills of your project. It is told of a listing and of a stay what that guest may know, and what you write about them for everyone to read.

#LookAfterYourGuests @Reservations @Listings @Reviews @GenieAI @Payroll

## Sell something, and see it paid

Reference @PayPalInvoice in the intent that starts the part of a path an invoice is made from. What a reader picks there that has a price is added up, and PayPal emails them the invoice when they finish that part. A price can be for each night or each person, with a tax, a discount, and a part due now. An intent that references @AfterPayment opens only once they have paid.

Your invoices then stand in one list: who owes, who is late, and who has paid, as soon as PayPal says so.

#SellSomethingAndSeeItPaid @PayPalInvoice @AfterPayment

## Send an intent to a list, by email or by text

The menu of an intent you wrote sends it to a project you run or a list you made. Before anything goes you see who gets it, who does not and why, and what they will read. Each person gets it once, and can stop hearing from that list with one press. Where your words say {their_email} or {their_phone}, each reads the one they log in with.

#SendAnIntentToAList

## Keep your Google Calendar here, and change it from here

Connect your Google Calendar, and its events stand in Calendar beside every other date that concerns you. Add one, change it or remove it there, and Google Calendar has it at once. What changes in Google Calendar shows here within a minute or so.

#KeepYourGoogleCalendarHere @calendar @GoogleCalendar
