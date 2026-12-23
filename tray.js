// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* Shervin, 22 December 2026: "Every single note and source must be on-chain and not referenced in the codebase ... Everything,
   at all times, is consistently referenced on-chain and controlled by the data that's on-chain."

   So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]] }
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     changes   { handle, was, now }: words of a source's description that this change of the code makes untrue, said anew where it still says them
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     notes     any other note the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are sources, each on a line of its own; `leads` the notes it leads to; `after` the note that is to lead to it.
               In the words @@Name is a reference to a source and ##Name to a note; a sign written once is that sign and nothing more

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @RequireMemberApps where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /** In whose name they are written: 'Shervin' once he has read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[] }[]} */ sources: [
    // No word decides anything (Shervin, 22 December 2026, 1:27 pm). Where a booking stands, by the stage its status is placed under (bookings.js)
    { handle: 'BookingStages', name: 'Where a booking stands', cover: 'far fa-signs-post', bio: 'What the status of a booking decides in Mench: whether its nights are taken, whether it is confirmed, and what a guest may be told. Place each status of your booking system under the stage it belongs to. One that stands under none holds its nights, and is not confirmed.', under: [['ReservationsMenus', 60]] },
    { handle: 'BookingAsked', name: 'Asked', cover: 'far fa-circle-question', bio: 'Somebody asked about a stay and has not booked. No night is held.', under: [['BookingStages', 1]] },
    { handle: 'BookingHeld', name: 'Held', cover: 'far fa-hourglass-half', bio: 'Its nights are held, and it is not confirmed yet. Its guest is told nothing private of the place, such as its address.', under: [['BookingStages', 2]] },
    { handle: 'BookingSure', name: 'Confirmed', cover: 'far fa-circle-check', bio: 'It is confirmed, and its guest has not arrived.', under: [['BookingStages', 3]] },
    { handle: 'BookingIn', name: 'Guest is there', cover: 'far fa-person-walking-luggage', bio: 'Its guest has arrived and has not left.', under: [['BookingStages', 4]] },
    { handle: 'BookingOver', name: 'Over', cover: 'far fa-flag-checkered', bio: 'Its guest has left.', under: [['BookingStages', 5]] },
    { handle: 'BookingOff', name: 'Not going ahead', cover: 'far fa-ban', bio: 'It does not go ahead. No night is held, no cleaning is made for it, and no number counts it.', under: [['BookingStages', 6]] },
    // which channels come first in Channels, and which show a license (portfolio.js)
    { handle: 'ChannelsFirst', name: 'Channels shown first', cover: 'far fa-table-columns', bio: 'The channels whose columns come first in Channels, in this order. The others follow, the ones with the most listings first.', under: [['ChannelsMenus', 60]] },
    { handle: 'LicenseChannels', name: 'Channels that show a license', cover: 'far fa-id-card', bio: 'The channels Licenses looks at, in this order: each shows the license of a listing on its page there.', under: [['LicensesMenus', 60]] },
    // what the number after a term of a task counts (apps/3897375.js)
    { handle: 'NumberUnits', name: 'What a number counts', cover: 'far fa-ruler', bio: 'What the number after a term of a task counts: minutes, or money in a currency. Place a term under its unit, and tasks show its number that way.', under: [['TasksMenus', 60]] },
    { handle: 'UnitMinutes', name: 'Minutes', cover: 'far fa-stopwatch', bio: 'A number of minutes, shown with the hours it makes.', under: [['NumberUnits', 1]] },
    // how a run of a loop stands (apps/3904406.js), beside the ones the ledger holds: added or changed something, and not done
    { handle: 'LoopViewsUnderWay', name: 'Under way', cover: 'far fa-circle-play', bio: 'A run of a loop that has begun and has not ended.', under: [['LoopViewKinds', 6]] },
    { handle: 'LoopViewsCutOff', name: 'Cut off', cover: 'far fa-circle-stop', bio: 'A run of a loop that stopped with the server it ran on, at a new version of the site or a restart. It is made again, and that run has a view of its own.', under: [['LoopViewKinds', 7]] },
    // how a cleaning is titled, said by a reference and no longer by a line that begins with "Task title:" (checkout.js)
    { handle: 'CheckoutTaskTitle', name: 'Checkout Task Title', cover: 'far fa-heading', bio: 'How the loop that references @CheckoutCleaningSync titles the cleanings it makes. Reference it there on a line of its own, followed by the title: @CheckoutTaskTitle {guest_name} Checkout Clean {property_nickname}. A name in braces is filled in for each stay: guest_name, guest_first_name, property_nickname, property_title, checkout_date or confirmation_code. Without it, a cleaning is titled as in that example.', under: [['CheckoutCleaningSync', 1]] },
    // what a member keeps for themselves, on every device (keeps.js): "Move what one browser keeps to the ledger"
    { handle: 'RecentEmoji', name: 'Recent Emoji', cover: 'far fa-face-smile', bio: 'The emoji you put in your notes last, the newest first, so that they are at hand on every device.', under: [['PrivateValues']] },
    { handle: 'PhoneForCalls', name: 'Phone for Calls', cover: 'far fa-phone-volume', bio: 'The phone that rings first when you call somebody from Messages: the one you called with last. It is told to nobody but you.', under: [['PrivateValues']] },
    { handle: 'ArenaNamesHidden', name: 'Names Hidden in Model Arena', cover: 'far fa-eye-slash', bio: 'You read the answers in Model Arena without the names of who wrote them, until you pick the best.', under: [['PrivateValues']] }
  ],
  /** @type {any[][]} */ links: [
    ['BookingAsked', 'PMSReservationInquiry', 1], ['BookingHeld', 'PMSReservationReserved', 1], ['BookingHeld', 'PMSReservationAwaitingPayment', 2], ['BookingHeld', 'PMSReservationAlteration', 3], ['BookingSure', 'PMSReservationConfirmed', 1],
    ['BookingIn', 'PMSReservationCheckedIn', 1], ['BookingOver', 'PMSReservationCheckedOut', 1], ['BookingOver', 'PMSReservationCompleted', 2],
    ['BookingOff', 'PMSReservationCanceled', 1], ['BookingOff', 'PMSReservationDeclined', 2], ['BookingOff', 'PMSReservationExpired', 3], ['BookingOff', 'PMSReservationClosed', 4],
    ['ChannelsFirst', 19976, 1], ['ChannelsFirst', 30372, 2], ['ChannelsFirst', 30373, 3], ['LicenseChannels', 19976, 1], ['LicenseChannels', 30373, 2], ['LicenseChannels', 30372, 3],      // Airbnb, Booking.com and Vrbo
    ['NumberUnits', 26661, 2], ['UnitMinutes', 'EstimatedMinutes', 1], [26092, 'FixedPayoutCAD'], [26091, 'FixedPayoutUSD'],      // Currency, and Canadian and US dollars under it
    // the order a member gave the teams at the top of their list is said on their own page and on the team's, to them and to administrators
    // (it stays under @HiddenTransaction; Shervin, 22 December 2026, 5:48 pm: "to see if ... those orders are recorded on-chain")
    ['Followers', 'TeamOrder'], ['Followings', 'TeamOrder']
  ],
  /** @type {{ handle: string, was: string, now: string }[]} */ changes: [
    { handle: 'LoopViewKinds', was: "The filters of a loop's views in Loops: what each run of it came to.", now: "What each run of a loop came to: the filters of its views in Loops, and what a view says of its run." },
    { handle: 'LoopRun', was: 'otherwise its value says what was added or changed, or why the run was not done.', now: 'otherwise it names how the run stands (one of @LoopViewKinds), and its value says what was added or changed, or why the run was not done.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [
    // what the words of other services mean here (theirwords.js)
    { key: 'KnowWhatOtherServicesMean', title: 'Know what other services mean by their own words, so a new word of theirs is answered here', when: 'When a booking system says how a listing stands on a channel, an AI maker refuses an answer or names a version, or somebody on WhatsApp asks to be written to no more.', refs: ['PMSImporter', 'AIModels'], words:
`Each line says one thing that other services say in words of their own, and the words they say it in. Where one of them begins to say it otherwise, add its word to the line. In a phrase, a/b stands for either word, [a] for a word that may be missing, a* for every word that begins so, and three dots for a few words of any kind. Capitals, accents and the marks between words make no difference.

a listing is live: active, live, listed, complete/completed, connected, published, enabled, approved, ok, synced, online, on, success
a listing is off: inactive, unlist*, not listed, notlisted, disabled, deactiv*, disconnect*, error*, fail*, reject*, declin*, suspend*, paus*, delist*, archiv*, delet*, block*, closed, off, removed, expired, invalid*
a listing was never there: disconnected
write to me no more: stop, unsubscribe, cancel, end, quit, arrêt, alto, baja
a small version: mini, nano, lite, flash, luna, terra, ember, hydrogen, haiku, small, tiny, micro, fast
out of credit: credit*, billing, balance*, payment*, purchase*, prepaid, funds, insufficient quota, spend/spending limit*, usage limit*, top up*, topup*, exceeded your [current] quota, per day, perday
asked too often: per minute/second, perminute, persecond, rate limit*, ratelimit*, too many requests, slow down, retry in` }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
