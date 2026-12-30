// What the forms of app 3900264 on mench.com, Reservations, sends (apps/6016312.trees.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // each is looked at once more in the window of its app before anything is made at the PMS (apps/3900264.page.reserve.js, apps/3900264.page.change.js)
  Reservations: { to: 'reservations/new', then: 'pfnWalked', fields: { kind: ['NewReservationKinds'], listing: 'GenieActivated', in: 'PMSCheckInDate', out: 'PMSCheckOutDate', 'guests.adults': 'NewReservationGuestsAdults', 'guests.children': 'NewReservationGuestsChildren', 'guests.infants': 'NewReservationGuestsInfants',
    'guests.pets': 'NewReservationGuestsPets', 'guest.first': '#GuestsFirstName', 'guest.last': '#GuestsLastName', 'guest.email': 'PMSEmail', 'guest.phone': 'PMSPhone', status: ['NewReservationStates'], fare: 'PMSAccommodationFare', cleaning: 'PMSCleaningFee', owner: 'HomeOwners', note: '#AnythingToKeepOnTheReservation' } },
  ReservationChanges: { app: 'Reservations', to: 'reservations/change', then: 'pfcWalked', fields: { booking: 'Reservations', do: ['ReservationChanges'], in: 'PMSCheckInDate', out: 'PMSCheckOutDate', listing: 'GenieActivated', time: '#WhenDoTheyLeave', price: ['ReservationChangePrices'], amount: 'PMSAccommodationFare', by: ['ReservationChangeBy'], why: '#WhyDoesTheReservationChange' } },
  BlockReasons: { app: 'Reservations', to: 'reservations/nights', then: 'pfbWalked', fields: { listing: 'GenieActivated', in: '#TheFirstNightToBlock', out: '#TheDayItIsFreeAgain', reason: ['BlockReasons'], why: 'text' } },
};
