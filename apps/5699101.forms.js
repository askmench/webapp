// What the forms of app 5699101 on mench.com, People, send: the pages a space has for whoever has no account (apps/6016312.trees.js, apps/5699101.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
// who somebody is and how to reach them, each said as that field of a lead. Whatever else a tree asks is answered under its question, in the details
const WHO = { 'values.name': 'LeadName', 'values.phone': 'LeadPhone', 'values.email': 'LeadEmail', 'values.place': 'LeadPlace', 'values.details': 'LeadDetails' };
module.exports = {
  Join: { to: 'leadpage', with: { of: 'join' }, fields: { ...WHO, days: 'DaysOfTheWeek' } },
  Earn: { to: 'leadpage', with: { of: 'earn' }, fields: { city: '#WhichCityIsYourHomeIn', beds: '#HowManyBedroomsHasYourHome', ...WHO } },
  GuestList: { to: 'leadpage', with: { of: 'guestlist' }, fields: WHO }
};
