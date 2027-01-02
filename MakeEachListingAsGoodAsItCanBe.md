# Make each listing as good as it can be on every channel

Listing Studio, a tab of Listings, gives every listing a score on each channel it is live on, for its title, its words, its photos, its amenities, its house rules, and what guests say of it. Channels says where a listing is live, and this how good it is there.

- What to change first lists the rules that would raise your whole score most, with the listings that do not meet them.
- Any of these is made into a task with one press, with a step for each listing that does not do it yet. You can give any step to somebody else, and each is finished by itself once its listing does what is asked.
- Open a listing for its photos and its words, with how long each is. Change them right there: they go to your PMS, and from there to every channel.
- What nobody knows yet is not counted, so a new listing is not marked down for having no rating.
- The rules are intents anybody can read. An administrator changes a number in one, or writes one more.
- It is for whoever connected the listings, and whoever runs a project they are shared with.

- @Listings its words, its photos and its amenities
- @Reviews what guests say of it
- @Channels where it is live

#MakeEachListingAsGoodAsItCanBe @ListingStudio

## Score a listing by these rules

What channels look for in a listing is said by these, each an intent that references @StudioRules.

- A line names one of the entities under @StudioMeasures with a number to compare, such as 24 photos or more. The rule is met where every such line holds.
- @StudioPoints says how much it counts beside the others.
- A line that names a channel keeps the rule to that one. One that names none holds on all of them.
- Change a number in one and every score follows. Write one more, and it holds beside the others, once an administrator wrote it.

#ScoreAListingByTheseRules

### Keep the title between 20 and 50 characters

Airbnb asks for fewer than 50 and shortens a longer title in its search results, and Vrbo takes none under 20. Say first what sets the home apart: https://www.airbnb.com/resources/hosting-homes/a/guidelines-for-writing-your-listing-title-533 and https://help.vrbo.com/articles/What-are-the-listing-guidelines

- @StudioTitle >= 20
- @StudioTitle <= 50
- @StudioPoints 15

#KeepTheTitleBetween20And50Characters @Airbnb @VRBO @StudioRules @ListingEditor @AuditData @PMSTitle

### Show at least 24 photos

Booking.com asks for 24 of an apartment, and the average home on Vrbo has about 25. Show every room, the outside, and what is worth coming for: https://partnerhelp.booking.com/hc/en-gb/articles/360002064368

- @StudioPhotos >= 24
- @StudioPoints 25

#ShowAtLeast24Photos @StudioRules

### Describe the home in at least 400 characters

Vrbo takes no shorter one: https://help.vrbo.com/articles/What-are-the-listing-guidelines

- @StudioDescription >= 400
- @StudioPoints 15

#DescribeTheHomeInAtLeast400Characters @Airbnb @VRBO @StudioRules @ListingEditor @AuditData @PMSSummary @PMSSpace @PMSGuestAccess @PMSNeighborhood @PMSGettingAround @PMSOtherThingsToNote

### Fill in at least four parts of the description

The space, what guests may use, the neighborhood, how to get around: each answers a question somebody would otherwise have to ask before they book.

- @StudioDescriptionParts >= 4
- @StudioPoints 10

#FillInFourPartsOfTheDescription @Airbnb @VRBO @StudioRules @ListingEditor @AuditData @PMSSummary @PMSSpace @PMSGuestAccess @PMSNeighborhood @PMSGettingAround @PMSOtherThingsToNote

### Tick every amenity the home has, 20 or more

Guests narrow their search by them. A home that does not say that it has parking is not shown to whoever looks for parking.

- @StudioAmenities >= 20
- @StudioPoints 15

#TickEveryAmenityTheHomeHas @StudioRules

### Say the house rules where guests read them

Whoever reads them before they book knows what they agree to. They stand in the listing itself, not only in a message.

- @StudioHouseRules >= 100
- @StudioPoints 10

#SayTheHouseRulesWhereGuestsReadThem @StudioRules @ListingEditor @AuditData @PMSHouseRules

### Be rated 9 out of 10 or more

What guests say of a home is what the next ones go by. Reviews says what they complain of most, and what was done about it.

- @StudioRating >= 9
- @StudioPoints 20

#BeRatedNineOutOfTenOrMore @StudioRules

### Have at least 5 reviews

A home nobody has said anything of is a guess for whoever books it. Ask guests for a review as they leave.

- @StudioReviews >= 5
- @StudioPoints 5

#HaveAtLeastFiveReviews @StudioRules
