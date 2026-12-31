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

#ReadEveryChangeEverMade @history

## Count everything on Mench

Mench in numbers, for everyone: how many interactions are active. Right under that number stands how many are archived, and how many both make in all; then the two parts the active ones are made of.

- Nodes are the entities and intents that stand today. Links are what ties them together, in four kinds.
- Archived is what no longer stands and is kept: an earlier version, whatever was removed, and the removal itself.
- Each line says its share of the active interactions. A number said short is said whole where the pointer rests. The numbers go on counting while you look.

#CountEverythingOnMench @stats

## Check that all of Mench works

Test Cases checks everything that has to hold for Mench to work, each time it is opened and every 15 minutes by itself.

- First come the things people do here: signing in, joining, publishing, a task, an answer. They are gone through for real, and taken back at once.
- Then the interactions, every page, the connections and the jobs that run by themselves.
- What fails is looked at again five minutes later. If it fails twice, it becomes a task of whoever may run the test cases, finished by itself once it works again. The administrators are told by email too, then and once all is well.
- An error that comes back again and again is one of them, wherever it comes from.
- The head of the page says in one line whether Mench is well, with a square for each of the last 14 days.
- Everyone sees how many cases pass. What failed, and why, is for whoever may run them.

#CheckThatAllOfMenchWorks @TestCases

## Watch what Mench does by itself

What the server does with nobody asking: it runs the loops of members, brings connections up to date, makes invoices, copies Mench every night. Each is a loop that Mench keeps for itself, with a page of its own.

- Its line says how often it runs, when it ran last and when it runs next, and whether it is on time, late, stuck or failing.
- How often one runs is a number of seconds, on the last lines of its intent. Change it there, and the server follows within a minute.
- Whoever was given that right runs one now, or pauses it. They find them among the loops in Skills too.
- Above them stands the server itself, and how long it has been up.

#WatchWhatMenchDoesByItself @BackgroundView

### Run every loop when its time comes

The server looks whether a loop's minute has come, and runs each loop that is owed a run, once. A run that was missed while no server was running, or cut off by a restart, is run again.

- @Loops 20

#RunEveryLoopInTime @JobLoops

### Write what a batch brings back

The server asks each AI service whether a batch a member sent it has come back, and writes its answers.

- @Loops 60

#WriteWhatABatchBringsBack @JobAIBatches

### Write what an agent did once it is done

The server asks each agent that is still at work where it stands, and writes its answer once it has ended.

- @Loops 60

#WriteWhatAnAgentDid @JobAgentTasks

### Ask again what a restart cut off

The server looks for an AI answer that a restart cut off, and asks it once more, with its member's own key. What somebody wrote to an assistant on WhatsApp meanwhile is answered too.
An answer that is cut off a second time is not asked a third time: it is noted at its intent as not answered.

- @Loops 30

#AskAgainWhatARestartCutOff @JobAnswersAgain

### Keep every connection up to date

The server looks for connections whose update is due and starts it, takes up an import a restart cut short, and looks for new mail. How each one stands is in Connectors.

- @Loops 300

#KeepEveryConnectionUpToDate @JobConnections

### Make Genie's invoices once a month is over

The server looks whether a month is over, and makes its Genie invoices once. The invoices of a project that turned automatic billing on are then charged to its cards, once whoever manages the billing allowed it, and one that was refused is tried again some days later.

- @Loops 3600

#InvoiceGenieOnceAMonthIsOver @JobGenieBilling

### Send what is on its way to a list

The intents on their way to a list go a stretch further: first a hundred emails, then the rest once Amazon Web Services has said which addresses took no mail.

- @Loops 60

#SendWhatIsOnItsWayToAList @JobSendToLists

### Ask PayPal which invoices were paid

PayPal says when an invoice is paid, refunded or cancelled. The server also asks about the ones still open, in case it missed one.

- @Loops 1800

#AskPayPalWhichInvoicesWerePaid @JobInvoices

### Write no more where email comes back

The server asks Amazon Web Services which addresses took no mail and who reported an email as spam, and writes them down, so nothing more is sent there.

- @Loops 600

#WriteNoMoreWhereEmailComesBack @JobEmailReturns

### Take a new domain live once its DNS is right

The server looks at the DNS of each domain that is on its way to Mench, takes it as far as it goes, and tells its owner the moment it is live.

- @Loops 60

#TakeANewDomainLive @JobDomains

### Read again what changed in a repository

Each repository and each folder somebody added to their knowledge is asked whether it changed. The documents that did are read again. No AI is asked.

- @Loops 60

#ReadAgainWhatChangedInARepository @JobKnowledge

### Copy Mench every night

Every night a locked copy of every interaction is put in the bucket where the site keeps its photos. Only what came or changed since the night before is written.
Part of it is read back to prove that it opens, and what the pages read is compared with the interactions. A copy is kept for as many days as @DaysACopyIsKept says, and then deleted.

- @Loops 1800

#CopyMenchEveryNight @JobNightlyCopy

### Erase who asked for it once their day has come

Once the day of somebody who asked to be erased has come, what they are and wrote here is blanked. Where somebody still waits for an administrator to say yes, whoever may say it is written to again each week.

- @Loops 3600

#EraseWhoAskedForIt @JobErase

### Keep the database quick

What the site finds things by is made again once a month in the small hours, one index at a time, while the site goes on. What was changed and removed leaves holes in them, so they grow larger than they need to be.

- @Loops 3600

#KeepTheDatabaseQuick @JobTidyIndexes

### Find what fails before anybody else does

The server checks every test case. One that fails, and fails again five minutes later, becomes a task of whoever may run the test cases. The task is finished by itself once the test case has passed for an hour.
The administrators get one email as well when something fails, and one more once nothing has failed for an hour. When what passes changes, that is kept here.

- @Loops 900

#FindWhatFailsBeforeAnybodyElse @JobTestCases

### Let a right given or taken back hold within the minute

Each server reads from Mench who is an administrator, and which projects are sites.

- @Loops 60

#LetARightHoldWithinTheMinute @JobAdministrators

### Keep photos and videos where Mench says

Each server reads from Mench which connection keeps the site's photos and videos.

- @Loops 60

#KeepPhotosWhereMenchSays @JobFileStore

### Have every home page ready before it is opened

Each server makes again the home pages read in the last hour whose content changed, so the next visitor is answered at once.

- @Loops 4

#HaveEveryHomePageReady @JobHomePages

### Keep a line of every start of a server

Each time a server starts: which code it runs and how long its start took. A new server starts with every change to the code; one that starts again and again on the same code is stopping by itself.

- @Loops 0

#KeepALineOfEveryStart @JobServerStart

### Read every new rating

The ratings that came in are read for the reasons behind them, with the member's own AI model and key. That is done for members who once pressed to have theirs read, since that is what says their key may be spent on it.

- @Loops 1800

#ReadEveryNewRating @JobNewRatings

### Say the new name wherever the old one stood

When an entity or an intent is renamed, each description and intent that keeps its old name as text says the new one, written as whoever renamed it.

- @Loops 15

#SayTheNewNameEverywhere @JobFollowNames

### Keep the pictures we show

Where the picture of an entity is served by another company, it is copied into the storage of the site, and the entity shows the copy. So nobody who looks at it is sent to that company, and it stays when it is taken down there. Where an intent shows a photo that the earlier platform kept as a small square, the photo itself takes its place, whole. Which companies these are, @PicturesFromElsewhere says.

- @Loops 600

#KeepThePicturesWeShow @JobPictures

### Ask each app with a server of its own how it lets you in

Many apps have an MCP server of their own, and @AppServers says where each is. Whether it signs in any member, wants an application made there first, takes a token or asks for nothing is asked of that server itself: of a new one at once, of the others once a week, and of one that did not answer once a day. Nothing is registered there to find out, and nobody is signed in.

- @Loops 900

#AskEachAppHowItLetsYouIn @JobAppServers

### Set up an app for whoever connects it first

Every connector in Marketplace can be connected, and looks it. One that nobody connected before is set up as somebody does: they paste their key, and are told to give it 10 to 15 minutes. An AI model of theirs that looks things up reads what the maker of the app wrote for programs, on their own key, and writes down how the app is asked and what comes in. Where somebody who may approve connectors has connected Claude Code, that writes it instead. It is a text and no code, so it is there for everybody the moment it is published, and nothing has to be deployed.

- What was connected first comes first, as many at once as @ConnectorsBuiltAtOnce and as many a day as @ConnectorsBuiltADay say.
- It is tried with the key of whoever connected it, and what does not work is put right, for as many rounds as @RoundsOfAConnector and as many dollars as @DollarsAConnectorMayCost say. What never works is left out.
- No AI model is handed a key, or anything an app says but the names of its fields.
- A key goes to the app's own maker alone: to the domain that stands for it under @SiteOfItsMaker, or to an address that a page of that maker says is its. Where nothing shows that, somebody who may approve connectors is asked in a task, once.
- Then everybody who waited for it is connected with what they pasted, and emailed.
- What could not be set up says why, and is tried again by whoever waits for it, or whoever connects it next.

- @Loops 60

#SetUpAnAppForWhoeverConnectsItFirst @JobConnectorBuilds

### Read what each currency is worth

The server reads how many US dollars one of each currency under @ExchangeRates is worth today, so that Financials can add money in several currencies up. It asks frankfurter.dev, which makes one average of what the central banks of the world published for the day, and tells it nothing but which currencies.

- @Loops 10800

#ReadWhatEachCurrencyIsWorth @JobExchangeRates

### Give what waits for a checkout its day

Supplies and repairs can be asked for at the next checkout of a home, also while nobody is booked there. The server looks whether somebody is by now, and writes the day. While that day is still to come it follows the stay: a guest who stays on, one who cancels, another who comes before.

- @Loops 900

#GiveWhatWaitsForACheckoutItsDay @JobNextCheckouts

### Delete the photo IDs of guests who left, and take off their cards

A guest may be asked for a photo of their ID before they arrive (Guest Stay). It is deleted once they have been gone for as many days as @DaysAPhotoIDIsKept says, and within the hour where the stay is called off. The card they left for a deposit is taken off at Stripe once the page of their stay closes, as many days after they left as @DaysAGuestPageLasts says.

- @Loops 3600

#DeleteThePhotoIDsOfGuestsWhoLeft @JobErasePhotoIDs

### Look whether guests who went to pay for more of their stay did

A guest who adds something to their stay may enter their card on the page of Stripe and never come back to the page of their stay. Every ten minutes the pages of the last day are looked at, and what was asked on one that holds a card is written as asked for, so whoever runs the project sees it in Upsells. A card a guest left for a deposit is written the same way. Where nobody was sent to such a page, nothing is asked.

- @Loops 600

#LookWhetherGuestsPaidForMore @JobUpsellHolds

### Bring each review to whoever cleaned before that stay

A guest finds a home as it was cleaned last. So the server looks for every cleaning that is Finished: who did it, and who came in next. What that guest writes in their review is then shown in Reviews to whoever cleaned, without the name of the guest, and counts in their average. A cleaning that is opened again is left out until it is done.

- @Loops 3600

#BringEachReviewToWhoeverCleaned @JobReviewsToCleaners

### Tell a project of the tasks nobody took

A task that is given to a project and to nobody in it waits for whoever takes it. When one starts soon and nobody has, the agent of the site tells everybody in that project: by email, on the phone or computer they chose, and in Messages, with a button to take it. @HoursBeforeAFreeTaskIsTold says how long before, and nobody is told at night. It is the same agent that welcomes them on that site. Where the site chose none, nobody is told.

- @Loops 300

#TellAProjectWhatNobodyTook @JobFreeTasks

## Make one entity of two that are the same person

The same person can come in twice. Duplicate Contacts finds entities that share an email address or a phone number, and shows them in groups.

- In each group the one with the most activity is kept. For each of the others you say Merge, Not a duplicate, or Later.
- Nothing is merged until you press Merge.
- Merged, two entities are one: what was linked to either is linked to the one that is kept, and the old name leads there.
- It is for administrators, and for whoever was given the right to merge.

#MakeOneEntityOfTwoContacts @DuplicateContacts

## Look at what was reported

Any member can report an intent or an entity from its menu and say why. Each report is an intent that only the moderators can read. Moderation lists them, the newest first.

#LookAtWhatWasReported @moderation

Each entity named here has a text of its own at https://mench.com/@Handle.md, and each intent at https://mench.com/Hashtag.md.
