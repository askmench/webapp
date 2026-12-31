# Know which field of another service fills which field here, so a name it changes is one line to correct

When WhatsApp, Twilio or Google Calendar hands something over, and when a price is changed at PriceLabs.

Each line is one field here, and the name the service has for it. Where the service calls it otherwise one day, write its new name on the line. A connector that is described on Mench has these names in its own description: #DescribeAConnector.

Several names with a comma between them are tried one after another, and the first that says something is taken. A dot goes into what a field holds, and a number there is a place in a list. Where a change is sent back to the service, it goes by the first name of the line. What Guesty calls its fields stands in #KnowWhichFieldOfGuestyIsWhich.

a WhatsApp number has @PMSNickname: verified_name
a WhatsApp number has @PMSVerifiedName: verified_name
a WhatsApp number has @PMSNumberStatus: status
a WhatsApp number has @PMSQualityRating: quality_rating

a Twilio number has @PMSNickname: friendly_name
a Twilio number has @PMSNumberType: type
a Twilio number has @PMSNumberStatus: status
a Twilio number has @PMSCreatedAt: date_created

a Google calendar has @PMSTitle: summaryOverride, summary, id
a Google calendar has @PMSAbout: description
a Google calendar has @PMSTimezone: timeZone
a Google calendar has @PMSVisibility: accessRole

a Google event has @PMSEventPlace: location
a Google event has @PMSEventVideo: hangoutLink
a Google event has @PMSWebAddress: htmlLink

a PriceLabs listing takes @PMSBasePrice: a price
a PriceLabs listing takes @PMSMinPrice: a price
a PriceLabs listing takes @PMSMaxPrice: a price
a PriceLabs listing takes @PMSPriceSync: yes or no

#KnowWhichFieldOfAServiceIsWhich @Skills @MENCH @Connectors @WhatsApp @twilio @GoogleCalendar
