// App 7966811 on mench.com, Guest Stay: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // what a guest can be asked to do before they arrive, in the order they are asked
  GuestStaySteps: { _: 'names tips', arrival: 'GuestStayArrival', agreement: 'GuestStayAgreement', photo: 'GuestStayID', deposit: 'GuestStayDeposit' },
  // how the page of a stay shows a field, by the list it stands on: said there already, in a few words, how many the home sleeps, where they booked, a sum in the currency of the stay, a place on a map
  GuestPageFields: { _: 'server', said: 'GuestPageSaidAlready', chip: 'GuestPageInAFewWords', sleeps: 'GuestPageHowManySleep', booked: 'GuestPageBookedOn', money: 'GuestPageAsMoney', map: 'GuestPageOnAMap' }
};
