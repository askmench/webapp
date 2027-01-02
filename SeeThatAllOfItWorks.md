# See what was written, and that all of it works

Mench keeps every change, and checks itself. These apps show both.

#SeeThatAllOfItWorks

## Read every change ever made

Everything that happens on Mench is an interaction: who did what, when, on which site and through which app. History shows them, the newest first.

- Everyone sees how many there are. Reading them one by one is for administrators, and for whoever was given that right.
- Narrow them by kind, type, writer, site, app, day, or a word in them, and leave out the types that crowd the list.
- Open one to see all it holds. A private value and the words of a limited intent are never shown there.
- The menu of any entity, intent or link opens its own history.
- New ones come in at the top while you look.
- You can also ask an AI model what happened: what changed in a project this week, or who gave a task to whom. It reads the interactions that you may know of, and says who did what and when. For that, nobody needs the right to read all of them.

#ReadEveryChangeEverMade @history

## Count everything on Mench

Mench in numbers, for everyone: how many interactions are active. Right under that number stands how many are archived, and how many both make in all; then the two parts the active ones are made of.

- Nodes are the entities and intents that stand today. Links are what ties them together, in four kinds.
- Archived is what no longer stands and is kept: an earlier version, whatever was removed, and the removal itself.
- Each line says its share of the active interactions. A number said short is said whole where the pointer rests. The numbers go on counting while you look.

#CountEverythingOnMench @stats

## Check that all of Mench works

Mench Tests checks everything that has to hold for Mench to work, every 15 minutes by itself, and again whenever you ask.

- First come the things people do here: signing in, joining, publishing, a task, an answer. They are gone through for real, and taken back at once.
- Then the interactions, the database, who may see what, every page, every site at its own address, the connections and the jobs that run by themselves.
- What fails is looked at again five minutes later. If it fails twice, it becomes a task of whoever may run the tests, finished by itself once it works again. The administrators are told by email too, then and once all is well.
- An error that comes back again and again is one of them, wherever it comes from: the server, or a page on anybody's phone or computer. Such a page says where in the code it broke, in which app and on what kind of device, and not whose it is.
- An app that keeps people waiting as it opens is one too: how long it took is counted on their own phones and computers, without saying whose. A goal can count it as well, as how many of 100 openings were in time.
- Every night GitHub tries two things on a new Mench: the left menu, on an iPhone, and each superpower, with it and without.
- The head of the page says in one line whether Mench is well, with a square for each of the last 14 days.
- Everyone sees how many tests pass. What failed, and why, is for whoever may run them.

#CheckThatAllOfMenchWorks @MenchTests

## Watch what Mench does by itself

What the server does with nobody asking: it runs the loops of members, brings connections up to date, makes invoices, copies Mench every night. Each is a loop that Mench keeps for itself, with a page of its own.

- Its line says how often it runs, when it ran last and when it runs next, and whether it is on time, late, stuck or failing.
- How often one runs is a number of seconds, on the last lines of its intent. Change it there, and the server follows within a minute.
- Whoever was given that right runs one now, or pauses it. They find them among the loops in Skills too.
- Above them stands the server itself, and how long it has been up.

#WatchWhatMenchDoesByItself #SayTheNewNameEverywhere @BackgroundView

### Run every loop when its time comes

The server looks whether a loop's minute has come, and runs each loop that is owed a run, once. A run that was missed while no server was running, or cut off by a restart, is run again.

- @Loops 20

#RunEveryLoopInTime @JobLoops @BackgroundView

### Write what a batch brings back

The server asks each AI service whether a batch a member sent it has come back, and writes its answers.

- @Loops 60

#WriteWhatABatchBringsBack @JobAIBatches @BackgroundView

### Write what an agent did once it is done

The server asks each agent that is still at work where it stands, and writes its answer once it has ended.

- @Loops 60

#WriteWhatAnAgentDid @JobAgentTasks @BackgroundView

### Ask again what a restart cut off

The server looks for an AI answer that a restart cut off, and asks it once more, with its member's own key. What somebody wrote to an assistant on WhatsApp meanwhile is answered too.
An answer that is cut off a second time is not asked a third time: it is noted at its intent as not answered.

- @Loops 30

#AskAgainWhatARestartCutOff @JobAnswersAgain @BackgroundView

### Keep every connection up to date

The server looks for connections whose update is due and starts it, takes up an import a restart cut short, and looks for new mail. How each one stands is in Connectors.

- @Loops 300

#KeepEveryConnectionUpToDate @JobConnections @Connectors @Reservations @Listings @Messages @Reviews @Guesty @PriceLabs

### Make Genie's invoices once a month is over

The server looks whether a month is over, and makes its Genie invoices once. The invoices of a project that turned automatic billing on are then charged to its cards, once whoever manages the billing allowed it, and one that was refused is tried again some days later.

- @Loops 3600

#InvoiceGenieOnceAMonthIsOver @JobGenieBilling @PayPalInvoice @Paypal

### Send what is on its way to a list

The intents on their way to a list go a stretch further: first a hundred emails, then the rest once Amazon Web Services has said which addresses took no mail.

- @Loops 60

#SendWhatIsOnItsWayToAList @JobSendToLists @Messages

### Ask PayPal which invoices were paid

PayPal says when an invoice is paid, refunded or cancelled. The server also asks about the ones still open, in case it missed one.

- @Loops 1800

#AskPayPalWhichInvoicesWerePaid @JobInvoices @PayPalInvoice @Paypal

### Write no more where email comes back

The server asks Amazon Web Services which addresses took no mail and who reported an email as spam, and writes them down, so nothing more is sent there.

- @Loops 600

#WriteNoMoreWhereEmailComesBack @JobEmailReturns @Messages @AWS

### Take a new domain live once its DNS is right

The server looks at the DNS of each domain that is on its way to Mench, takes it as far as it goes, and tells its owner the moment it is live.

- @Loops 60

#TakeANewDomainLive @JobDomains @Render @Domains

### Read again what changed in a repository

Each repository and each folder somebody added to their knowledge is asked whether it changed. The documents that did are read again. No AI is asked.

- @Loops 60

#ReadAgainWhatChangedInARepository @JobKnowledge @Knowledge @GitHub

### Copy Mench every night

Every night a locked copy of every interaction is put in the bucket where the site keeps its photos. Only what came or changed since the night before is written.
Part of it is read back to prove that it opens, and what the pages read is compared with the interactions. A copy is kept for as many days as @DaysACopyIsKept says, and then deleted.

- @Loops 1800

#CopyMenchEveryNight @JobNightlyCopy @BackgroundView @AWS

### Erase who asked for it once their day has come

Once the day of somebody who asked to be erased has come, what they are and wrote here is blanked. Where somebody still waits for an administrator to confirm it, whoever may is written to again each week. Where nobody confirms it, it goes ahead by itself, and they are told the day.

- @Loops 3600

#EraseWhoAskedForIt @JobErase @MyData

### Keep the database quick

What the site finds things by is made again once a month in the small hours, one index at a time, while the site goes on. What was changed and removed leaves holes in them, so they grow larger than they need to be.

- @Loops 3600

#KeepTheDatabaseQuick @JobTidyIndexes @BackgroundView

### Find what fails before anybody else does

The server checks every test. One that fails, and fails again five minutes later, becomes a task of whoever may run the tests. The task is finished by itself once the test has passed for an hour.
The administrators get one email as well when something fails, and one more once nothing has failed for an hour. When what passes changes, that is kept here.

- @Loops 900

#FindWhatFailsBeforeAnybodyElse @JobMenchTests @MenchTests

### Let a right given or taken back hold within the minute

Each server reads from Mench who is an administrator, and which projects are sites.

- @Loops 60

#LetARightHoldWithinTheMinute @JobAdministrators @Superpowers

### Keep photos and videos where Mench says

Each server reads from Mench which connection keeps the site's photos and videos.

- @Loops 60

#KeepPhotosWhereMenchSays @JobFileStore @Drive @AWS

### Have every home page ready before it is opened

Each server makes again the home pages read in the last hour whose content changed, so the next visitor is answered at once.

- @Loops 4

#HaveEveryHomePageReady @JobHomePages @Home

### Keep a line of every start of a server

Each time a server starts: which code it runs and how long its start took. A new server starts with every change to the code; one that starts again and again on the same code is stopping by itself.

- @Loops 0

#KeepALineOfEveryStart @JobServerStart @BackgroundView @Render

### Read every new rating

The ratings that came in are read for the reasons behind them, with the member's own AI model and key. That is done for members who once pressed to have theirs read, since that is what says their key may be spent on it.

- @Loops 1800

#ReadEveryNewRating @JobNewRatings @Reviews

### Keep the pictures we show

Where the picture of an entity is served by another company, it is copied into the storage of the site, and the entity shows the copy. So nobody who looks at it is sent to that company, and it stays when it is taken down there. Where an intent shows a photo that the earlier platform kept as a small square, the photo itself takes its place, whole. Which companies these are, @PicturesFromElsewhere says.

- @Loops 600

#KeepThePicturesWeShow @JobPictures @Drive @AWS

### Ask each app with a server of its own how it lets you in

Many apps have an MCP server of their own, and @AppServers says where each is. Whether it signs in any member, wants an application made there first, takes a token or asks for nothing is asked of that server itself: of a new one at once, of the others once a week, and of one that did not answer once a day. Nothing is registered there to find out, and nobody is signed in.

- @Loops 900

#AskEachAppHowItLetsYouIn @JobAppServers @Connectors

### Set up an app for whoever connects it first

Every connector in Marketplace can be connected, and looks it. One that nobody connected before is set up as somebody does: they paste their key, and are told to give it 10 to 15 minutes. An AI model of theirs that looks things up reads what the maker of the app wrote for programs, on their own key, and writes down how the app is asked and what comes in. Where somebody who may approve connectors has connected Claude Code, that writes it instead. It is a text and no code, so it is there for everybody the moment it is published, and nothing has to be deployed.

- What was connected first comes first, as many at once as @ConnectorsBuiltAtOnce and as many a day as @ConnectorsBuiltADay say.
- It is tried with the key of whoever connected it, and what does not work is put right, for as many rounds as @RoundsOfAConnector and as many dollars as @DollarsAConnectorMayCost say. What never works is left out.
- No AI model is handed a key, or anything an app says but the names of its fields.
- A key goes to the app's own maker alone: to the domain that stands for it under @SiteOfItsMaker, or to an address that a page of that maker says is its. Where nothing shows that, somebody who may approve connectors is asked in a task, once.
- Then everybody who waited for it is connected with what they pasted, and emailed.
- What could not be set up says why, and is tried again by whoever waits for it, or whoever connects it next.

- @Loops 60

#SetUpAnAppForWhoeverConnectsItFirst @JobConnectorBuilds @Connectors @Marketplace

### Read what each currency is worth

The server reads how many US dollars one of each currency under @ExchangeRates is worth today, so that Financials can add money in several currencies up. It asks frankfurter.dev, which makes one average of what the central banks of the world published for the day, and tells it nothing but which currencies.

- @Loops 10800

#ReadWhatEachCurrencyIsWorth @JobExchangeRates @MonthlyReport @Arbitrage @Financials

### Give what waits for a checkout its day

Supplies and repairs can be asked for at the next checkout of a home, also while nobody is booked there. The server looks whether somebody is by now, and writes the day. While that day is still to come it follows the stay: a guest who stays on, one who cancels, another who comes before.

- @Loops 900

#GiveWhatWaitsForACheckoutItsDay @JobNextCheckouts @Reservations @tasks @TaskMapper

### Delete the photo IDs of guests who left, and take off their cards

A guest may be asked for a photo of their ID before they arrive (Guest Stay). It is deleted once they have been gone for as many days as @DaysAPhotoIDIsKept says, and within the hour where the stay is called off. The card they left for a deposit is taken off at Stripe once the page of their stay closes, as many days after they left as @DaysAGuestPageLasts says.

- @Loops 3600

#DeleteThePhotoIDsOfGuestsWhoLeft @JobErasePhotoIDs @GuestStay

### Look whether guests who went to pay for more of their stay did

A guest who adds something to their stay may enter their card on the page of Stripe and never come back to the page of their stay. Every ten minutes the pages of the last day are looked at, and what was asked on one that holds a card is written as asked for, so whoever runs the project sees it in Upsells. A card a guest left for a deposit is written the same way. Where nobody was sent to such a page, nothing is asked.

- @Loops 600

#LookWhetherGuestsPaidForMore @JobUpsellHolds @Upsells @Stripe

### Bring each review to whoever cleaned before that stay

A guest finds a home as it was cleaned last. So the server looks for every cleaning that is Finished: who did it, and who came in next. What that guest writes in their review is then shown in Reviews to whoever cleaned, without the name of the guest, and counts in their average. A cleaning that is opened again is left out until it is done.

- @Loops 3600

#BringEachReviewToWhoeverCleaned @JobReviewsToCleaners @Reviews @tasks

### Tell a project of the tasks nobody took

A task that is given to a project and to nobody in it waits for whoever takes it. When one starts soon and nobody has, the agent of the site tells everybody in that project: by email, by text where they keep a phone number, on the phone or computer they chose, and in Messages, with a button to take it. How long before, the rules of Tasks say, which a project can change for itself (https://mench.com/DoTasksByTheseRules), and nobody is told at night. It is the same agent that welcomes them on that site. Where the site chose none, nobody is told.

- @Loops 300

#TellAProjectWhatNobodyTook @JobFreeTasks @tasks @AtWork

### Put the code live that passed every test, and take back what fails

What a loop with @GoesLiveOnceTested changes in the code waits while GitHub runs every test on each change. Those that pass are merged, and the site runs them within a quarter of an hour. When the tests of the live code fail after that and did not before, all of it is taken back. The loop says what went live, what did not and what was taken back. Pause it, and nothing more goes live.

- @Loops 120

#PutLiveWhatPassedEveryTest @JobCodeOnItsWay @Render @GitHub @SiteUpdates

### Write down what each update of the site changed

Each update of the site says of itself what it changed. The minute the site runs a new one, it is written here as an intent, in the name of the AI model that made it, with a line for each app it changed. @SiteUpdates lists them all.

- @Loops 60

#WriteDownWhatEachUpdateChanged @JobSiteUpdates @GitHub

### Send the guest report of each month

Once a month is over, the report of it in @GuestCare goes to the group of each project whose runner asked for that: how guests rated their stays, what they praised and missed, which homes were rated lowest, and what was mended. Each month is sent once. Turn it on or off under Month in @GuestCare.

- @Loops 3600

#SendTheGuestReportOfEachMonth @JobGuestReports

### Begin the tasks that agents were given

A task that was given to an agent is begun by it once its day has come and everything under it is done. Most are begun the moment that happens. This looks for those that were not: one that was not to be started before today, and one the site was updated in the middle of. A task in which an agent waits for a yes to what it proposed is opened again once the time of that has passed.

- @Loops 600

#BeginTheTasksOfAgents @JobTasksOfAgents @tasks

### Tell whoever an alert names what happened

What guests write and answers that wait are looked at every two minutes, payments and ratings every ten. What is new since an alert last spoke is said to whoever it names, by email, as a notification, by text or in Slack, and never twice. Alerts are written in @Alerts.

- @Loops 120

#TellWhoeverAnAlertNames @JobAlerts

### Look for new pages of a website, so its reader knows what came meanwhile

Whoever reads a website page by page with Mench for Chrome can ask for it to be looked at again. @DaysBeforeAWebsiteIsLookedAtAgain says after how many days. The website is asked for its own list of pages, by the rules the browser goes by, and one that asks programs to leave it alone is left alone. What is noted is how many pages are new or have changed, in the sections they picked. No page is read for it and no AI model is asked: that waits for a press of theirs.

- @Loops 3600

#LookForNewPagesOfAWebsite @JobWebsitesAgain

### Find what fails for the homes before anybody notices

The server looks at every test of the homes once an hour. When what passes changes, that is kept here.

- @Loops 3600

#FindWhatFailsForTheHomes @JobGenieTests @GenieTests

### Read each day where the key results stand that take their number from your bookings

A key result can take its number by itself: how many bookings are cancelled, how full the homes are, how guests rate them (@KeyResultNumbers). Once a day each is read again, as whoever wrote it, and where it is another number than the day before it is said in the goal, with its day.

- @Loops 3600

#TakeTheNumbersOfGoals @JobGoalNumbers

### Keep the facts of the world true

What Mench says of countries, cities, companies and clubs came from Wikidata, where it goes on changing. Once a week the server goes round all of them and looks at those that were changed there since. A number that Wikidata has a newer one for, such as a population, is brought up to date by itself, but for one that moved so far that it may be a slip. Anything else, such as a new chief executive, waits for a yes in @FactCheck. What is held against what stands in #KnowWhatWikidataMeans. It asks no AI model, and tells Wikidata nothing but which entries it looks at.

- @Loops 1800

#KeepTheFactsOfTheWorldTrue @JobCheckFacts

### Find what is near each home, and how far

The server looks around every home that is in use: the nearest grocery stores, pharmacy, station and bus stop, the airport and the sights, and how far each is. Genie AI tells guests, the page of their stay shows it, and a question by the links finds it. What Mench does not know it asks of OpenStreetMap, the map anybody may use: for a box some kilometers wide, or around a corner of a grid that is the same for everybody, and never for an address. What is looked for stands in @LookedForNearHomes.

- @Loops 1800

#FindWhatIsNearEachHome @JobNearHomes

### See what the database weighs each week, long before it is too much

Once a week, in the small hours, the server says here what the database of Mench weighs: how much of it the interactions are and how much their indexes, how much the database keeps in memory, how many interactions there are and how many came in the last seven days, and how many questions to it take more than a second each time. So it is seen that it grows, and how fast, long before pages become slow. Whoever may run the work of the server runs it now from here.

- @Loops 86400
- @BackgroundView shows it among the work the server does by itself

#SeeWhatTheDatabaseWeighsEachWeek @JobMeasureDatabase

### See how each fork is doing

A few times a day the server asks each fork under @ForksOfMench which version of the code it runs, when it was last updated, how many of its tests pass and how many customers it has. What changed is written on the entity of that fork, so its history says how it did over time. One that does not answer keeps what it said last, and Fork says since when it is silent. Nobody on it is named, and nothing else is asked.

- @Loops 21600

#SeeHowEachForkIsDoing @JobForks

### Read every guest message that was missed

A message of a guest is read by Genie as it comes. One that came while the server was being updated, while its connection was down, or before reading was turned on was read by nobody. The server looks for those, as far back as @HoursGenieLooksBack says, and has them read with the key of the member who turned reading on. Reviews are looked for as well, as far back as @DaysAReviewIsRead says. Nothing is sent by that.

- @Loops 600

#ReadEveryGuestMessageThatWasMissed @JobGenieCatchUp

### Learn from what guests were answered

A few times a day the server looks at what people of each project answered guests in place of what Genie AI wrote, as far back as @DaysGenieLearnsFrom says. Where a skill turned out to say something else, or none answers what several asked for, the AI model that reads for them writes one, and it waits for the yes of whoever runs the project. It looks as well at what Genie AI was right about often enough to answer alone, and asks them. Nothing is sent to a guest by that.

- @Loops 10800

#LearnFromWhatGuestsWereAnswered @JobGenieLearns

### Count how often visitors open each page of a tree

How often each page of a tree is opened by people who are not signed in is counted, so that whoever builds the tree sees how far they come. A server counts what it is told, and adds it here once an hour and as it stops: one number for each page and day, on the list @OpenedByVisitors. Nothing in that number says who they were.

- @Loops 3600

#CountThePagesVisitorsOpen @JobPagesOpened @DiscoveryTree

### Finish what was asked of a listing once it does it

What a rule of Listing Studio asks can be made into a task, with a step for each listing that does not do it yet. Once an hour the server looks at each of these listings, as whoever made the task sees them. A step whose listing does by now what was asked is finished, and the task after its last one. One that somebody canceled stays so.

- @Loops 3600

#FinishWhatWasAskedOfAListing @JobListingTasks @ListingStudio @tasks

### See which films are to be drawn anew

Some films are drawn by the code of Mench: each stands under @DrawnFilms. Such a film shows words of the intent that shows it, a date or a name. Once an hour the server looks whether an intent that shows one of them was changed after the film was drawn, and makes a task of that film for whoever sent it: to see whether the film still says what the intent says, and to draw it anew where it does not. The task is finished by itself once the film is as new as what it shows again.

- @Loops 3600

#SeeWhichFilmsAreToBeDrawnAnew @JobDrawnFilms @tasks

### Say by a link which way each message went

Whether the other side wrote a message, it went out to them or it is not for them stands in the first line of each one that a connection brought in. A link says it as well: the message stands on @MessagesThatCameIn, @MessagesThatWentOut or @LinesNotForTheOtherSide, so that a question finds what a guest wrote with no message opened. A connection says it of every message it brings in. Here the server says it of those that were brought in before, some conversations at each turn, and has nothing to do once all of them say it. It asks no AI model.

- @Loops 60

#SayWhichWayEachMessageWent @JobMessagesWays @Messages

### Keep the demo of Genie going

The demo shows Genie in homes that are made up. Their guests, reservations and messages come in as anybody's do. What people would do there, the server does every hour: Genie is turned on for each home, the cleanings of the days ahead are made, one cleaning of each day is given to whoever looks at the demo, a cleaning whose day is over is finished, and a review waits for an answer for a day. Where no demo was made, there is nothing to do.

- @Loops 3600
- @GenieHome whose demo it keeps going
- @Reports for the cleanings it makes and finishes

#KeepTheDemoOfGenieGoing @JobGenieDemo

### Read the description of an app beside its program, and say each day whether both read the same

An app that a program of Mench asks can be described by an intent as well, which says how it is asked and which of its names fills which field here. Before a program leaves the code, both are read side by side. Once a day, for every connection of such an app, the server reads the first rows of each kind through the program and through the description alone, and compares what each made of a row, part by part. What came of it stands on the connection, by the kind: @ReadAsItsProgramReads with the days in a row, or @ReadOtherwiseThanItsProgram with each part under @PartsReadOtherwiseThanItsProgram, or @NotReadByItsDescription. After as many days the same as @DaysADescriptionIsReadBesideItsProgram says, and @DaysAWholeProgramIsReadBesideItsDescription for a program that reads everything itself, nothing is left for the program to read. A person takes it out of the code then, never the server. Nothing a record says is kept: only which parts came out otherwise, and in how many rows. A key goes nowhere it does not go already, and no new one is asked for. It asks no AI model.

- @Loops 86400

#ReadEachDescriptionBesideItsProgram @JobReadBeside @Connectors

## Look at what was reported

Any member can report an intent or an entity from its menu and say why. Each report is an intent that only the moderators can read. Moderation lists them, the newest first.

#LookAtWhatWasReported @moderation
