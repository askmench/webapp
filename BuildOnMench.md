# Build on Mench

An intent is plain text with two signs, so whoever can write text can write Mench: a person, a program or an AI agent.

[@DoorsForPrograms](https://s3foundation.s3.us-west-2.amazonaws.com/m/6bce6bd44ff5be26619ea444773ed0a9e1774af03d0fa4e4a46064a827bdfaef.mp4) A central yellow and white split circle with symbols, connected by lines to rectangular document labels on a dark background.

#BuildOnMench @DoorsForPrograms

## Change the site on Mench, not in its code

Every name, picture, menu and sentence on a page is an entity, read live. Rename one, and every open page says the new name, while nothing else is renamed with it. Sort a list, and the menu stands in that order.
- @Menus every menu, app by app
- @Words every sentence the site says
- @Terminology the words Mench calls things by. Rename one, and every sentence that says it follows
- @Interface every icon it draws
- @LeftMenu the menu at the left
- @MenuSizes how wide it is, how close its entries stand, and how many icons a phone shows
- @KeyboardKeys which key opens what
- @PicturesForNewThings what something new looks like where nobody chose a picture
- @Dropdowns what the menus on entities, intents and links offer

#ChangeTheSiteOnMench

### Make an app without code

Making apps is for members who were given it, as Superpowers says. Open Marketplace and press Add on its first tab, Apps. Say what it is called, what each thing in it says, and who may open it, and the app is there: a form people fill in, a list of what they wrote and its columns. Or say in your own words what you want, and an AI model of yours fills all of that in for you to read and to change.

Kept to a project of yours, it is there at once. For everybody it stands in Marketplace once an administrator says yes, and until then it is yours.

What its page shows is said in one intent. The button at the foot of the page opens it, and what you change there is what the page shows. You can also write all of it yourself:

1. Make an entity for the app, with its name and its picture, and have an administrator place it under Marketplace.
2. Write its form: an intent for each thing it asks, each leading to the next.
3. Write an intent that references the app behind App Page, and says the rest on lines of its own.

Whoever may read that intent may open the app. What is filled in there is an intent of whoever wrote it, kept to the project they choose. It can be a task of somebody at once, or go to an AI model. Where its form asks for a listing, it goes to the project that takes care of that one. Order Supply works this way: #ShowTheSuppliesOrdered is all there is to its page. An app can also list what whoever opens it saved or made: Saved, Moderation and Recently Created are said this way.

Or an app shows a list that stands on Mench already, such as the countries or the makers of apps: choose that in the same window, name the list, and tick what is said of each thing in it. Each is a column, with search, filters and counts. Whoever may change the list changes a value right where it stands, and anybody else proposes it.

#MakeAnAppWithoutCode @AppPage

### Make a connector without code

An app in Connectors that has no program of its own here is given its connector by an intent. It says where the app is asked, how a key is sent, what the app lists, and which of its names fills which field here. Mench does the rest: it asks whoever connects for the key, tries it, brings the lists in and keeps them up to date, and lets an AI model look things up.

Each line begins with one of these, and what follows says the rest. The lines after a list belong to it, and so do our own fields, each with what the app calls it. Several names with a comma between them are tried one after another, and not 0 among them means that a 0 there says nothing.

@HowAConnectorWorks:

- **Connector Speaks To** (@ConnectorSpeaksTo): Which app a connector is for. Behind it: the app, one that stands in Connectors.
- **It Is Asked At** (@ConnectorAddress): Where the app is asked. Behind it: an address that begins with https://. Every path that is named after it stands behind this address, and a key goes to no other. Where each account has an address of its own, the field it is typed in stands in it, in double braces.
- **Its Key Is Sent As** (@ConnectorKey): How a key is sent. Behind it: a header, with its name, a colon and what it says, or a question mark with a name and what it says, which then stands behind every path. A field in double braces is what whoever connects is asked for. Basic with two of them and a colon between is written in the letters that header takes. A line for each, where there are several.
- **It Gives a Token At** (@ConnectorToken): Where the app gives a token for what was typed. Behind it: the path, a question mark, and the form that is sent there. The token goes with every request from then on: as Authorization: Bearer, or as a line about the key says that holds token in double braces. JSON before the path sends the form as JSON. Any other line about the key goes with the asking for a token alone.
- **A Key Is Tried At** (@ConnectorTry): What is asked to see whether a key works. Behind it: a path. The two lines after it say what in the answer tells the account from others, and what it is called. Our own fields under them say the rest of the account, such as its email.
- **It Lists** (@ConnectorList): Something the app lists. Behind it: which kind of ours its rows are, such as Listings or Guests, or what is said of a listing beside its own fields, such as Occupancy Numbers, and the path. In double braces, from is how many rows were read before, page the number of the page, next what the last answer said of the next page, and values what our listings hold in the field a row is found by. today is the day it is, and today-30 or today+90 one so many days before or after it, as 2027-01-31; with :time, :seconds or :ms behind it, in that form. from+1 counts the rows from one, and page-1 the pages from zero. The lines after it say how its rows are read.
- **Its Rows Are In** (@ConnectorRows): Where in an answer the rows are. Behind it: what the app calls it, with a dot where it lies deeper. Without this line the answer itself is the list. A dot alone where the answer is one thing and no list, as where something is asked for one at a time, and a dot at the end where that one thing lies deeper. Where rows stand under names of their own in place of a list, _key is the name of each.
- **A Row Is Known By** (@ConnectorRowID): What tells one row from every other. Behind it: what the app calls it.
- **A Row Is Called** (@ConnectorRowName): What a row is called where it is shown before it is brought in. Behind it: what the app calls it.
- **The Next Page Is In** (@ConnectorNext): Where an answer says the next page. Behind it: what the app calls it. It holds an address, or a word that goes into the path. Link: it stands in the header of that name. A number is a place in a list, and -1 the last one there: -1.cursor is what the last row says of it.
- **Minutes Between Its Readings** (@ConnectorEvery): How long lies between two readings of a list. Behind it: how many minutes.
- **A Row Is Found By** (@ConnectorFinds): For an app that has no listings of its own: which row is about which of ours. Behind it: the fields that hold a number here, then what the app calls that number. What the row says is written on the listing that holds it.
- **Only For** (@ConnectorWhere): Which of our listings a list is about. Behind it: a field, and what it holds, such as a city.
- **Where It Has No Row** (@ConnectorUnknown): What is said of a listing it was asked about and has nothing on. Behind it: a field, and the words that are written there.
- **An AI Model May Look Up** (@ConnectorLookUp): What an AI model may look up there. Behind it: a path, then in a few words what it finds, and what each name in double braces stands for. A question mark after a name says that it may be left out.
- **To Have a Key** (@ConnectorStep): What whoever connects does to have a key. Behind it: one step. A line for each, in their order.
- **A Row Is About** (@ConnectorRowOf): For an app that prices the listings of a PMS: which of them a row is about. Behind it: what the app calls the PMS, a comma, and what it calls the number the listing has there. Nothing new is made of such a row: what it says is written on that listing.
- **Requests a Minute** (@ConnectorAMinute): How often the app is asked. Behind it: how many requests a minute at most.
- **Its Maker Says So At** (@ConnectorSaidAt): Which page of its maker says how the app is asked. Behind it: the address of that page. It is what shows that the address a key goes to is the maker's own. A line for each page.
- **Every Request Says** (@ConnectorHeader): Something every request says that is no secret, such as a version. Behind it: a header, with its name, a colon and what it says. A line for each.
- **Its Members Sign In At** (@ConnectorSignIn): For an app that gives no key of an account, and has whoever connects sign in there: the page they are sent to. Behind it: its address, then a question mark and what has to be asked there, such as the scope. The ID of the application they made there, the return address and what they come back with are filled in by themselves: the code goes to where the app gives a token.
- **It Is Asked For As** (@ConnectorQuestion): How whoever connects is asked for something, in the app's own words. Behind it: the field it is typed in, what the app calls it, a colon, and where it is found there.
- **It Is Asked With** (@ConnectorAsks): What is sent with the question above it, for an app that is searched that way. Behind it: JSON on one line, with the same names in double braces as a path has. The question then takes it along. Only what looks something up can be written, or a query of GraphQL.
- **One at a Time, for Each Of** (@ConnectorEach): For a list that is asked for one thing at a time, such as the cards of each board: each, in double braces, is that thing in the path of the list, and _each is it in every row. Behind it: the kind of a list above it, whose IDs are taken. Or a path, then where in its answer the rows are (a dash where the answer itself is the list), then what is taken of each (a dash where each is nothing but its ID, as in a list of bare numbers). A number at the end says how many of them are asked for at the most, the first ones.
- **Its Words Mean** (@ConnectorMeans): What the words of a field are here, for an app that has words of its own for them. It stands under the line of that field. Behind it: a word of theirs, a colon and what it is here, with a comma between two, as in suspended: No, not_suspended: Yes. Any other word stands as it is.
- **Its Keys Begin With** (@ConnectorKeyBegins): What every key of this app begins with. Behind it: the field it is typed in, then the beginning, or several with a comma between them. Anything else that is typed there is told apart before it is sent anywhere.
- **One of Them Is At** (@ConnectorOne): Where one row of a list is asked for by itself, under that list. Behind it: a path with id in double braces, then where in the answer it lies, a dot for the answer itself. What the app calls about is read so, and what was changed from here is read back so.
- **A Row Was Changed At** (@ConnectorRowChanged): Where a row says when it was last changed, under its list. Behind it: what the app calls it. The messages of a conversation are then asked for only where it was written in since.
- **Its Messages Are At** (@ConnectorMessages): Under a list of Conversations: where what was said in one of them is asked for. Behind it: a path with id in double braces. The lines after it are of its messages: where they lie, what tells one from another, the next page, its words, when it was sent and who wrote it.
- **Its Words Are In** (@ConnectorSays): Where a message or a review holds its words. Behind it: what the app calls it.
- **It Was Sent At** (@ConnectorSentAt): Where a message or a review says when it was written. Behind it: what the app calls it.
- **The Guest Wrote It Where** (@ConnectorByGuest): What shows that a message came from the guest. Behind it: what the app calls that, then the words it says there, as in isIncoming 1. With no words: anything but nothing, zero and no.
- **It Was Written By** (@ConnectorBy): Where a message or a review says the name of whoever wrote it. Behind it: what the app calls it.
- **It Came By** (@ConnectorVia): Where a message says which way it went, such as a text or an email. Behind it: what the app calls it.
- **Its Photos and Files Are In** (@ConnectorFiles): Where a message says at which addresses its photos and files lie. Behind it: what the app calls it, with a dot where it lies deeper, as in attachments.url.
- **An Answer Is Sent To** (@ConnectorAnswer): Where an answer to a guest goes out, after the lines about messages. Behind it: POST and a path with id in double braces. @ConnectorAsks under it is what is sent, with words in double braces where the answer goes, and way where there are several ways. Nothing goes out before somebody presses Send or says yes.
- **It Can Be Sent By** (@ConnectorWays): The ways an answer can go. Behind it: the word the app has for each, a colon and what it is called here, with a comma between two, as in sms: Text, email: Email.
- **It Was Answered With** (@ConnectorReply): Under a list of reviews: where the answer of the host stands. Behind it: what the app calls it.
- **A Night Is Closed Where** (@ConnectorShut): Under a list of calendar blocks whose rows are the nights of one home: what shows that a night was closed by hand. Behind it: what the app calls it, then the words it says there, as in status blocked, closed. The path of that list holds each, first and last in double braces: the home, and from which night to which.
- **A Night Is Taken Where** (@ConnectorTaken): The same of a night that somebody has booked. Behind it: what the app calls it, then the words it says there.
- **It Is Changed At** (@ConnectorSaves): Which fields of a list are changed from Mench, and where that is sent. Behind it: our fields, with a comma between them, then POST, PUT or PATCH and a path with id in double braces. Each goes by the name its row has for it. @ConnectorAsks under it says it otherwise, with fields in double braces where they go.
- **It Takes a Change At** (@ConnectorChange): Something the app can be told to do. Behind it: which kind of ours it changes, then POST, PUT, PATCH or DELETE and the path, then in a few words what it does and what each name in double braces stands for. @ConnectorAsks under it is what is sent. A kind in double braces, such as @GuestReviews, stands for the one that is meant, and goes out as the number it has at the app. An AI model only proposes it: nothing is sent before its user says yes.
- **It Is Asked to Call At** (@ConnectorCalls): Where the app is asked to call Mench the moment something happens there. Behind it: POST and the path. @ConnectorAsks under it is what is sent, with address in double braces for what it is to call, and secret for what nobody else knows. @ConnectorRowID says what it calls that. An app that cannot be asked is set up by hand: then the words behind it say how.
- **Its Calls End At** (@ConnectorCallsEnd): Where it is told to call no more. Behind it: DELETE and a path with id in double braces.
- **It Signs Its Calls With** (@ConnectorSecret): For an app that makes the secret of its calls itself: where its answer says it, once it was asked to call. Behind it: what the app calls it. It is kept locked.
- **Its Calls Are Proven By** (@ConnectorSigned): How a call shows that it comes from the app. Behind it: a header, a colon and what it says, with secret in double braces, or sha256 for the call signed with it. Where more than the call is signed: of, and what that is, with time and call in double braces. A call that does not show it is refused.
- **A Call Is About** (@ConnectorCall): What a call of the app is about. Behind it: which kind of ours, and where in the call its number lies. Where it calls about several things: what tells this one, a colon and the words, as in event: made, changed. Nothing in a call is taken for true: it says what to read, and that is read with the key of the connection.

- It need not be written by hand. Whoever connects an app that nobody connected before has it written as they do, and it is tried with their key: #SetUpAnAppForWhoeverConnectsItFirst.
- It only reads. Nothing is changed at an app by a connector made this way.
- It counts where the site itself or somebody who may approve connectors wrote it and was the last to change it. Nobody else says where a key is sent.
- A key goes to the address it names, and to no other. Where that address is changed, everyone who gave a key is asked for it again before it goes there.
- What in it cannot work is said as it is saved, and the connector goes on as it was until then.

@Connectors:

- **PMS** (@PMSConnectors): The property management systems Connectors lists, in order. Guesty is the first it can connect, and Hostaway the second.
- **Connections** (@Connections): Every connection a member made to a PMS. A connection is an entity: what it imports is written as that entity, so every data point says where it came from.
- **PMS Credentials** (@PMSCredentials): The fields a PMS asks for when it is connected. Each PMS lists the ones it needs, and what a member enters is kept locked, as a private value.
- **PMS Objects** (@PMSObjects): The kinds of things a PMS holds, in the order they are read.
- **Connect** (@PMSConnect): Connect a PMS: its credentials are tried with the PMS, then kept on Mench as private values.
- **Preview** (@PMSPreview): Count what a connection holds, and which fields it fills, without writing anything.
- **Remove Connection** (@RemoveConnection): Take a connection away. What it imported stays on Mench.
- **Import** (@PMSImport): Bring in what is ticked in a preview, in full. What is there already is left as it is, and only what changed is written.
- **In Sync** (@InSync): A connection that is in sync: what its app holds was read, and is kept in step by itself. Its icon stands beside the connection in Connections.
- **Stop Import** (@StopImport): Stop an import where it stands. What it wrote stays, and the next import goes on from there.
- **Last synced or used** (@LastSyncedOrUsed): When a connection was last synced or used. Its clock stands on the line of Live Connections in Connectors, over the times, and says its name where the pointer rests. Each time is as short as it can be said (38m, 23h); the pointer on one says the whole of it: synced 38 minutes ago, used 23 hours ago.
- **PMS Running** (@PMSRunning): An import that is under way: kept on the connection until it ends, so a server that restarts goes on with it. It says which button began it and when, and its number is how many times in a row it was cut short before it wrote anything.
- **PMS Import Reports** (@PMSImportReports): How the last reading of a connection ended that changed something or went wrong. Each is a link from here to the connection, written by it: it says how the reading ended, and its number is how many interactions it wrote.
- **Update** (@PMSUpdate): Bring in what changed in the PMS since the last import, for the same kinds, without a preview. A run with nothing changed writes nothing.
- **Company** (@PMSCompanyOf): The company a PMS connection imports for. The connection is placed under that company, and everything it brings in is placed under the connection, so the members of the company read it too. It is chosen before the first import and kept.
- **Change Prices** (@PMSChangePrices): Ask a pricing tool what it holds for a listing right now, and change its base, minimum and maximum price there. Nothing is sent until an administrator has read the change, old beside new, and confirmed it.
- **Price Changes** (@PMSPriceChanges): Every change to a listing's prices that an administrator approved and Mench sent to its pricing tool. Each value that was changed is a link of its own from @PMSChanges to the listing, written by whoever approved it.
- **Why It Was Changed** (@PMSWhyChanged): The line somebody gave for changing a reservation, or for closing nights of a listing. It is kept with what they changed.
- **What the App Said of a Change** (@PMSSaidOfAChange): What a connected app said when it did not take a change, or did not answer. It stands beside the change, and goes with it.
- **What the App Holds Instead** (@PMSHoldsInstead): What a connected app holds in a field that was changed there too, before the change made on Mench was sent. It stands beside the change until whoever made it says which of the two stands.
- **What It Was Before a Change** (@PMSChangedFrom): What stood in a field as a member changed it on Mench: a link from here to the thing, beside the change. It names the field, and then says what was there.
- **Changes** (@PMSChanges): Every change a member made on Mench to something a connection keeps. Each is a link from here to the thing changed, written by the member who changed it. Each value has a link of its own. It says how it stands (it waits to be sent, was taken, was not taken, or asks which of two values stands), then the connection, the field, and what it is to be.
- **Live Updates** (@LiveUpdates): The address a PMS calls the moment something changes there, so the change is read and written here at once. Kept on the connection, with the key its calls are signed with: a private value, and locked. Its member switches it on and off.
- **Conversation Done** (@PMSConversationDone): A conversation, an email thread or a review that a person has dealt with. Its first intent references this entity, and taking the reference away makes it pending again. Only a person sets it, in Messages: never an AI, and never anything that runs by itself. For a conversation of a member's own the member stands here, with whom it is with and the last interaction they dealt with.
- **How Far Back** (@PMSHowFarBack): How far back a mailbox was read from when it was connected, said by the member who connected it: the number of the link that places the connection here is that many days (1, 7 or 30).
- **Occupancy** (@PMSOccupancy): The listings your pricing tools price: how booked the next 30 days are beside their market, whether each is syncing, its tags and when it was last booked, from the least booked up, each beside the listing its PMS brought in. The numbers are read once a day and kept on Mench, or at once where somebody asks.
- **Connector Groups** (@ConnectorGroups): The groups of apps Connectors lists, in order. Each group is a list of apps of one kind, and the page shows one dropdown for each. Place another list here and it is a group too.
- **Connector Permissions** (@ConnectorPermissions): What a connection does with each kind of thing its app holds, said by the member who made it. The connection is placed under one of these options once for each kind; the number of that link is the kind. Changed at any time from the connection in Connectors.
- **Connector Requests** (@ConnectorRequests): The apps somebody asked for while a connector had to be approved first. Nothing is added any more: every app can be connected, and one that nobody connected before is set up as somebody does.
- **Approved Connectors** (@ApprovedConnectors): The apps whose connector an administrator approved, while that was asked for. Nothing is added any more.
- **Declined Connectors** (@DeclinedConnectors): The apps whose connector an administrator declined, while that was asked for. Nothing is added any more.
- **Where Its Chats Went Before** (@ChatsAnsweredBefore): Who answered the WhatsApp messages of a phone number before they were answered on Mench.
- **Where Its Calls Went Before** (@CallsAnsweredBefore): Where the calls to a phone number went before they were answered on Mench, so that they can be given back: the address and how it is called, and beside it, with the number 2, the application at Twilio that answered, where there was one.
- **Where Its Texts Went Before** (@TextsAnsweredBefore): Where the texts to a phone number went before they were answered on Mench, so that they can be given back: the address and how it is called, and beside it, with the number 2, the application at Twilio that answered, where there was one.
- **The Project a Number Answers for** (@NumberAnswersFor): Which of the projects its connection serves a phone number answers for, where its assistant answers by itself: whose homes and whose guests it knows.
- **Answered on Mench** (@AnsweredOnMench): Which numbers of a messaging connection are answered on Mench: its texts, its calls or its chat messages come here the moment they arrive, and not to the service that took them before. What is switched on for a number is said of the number itself, each thing by itself, and so is where it answered before, so that it can be given back. On the connection stands the address its service calls, as a private value. Its member switches each number over and back.
- **AI Assistant** (@PMSAssistant): Answers what comes to a number of a messaging connection: texts, WhatsApp messages, and calls nobody picks up. Genie AI answers with the skills of the project, or an agent you made with its own. It knows a guest by their number, and tells them how to get in only once they gave the code of their reservation. It is silent as soon as one of you answers, and writes to nobody first. Your own AI key answers, and each answer says what it took.
- **Send** (@PMSSendMessage): Answer a thread of a messaging connection from Messages: a text through the number the thread runs through, or a chat message. Only a person signed in on the site sends one; it is written as their intent, and the thread says whether its service took it.
- **Call** (@PMSCall): Call the person of a thread. The phone service rings your own phone first, then theirs, and shows them the number the thread runs through, never yours. The call is written in the thread when it ends.
- **New Text** (@NewText): Write to a phone number through a number of a messaging connection. A thread with that number starts, or the one there is goes on.
- **AI Actions** (@PMSActions): What an AI model did through a connection, at the request of the member who asked it in an intent. What it read there for an answer is an intent that references this and that only this member can read. What it proposed to change stands here at the answer that carries it, written by the model: what would be done, in words. What it is about, what it is done with, what would change, what its member said and what came of it stand beside it, each by itself. Nothing is carried out until the member who asked has read it and approved it, signed in on the site.
- **Calls Waiting** (@PMSCallsWaiting): The calls a PMS made about records the server had not read yet when it was asked to stop: each kept on the connection by itself, a private value that says what it is about, and read by the server that takes over.
- **Genie Activated** (@GenieActivated): Placed over a listing a PMS brought in, by a member who reads that listing: Genie is on for it, and for the units of a multi-unit it is placed over. A link from anyone else counts for nothing. Turned on and off in the Listings app, one listing at a time or every listing a filter shows; turning it off is confirmed in a second step.
- **Rented Listing** (@RentedListing): Placed over a listing that is rented from its landlord, by a member who runs a project it belongs to. Its rent, its hydro, its deposit and its landlord are kept beside it.
- **Genie Person Activated** (@GeniePersonActivated): Placed over a user, homeowner or vendor a PMS brought in, by a member who reads them: they are enrolled in Genie, to sign in and see what they are linked to: listings, reservations and messages. Every guest of a Genie listing is enrolled already. A link from anyone else counts for nothing. Turned on and off in the People app, one person at a time or everyone a filter shows; turning it off is confirmed in a second step.
- **Inventory Items** (@InventoryItems): What members keep track of in their listings, each an entity of its own. A link from an item to a listing says how many there should be, and one from the listing to the item how many there are.
- **Inventory Check** (@InventoryCheck): An intent that references it says how many of each item there are in the listing it names, with a number for each. A task that references it asks whoever it is given to for a check, and their answer is one.
- **Apps with a Server of Their Own** (@AppServers): The apps that have an MCP server of their own, so that a member connects one by signing in there, and an AI model they ask works in it. Each link says the address, which is where the sign-in goes: only one written by the site itself, or by whoever made this Mench, counts. Before it stands how somebody gets in, as that server said when it was asked last.
- **Proofs of Connections** (@PMSProofs): Whatever a connection reads whole is compared with what Mench holds, once a day at the least. Each is a link from here to the connection, written by it as that reading ends: its number is the kind that was read, and it says when the reading began.
- **Where a Key Is Made** (@WhereAKeyIsMade): The page of each app that makes its keys: the window that connects one opens it. Only a page written by the site itself, or by whoever made this Mench, counts, since a member is sent there.
- **Keepers of Connections** (@PMSKeeper): Who keeps a connection that was taken over: the number of the link. Any other is kept by whoever made it. Written by the site itself as somebody takes one over, and only then.
- **Connections Kept by Nobody** (@KeptByNobody): Whoever kept each of these is in none of its projects any more. It goes on working for as many days as @DaysAConnectionIsKeptByNobody says, and whoever runs one of its projects can take it over.
- **Connections Leaving With All They Brought In** (@LeavesWithAllOfIt): Whoever kept each of these removed it together with what it brought in, which Mench takes away in the background. The number of the link is who asked for it. Once nothing is left, the connection leaves this list. Written by the site itself, and only then.
- **Connections That Stopped** (@PMSTrouble): Each of these has not worked for a while, and somebody was asked to repair it: the link says how, since when, and what its app answered. It leaves the list once it works again.
- **How a Connector Works** (@HowAConnectorWorks): What an intent says of a connector that has no program of its own, a line for each: which app it is for, where that is asked, how a key is sent, what it lists, and which of its names fills which field here.
- **Connectors Being Built** (@ConnectorBuilding): The apps whose connector is being built right now: since when, and by whom. What was written of it so far stands under @ConnectorTextSoFar. The site itself keeps this list. An app stands here from the moment somebody connects it that nobody had connected before.
- **Connectors to Look At** (@ConnectorDrafted): The apps whose connector was written and waits for somebody: for a key that opens it, for the first of its members to sign in there, or for the yes of an administrator to an address that nothing shows to be its maker's. Behind each stands which of them. What was written stands under @ConnectorTextSoFar.
- **Connectors Not Built** (@ConnectorNotBuilt): The apps whose connector could not be built when somebody connected them. Behind each stands why. It is tried again once whoever waits for it asks for that, or somebody else connects it.
- **Times It Was Begun** (@ConnectorTimesBegun): For the how-manieth time the connector of an app is being built. The number of the link says it.
- **Where It Is Being Written** (@ConnectorRunAt): The address at which the run of Claude Code that writes the connector of an app can be watched.
- **What Any App Gives** (@WhatAnyAppGives): What whoever connects an app is asked for where nobody connected it before and it lists nothing it needs itself: a key, or two values in its place, an account, an address. What stands behind each is how it is asked for, where it is found, and whether it may be left out. {} is the app.
- **Why It Waits** (@ConnectorWaitsBecause): Why the connector of an app waits for somebody: what the app said of the key, or the addresses nothing shows to be those of its maker.
- **Site of Its Maker** (@SiteOfItsMaker): The maker's own site of an app, by its domain. One whose maker has several stands here once for each. A key goes to no other address before an administrator said yes to that one. It is also where whoever connects looks for a key.
- **The Intent It Was Written As** (@ConnectorWrittenAs): The intent that says how an app is asked that waits for the first of its members to sign in there.
- **Never Taken by What Is Built** (@NeverTakenByWhatIsBuilt): What a connector that was built as somebody connected its app never brings in of anybody, whoever wrote it and whatever the app holds. Place a field here, and it stays there from then on.
- **What Was Written So Far** (@ConnectorTextSoFar): How an app is asked, as far as that was written. Whoever goes on with it goes on from here.
- **Paid Where It Was Booked** (@PaidWhereBooked): The booking sites that take a guest's money themselves. Genie tells a guest who booked on one that the stay is paid there, and nothing of what the PMS calls unpaid: that is between the site and the host.
- **What a Reading Came To** (@WhatAReadingCameTo): What a connection counted as it last read a kind of records whole. Each entity here leads to the connections it is said of, written by them: the number of the link is the kind, and it says how many.
- **Left to Read** (@LeftToRead): What an import that is under way has still to read. Each is a link from here to the connection: its number is the kind, and it is taken back once that kind is read. A server that restarts goes on with these.
- **Left to Delete** (@LeftToDelete): What a connection brought in and is being deleted, because whoever made it asked. Each is a link from here to the connection: its number is the kind, and it is taken back once none of that kind is left. A server that restarts goes on with these.
- **Calls of Connections** (@CallsOfConnections): How often the app of a connection said that something changed. Each is a link from here to the connection, one for each day, written by it: its number is how many calls came that day, and it says when the last of them came.
- **Tool It Uses** (@ActionTool): The tool that does what an AI model proposed, where no intent tells of it: one of a server its member connected.
- **What It Is About** (@ActionAbout): What something an AI model proposed is about, such as a service or a home, as the connected app calls it.
- **What It Is Done With** (@ActionWith): What something an AI model proposed is done with, a link for each thing: what it is called, a colon and what it is. Once its member says yes it is done with exactly these.
- **What Would Change** (@ActionChanges): What would come and what would go, once somebody says yes to what an AI model proposed: a link for each part, such as a listing or a file, with its lines.
- **What Became of It** (@ActionStands): What the member said who asked, yes or no, and then what came of it, as the connection it went through. Each is a link of its own with its time, and none is written over. Where it says yes and nothing after it, nobody knows whether it was done.
- **Number of an Invoice** (@InvoiceNumber): The number an invoice wears at PayPal.
- **How an Invoice Stands** (@InvoiceStands): How an invoice stands: one of the ways Mench has a name for, and the word PayPal has for it.
- **What an Invoice Comes To** (@InvoiceComesTo): What an invoice comes to, with its currency.
- **Still Owed on an Invoice** (@InvoiceOwed): What is still owed on an invoice, as PayPal says it.
- **Day an Invoice Is Due** (@InvoiceDueOn): The day an invoice is due.
- **Where an Invoice Is Paid** (@InvoicePage): The page at PayPal where an invoice is looked at and paid.
- **What an Invoice Was Made From** (@InvoicePrint): A short mark of the lines of an invoice and of what was chosen. By it the same choices are known again, and no second invoice goes out for them.
- **What Is on an Invoice** (@InvoiceHolds): What is on an invoice: a link for each intent with a price, which says how many of it.
- **Of Use Until** (@ActionHoldsUntil): The last day on which something an AI model proposed is of use, such as the last night of a price. It waits for a yes until the end of that day.
- **Read as Its Program Reads** (@ReadAsItsProgramReads): A kind of record that the description of an app made the same of as its program did, each day the two were read side by side. Each is a link from here to a connection, written by it: its number is the kind, and it says on how many days in a row. When it was written is the last of those days.
- **Read Otherwise than Its Program** (@ReadOtherwiseThanItsProgram): A kind of record that the description of an app made something else of than its program did, the last day the two were read side by side. Each is a link from here to a connection, written by it: its number is the kind, and it says in how many of the rows both read. 0: they read no row in common, or count another number of rows. Which parts came out otherwise stands under @PartsReadOtherwiseThanItsProgram.
- **Parts Read Otherwise than Its Program** (@PartsReadOtherwiseThanItsProgram): What the description of an app made otherwise than its program did, one part with each link from here to a connection, written by it: its number is the kind of record, and it names the part by its number. A part is a field, a choice, a kind it is tied to, how a row is named, or the kind itself for anything else of a record. Nothing a record says is kept.
- **Not Read by Its Description** (@NotReadByItsDescription): A kind of record that the description of an app could not be asked for, the last day it was to be read beside its program. Each is a link from here to a connection, written by it: its number is the kind, and it says what the app answered, as a number. 0: nothing was asked, because the description names an address the key of the connection does not go to, or nothing came back.
- **Kept as Intents** (@KeptAsIntents): What a connected app holds that is an intent here: what somebody means to do, ask or say, such as an order, a ticket or a meeting. A task, a message, a review, an event and a saved reply always are. Any other kind a connection brings in is an entity: who or what it is, such as a home, a company or a payment. Place a kind here, or take one away, before anything of it is brought in: what is here already stays as it was written.

#DescribeAConnector

### See what the city says of each license, so that none ends unseen

The city lists every business license for everyone, and renews that list once a day. What it says of the number a listing holds is written on that listing, and Licenses shows it: whether the license stands, its last day, and who holds it.

- @ConnectorSpeaksTo @VancouverLicenses
- @ConnectorAddress https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets/business-licences
- @ConnectorList @Listings /records?limit=100&offset={{from}}&where=licencenumber in ("{{values}}")&order_by=licencersn
- @ConnectorRows results
- @ConnectorFinds @PMSBookingLicenseNumber, @PMSLicenseNumber licencenumber
- @ConnectorWhere @PMSCity Vancouver
- @ConnectorUnknown @CityLicenseState Not on the list
- @ConnectorEvery 720
- @CityLicenseState status
- @CityLicenseUntil expireddate
- @CityLicenseHolder businessname, businesstradename
- @ConnectorLookUp /records?limit=20&offset={{skip?}}&select=businesstradename,businesstype,localarea,numberofemployees,issueddate&refine=status:Issued&refine=localarea:{{area?}}&where=search(businesstradename,"{{words}}")&where=not(search(businesstype,"Short-term"))&order_by=-issueddate Businesses with a license, by words in the name they trade under: what kind each is, its neighborhood and how many work there. words: one or two, such as cleaning. area: a neighborhood as the city writes it, such as Kitsilano. How they are reached is not said: look for their own page
- @ConnectorLookUp /exports/json?limit=40&select=businessname,businesstype,localarea,numberofemployees,issueddate&refine=status:Issued&refine=localarea:{{area?}}&where=search(businessname,"{{words}}")&where=not(startswith(businessname,"("))&where=not(search(businesstype,"Short-term"))&order_by=-issueddate The same of companies, by words in their registered name: many have no other. words: one or two. area: a neighborhood

#SeeWhatTheCitySaysOfEachLicense @Connectors

### Read what PriceLabs works out for each listing

PriceLabs works out what each night of a listing costs. What it holds of each listing is read once an hour, and written on the listing that your PMS brought in: its base, lowest and highest price, the base it recommends, whether it sends its prices to the PMS, and when it last did. Once a day the same list says how booked each listing is, and how booked its market.

- @ConnectorSpeaksTo @PriceLabs
- @ConnectorAddress https://api.pricelabs.co
- @ConnectorKey X-API-Key: {{@PMSAPIKey}}
- @ConnectorAMinute 60
- @ConnectorList @Listings /v1/listings
- @ConnectorRows listings
- @ConnectorRowOf pms, id
- @ConnectorRowName name
- @ConnectorEvery 60
- @PMSBasePrice base, not 0, not -1
- @PMSMinPrice min, not 0, not -1
- @PMSMaxPrice max, not 0, not -1
- @PMSCurrency currency
- @PMSRecommendedBasePrice recommended_base_price, recommended_base, recommendedBasePrice, not 0, not -1
- @PMSPriceSync push_enabled
- @PMSPricesPushedAt last_date_pushed
- @PMSPricingGroup group
- @PMSPricingSubgroup subgroup

- @ConnectorList @PMSOccupancies /v1/listings
- @ConnectorRows listings
- @ConnectorRowOf pms, id
- @ConnectorRowName name
- @ConnectorEvery 1440
- @OccupancyNext30 occupancy_next_30, adjusted_occupancy_next_30
- @OccupancyMarket30 market_occupancy_next_30, market_adjusted_occupancy_next_30
- @OccupancyNext7 occupancy_next_7, adjusted_occupancy_next_7
- @OccupancyMarket7 market_occupancy_next_7, market_adjusted_occupancy_next_7
- @OccupancyIndex30 mpi_next_30
- @OccupancyLastBooked last_booked_date
- @OccupancyPickup7 booking_pickup_unique_past_7
- @OccupancyPickup30 booking_pickup_unique_past_30
- @PMSPricingTags tags
- @PMSPricingHidden isHidden, not No
- @ConnectorStep Open Account Settings, then API Details
- @ConnectorStep Press Get PriceLabs API Key, and copy it. Connect your PMS first: prices are read onto the listings it brought in.

#ReadThePricesOfPriceLabs @Connectors

### See a whole connector, for an app that does not exist

HomeBook does not exist. If it did, this is how it could be asked: its homes, their guests and stays, and the jobs of each home. Only the first line is missing, which says what app it speaks to.

- @ConnectorSaidAt https://developers.homebook.com/reference
- @ConnectorAddress https://api.homebook.com/v2
- @ConnectorHeader X-HomeBook-Version: 2026-11-01
- @ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
- @ConnectorQuestion @PMSAPIKey Private key: under Settings, in API
- @ConnectorKeyBegins @PMSAPIKey hb_
- @ConnectorAMinute 60
- @ConnectorTry /me
- @ConnectorRowID account.id
- @ConnectorRowName account.name
- @ConnectorList @Listings /homes?limit=100&offset={{from}}
- @ConnectorRows items
- @ConnectorRowID id
- @ConnectorRowName name
- @PMSNickname name
- @PMSCity address.city
- @PMSBedrooms rooms.bedrooms
- @PMSBasePrice price, base_price, not 0
- @PMSActive on
- @Amenities offers
- @ConnectorList @Guests /people?limit=100&page={{page}}
- @ConnectorRows people
- @ConnectorRowID id
- @ConnectorRowName full_name
- @PMSFullName full_name
- @PMSEmail email
- @PMSPhone mobile, phone
- @ConnectorList @Reservations /stays
- @ConnectorRows data.stays
- @ConnectorNext data.next
- @ConnectorRowID id
- @ConnectorEvery 60
- @PMSConfirmationCode code
- @PMSCheckInDate arrives
- @PMSCheckOutDate leaves
- @Listings home.id
- @Guests person_id
- @ConnectorList @PMSTasks /homes/{{each}}/jobs
- @ConnectorEach @Listings
- @ConnectorRows jobs
- @ConnectorRowID id
- @PMSTaskTitle what
- @PMSTaskStatus state
- @Listings _each
- @ConnectorLookUp /search The homes, people and stays that hold these words. words: one or two of them
- @ConnectorAsks {"words": "{{words}}", "most": 20}
- @ConnectorLookUp /invoices?state={{state?}}&person={{person}} The invoices of one person. person: their id. state: open or paid
- @ConnectorStep Open Settings, then API
- @ConnectorStep Press New key, and copy it

#SeeAWholeConnector

### Read which services run at Render

Render runs websites and programs, each as a service. Which services an account has is read every half hour: what each is called and what it is, where it runs and at which address, which repository it is built from, and whether it is on. The value of an environment variable is never read.

- @ConnectorSpeaksTo @Render
- @ConnectorSaidAt https://api-docs.render.com/reference/introduction
- @ConnectorAddress https://api.render.com/v1
- @ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
- @ConnectorKeyBegins @PMSAPIKey rnd_
- @ConnectorAMinute 240
- @ConnectorTry /owners?limit=100
- @ConnectorRowID 0.owner.id
- @ConnectorRowName 0.owner.name

- @ConnectorList @PMSServices /services?includePreviews=false&limit=100&cursor={{next?}}
- @ConnectorNext -1.cursor
- @ConnectorRowID service.id
- @ConnectorRowName service.name
- @ConnectorEvery 30
- @PMSTitle service.name
- @PMSServiceType service.type
- @ConnectorMeans web_service: Web service, static_site: Static site, private_service: Private service, background_worker: Background worker, cron_job: Cron job
- @PMSServicePlan service.serviceDetails.plan
- @PMSRegion service.serviceDetails.region
- @PMSRuntime service.serviceDetails.runtime, service.serviceDetails.env
- @PMSWebAddress service.serviceDetails.url
- @PMSRepository service.repo
- @PMSBranch service.branch
- @PMSAutoDeploy service.autoDeploy
- @ConnectorMeans yes: Yes, no: No
- @PMSActive service.suspended
- @ConnectorMeans not_suspended: Yes, suspended: No
- @PMSCreatedAt service.createdAt
- @PMSUpdatedAt service.updatedAt

- @ConnectorStep Open Account Settings, then API Keys
- @ConnectorStep Press Create API Key, and copy it: Render shows it once. It opens every team you belong to. Connecting changes nothing at Render.

#ReadTheServicesOfRender @Connectors

### Read which repositories a GitHub account reaches

GitHub keeps code in repositories. Which of them a sign-in reaches is read once an hour: what each is called and is about, who can see it, the language it is written in, the branch it opens on, and when it last changed. None of the code itself is written on Mench.

- @ConnectorSpeaksTo @GitHub
- @ConnectorSaidAt https://docs.github.com/en/rest/repos/repos
- @ConnectorSaidAt https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
- @ConnectorAddress https://api.github.com
- @ConnectorHeader X-GitHub-Api-Version: 2022-11-28
- @ConnectorSignIn https://github.com/login/oauth/authorize?scope=repo offline_access&allow_signup=false
- @ConnectorToken https://github.com/login/oauth/access_token?client_id={{@ClientID}}&client_secret={{@ClientSecret}}
- @ConnectorAMinute 900
- @ConnectorTry /user
- @ConnectorRowID id
- @ConnectorRowName login, name

- @ConnectorList @PMSRepositories /user/repos?per_page=100&sort=pushed
- @ConnectorNext Link
- @ConnectorRowID id
- @ConnectorRowName full_name
- @ConnectorEvery 60
- @PMSTitle full_name
- @PMSAbout description
- @PMSVisibility private
- @ConnectorMeans true: Private, false: Public
- @PMSCodeLanguage language
- @PMSBranch default_branch
- @PMSWebAddress html_url
- @PMSActive archived
- @ConnectorMeans true: No, false: Yes
- @PMSPushedAt pushed_at
- @PMSCreatedAt created_at

- @ConnectorStep Open OAuth Apps, and press New OAuth App
- @ConnectorStep Its homepage is your site's address, and its callback the address below. Then copy its client ID and a new client secret. To reach chosen repositories only, make a GitHub App instead, with Contents and Pull requests set to read and write.

#ReadTheRepositoriesOfGitHub @Connectors

### Read what was paid through Stripe

Stripe takes the cards of whoever pays a business. Its account comes in with what it is called, its email, its country and its currency. Every four hours so does each payment of the last two years that was taken, less what was given back: Payout Monitor finds it again among the bookings. Of whoever paid, nothing comes in but what tells one payer from another, and no card is ever seen here.

- @ConnectorSpeaksTo @Stripe
- @ConnectorSaidAt https://docs.stripe.com/api/charges/list
- @ConnectorAddress https://api.stripe.com
- @ConnectorHeader Stripe-Version: 2022-11-15
- @ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
- @ConnectorKeyBegins @PMSAPIKey sk_live_, sk_test_, rk_live_, rk_test_
- @ConnectorAMinute 1200
- @ConnectorTry /v1/account
- @ConnectorRowID id
- @ConnectorRowName settings.dashboard.display_name, business_profile.name, id
- @PMSAccountName settings.dashboard.display_name, business_profile.name, id
- @PMSAccountEmail email
- @PMSAccountCurrency default_currency
- @PMSAccountCountry country

- @ConnectorList @PMSTransactions /v1/charges?limit=100&created[gte]={{today-730:seconds}}&starting_after={{next?}}
- @ConnectorRows data
- @ConnectorNext data.-1.id
- @ConnectorRowID id
- @ConnectorEvery 240
- @PMSTransactionDate created
- @PMSTransactionAmount amount_captured/100
- @PMSCurrency currency
- @PMSTransactionText description, calculated_statement_descriptor
- @PMSTransactionDetails metadata.*
- @PMSTransactionID id

- @ConnectorStep Stay in live mode, under API keys
- @ConnectorStep Press Create restricted key, with write on Customers, Checkout Sessions, Payment Intents and Payment Methods, and read on Charges and Refunds and on Disputes. To be paid for an agent by the month, add write on Products, Prices and Subscriptions. Copy it: it is shown once. The secret key works too, and opens everything.

#ReadThePaymentsOfStripe @Connectors

## Read the rules Mench works by

Every rule Mench is built by, and every instruction it gives an AI model, is an intent. The site reads them and does as they say, so making Mench better can be as small as editing an intent. All of them stand under #RunMenchFromItsOwnIntents.

#ReadTheRulesMenchWorksBy
