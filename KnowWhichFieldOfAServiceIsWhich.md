# Know which field of another service fills which field here, so a name it changes is one line to correct

When PriceLabs, GitHub, Render, WhatsApp, Twilio, Google Calendar or Stripe hands something over.

Each line is one field here, and the name the service has for it. Where the service calls it otherwise one day, write its new name on the line.

Several names with a comma between them are tried one after another, and the first that says something is taken. A dot goes into what a field holds, and a number there is a place in a list. Where a change is sent back to the service, it goes by the first name of the line. What Guesty calls its fields stands in #KnowWhichFieldOfGuestyIsWhich.

a PriceLabs listing has @PMSBasePrice: base
a PriceLabs listing has @PMSMinPrice: min
a PriceLabs listing has @PMSMaxPrice: max
a PriceLabs listing has @PMSCurrency: currency
a PriceLabs listing has @PMSRecommendedBasePrice: recommended_base_price, recommended_base, recommendedBasePrice
a PriceLabs listing has @PMSPriceSync: push_enabled
a PriceLabs listing has @PMSPricesPushedAt: last_date_pushed
a PriceLabs listing has @PMSPricesRefreshedAt: last_refreshed_at
a PriceLabs listing has @PMSPricingGroup: group
a PriceLabs listing has @PMSPricingSubgroup: subgroup

a GitHub repository has @PMSTitle: full_name
a GitHub repository has @PMSAbout: description
a GitHub repository has @PMSCodeLanguage: language
a GitHub repository has @PMSBranch: default_branch
a GitHub repository has @PMSWebAddress: html_url
a GitHub repository has @PMSPushedAt: pushed_at
a GitHub repository has @PMSCreatedAt: created_at

a Render service has @PMSTitle: name
a Render service has @PMSServicePlan: serviceDetails.plan
a Render service has @PMSRegion: serviceDetails.region
a Render service has @PMSRuntime: serviceDetails.runtime, serviceDetails.env
a Render service has @PMSWebAddress: serviceDetails.url
a Render service has @PMSRepository: repo
a Render service has @PMSBranch: branch
a Render service has @PMSCreatedAt: createdAt
a Render service has @PMSUpdatedAt: updatedAt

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

a Stripe account has @PMSAccountName: settings.dashboard.display_name, business_profile.name, id
a Stripe account has @PMSAccountEmail: email
a Stripe account has @PMSAccountCurrency: default_currency
a Stripe account has @PMSAccountCountry: country

#KnowWhichFieldOfAServiceIsWhich @Skills @MENCH @Connectors @PriceLabs @GitHub @Render @WhatsApp @twilio @GoogleCalendar @Stripe
