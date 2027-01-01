# Give every checkout its cleaning

The cleaning tasks of the next 14 days on one calendar: a line for each listing, a column for each day, and a mark where something needs a look: no task, two tasks, another day, another listing.

- A line begins with every intent and every entity the custom fields of that listing name, whatever the field is called: the template of its cleanings, the project they go into, who gets them.
- Each date is the day the task of that checkout was made. Press it to open the task, or rest on it for the guest, the time and who cleans.
- A task that was cancelled stays in its day, struck through. One that moved leaves an arrow with the day it is due now.
- At the end of a line stands how many tasks the listing has, at the foot how many each day has, and in the corner all of them.
- A loop keeps one cleaning for each checkout, from the template its listing names. It does so for the next 14 days, and within a minute when a reservation changes.
- When a guest extends their stay or leaves earlier, the same cleaning moves with them: it starts and is due on the new day. That holds too where they go on with another reservation, known by the guest it names or by the same first and last name.
- When a reservation is cancelled, its cleaning is cancelled too.
- Inspections and cleanings during long stays work the same way. Each has a line over the calendar that says how many tasks it would make. Press Begin, say who goes, and from then on they follow the reservations by themselves.
- What a guest broke is claimed from them: where a report of Request Fix says that one did, Damage Claims makes a task that says who stayed there, until when to claim it, and what to send.
- Each time the task says what happened and why. Whoever has it reads that in Messages, and is told by email and on their phone. If the new time does not suit them they leave it, and somebody else of the project can take it.
- A home gets one cleaning a day, also where it is listed more than once.
- Its title says how long it should take, which home it is and which guest leaves, as in 1.75h CLEAN LOFT-5 Ada Lovelace. A loop that references @CheckoutTaskTitle can say another.
- It says how many guests come next to that home, and when, so beds and towels are set for as many. That is read anew each time it is opened.
- What the listing tells its cleaner comes with it. Lines that lead to forms you no longer use are left out once the loop names their site after @CheckoutTaskLeavesOut.
- Each stands in the project its listing names, and is given to whoever that listing names beside it. Where it names the project alone, the cleaning is nobody's yet, and whoever in the project wants it takes it.
- Whoever is off that day does not get it. It goes to the next person: somebody else of the same project, or whoever cleans another home in that city, and of those the one with the least to do that day. The task says in whose place they have it, and they are told. Once the day off is taken back, it goes back.
- Whoever has a cleaning can ask an agent for the door code of that home, on its day and until it is done. Nobody else is told it, and @WayInForACleaner says what is told.
- What a person changed stays: a title somebody gave, the day it is due, who has it, a task somebody cancelled.
- What is broken, what runs short and what was paid for the home is reported from the cleaning itself, with the home already chosen.
- Whoever did it is shown the review of the guest who comes in next, in Reviews, without that guest's name.
- What no rule can decide is left for you, under Needs a look.

- @Guesty when a stay is booked, moved or cancelled
- @Reservations who leaves, and when
- @CustomFields the template, the project and the cleaner each home names
- @tasks the cleanings it makes

#GiveEveryCheckoutItsCleaning @TaskMapper
