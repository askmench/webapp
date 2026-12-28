# Give every reservation a unit

Some reservations name a building with several units, and none of its units. Reservations lists them under Unassigned, the soonest arrival first, until each one has its unit. With none, Unassigned is not there.

- A loop looks every hour, and asks your booking system again before it says anything.
- For each one there is a task for whoever runs the project of that building, due the day the guest arrives.
- Once the reservation has a unit, or is cancelled, it leaves the list.

#GiveEveryBookingAUnit @Unassign
