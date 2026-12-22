// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter), as it was named on 15 December 2026. Until then this file was pmsmodel.js.
// The one shape every PMS is brought into (Shervin, 8 December 2026: unify what all PMSs hold, so the same thing is never
// two users). An adapter (apps/43017.js) turns what its PMS answers into records of this shape; apps/3900164.pmsimport.js writes them.
// Nothing here is a table: every kind, profile, field and option below is a user on the ledger, written once by
// registry.js, and found again by the handle it was born with.
//
//   a kind       what a record is (@Listings, @Guests, @Reservations): a dynamic user, so whatever is placed under it
//                takes on its profiles (profiles.js)
//   a profile    the fields a kind is asked: a user under @DynamicProfiles that lists them in order
//   a field      a user under @FormSettings with a data type. Its value on one object is the value of the link that
//                places the object under the field, a private value. A field is one user whatever kind uses it: a listing's
//                city and a guest's city are the same @PMSCity
//   a choice     a field whose answers are users (a status, a channel, a tag, an amenity): the object is placed under
//                the option. Options a PMS brings that the ledger does not hold yet are written as they are met
//   an object    a user with a random handle and its kind's name, cover and description: what it is called, who it is
//                and every detail are private values, so a list of the ledger says that a guest exists and nothing about them
'use strict';

const TYPE = { text: 4255, url: 4256, decimal: 4319, time: 4318, date: 43939, phone: 42181, email: 32097, one: 33331, many: 33332 };
const DYNAMIC_USERS = 42178, PROFILES = 42145, FORM = 42179;

// [key, the handle it is born with, name, cover, data type, what it is]
const FIELDS = [
  // the account a connection signs in to: kept on the connection itself
  ['AccountName', 'PMSAccountName', 'Account Name', '🏢', 'text', 'The name of the account a PMS connection signs in to.'],
  ['AccountEmail', 'PMSAccountEmail', 'Account Email', '📧', 'email', 'The email address a PMS account is registered with.'],
  ['AccountCurrency', 'PMSAccountCurrency', 'Account Currency', '💱', 'text', 'The currency a PMS account works in, as a three-letter code.'],
  ['AccountTimezone', 'PMSAccountTimezone', 'Account Time Zone', '🕒', 'text', 'The time zone a PMS account is set to.'],
  ['AccountCountry', 'PMSAccountCountry', 'Account Country', '🌍', 'text', 'The country a PMS account\'s company is in.'],
  // what several kinds share
  ['Nickname', 'PMSNickname', 'Nickname', '🔖', 'text', 'The short name an operator uses for a listing, a building or a contact inside their PMS.'],
  ['Address', 'PMSAddress', 'Address', '📍', 'text', 'A full address on one line.'],
  ['Street', 'PMSStreet', 'Street', '🛣️', 'text', 'The street line of an address.'],
  ['City', 'PMSCity', 'City', '🏙️', 'text', 'The city of an address.'],
  ['State', 'PMSState', 'State or Province', '🗺️', 'text', 'The state or province of an address.'],
  ['PostalCode', 'PMSPostalCode', 'Postal Code', '🔢', 'text', 'The postal or ZIP code of an address.'],
  ['Country', 'PMSCountry', 'Country', '🌍', 'text', 'The country of an address.'],
  ['Timezone', 'PMSTimezone', 'Time Zone', '🕒', 'text', 'The time zone a listing or a person is in.'],
  ['Language', 'PMSLanguage', 'Language', '🗣️', 'text', 'The language a person prefers, or a text is written in.'],
  ['Currency', 'PMSCurrency', 'Currency', '💱', 'text', 'The currency amounts are in, as a three-letter code.'],
  ['Picture', 'PMSPicture', 'Picture', '🖼️', 'url', 'The address of the main picture of a listing or a person.'],
  ['Tags', 'PMSTags', 'Tags', '🏷️', 'text', 'The tags a PMS keeps on a person or a record, separated by commas.'],
  ['Notes', 'PMSNotes', 'Notes', '🗒️', 'text', 'What an operator wrote down about a person or a record in their PMS.'],
  ['Active', 'PMSActive', 'Active', '🟢', 'text', 'Whether a listing or a person is active in the PMS: Yes or No.'],
  ['CreatedAt', 'PMSCreatedAt', 'Created in PMS', '🗓️', 'time', 'When a record was first created in the PMS.'],
  // Shervin, 22 December 2026, 2:05 pm: what is deleted at the PMS is marked, never taken off the ledger (apps/3900164.pmsimport.js, markGone)
  ['DeletedAt', 'PMSDeletedAt', 'Deleted in PMS', '🗑️', 'time', 'When a record was found deleted in the PMS. It keeps everything it held, and no longer counts among the live ones.'],
  // a person: guests, owners, team users, contacts and vendors are all asked these
  ['FullName', 'PMSFullName', 'Full Name', '🪪', 'text', 'A person\'s full name, as the PMS holds it.'],
  ['FirstName', 'PMSFirstName', 'First Name', '🪪', 'text', 'A person\'s first name.'],
  ['LastName', 'PMSLastName', 'Last Name', '🪪', 'text', 'A person\'s last name.'],
  ['Email', 'PMSEmail', 'Email', '📧', 'email', 'A person\'s main email address in a PMS. A private value, with a fingerprint so the same person is found again.'],
  ['OtherEmails', 'PMSOtherEmails', 'Other Emails', '📨', 'text', 'The other email addresses a PMS holds for a person.'],
  ['Phone', 'PMSPhone', 'Phone', '📞', 'phone', 'A person\'s main phone number in a PMS. A private value, with a fingerprint so the same person is found again.'],
  ['OtherPhones', 'PMSOtherPhones', 'Other Phones', '☎️', 'text', 'The other phone numbers a PMS holds for a person.'],
  ['Company', 'PMSCompany', 'Company', '🏢', 'text', 'The company a person works for or stands for.'],
  ['JobTitle', 'PMSJobTitle', 'Job Title', '💼', 'text', 'A person\'s role or title at their company.'],
  ['Birthday', 'PMSBirthday', 'Birthday', '🎂', 'date', 'A person\'s date of birth, where the PMS holds it.'],
  ['Nationality', 'PMSNationality', 'Nationality', '🛂', 'text', 'A person\'s nationality, where the PMS holds it.'],
  ['PreferredContact', 'PMSPreferredContact', 'Preferred Contact Method', '📬', 'text', 'How a person asked to be reached.'],
  // a guest
  ['Hometown', 'PMSHometown', 'Hometown', '🏡', 'text', 'Where a guest says they are from.'],
  ['Gender', 'PMSGender', 'Gender', '⚧️', 'text', 'A guest\'s gender, where the PMS holds it.'],
  ['MaritalStatus', 'PMSMaritalStatus', 'Marital Status', '💍', 'text', 'A guest\'s marital status, where the PMS holds it.'],
  ['Kids', 'PMSKids', 'Kids', '🧒', 'decimal', 'How many children a guest has, where the PMS holds it.'],
  ['GoodToKnow', 'PMSGoodToKnow', 'Good to Know', '💡', 'text', 'What a host should keep in mind about a guest.'],
  ['Allergies', 'PMSAllergies', 'Allergies', '🤧', 'text', 'The allergies a guest told their host about.'],
  ['DietaryPreferences', 'PMSDietaryPreferences', 'Dietary Preferences', '🥗', 'text', 'What a guest eats and does not eat.'],
  ['Interests', 'PMSInterests', 'Interests', '🎯', 'text', 'What a guest likes to do.'],
  ['ReturningGuest', 'PMSReturningGuest', 'Returning Guest', '🔁', 'text', 'Whether a guest has stayed before: Yes or No.'],
  ['MarketingConsent', 'PMSMarketingConsent', 'Marketing Consent', '📣', 'text', 'Whether a guest agreed to receive marketing: Yes or No.'],
  ['LastCommunication', 'PMSLastCommunication', 'Last Communication', '💬', 'time', 'When a guest and the host last wrote to each other.'],
  ['ChannelProfile', 'PMSChannelProfile', 'Channel Profile', '🔗', 'url', 'A guest\'s profile page on the booking site they came through.'],
  // an owner
  ['BusinessName', 'PMSBusinessName', 'Business Name', '🏛️', 'text', 'The business an owner holds their properties through.'],
  ['BusinessType', 'PMSBusinessType', 'Business Type', '🏛️', 'text', 'What kind of business an owner is: a person, a company and so on.'],
  // a listing
  ['Title', 'PMSTitle', 'Title', '🏠', 'text', 'The public title of a listing or a building, as guests read it.'],
  ['Listed', 'PMSListed', 'Listed', '📢', 'text', 'Whether a listing is published to guests: Yes or No.'],
  ['Latitude', 'PMSLatitude', 'Latitude', '🧭', 'decimal', 'The latitude of a listing.'],
  ['Longitude', 'PMSLongitude', 'Longitude', '🧭', 'decimal', 'The longitude of a listing.'],
  ['Accommodates', 'PMSAccommodates', 'Accommodates', '👥', 'decimal', 'How many guests a listing sleeps.'],
  ['Bedrooms', 'PMSBedrooms', 'Bedrooms', '🛏️', 'decimal', 'How many bedrooms a listing has.'],
  ['Beds', 'PMSBeds', 'Beds', '🛌', 'decimal', 'How many beds a listing has.'],
  ['Bathrooms', 'PMSBathrooms', 'Bathrooms', '🚿', 'decimal', 'How many bathrooms a listing has.'],
  ['Area', 'PMSArea', 'Area (sq ft)', '📐', 'decimal', 'The size of a listing in square feet.'],
  ['CheckInTime', 'PMSCheckInTime', 'Check-in Time', '🕓', 'text', 'The time of day guests may arrive at a listing.'],
  ['CheckOutTime', 'PMSCheckOutTime', 'Check-out Time', '🕚', 'text', 'The time of day guests must leave a listing.'],
  ['Summary', 'PMSSummary', 'Summary', '📝', 'text', 'The opening description of a listing.'],
  ['Space', 'PMSSpace', 'The Space', '🛋️', 'text', 'The description of a listing\'s rooms and layout.'],
  ['GuestAccess', 'PMSGuestAccess', 'Guest Access', '🚪', 'text', 'Which parts of a property guests may use.'],
  ['Neighborhood', 'PMSNeighborhood', 'Neighborhood', '🏘️', 'text', 'The description of the area around a listing.'],
  ['Transit', 'PMSTransit', 'Getting Around', '🚌', 'text', 'How guests get to and around a listing.'],
  ['ListingNotes', 'PMSListingNotes', 'Other Things to Note', '📌', 'text', 'What else guests are told about a listing.'],
  ['HouseRules', 'PMSHouseRules', 'House Rules', '📜', 'text', 'The rules guests agree to at a listing.'],
  ['GuestInteraction', 'PMSGuestInteraction', 'Interaction with Guests', '🤝', 'text', 'How much the host is around during a stay.'],
  ['CheckInInstructions', 'PMSCheckInInstructions', 'Check-in Instructions', '🗝️', 'text', 'How a guest gets into a listing.'],
  // Shervin, 22 December 2026, 1:18 pm: "Fill the blanks in four skills. House manual, trash day, host name": saved replies name them ({{listing_house_manual}})
  ['HouseManual', 'PMSHouseManual', 'House Manual', '📖', 'text', 'What a guest is told to live in a listing during their stay, as its house manual says it.'],
  ['TrashCollectedOn', 'PMSTrashCollectedOn', 'Trash Collected On', '🗑️', 'text', 'When the trash of a listing is collected, and what a guest does with it.'],
  ['HostName', 'PMSHostName', 'Host Name', '🙋', 'text', 'Who the guests of a listing are told is their host.'],
  ['CleaningInstructions', 'PMSCleaningInstructions', 'Cleaning Instructions', '🧹', 'text', 'What the cleaners of a listing are told.'],
  ['BasePrice', 'PMSBasePrice', 'Base Price', '💵', 'decimal', 'The nightly price a listing starts from. A PMS holds the one it charges before any pricing tool changes it; a pricing tool holds the one it prices around. Each is written by its own connection.'],
  ['WeekendPrice', 'PMSWeekendPrice', 'Weekend Base Price', '💵', 'decimal', 'The nightly price a listing starts from on weekends.'],
  ['CleaningFee', 'PMSCleaningFee', 'Cleaning Fee', '🧼', 'decimal', 'The cleaning fee a listing charges a stay.'],
  ['SecurityDeposit', 'PMSSecurityDeposit', 'Security Deposit', '🔒', 'decimal', 'The security deposit a listing asks for.'],
  ['ExtraPersonFee', 'PMSExtraPersonFee', 'Extra Person Fee', '➕', 'decimal', 'The nightly fee for each guest beyond those included.'],
  ['GuestsIncluded', 'PMSGuestsIncluded', 'Guests Included', '👥', 'decimal', 'How many guests the nightly price covers.'],
  ['WeeklyFactor', 'PMSWeeklyFactor', 'Weekly Price Factor', '📉', 'decimal', 'What a week\'s stay is multiplied by: 0.9 is 10% off.'],
  ['MonthlyFactor', 'PMSMonthlyFactor', 'Monthly Price Factor', '📉', 'decimal', 'What a month\'s stay is multiplied by: 0.8 is 20% off.'],
  ['MinNights', 'PMSMinNights', 'Minimum Nights', '🌙', 'decimal', 'The shortest stay a listing takes.'],
  ['MaxNights', 'PMSMaxNights', 'Maximum Nights', '🌙', 'decimal', 'The longest stay a listing takes.'],
  ['CancellationPolicy', 'PMSCancellationPolicy', 'Cancellation Policy', '↩️', 'text', 'The cancellation policy of a listing.'],
  ['Pictures', 'PMSPictures', 'Pictures', '🖼️', 'text', 'The addresses of a listing\'s pictures, one a line, in order.'],
  ['AirbnbLink', 'PMSAirbnbLink', 'Airbnb Link', '🔗', 'url', 'A listing\'s page on Airbnb.'],
  ['BookingLink', 'PMSBookingLink', 'Booking.com Link', '🔗', 'text', 'A listing\'s page on Booking.com, or its id there.'],
  ['VrboLink', 'PMSVrboLink', 'Vrbo Link', '🔗', 'url', 'A listing\'s page on Vrbo.'],
  // what a pricing tool holds on a listing (Shervin, 9 December: its key settings, not each night's price). It prices a
  // PMS's listings, so these are written on the listing the PMS brought in, by the pricing tool's own connection
  ['MinPrice', 'PMSMinPrice', 'Minimum Price', '🔽', 'decimal', 'The lowest nightly price a pricing tool may set for a listing.'],
  ['MaxPrice', 'PMSMaxPrice', 'Maximum Price', '🔼', 'decimal', 'The highest nightly price a pricing tool may set for a listing.'],
  ['RecommendedBasePrice', 'PMSRecommendedBasePrice', 'Recommended Base Price', '🧮', 'decimal', 'The base price a pricing tool recommends for a listing, from its own reading of the market.'],
  ['PriceSync', 'PMSPriceSync', 'Price Sync', '🔄', 'text', 'Whether a pricing tool is sending its prices for a listing to the PMS: Yes or No.'],
  ['PricesPushedAt', 'PMSPricesPushedAt', 'Prices Last Sent', '📤', 'time', 'When a pricing tool last sent its prices for a listing to the PMS.'],
  ['PricesRefreshedAt', 'PMSPricesRefreshedAt', 'Prices Last Refreshed', '♻️', 'time', 'When a pricing tool last worked out its prices for a listing.'],
  ['PricingGroup', 'PMSPricingGroup', 'Pricing Group', '🗂️', 'text', 'The group a pricing tool keeps a listing in: the listings of a group share its settings.'],
  ['PricingSubgroup', 'PMSPricingSubgroup', 'Pricing Subgroup', '📂', 'text', 'The subgroup a pricing tool keeps a listing in, inside its group.'],
  // Shervin, 13 December 2026, 7:25 pm: Channels said Hopper needs attention where Guesty says it is active and live. Where a
  // listing stands on each booking site is what its PMS says of that connection, not what its bookings suggest
  ['ChannelStatus', 'PMSChannelStatus', 'Channel Status', '🚦', 'text', 'Where a listing stands on each booking site it is connected to, as its PMS says: one line a site, its name, a colon and the PMS\'s own word for it.'],
  // A listing's licensing, as its PMS keeps it (Shervin, 14 December 2026, 1:33 am: "go ahead with all those items proposed
  // there, build them out, and sync all the data from Guesty"): read into Licenses, compared with what is set there
  ['LicenseNumber', 'PMSLicenseNumber', 'License Number', '🪪', 'text', 'A listing\'s license number, as the Owner & license page of its PMS keeps it.'],
  ['BookingLicenseNumber', 'PMSBookingLicenseNumber', 'Booking.com License Number', '🪪', 'text', 'The license number Booking.com was given for a listing: a city\'s business licence, say.'],
  ['BookingRegistration', 'PMSBookingRegistration', 'Booking.com Registration Number', '🪪', 'text', 'The provincial or state registration number Booking.com was given for a listing.'],
  ['BookingLicenseExpires', 'PMSBookingLicenseExpires', 'Booking.com License Expires', '📅', 'date', 'The day the license Booking.com was given for a listing expires, where it asks for one.'],
  ['BookingLicenseHolder', 'PMSBookingLicenseHolder', 'Booking.com License Holder', '👤', 'text', 'The name Booking.com was given as the holder of a listing\'s license.'],
  ['BookingLicenseExempt', 'PMSBookingLicenseExempt', 'Booking.com License Exemption', '🚫', 'text', 'The exemption a listing claims on Booking.com in place of a license number.'],
  ['AirbnbRegistration', 'PMSAirbnbRegistration', 'Airbnb Registration', '🏛️', 'text', 'Where a listing\'s registration stands with each authority Airbnb asks about, one a line: the authority, the kind and its status.'],
  // a reservation
  ['ConfirmationCode', 'PMSConfirmationCode', 'Confirmation Code', '🎫', 'text', 'The code a booking is known by to the guest and the channel.'],
  ['Source', 'PMSSource', 'Source', '🧭', 'text', 'Where a booking came from, in the PMS\'s own words.'],
  ['CheckIn', 'PMSCheckIn', 'Check-in', '🛬', 'time', 'The moment a stay begins.'],
  ['CheckOut', 'PMSCheckOut', 'Check-out', '🛫', 'time', 'The moment a stay ends.'],
  ['CheckInDate', 'PMSCheckInDate', 'Check-in Date', '🛬', 'date', 'The day a stay begins, at the listing.'],
  ['CheckOutDate', 'PMSCheckOutDate', 'Check-out Date', '🛫', 'date', 'The day a stay ends, at the listing.'],
  ['Nights', 'PMSNights', 'Nights', '🌙', 'decimal', 'How many nights a stay lasts.'],
  ['GuestsCount', 'PMSGuestsCount', 'Guests', '👥', 'decimal', 'How many guests a booking is for.'],
  ['Adults', 'PMSAdults', 'Adults', '🧑', 'decimal', 'How many adults a booking is for.'],
  ['Children', 'PMSChildren', 'Children', '🧒', 'decimal', 'How many children a booking is for.'],
  ['Infants', 'PMSInfants', 'Infants', '👶', 'decimal', 'How many infants a booking is for.'],
  ['Pets', 'PMSPets', 'Pets', '🐾', 'decimal', 'How many pets a booking is for.'],
  ['GuestName', 'PMSGuestName', 'Guest Name', '🪪', 'text', 'The name a booking was made under.'],
  ['BookedAt', 'PMSBookedAt', 'Booked', '🗓️', 'time', 'When a booking was made.'],
  ['ConfirmedAt', 'PMSConfirmedAt', 'Confirmed', '✅', 'time', 'When a booking was confirmed.'],
  ['CanceledAt', 'PMSCanceledAt', 'Canceled', '🚫', 'time', 'When a booking was canceled.'],
  ['CancellationReason', 'PMSCancellationReason', 'Cancellation Reason', '🚫', 'text', 'Why a booking was canceled.'],
  ['CanceledBy', 'PMSCanceledBy', 'Canceled By', '🚫', 'text', 'Who canceled a booking: the guest, the host or the channel.'],
  ['PlannedArrival', 'PMSPlannedArrival', 'Planned Arrival', '🕓', 'text', 'The time of day a guest said they will arrive.'],
  ['PlannedDeparture', 'PMSPlannedDeparture', 'Planned Departure', '🕚', 'text', 'The time of day a guest said they will leave.'],
  ['GuestNotes', 'PMSGuestNotes', 'Guest Notes', '🗒️', 'text', 'The notes kept on a booking about its guest.'],
  ['CleaningNotes', 'PMSCleaningNotes', 'Cleaning Notes', '🧹', 'text', 'The notes kept on a booking for the cleaners.'],
  ['OtherNotes', 'PMSOtherNotes', 'Other Notes', '🗒️', 'text', 'The other notes kept on a booking.'],
  ['SpecialRequests', 'PMSSpecialRequests', 'Special Requests', '🙋', 'text', 'What a guest asked for when they booked.'],
  ['KeyCode', 'PMSKeyCode', 'Key Code', '🗝️', 'text', 'The door or lockbox code given for a stay.'],
  ['AccommodationFare', 'PMSAccommodationFare', 'Accommodation Fare', '💵', 'decimal', 'What the nights of a stay cost, before fees and taxes.'],
  ['CleaningFare', 'PMSCleaningFare', 'Cleaning Fare', '🧼', 'decimal', 'The cleaning fee charged on a booking.'],
  ['Subtotal', 'PMSSubtotal', 'Subtotal', '🧮', 'decimal', 'The fare and fees of a booking, before taxes.'],
  ['TotalTaxes', 'PMSTotalTaxes', 'Total Taxes', '🧾', 'decimal', 'The taxes charged on a booking.'],
  ['TotalFees', 'PMSTotalFees', 'Total Fees', '🧾', 'decimal', 'The fees charged on a booking.'],
  ['HostServiceFee', 'PMSHostServiceFee', 'Host Service Fee', '🏦', 'decimal', 'What the channel keeps from the host on a booking.'],
  ['HostPayout', 'PMSHostPayout', 'Host Payout', '💰', 'decimal', 'What a booking pays out to the host.'],
  ['TotalPaid', 'PMSTotalPaid', 'Total Paid', '💳', 'decimal', 'What the guest has paid on a booking so far.'],
  ['TotalRefunded', 'PMSTotalRefunded', 'Total Refunded', '↩️', 'decimal', 'What was refunded to the guest on a booking.'],
  ['BalanceDue', 'PMSBalanceDue', 'Balance Due', '⚖️', 'decimal', 'What the guest still owes on a booking.'],
  ['FullyPaid', 'PMSFullyPaid', 'Fully Paid', '✅', 'text', 'Whether a booking is paid in full: Yes or No.'],
  ['Commission', 'PMSCommission', 'Commission', '🏷️', 'decimal', 'The management commission on a booking.'],
  ['OwnerRevenue', 'PMSOwnerRevenue', 'Owner Revenue', '🔑', 'decimal', 'What a booking earns the owner of the property.'],
  ['NetIncome', 'PMSNetIncome', 'Net Income', '📈', 'decimal', 'What a booking nets after channel fees and taxes.'],
  // a task kept in a PMS
  ['TaskTitle', 'PMSTaskTitle', 'Task Title', '✅', 'text', 'What a task in a PMS asks for.'],
  ['TaskStatus', 'PMSTaskStatus', 'Task Status', '🚦', 'text', 'Where a task in a PMS stands: pending, confirmed, in progress, completed or canceled.'],
  ['TaskType', 'PMSTaskType', 'Task Type', '🧰', 'text', 'What kind of work a task in a PMS is: cleaning, maintenance and so on.'],
  ['TaskNumber', 'PMSTaskNumber', 'Task Number', '🔢', 'text', 'The short number a PMS gives a task.'],
  ['ScheduledFor', 'PMSScheduledFor', 'Scheduled For', '🗓️', 'time', 'When a task is due to start.'],
  ['EndTime', 'PMSEndTime', 'End Time', '🏁', 'time', 'When a task is due to end.'],
  ['CanStartAfter', 'PMSCanStartAfter', 'Can Start After', '⏳', 'time', 'The earliest a task may start.'],
  ['MustFinishBefore', 'PMSMustFinishBefore', 'Must Finish Before', '⌛', 'time', 'The latest a task may finish.'],
  // what is brought in as a post (Shervin, 8 December: what is conversational and takes space is a post): a conversation, a review, a saved reply
  ['RecordPrint', 'PMSRecordPrint', 'Record Print', '🧬', 'decimal', 'A number an import keeps on a post it brought in. It changes when the record changes in the PMS, so an update writes only what changed. It says nothing about the record.'],
  ['ConversationStatus', 'PMSConversationStatus', 'Conversation Status', '📬', 'text', 'Where a conversation with a guest stands in the PMS inbox: open, closed and so on.'],
  ['ConversationID', 'PMSConversationID', 'Conversation ID', '🆔', 'text', 'What a PMS knows a conversation by. An answer written in Messages is sent to it.'],
  ['MessageCount', 'PMSMessageCount', 'Messages', '🔢', 'decimal', 'How many messages a conversation holds, from the first to the last.'],
  ['PartNumber', 'PMSPartNumber', 'Part', '📑', 'decimal', 'Which part of a long conversation a post holds. A conversation too long for one post goes on in the next part.'],
  ['FirstMessageAt', 'PMSFirstMessageAt', 'First Message', '🕐', 'time', 'When the first message of a conversation was sent.'],
  ['LastMessageAt', 'PMSLastMessageAt', 'Last Message', '🕘', 'time', 'When the latest message of a conversation was sent.'],
  // Shervin, 9 December: every message of a conversation is a post of its own, written in the name of whoever sent it
  ['MessageAt', 'PMSMessageAt', 'Message', '✉️', 'decimal', 'What an import keeps on each message it brings in as a post: the second it was sent, counted from 1970, then a number that tells the message from every other, so it is found again and never written twice.'],
  ['ReviewRating', 'PMSReviewRating', 'Rating', '⭐', 'decimal', 'The overall rating a guest gave in a review, from 1 to 10 whatever the booking site: five stars are doubled, a rating out of 10 stays as it is.'],
  ['RatingOutOf', 'PMSRatingOutOf', 'Rating Out Of', '🔟', 'decimal', 'The top of the scale the booking site itself gave a review\'s ratings on, before they were brought to 1 to 10: 5 on Airbnb and Vrbo, 10 on Booking.com.'],
  ['ReviewedAt', 'PMSReviewedAt', 'Reviewed On', '🗓️', 'time', 'When a guest wrote their review.'],
  ['RatingCleanliness', 'PMSRatingCleanliness', 'Cleanliness', '🧼', 'decimal', 'What a guest rated the cleanliness of their stay, from 1 to 10.'],
  ['RatingAccuracy', 'PMSRatingAccuracy', 'Accuracy', '🎯', 'decimal', 'What a guest rated how well the listing matched what they found, from 1 to 10.'],
  ['RatingCheckIn', 'PMSRatingCheckIn', 'Check-In', '🔑', 'decimal', 'What a guest rated their check-in, from 1 to 10.'],
  ['RatingCommunication', 'PMSRatingCommunication', 'Communication', '💬', 'decimal', 'What a guest rated the host\'s communication, from 1 to 10.'],
  ['RatingLocation', 'PMSRatingLocation', 'Location', '📍', 'decimal', 'What a guest rated the location, from 1 to 10.'],
  ['RatingValue', 'PMSRatingValue', 'Value', '💰', 'decimal', 'What a guest rated the stay for its price, from 1 to 10.'],
  ['RatingComfort', 'PMSRatingComfort', 'Comfort', '🛋️', 'decimal', 'What a guest rated the comfort of the place, from 1 to 10.'],
  ['RatingFacilities', 'PMSRatingFacilities', 'Facilities', '🏊', 'decimal', 'What a guest rated the facilities, from 1 to 10.'],
  ['RatingStaff', 'PMSRatingStaff', 'Staff', '🤝', 'decimal', 'What a guest rated the staff, from 1 to 10.'],
  ['ReplyFolder', 'PMSReplyFolder', 'Folder', '📁', 'text', 'The folder a saved reply is filed in.'],
  ['ReplyType', 'PMSReplyType', 'Reply Type', '🧾', 'text', 'What a saved reply is for in the PMS inbox.'],
  // a phone number of a messaging account (Shervin, 9 December: messaging apps, Twilio and WhatsApp first). The number itself is
  // kept under @PMSPhone, as a person's is, and what an operator calls it under @PMSNickname
  ['NumberType', 'PMSNumberType', 'Number Type', '🔢', 'text', 'What kind of phone number it is: local, toll-free or mobile at a phone service, or a business number on WhatsApp.'],
  ['NumberCan', 'PMSNumberCan', 'Can Do', '🧰', 'text', 'What a phone number can be used for, separated by commas: texts, picture messages, calls, WhatsApp.'],
  ['NumberStatus', 'PMSNumberStatus', 'Number Status', '🚥', 'text', 'Where a phone number stands with its service: in use, connected, pending and so on, in the service\'s own word.'],
  ['TextsGoTo', 'PMSTextsGoTo', 'Texts Go To', '📨', 'text', 'Where a phone number sends a message it receives: Mench, or the name of the server of another service. Only the server\'s name is kept, never the whole address.'],
  ['CallsGoTo', 'PMSCallsGoTo', 'Calls Go To', '📲', 'text', 'Where a phone number sends a call it receives: Mench, or the name of the server of another service. Only the server\'s name is kept, never the whole address.'],
  ['VerifiedName', 'PMSVerifiedName', 'Verified Name', '☑️', 'text', 'The business name WhatsApp shows for a number, as Meta approved it.'],
  ['QualityRating', 'PMSQualityRating', 'Quality Rating', '🚦', 'text', 'How WhatsApp rates what a number sends, from what the people who receive it do with it: green, yellow or red.'],
  // a thread of texts, calls or chat messages: who it is with and which of the account\'s numbers it runs through
  ['ViaNumber', 'PMSViaNumber', 'Through Number', '☎️', 'text', 'The number of the business itself that a conversation runs through. A text, a call or a chat message of that conversation leaves from it and arrives at it.'],
  ['WhatsAppUser', 'PMSWhatsAppUser', 'WhatsApp User ID', '🪪', 'text', 'The id WhatsApp gives a person for one business. A chat is kept by it, so it is found again when the person\'s number is not shared with the business.'],
  // a service of a hosting account and a repository of a code account (Shervin, 9 December, 11:03 pm: DevOps apps and coding
  // apps, Render and GitHub first). What each is called is kept under @PMSTitle, and whether it is in use under @PMSActive
  ['ServiceType', 'PMSServiceType', 'Service Type', '🧩', 'text', 'What kind of service it is at its host: a web service, a static site, a private service, a background worker or a cron job.'],
  ['ServicePlan', 'PMSServicePlan', 'Plan', '🎚️', 'text', 'The size of machine a service runs on, in its host\'s own word.'],
  ['Region', 'PMSRegion', 'Region', '🌍', 'text', 'Where a service runs, in its host\'s own word.'],
  ['Runtime', 'PMSRuntime', 'Runtime', '⚙️', 'text', 'What a service is built and run with: Node, Python, Docker and so on.'],
  ['WebAddress', 'PMSWebAddress', 'Web Address', '🔗', 'url', 'Where it is found on the web: the address a service answers at, or the page of a repository.'],
  ['Repository', 'PMSRepository', 'Repository', '📦', 'text', 'The repository a service is built from, as its owner and its name.'],
  ['Branch', 'PMSBranch', 'Branch', '🌿', 'text', 'The branch a service is deployed from, or the branch a repository opens on.'],
  ['AutoDeploy', 'PMSAutoDeploy', 'Deploys by Itself', '🔁', 'text', 'Whether a service is built and deployed again each time its branch changes: Yes or No.'],
  ['UpdatedAt', 'PMSUpdatedAt', 'Updated At', '🕒', 'time', 'When it last changed at its service.'],
  ['About', 'PMSAbout', 'About', '📝', 'text', 'What it says it is, in the words of whoever keeps it.'],
  ['Visibility', 'PMSVisibility', 'Visibility', '👁️', 'text', 'Who can see a repository at its service: public or private.'],
  ['CodeLanguage', 'PMSCodeLanguage', 'Main Language', '🔤', 'text', 'The programming language most of a repository is written in.'],
  ['PushedAt', 'PMSPushedAt', 'Last Push', '⬆️', 'time', 'When code was last pushed to a repository.'],
  // a tool of an MCP server (Shervin, 10 December: connect any MCP server). What it is called is kept under @PMSTitle and
  // what it says it does under @PMSAbout; these two are its name at its server and its server's word on what it does
  ['ToolName', 'PMSToolName', 'Tool Name', '🔧', 'text', 'The name a server calls one of its tools by. A tool is asked for by this name, letter for letter.'],
  ['ToolDoes', 'PMSToolDoes', 'Does', '🚦', 'text', 'What a server says one of its tools does: Reads, when it says the tool only reads, and Changes for every other. A tool that changes something is called only once its member has approved the call.']
];

// A choice: [key, handle, name, cover, one or many, what it is, { prefix of a new option's handle, its cover, what a new option is, the options it starts with }].
// `born` marks one that was on the ledger already (a kind the preview lists): it is placed, not written.
const CHOICES = [
  ['ListingType', 'PMSListingType', 'Listing Type', '🏠', 'one', 'How a listing is built: one unit, a property of several units, or one of those units.',
    { prefix: 'ListingType', cover: '🏠', about: 'A way a listing is built.', options: [
      ['Single Unit', 'PMSListingTypeSingle', '🏠', 'A listing that is one place to stay.'],
      ['Multi-Unit', 'PMSListingTypeMulti', '🏢', 'A listing that stands for several like units, sold as one type.'],
      ['Sub-Unit', 'PMSListingTypeSub', '🚪', 'One of the units of a multi-unit listing.']] }],
  ['PropertyType', 'PMSPropertyType', 'Property Type', '🏘️', 'one', 'What kind of property a listing is: an apartment, a house, a cabin.',
    { prefix: 'PropertyType', cover: '🏘️', about: 'A kind of property a listing can be.', options: [] }],
  ['RoomType', 'PMSRoomType', 'Room Type', '🚪', 'one', 'How much of a property a guest gets: the whole place, a private room, a shared room.',
    { prefix: 'RoomType', cover: '🚪', about: 'How much of a property a guest gets.', options: [] }],
  ['ReservationStatus', 'PMSReservationStatus', 'Reservation Status', '🚦', 'one', 'Where a booking stands, from an inquiry to a finished stay.',
    { prefix: 'Reservation', cover: '🚦', about: 'A state a booking can be in.', options: [
      ['Inquiry', 'PMSReservationInquiry', '❓', 'A guest asked about a stay and has not booked.'],
      ['Reserved', 'PMSReservationReserved', '⏳', 'The dates are held for a guest who has not confirmed yet.'],
      ['Awaiting Payment', 'PMSReservationAwaitingPayment', '💳', 'The booking waits for the guest to pay.'],
      ['Confirmed', 'PMSReservationConfirmed', '✅', 'The booking is confirmed.'],
      ['Checked In', 'PMSReservationCheckedIn', '🛬', 'The guest has arrived.'],
      ['Checked Out', 'PMSReservationCheckedOut', '🛫', 'The guest has left.'],
      ['Completed', 'PMSReservationCompleted', '🏁', 'The stay is over and closed.'],
      ['Canceled', 'PMSReservationCanceled', '🚫', 'The booking was canceled.'],
      ['Declined', 'PMSReservationDeclined', '🙅', 'The host declined the request.'],
      ['Expired', 'PMSReservationExpired', '⌛', 'The request ran out before it was answered or paid.'],
      ['Closed', 'PMSReservationClosed', '📁', 'The inquiry was closed without a booking.'],
      ['Alteration', 'PMSReservationAlteration', '✏️', 'A change to the booking has been asked for.']] }],
  ['UpdateSchedule', 'PMSUpdateSchedule', 'Update Schedule', '⏱️', 'one', 'How often a PMS connection is updated by itself. With none chosen it is updated only when its member asks.',
    { prefix: 'PMSUpdate', cover: '⏱️', about: 'How often a PMS connection is updated by itself.', options: [
      ['Every Hour', 'PMSUpdateHourly', '🕐', 'The connection is updated by itself once an hour: what changed in the PMS is written, and nothing else.'],
      ['Every Day', 'PMSUpdateDaily', '📅', 'The connection is updated by itself once a day: what changed in the PMS is written, and nothing else.']] }],
  ['ListingTags', 'ListingTags', '', '', 'many', '', { born: true, prefix: 'Tag', cover: '🏷️', about: 'A tag an operator groups listings by in their PMS.', options: [] }],
  ['Amenities', 'Amenities', '', '', 'many', '', { born: true, prefix: 'Amenity', cover: '🛁', about: 'Something a listing offers its guests.', options: [] }],
  ['Channels', 'Channels', '', '', 'many', '', { born: true, prefix: 'Channel', cover: '🔀', about: 'A way bookings reach a PMS.', holds: [19976, 30372, 30373, 34152], options: [
    ['Direct', 'PMSChannelDirect', '🤝', 'Bookings made with the operator directly: by phone, by email or on their own website.'],
    ['Manual', 'PMSChannelManual', '✍️', 'Bookings an operator entered by hand in their PMS.']] }]
];

const PERSON = ['FullName', 'FirstName', 'LastName', 'Nickname', 'Email', 'OtherEmails', 'Phone', 'OtherPhones', 'Company', 'JobTitle', 'Address', 'City', 'State', 'PostalCode', 'Country', 'Language', 'Timezone',
  'Picture', 'Birthday', 'Nationality', 'PreferredContact', 'Tags', 'Notes', 'Active', 'CreatedAt', 'DeletedAt'];
// [the handle it is born with, name, cover, what it is, its fields in order]
const PROFILE_LIST = [
  ['PMSAccountProfile', 'PMS Account Profile', '🏢', 'What a PMS connection holds about the account it signs in to.', ['AccountName', 'AccountEmail', 'AccountCurrency', 'AccountTimezone', 'AccountCountry', 'UpdateSchedule']],
  ['PMSPersonProfile', 'PMS Person Profile', '🪪', 'What a PMS holds about a person, whatever their part: guest, owner, team member, contact or vendor.', PERSON],
  ['PMSGuestProfile', 'PMS Guest Profile', '🧳', 'What a PMS holds about a guest besides who they are.',
    ['Hometown', 'Gender', 'MaritalStatus', 'Kids', 'GoodToKnow', 'Allergies', 'DietaryPreferences', 'Interests', 'ReturningGuest', 'MarketingConsent', 'LastCommunication', 'ChannelProfile']],
  ['PMSOwnerProfile', 'PMS Owner Profile', '🔑', 'What a PMS holds about an owner besides who they are.', ['BusinessName', 'BusinessType']],
  ['PMSListingProfile', 'PMS Listing Profile', '🏠', 'What a PMS holds about a listing: what it is, where it is, what it says to guests and what it charges.',
    ['Title', 'Nickname', 'ListingType', 'PropertyType', 'RoomType', 'Active', 'Listed', 'Address', 'Street', 'City', 'State', 'PostalCode', 'Country', 'Latitude', 'Longitude', 'Timezone', 'Accommodates', 'Bedrooms', 'Beds', 'Bathrooms', 'Area',
      'CheckInTime', 'CheckOutTime', 'Summary', 'Space', 'GuestAccess', 'Neighborhood', 'Transit', 'ListingNotes', 'HouseRules', 'GuestInteraction', 'CheckInInstructions', 'HouseManual', 'TrashCollectedOn', 'HostName', 'CleaningInstructions', 'BasePrice', 'WeekendPrice', 'Currency',
      'CleaningFee', 'SecurityDeposit', 'ExtraPersonFee', 'GuestsIncluded', 'WeeklyFactor', 'MonthlyFactor', 'MinNights', 'MaxNights', 'CancellationPolicy', 'Picture', 'Pictures', 'AirbnbLink', 'BookingLink', 'VrboLink',
      'ListingTags', 'Amenities', 'Channels', 'CreatedAt',
      // a pricing tool's settings come last: a place the ledger gave a field is never changed, so new ones are added at the end
      'MinPrice', 'MaxPrice', 'RecommendedBasePrice', 'PriceSync', 'PricesPushedAt', 'PricesRefreshedAt', 'PricingGroup', 'PricingSubgroup', 'ChannelStatus',
      'LicenseNumber', 'BookingLicenseNumber', 'BookingRegistration', 'BookingLicenseExpires', 'BookingLicenseHolder', 'BookingLicenseExempt', 'AirbnbRegistration', 'DeletedAt']],
  ['PMSComplexProfile', 'PMS Complex Profile', '🏬', 'What a PMS holds about a building or a group of listings.', ['Title', 'Nickname', 'Tags']],
  ['PMSReservationProfile', 'PMS Reservation Profile', '🗓️', 'What a PMS holds about a booking: when, for whom, where it stands and what it is worth.',
    ['ConfirmationCode', 'ReservationStatus', 'Channels', 'Source', 'GuestName', 'CheckInDate', 'CheckOutDate', 'CheckIn', 'CheckOut', 'Nights', 'GuestsCount', 'Adults', 'Children', 'Infants', 'Pets', 'BookedAt', 'ConfirmedAt',
      'CanceledAt', 'CancellationReason', 'CanceledBy', 'PlannedArrival', 'PlannedDeparture', 'GuestNotes', 'CleaningNotes', 'OtherNotes', 'SpecialRequests', 'KeyCode', 'Currency', 'AccommodationFare', 'CleaningFare', 'Subtotal',
      'TotalTaxes', 'TotalFees', 'HostServiceFee', 'HostPayout', 'TotalPaid', 'TotalRefunded', 'BalanceDue', 'FullyPaid', 'Commission', 'OwnerRevenue', 'NetIncome', 'DeletedAt']],
  ['PMSTaskProfile', 'PMS Task Profile', '✅', 'What a PMS holds about a task: what it asks for, where it stands and when it is due.',
    ['TaskTitle', 'TaskStatus', 'TaskType', 'TaskNumber', 'ScheduledFor', 'EndTime', 'CanStartAfter', 'MustFinishBefore']],
  ['PMSConversationProfile', 'PMS Conversation Profile', '💬', 'What a PMS holds about a conversation with a guest besides its messages.', ['ConversationStatus', 'ConversationID', 'MessageCount', 'PartNumber', 'FirstMessageAt', 'LastMessageAt', 'MessageAt', 'RecordPrint']],
  ['PMSReviewProfile', 'PMS Review Profile', '⭐', 'What a PMS holds about a guest\'s review besides its words.',
    ['ReviewRating', 'RatingOutOf', 'ReviewedAt', 'RatingCleanliness', 'RatingAccuracy', 'RatingCheckIn', 'RatingCommunication', 'RatingLocation', 'RatingValue', 'RatingComfort', 'RatingFacilities', 'RatingStaff', 'Language', 'MessageAt', 'RecordPrint']],
  ['PMSSavedReplyProfile', 'PMS Saved Reply Profile', '📝', 'What a PMS holds about a saved reply besides its words.', ['ReplyFolder', 'ReplyType', 'Language', 'RecordPrint']],
  ['PMSEmailProfile', 'PMS Email Profile', '✉️', 'What a connected mailbox keeps on an email besides its words.', ['MessageAt', 'RecordPrint']],
  // messaging apps (Shervin, 9 December): a number of the account, and a thread of what is said through it
  ['PMSPhoneNumberProfile', 'Phone Number Profile', '☎️', 'What a messaging account holds about one of its phone numbers: the number, what it is called, what it can do and where what it receives goes.',
    ['Phone', 'Nickname', 'NumberType', 'NumberCan', 'Country', 'NumberStatus', 'TextsGoTo', 'CallsGoTo', 'VerifiedName', 'QualityRating', 'CreatedAt']],
  ['PMSMessageProfile', 'Message Thread Profile', '💬', 'What a messaging connection keeps on a thread of texts, calls or chat messages besides its words: who it is with and the number it runs through.',
    ['Phone', 'ViaNumber', 'WhatsAppUser', 'MessageAt', 'RecordPrint']],
  // DevOps apps and coding apps (Shervin, 9 December): a service of a hosting account, a repository of a code account
  ['PMSServiceProfile', 'Service Profile', '🖥️', 'What a hosting account holds about one of its services: what it is, where it runs and what it is built from.',
    ['Title', 'ServiceType', 'ServicePlan', 'Region', 'Runtime', 'WebAddress', 'Repository', 'Branch', 'AutoDeploy', 'Active', 'CreatedAt', 'UpdatedAt']],
  ['PMSRepositoryProfile', 'Repository Profile', '📦', 'What a code account holds about one of its repositories: what it is, who can see it and the branch it opens on.',
    ['Title', 'About', 'Visibility', 'CodeLanguage', 'Branch', 'WebAddress', 'Active', 'PushedAt', 'CreatedAt', 'UpdatedAt']],
  // AI tool apps (Shervin, 10 December): a tool of a connected MCP server
  ['PMSToolProfile', 'Tool Profile', '🧰', 'What a connected MCP server says about one of its tools: what it is called, what it does, its name at the server, and whether it only reads.',
    ['Title', 'About', 'ToolName', 'ToolDoes']],
  // a skill of a connected A2A agent (Shervin, 10 December): what its card says of it
  ['PMSAgentSkillProfile', 'Agent Skill Profile', '🧩', 'What a connected A2A agent says about one of its skills: what it is called, what it is for, and its tags.',
    ['Title', 'About', 'Tags']]
];

// What each kind is on the ledger. `as`: an object (an opaque user), an option (a named user under a choice), a field
// (a named user that is itself a field), or self (values on the connection). `rel`: what an object is placed under, by
// the kind of the other one; `over` turns it around (a complex holds its listings). `title` and `sub`: the fields an
// object is called by where its owner reads it.
//
// How what is brought in is tied together (Shervin, 9 December: not only imported, linked, completely):
//   a listing        under each of its owners, under the multi-unit it is a unit of, under each tag, amenity and channel
//                    it has, under its type, its property type and its room type; a complex holds its listings
//   a booking        under its guest, its status and its channel, and under every listing it names: the unit it was
//                    given and the multi-unit that unit belongs to, both
//   a task, a conversation, a review
//                    name (reference) the listings, bookings, guests and team users they are about. One that names a
//                    booking names that booking's listings and guest too, and one that names a unit names its
//                    multi-unit, whether the PMS repeated them or not: so a conversation is found from its booking,
//                    from the listing itself and from the guest
//   a saved reply    names the listings it is kept for
const KINDS = {
  PMSAccount: { as: 'self', profiles: ['PMSAccountProfile'], title: ['AccountName'] },
  // the fields an operator added in their PMS, two kinds of them (Shervin, 14 December 2026): on a listing, and on a booking.
  // `of`: the kind whose records hold their values
  ListingCustomFields: { as: 'field', of: 'Listings', prefix: 'CustomField', cover: '🧩', about: 'A field an operator added to listings in their PMS.' },
  ReservationCustomFields: { as: 'field', of: 'Reservations', prefix: 'ReservationField', cover: '🧩', about: 'A field an operator added to bookings in their PMS.' },
  ListingTags: { as: 'option', choice: 'ListingTags' },
  Amenities: { as: 'option', choice: 'Amenities' },
  Channels: { as: 'option', choice: 'Channels' },
  HomeOwners: { as: 'object', one: 'Home Owner', people: true, group: 'people', profiles: ['PMSPersonProfile', 'PMSOwnerProfile'], title: ['FullName', 'BusinessName', 'Email'], sub: ['Email', 'Phone'],
    about: 'An owner of a property a PMS manages. Who they are is shown to the members of the connection that brought them in, and to nobody else.' },
  TeamUsers: { as: 'object', one: 'Team User', people: true, group: 'people', profiles: ['PMSPersonProfile'], title: ['FullName', 'Email'], sub: ['JobTitle', 'Email'],
    about: 'A person who works in a PMS account. Who they are is shown to the members of the connection that brought them in, and to nobody else.' },
  PhoneBook: { as: 'object', one: 'Contact', people: true, group: 'people', profiles: ['PMSPersonProfile'], title: ['FullName', 'Company', 'Email'], sub: ['Company', 'Phone'],
    about: 'A contact a PMS account keeps. Who they are is shown to the members of the connection that brought them in, and to nobody else.' },
  Vendors: { as: 'object', one: 'Vendor', people: true, group: 'people', profiles: ['PMSPersonProfile'], title: ['Company', 'FullName', 'Email'], sub: ['FullName', 'Phone'],
    about: 'An outside service provider of a PMS account. Who they are is shown to the members of the connection that brought them in, and to nobody else.' },
  Listings: { as: 'object', one: 'Listing', group: 'properties', profiles: ['PMSListingProfile'], title: ['Nickname', 'Title'], sub: ['City', 'Title'], custom: true,
    rel: { HomeOwners: {}, Listings: {} },
    about: 'A property a PMS holds. What it is called, where it is and everything else about it are shown to the members of the connection that brought it in.' },
  // A part of another kind's records (Shervin, 14 December 2026, 2:29 am: licensing is "one of the explicit settings in the
  // connectors of the PMS"): its own None, Read, or Read and write, read by itself, and written as fields of the records of
  // `of` that its connection brought in. The kind `of` never writes these fields, nor takes them back.
  PMSLicenses: { as: 'part', of: 'Listings', one: 'License', keys: ['LicenseNumber', 'BookingLicenseNumber', 'BookingRegistration', 'BookingLicenseExpires', 'BookingLicenseHolder', 'BookingLicenseExempt', 'AirbnbRegistration'],
    about: 'The license a listing carries in the PMS: its own license number, what Booking.com was given, and where its registration stands with Airbnb.' },
  Complexes: { as: 'object', one: 'Complex', profiles: ['PMSComplexProfile'], title: ['Title', 'Nickname'], sub: ['Nickname'], rel: { Listings: { over: true } },
    about: 'A building or a group of listings in a PMS. Its name is shown to the members of the connection that brought it in.' },
  Guests: { as: 'object', one: 'Guest', people: true, group: 'people', profiles: ['PMSPersonProfile', 'PMSGuestProfile'], title: ['FullName', 'Email', 'Phone'], sub: ['Email', 'Phone'],
    about: 'A guest in a PMS. Who they are is shown to the members of the connection that brought them in, and to nobody else.' },
  Reservations: { as: 'object', one: 'Reservation', group: 'reservations', profiles: ['PMSReservationProfile'], title: ['ConfirmationCode', 'GuestName'], sub: ['GuestName', 'CheckInDate', 'CheckOutDate'], custom: true,
    rel: { Listings: {}, Guests: {} },
    about: 'A booking in a PMS. Its guest, its dates and its money are shown to the members of the connection that brought it in.' },
  // a task kept in a PMS is a task here (Shervin, 8 December, 11:06 pm): a post that references @todo, in a workspace of its
  // connection's own, with the state the PMS gives it and when it is due. The task engine (apps/3897375.js) reads it as any other
  PMSTasks: { as: 'post', one: 'PMS Task', group: 'posts', task: true, profiles: ['PMSTaskProfile'], rel: { Listings: {}, Reservations: {}, TeamUsers: {} } },
  // a post: limited to the connection, open to the members of the connection's company and the member
  // the import is made for. `rel`: the objects it names. `fields`: the values it carries, each on a line of its own.
  // `thread` (Shervin, 9 December): each message is a post of its own, written in the name of whoever sent it, and each
  // answers the one before it. The first message starts the thread and stands for the whole: it names what the thread is
  // about, and it is what a person tags @PMSConversationDone. A review is a thread too: the guest's words, then the host's answer.
  // (`known`: the field its first post says the app's own id of it in)
  Conversations: { as: 'post', one: 'Conversation', group: 'posts', thread: true, known: 'ConversationID', profiles: ['PMSConversationProfile'], rel: { Guests: {}, Reservations: {}, Listings: {} } },
  GuestReviews: { as: 'post', one: 'Guest Review', group: 'posts', thread: true, profiles: ['PMSReviewProfile'], rel: { Reservations: {}, Listings: {}, Guests: {} } },
  // an email thread of a connected mailbox (Shervin, 9 December): each email a post of its own, in the name of whoever sent it,
  // found on the ledger by their address; what the mailbox sent is the connection's own, and names whom it was sent to
  PMSEmails: { as: 'post', one: 'Email', group: 'posts', thread: true, profiles: ['PMSEmailProfile'], rel: {} },
  // messaging apps (Shervin, 9 December). A number of the account is an object like any other: what it is and where it answers
  // are private values on it. What is said through it is a thread for each person it talks with, every text, call or chat
  // message a post in the name of whoever sent it: someone one of the member's connections already holds under that
  // number (a guest a PMS brought in), or a contact of the connection; and, for what was sent from Mench, the member or
  // the AI model that sent it. A thread names the number it runs through
  PhoneNumbers: { as: 'object', one: 'Phone Number', profiles: ['PMSPhoneNumberProfile'], title: ['Nickname', 'VerifiedName', 'Phone'], sub: ['Phone', 'NumberType'],
    about: 'A phone number of a messaging account. The number itself and where what it receives goes are shown to the members of the connection that brought it in.' },
  // DevOps apps and coding apps (Shervin, 9 December, 11:03 pm). A service and a repository are objects like any other: what each
  // is called and where it stands are private values on it. Nothing of what a repository holds is written on the ledger: its
  // code is read from its service when an AI app is asked about it, through the connection (acts.js)
  PMSServices: { as: 'object', one: 'Service', profiles: ['PMSServiceProfile'], title: ['Title'], sub: ['ServiceType', 'Region'],
    about: 'A service of a hosting account. What it is called and where it runs are shown to the members of the connection that brought it in.' },
  PMSRepositories: { as: 'object', one: 'Repository', profiles: ['PMSRepositoryProfile'], title: ['Title'], sub: ['Visibility', 'CodeLanguage'],
    about: 'A repository of a code account. What it is called and what it holds are shown to the members of the connection that brought it in.' },
  // AI tool apps (Shervin, 10 December). A tool of an MCP server is an object like any other: what it is called and what it
  // does are private values on it. What a tool answers is never written on the ledger: it is read from the server when an AI
  // app is asked, through the connection (acts.js, apps/5707023.js)
  PMSTools: { as: 'object', one: 'Tool', profiles: ['PMSToolProfile'], title: ['Title'], sub: ['ToolDoes', 'ToolName'],
    about: 'A tool of a connected MCP server. What it is called and what it does are shown to the members of the connection that brought it in.' },
  // A skill of an A2A agent is an object too: what its card says of it. What the agent answers is never an object: it is
  // a post, published under the post that asked (apps/5707369.a2aout.js)
  PMSAgentSkills: { as: 'object', one: 'Agent Skill', profiles: ['PMSAgentSkillProfile'], title: ['Title'], sub: ['Tags'],
    about: 'A skill of a connected A2A agent. What it is called and what it is for are shown to the members of the connection that brought it in.' },
  PMSTexts: { as: 'post', one: 'Text Thread', group: 'posts', thread: true, profiles: ['PMSMessageProfile'], rel: { PhoneNumbers: {} } },
  // (`arrives`: its service keeps no list of them to ask for. A chat is written as it arrives, so none is ever counted as gone from the service)
  PMSWhatsApp: { as: 'post', one: 'WhatsApp Chat', group: 'posts', thread: true, arrives: true, profiles: ['PMSMessageProfile'], rel: { PhoneNumbers: {} } },
  // a saved reply is a skill (Shervin, 8 December, 11:06 pm): it references the ledger's own skill user, so Genie knows it for one
  // and it names the listings it is kept for, where the PMS says which (Shervin, 9 December: what is brought in is tied together, not only brought in)
  SavedReplies: { as: 'post', one: 'Saved Reply', group: 'posts', names: ['skill', 'Skills'], profiles: ['PMSSavedReplyProfile'], rel: { Listings: {} }, most: 400 }
};
// the order kinds are written in: what others point at comes first
const ORDER = ['PMSAccount', 'ListingCustomFields', 'ReservationCustomFields', 'ListingTags', 'Amenities', 'Channels', 'HomeOwners', 'TeamUsers', 'PhoneBook', 'Vendors', 'Listings', 'PMSLicenses', 'Complexes', 'Guests', 'Reservations', 'PMSTasks', 'SavedReplies', 'GuestReviews', 'Conversations', 'PMSEmails',
  'PhoneNumbers', 'PMSTexts', 'PMSWhatsApp', 'PMSServices', 'PMSRepositories', 'PMSTools', 'PMSAgentSkills'];
// what a task is on the ledger, by the handles the task engine's users were born with
const TASK = { todo: 'todo', workspace: 'workspace', due: 'DueDate', start: 'StartAfter', states: ['Pending', 'Working', 'Finished', 'Cancelled'] };
// lists and buttons the import itself needs: [handle, name, cover, what it is, its place under @PMSImporter]
const OWN = [
  ['PMSImport', 'Import', 'far fa-cloud-arrow-down', 'Bring in what is ticked in a preview, in full. What is there already is left as it is, and only what changed is written.', 8],
  ['PMSUpdate', 'Update', 'far fa-rotate', 'Bring in what changed in the PMS since the last import, for the same kinds, without a preview. A run with nothing changed writes nothing.', 12],
  ['PMSStop', 'Stop Import', 'far fa-circle-stop', 'Stop an import where it stands. What it wrote stays, and the next import goes on from there.', 9],
  ['PMSRunning', 'PMS Running', 'far fa-spinner', 'An import that is under way: kept on the connection until it ends, so a server that restarts goes on with it.', 10],
  ['PMSImportReports', 'PMS Import Reports', 'far fa-clipboard-list', 'What each import of a connection brought in: kept on the connection, newest last.', 11],
  // Shervin, 8 December, 8:35 pm: a connection imports for a company, chosen before anything is brought in
  ['PMSCompanyOf', 'Company', 'far fa-building', 'The company a PMS connection imports for. The connection is placed under that company, and everything it brings in is placed under the connection, so the members of the company read it too. It is chosen before the first import and kept.', 13],
  // Shervin, 9 December: a pricing tool's key settings are changed from here, once an administrator has approved the change
  ['PMSChangePrices', 'Change Prices', 'far fa-sliders', 'Ask a pricing tool what it holds for a listing right now, and change its base, minimum and maximum price there. Nothing is sent until an administrator has read the change, old beside new, and confirmed it.', 14],
  ['PMSPriceChanges', 'Price Changes', 'far fa-clipboard-check', 'Every change to a listing\'s prices that an administrator approved and Mench sent to its pricing tool. Each is a link from here to the listing, written by the administrator who approved it; its value says what changed.', 15],
  // Shervin, 9 December: both ways. A change made on Mench to what a connection keeps is sent to its PMS; the PMS calls when something changes there
  ['PMSChanges', 'Changes', 'far fa-right-left', 'Every change a member made on Mench to something a connection keeps. Each is a link from here to the thing changed, written by the member who changed it. Its number says where it stands: 1 waiting to be sent to the PMS, 2 taken by the PMS, 3 not taken by it. Its value says what changed.', 16],
  // Shervin, 9 December: a conversation is pending until a person says it is done
  ['PMSConversationDone', 'Conversation Done', 'far fa-circle-check', 'A conversation, an email thread or a review that a person has dealt with. Its first post references this user, and taking the reference away makes it pending again. Only a person sets it, in Messages: never an AI, and never anything that runs by itself.', 18],
  // Shervin, 9 December: a mailbox asks how far back to go when it is connected
  ['PMSHowFarBack', 'How Far Back', 'far fa-clock-rotate-left', 'How far back a mailbox was read from when it was connected, said by the member who connected it: the number of the link that places the connection here is that many days (1, 7 or 30).', 19],
  ['PMSWebhook', 'Live Updates', 'far fa-bolt', 'The address a PMS calls the moment something changes there, so the change is read and written here at once. Kept on the connection, with the key its calls are signed with: a private value. Its member switches it on and off.', 17],
  // Shervin, 9 December, 12:46 pm: the listings of a tag that are syncing, from the least booked over the next 30 days, across every pricing tool connection
  ['PMSOccupancy', 'Occupancy', 'far fa-chart-line', 'The listings your pricing tools price, read from them as they stand: how booked the next 30 days are beside their market, whether each is syncing, its tags and when it was last booked, from the least booked up, each beside the listing its PMS brought in. Read when it is opened, and never written on the ledger.', 20],
  // Shervin, 9 December, 3:30 pm: messaging apps. A number answers on Mench only once its member switches it over, and is given back the same way
  ['PMSLines', 'Answered on Mench', 'far fa-phone-volume', 'Which numbers of a messaging connection are answered on Mench: its texts, its calls or its chat messages come here the moment they arrive, and not to the service that took them before. Kept on the connection as a private value, with the address its service calls and what each number answered at before, so that it can be given back. Its member switches each number over and back.', 30],
  ['PMSAssistant', 'AI Assistant', 'far fa-robot', 'An AI app that answers what people write to a number of a messaging connection. It is asked with the AI key of the member who switched it on, is told who is writing when their number is theirs on Mench, and every answer it gives is a post of the thread, written by the model that gave it with what it took. Its member switches it on and off for each number and says what it is there for.', 31],
  ['PMSSendMessage', 'Send', 'far fa-paper-plane', 'Answer a thread of a messaging connection from Messages: a text through the number the thread runs through, or a chat message. Only a person signed in on the site sends one; it is written as their post, and the thread says whether its service took it.', 32],
  ['PMSCall', 'Call', 'far fa-phone', 'Call the person of a thread. The phone service rings your own phone first, then theirs, and shows them the number the thread runs through, never yours. The call is written in the thread when it ends.', 33],
  ['PMSNewThread', 'New Text', 'far fa-comment-plus', 'Write to a phone number through a number of a messaging connection. A thread with that number starts, or the one there is goes on.', 34],
  // Shervin, 9 December, 11:03 pm: an AI app acts through a connection. It reads at once; what changes something waits for its member
  ['PMSActions', 'AI Actions', 'far fa-wand-magic-sparkles', 'What an AI app proposed to change through a connection, at the request of the member who asked it in a post. Each is a link from here to the connection, written by the model that proposed it; its value says what would be done, and where it stands: waiting for its member, carried out, not taken by the service, or declined. Nothing is carried out until the member who asked has read it and approved it, signed in on the site.', 35],
  // Shervin, 15 December 2026, 8:17 am: every change at the moment it happens. A call that waits when the server is asked to stop is kept, not lost
  ['PMSCallsWaiting', 'Calls Waiting', 'far fa-hourglass-half', 'The calls a PMS made about records the server had not read yet when it was asked to stop: kept on the connection, a private value, and read by the server that takes over.', 36]
];

// What a field said it was when the ledger was first given it, and what it says now (Shervin, 9 December: every rating of a
// review is brought to 1 to 10). The ledger's description is brought up to date only where it still reads as it was
// written then: one somebody changed since is left as it is (registry.js, reword). [the handle it was born with, as it read, as it reads]
const REWORD = [
  // what an import brings in is placed under its connection alone (Shervin, 9 December, 2:44 am): the company holds the connection, not each thing
  ['PMSCompanyOf', 'The company a PMS connection imports for. The connection is placed under that company, and so is everything it brings in, so the members of the company read it too. It is chosen before the first import and kept.', 'The company a PMS connection imports for. The connection is placed under that company, and everything it brings in is placed under the connection, so the members of the company read it too. It is chosen before the first import and kept.'],
  ['PMSReviewRating', 'The overall rating a guest gave in a review, on the booking site\'s own scale.', 'The overall rating a guest gave in a review, from 1 to 10 whatever the booking site: five stars are doubled, a rating out of 10 stays as it is.'],
  ['PMSRatingOutOf', 'The top of the scale a review\'s ratings are given on: 5 on Airbnb and Vrbo, 10 on Booking.com.', 'The top of the scale the booking site itself gave a review\'s ratings on, before they were brought to 1 to 10: 5 on Airbnb and Vrbo, 10 on Booking.com.'],
  ['PMSRatingCleanliness', 'What a guest rated the cleanliness of their stay.', 'What a guest rated the cleanliness of their stay, from 1 to 10.'],
  ['PMSRatingAccuracy', 'What a guest rated how well the listing matched what they found.', 'What a guest rated how well the listing matched what they found, from 1 to 10.'],
  ['PMSRatingCheckIn', 'What a guest rated their check-in.', 'What a guest rated their check-in, from 1 to 10.'],
  ['PMSRatingCommunication', 'What a guest rated the host\'s communication.', 'What a guest rated the host\'s communication, from 1 to 10.'],
  ['PMSRatingLocation', 'What a guest rated the location.', 'What a guest rated the location, from 1 to 10.'],
  ['PMSRatingValue', 'What a guest rated the stay for its price.', 'What a guest rated the stay for its price, from 1 to 10.'],
  ['PMSRatingComfort', 'What a guest rated the comfort of the place.', 'What a guest rated the comfort of the place, from 1 to 10.'],
  ['PMSRatingFacilities', 'What a guest rated the facilities.', 'What a guest rated the facilities, from 1 to 10.'],
  ['PMSRatingStaff', 'What a guest rated the staff.', 'What a guest rated the staff, from 1 to 10.'],
  // Shervin, 9 December: a pricing tool writes its own base price on the same listing, under the same field
  ['PMSBasePrice', 'The nightly price a listing starts from, before any pricing tool changes it.', 'The nightly price a listing starts from. A PMS holds the one it charges before any pricing tool changes it; a pricing tool holds the one it prices around. Each is written by its own connection.']
];

const fieldOf = new Map(FIELDS.map(f => [f[0], { key: f[0], handle: f[1], name: f[2], cover: f[3], type: f[4], about: f[5] }]));
const choiceOf = new Map(CHOICES.map(c => [c[0], { key: c[0], handle: c[1], name: c[2], cover: c[3], many: c[4] === 'many', about: c[5], ...c[6] }]));
const profileOf = new Map(PROFILE_LIST.map(p => [p[0], { handle: p[0], name: p[1], cover: p[2], about: p[3], fields: p[4] }]));
// every field and choice a kind's profiles list, in order, once
const keysOf = kind => { const k = KINDS[kind], seen = new Set(), out = []; for (const p of (k && k.profiles) || []) for (const key of profileOf.get(p).fields) if (!seen.has(key)) { seen.add(key); out.push(key); } return out; };
// the fields of a kind's records that a part of it holds, and writes itself (PMSLicenses on Listings)
const partKeys = kind => new Set(Object.values(KINDS).filter(k => k.as === 'part' && k.of === kind).flatMap(k => k.keys));

// What registry.js writes, once: { users: [{ handle, name, cover, bio, under: [[parent, place]] }], place: [[parent, child, place]] }.
// A parent or a child is a handle (as it was born) or an id.
function ledger() {
  const users = [], place = [], seenField = new Map();
  for (const [handle, name, cover, bio, num] of OWN) users.push({ handle, name, cover, bio, under: [['PMSImporter', num]] });
  // each field is placed under the first profile that lists it when it is written, and under the others afterwards
  PROFILE_LIST.forEach(([handle, name, cover, bio, keys], i) => {
    users.push({ handle, name, cover, bio, under: [[PROFILES, 900 + i]] });
    keys.forEach((key, n) => { const list = seenField.get(key) || []; list.push([handle, n + 1]); seenField.set(key, list); });
  });
  for (const f of fieldOf.values()) users.push({ handle: f.handle, name: f.name, cover: f.cover, bio: f.about, under: [...(seenField.get(f.key) || []), [FORM], [TYPE[f.type]]] });
  // a field that was on the ledger before a profile came to list it (Language, when reviews and saved replies were added) is placed under that profile too: a placement is written once, whoever asks for it
  for (const f of fieldOf.values()) for (const [profile, n] of seenField.get(f.key) || []) place.push([profile, f.handle, n]);
  for (const c of choiceOf.values()) {
    const spots = seenField.get(c.key) || [];
    if (c.born) { for (const [p, n] of spots) place.push([p, c.handle, n]); place.push([FORM, c.handle], [c.many ? TYPE.many : TYPE.one, c.handle]); }
    else users.push({ handle: c.handle, name: c.name, cover: c.cover, bio: c.about, under: [...spots, [FORM], [c.many ? TYPE.many : TYPE.one]] });
    (c.options || []).forEach(([name, handle, cover, bio], n) => users.push({ handle, name, cover, bio, under: [[c.handle, n + 1]] }));
    for (const id of c.holds || []) place.push([c.handle, id]);
  }
  // a kind whose records are objects is a dynamic user under its profiles; a connection is one too, for its account
  for (const [kind, k] of Object.entries(KINDS)) {
    const who = k.as === 'self' ? 'PMSConnections' : kind;
    if (k.as !== 'object' && k.as !== 'self') continue;
    place.push([DYNAMIC_USERS, who]);
    for (const p of k.profiles) place.push([p, who]);
  }
  return { users, place };
}

// the field kind whose fields a record kind carries the values of: { Listings: 'ListingCustomFields', Reservations: 'ReservationCustomFields' }
const CUSTOM = Object.fromEntries(Object.entries(KINDS).filter(([, k]) => k.as === 'field' && k.of).map(([born, k]) => [k.of, born]));
module.exports = { TYPE, FIELDS, CHOICES, KINDS, ORDER, OWN, TASK, PERSON, REWORD, CUSTOM, fieldOf, choiceOf, profileOf, keysOf, partKeys, ledger };
