# See how fast your nights sell, and what to change in your prices

Pace Report says how much of the last 30, the next 30 and the next 90 nights of your listings is booked, and whether that is early or late.

- Your goal says how many of 100 nights are to be booked. It is 75 until you change it, for all your listings or for one.
- What the goal needs by now is read from how early your own nights sold in the last year. So 40 of 100 nights booked for next month can be ahead or behind.
- A home that is listed twice, or as a whole and by the room, is booked on both where one of them is.
- Beside it stand the same nights as they were booked a year ago today, and how booked the homes around yours are, as your pricing tool says.
- Calendar shows every night of the next three months, in blue where it is ahead and in amber where it is behind. Choose one listing to see what each night costs.
- Pickup shows what was booked and what was cancelled in the last 7, 14 or 30 days: day by day, by month and by channel.
- Suggestions says what to change for each listing, and why: the base price, the minimum, the open nights of this week, the nights between two stays.
- A change is shown as it would be before it is sent, and only whoever was given it, as Superpowers says, sends one to PriceLabs.
- Set a suggestion aside, and it stays away for a month.

It is a tab of Financials, for whoever connected the listings, whoever runs a project they are shared with, and members who were given that, as Superpowers says.

- @Reservations how many nights are booked, beside the same day last year
- @PriceLabs what homes nearby do, and the price of each night

#SeeHowFastYourNightsSell @PaceReport

## Suggest prices by these rules

Every suggestion of Pace Report comes from one of these, and each is an intent that references @PaceRules.

- A line that names one of the entities under @PaceMeasures with a number, such as at least 15, says when the rule holds. It holds where all of these lines do.
- A line that names one of the entities under @PaceChanges says what it proposes: so many percent less or more, or what it is set to.
- Change a number in one and what is suggested changes. Write one more, and it holds beside the others, once an administrator wrote it.
- Where two rules move the same price, the one that moves it further holds, and never below the minimum price or above the maximum.

#SuggestPricesByTheseRules

### Lower the price of a home that its market has left behind

It is far behind what its goal needs by now, and the homes around it are booked faster: its price is the likely reason.

- @PaceBehindGoal30 >= 15
- @PaceBehindMarket30 >= 5
- @PMSBasePrice -10%

#LowerThePriceOfAHomeItsMarketLeftBehind @PaceRules

### Lower the price of a home that is far behind its goal

So many of its nights are still open that a small step would not bring them in, whatever the homes around it do.

- @PaceBehindGoal30 >= 25
- @PMSBasePrice -10%

#LowerThePriceOfAHomeFarBehindItsGoal @PaceRules

### Lower the price a little while the whole market is slow

It is behind its goal, and so are the homes around it. A small step keeps it among the first to be booked.

- @PaceBehindGoal30 >= 10
- @PaceBehindMarket30 < 5
- @PMSBasePrice -5%

#LowerThePriceALittleWhileTheMarketIsSlow @PaceRules

### Raise the price of a home that fills too early

Its nights sell long before they have to, so somebody would pay more for the ones that are left.

- @PaceBehindGoal30 <= -15
- @PaceNext30 < 95
- @PMSBasePrice +8%

#RaiseThePriceOfAHomeThatFillsTooEarly @PaceRules

### Raise the price when the nights further ahead fill early

The next month sells as it should, and the ones after it sell sooner than that.

- @PaceBehindGoal90 <= -12
- @PaceBehindGoal30 > -15
- @PMSBasePrice +5%

#RaiseThePriceWhenTheNightsFurtherAheadFillEarly @PaceRules

### Come back to the recommended price when a home above it is behind

Its base price is above the one its pricing tool recommends, and its nights stay open.

- @PaceAboveRecommended >= 10
- @PaceBehindGoal30 >= 5
- @PaceTowardRecommended 100%

#ComeBackToTheRecommendedPrice @PaceRules

### Go half the way to a higher recommended price while a home sells well

Its pricing tool recommends more than it asks, and it is not behind its goal. Half the way shows whether it holds.

- @PaceAboveRecommended <= -10
- @PaceBehindGoal30 <= 0
- @PaceTowardRecommended 50%

#GoHalfTheWayToAHigherRecommendedPrice @PaceRules

### Sell the open nights of this week

A night that passes empty earns nothing, and there are only days left to sell these.

- @PaceOpenNights7 >= 3
- @PaceNext7 < 60
- @PaceNights7 -15%

#SellTheOpenNightsOfThisWeek @PaceRules

### Let the nights between two stays be booked

A gap shorter than the shortest stay cannot be booked by anybody. It is opened for a stay as long as the gap, for a little less.

- @PaceGapNights30 >= 2
- @PaceGapNightsPriced -10%

#LetTheNightsBetweenTwoStaysBeBooked @PaceRules

### Fill the weekends when only the weekdays sell

Its weekdays are booked and its weekends stay open: the weekend asks too much.

- @PaceOpenWeekends30 >= 60
- @PaceOpenWeekdays30 <= 50
- @PaceWeekendNights30 -8%

#FillWeekendsWhenOnlyWeekdaysSell @PaceRules

### Fill the weekdays when only the weekends sell

Its weekends are booked and its weekdays stay open: a lower price from Sunday to Thursday brings in whoever travels for work or stays longer.

- @PaceOpenWeekdays30 >= 65
- @PaceOpenWeekends30 <= 35
- @PaceWeekdayNights30 -8%

#FillWeekdaysWhenOnlyWeekendsSell @PaceRules

### Lower a minimum price that holds a home back

On at least half of its nights its pricing tool would ask less than the minimum allows, and they stay open.

- @PaceNightsAtMinimum30 >= 50
- @PaceBehindGoal30 >= 10
- @PMSMinPrice -10%

#LowerAMinimumPriceThatHoldsAHomeBack @PaceRules

### Send the prices that are not sent

Its pricing tool works out a price for every night and sends none of them, so guests see an older one.

- @PaceDaysPricesNotSent > 2
- @PMSPriceSync 1

#SendThePricesThatAreNotSent @PaceRules

### Look at a home that nobody books any more

Nobody booked it in three weeks and most of its nights are open. A lower price alone seldom explains that: look at its pictures, its rating, and whether it is live on every channel.

- @PaceDaysWithoutABooking >= 21
- @PaceNext30 < 40

#LookAtAHomeNobodyBooksAnyMore @PaceLookAtTheListing @PaceRules

### Fill again what was cancelled

Nights came back late, and the ones who would have booked them have booked elsewhere.

- @PaceNightsCancelled7 >= 4
- @PaceBehindGoal30 >= 5
- @PaceNights14 -10%

#FillAgainWhatWasCancelled @PaceRules
