# Give every reservation a unit

Some reservations name a building with several units and none of its units. Others stand on a listing that is no home, but where they wait for one. Reservations lists them under Unassigned, the soonest arrival first, until each one has its unit. With none, Unassigned is not there.

- A loop looks every hour, and asks your booking system again before it says anything.
- For each one there is a task for whoever runs the project of that building, due the day the guest arrives.
- Once the reservation has a home, or is cancelled, it leaves the list.
- Which listings are no home is said under @WaitingListings: place one there, or a tag of your booking system, and every listing that wears the tag counts. They are counted as homes nowhere, and nobody is offered one.

- @Guesty where a reservation is moved to a home
- @Reservations those that have no home yet

#GiveEveryBookingAUnit @Unassign
