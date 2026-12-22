'use strict';
// The menus of Reservations: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ReservationsQuick', 'Reservations quick views', 'far fa-calendar-day',
    'The quick views above the bookings of Reservations: one press narrows them to a day.', [
    ['in-today', 'Today\'s check-ins', 'The stays that begin today.'],
    ['in-tomorrow', 'Tomorrow\'s check-ins', 'The stays that begin tomorrow.'],
    ['out-today', 'Today\'s check-outs', 'The stays that end today.'],
    ['staying', 'Staying today', 'The guests who are staying today.'],
    ['all', 'All dates', 'Every booking, whatever its dates.']]),
  M('ReservationsOrder', 'Order', 'far fa-arrow-down-wide-short',
    'The orders the bookings of Reservations can be listed in.', [
    ['', 'Coming up first', 'The stays that begin soonest stand first.'],
    ['in', 'By check-in', 'The bookings stand in the order of the day each stay begins.'],
    ['booked', 'Newest booked first', 'The bookings made most recently stand first.'],
    ['price', 'Highest price first', 'The bookings that cost the most stand first.']]),
  M('ReservationsViews', 'View', 'far fa-table-list',
    'The two ways Reservations shows the bookings.', [
    ['list', 'List', 'The bookings one under the other.', { cover: 'far fa-list-ul' }],
    ['multi', '@MultiCalendar']], { kind: 'choices' }),
  M('ReservationsFilters', 'Reservations filters', 'far fa-filter',
    'What the bookings of Reservations can be narrowed by: the filters its plus offers.', [
    ['in', 'Check-in', 'The day the stay begins.'],
    ['out', 'Check-out', 'The day the stay ends.'],
    ['stay', 'Staying', 'The days a guest is staying.'],
    ['booked', 'Booked on', 'The day the booking was made.'],
    ['status', 'Status', 'How the booking stands.'],
    ['channel', 'Channel', 'The channel it came through.'],
    ['listing', 'Listing', 'The listing it is for.'],
    ['nights', 'Nights', 'How many nights it is.'],
    ['guests', 'Guests', 'How many guests it is for.'],
    ['price', 'Price', 'What it costs.']], { kind: 'filters', names: true }),
  M('ReservationsDates', 'Quick choices of dates', 'far fa-calendar',
    'The usual spans of days a filter by date offers, each set with one press.', [
    ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['yesterday', 'Yesterday'], ['next7', 'Next 7 days'], ['next30', 'Next 30 days'],
    ['month', 'This month'], ['nextmonth', 'Next month'], ['last7', 'Last 7 days'], ['last30', 'Last 30 days'], ['lastmonth', 'Last month']], { kind: 'choices' }),
  M('ReservationsStayModes', 'How to narrow by who is staying', 'far fa-calendar-days',
    'How a filter by who is staying is set: one day, or the days between two.', [['on', 'On a day'], ['between', 'Between two days']]),
  M('ReservationsDateModes', 'How to narrow by a date', 'far fa-calendar-days',
    'How a filter by date is set: one day, the days between two, or everything before or after one.', [
    ['on', 'On a date'], ['between', 'Between two dates'], ['before', 'Before a date'], ['after', 'After a date']]),
  M('ReservationsNumberModes', 'How to narrow by a number', 'far fa-hashtag',
    'How a filter by a number is set. A price has no Exactly.', [
    ['is', 'Exactly'], ['min', 'At least'], ['max', 'At most'], ['between', 'Between']], { kind: 'choices' }),
  M('ReservationsPriceOf', 'Price of', 'far fa-money-bill',
    'What a filter by price looks at.', [
    ['total', 'The whole stay'], ['night', 'A night'], ['payout', 'The payout']], { kind: 'choices' }),
  M('ReservationsStatuses', 'Statuses offered first', 'far fa-list-check',
    'What the filter by status offers before the statuses the bookings have.', [
    ['booked', 'Booked', 'Every booking that holds its nights.'],
    ['all', 'Every status', 'Every booking, however it stands.']], { kind: 'choices' }),
  M('NewReservationKinds', 'What to make', 'far fa-calendar-plus',
    'What a new reservation can be.', [
    ['guest', 'A guest\'s booking', 'A stay a guest pays for.'],
    ['owner', 'An owner\'s stay', 'A stay of the owner of the listing.'],
    ['family', 'An owner\'s friends and family', 'A stay of people the owner lets in.']]),
  M('NewReservationStates', 'State of a new reservation', 'far fa-circle-half-stroke',
    'How a reservation made here stands in the PMS from the start.', [
    ['confirmed', 'Confirmed'], ['reserved', 'Reserved: holds the nights'], ['awaiting_payment', 'Awaiting payment'],
    ['inquiry', 'Inquiry: holds no nights']], { kind: 'states', names: true }),
  M('NewReservationGuest', 'Who the reservation is for', 'far fa-user',
    'How the guest of a new reservation is said.', [
    ['none', 'Nobody named', 'A stay of an owner that names nobody.'],
    ['owner', 'The owner', 'The owner of the listing stays.'],
    ['same', 'The same guest: {}', 'The guest of the reservation this one is made like.'],
    ['find', 'A guest you already have', 'One of your guests, found by name, email or phone.'],
    ['new', 'A new guest', 'Someone you have no booking of yet.']], { kind: 'choices', names: true }),
  M('NewReservationGuests', 'Who comes', 'far fa-users',
    'The counts a new reservation asks for.', [
    ['adults', 'Adults'], ['children', 'Children'], ['infants', 'Infants'], ['pets', 'Pets']], { kind: 'facts' }),
  M('NewReservationReview', 'A new reservation, before it is made', 'far fa-list-check',
    'What is shown of a reservation before it is made, line by line.', [
    ['what', 'What'],
    ['listing', 'Listing'],
    ['nights', 'Nights'],
    ['who', 'Who stays'],
    ['owner', 'Owner'],
    ['guest', 'Guest'],
    ['state', 'State'],
    ['price', 'Price'],
    ['skip', 'Passed over', 'The rules of the calendar or of the listing that this one passes over.'],
    ['note', 'Note'],
    ['through', 'Through', 'The connection it is made through.']], { kind: 'facts' }),
];
