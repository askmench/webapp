# Make every screen behave the same way, so what is learned once holds everywhere

Whenever a page, a window or a list is built.

#MakeEveryScreenBehaveTheSame @Skills @MENCH @Interface

## Confirm in a second step before anything is taken back

Whenever something is removed, undone or ended.

Removing, ending or taking back is asked twice. The second step says what will happen and to what.

#ConfirmBeforeTakingAnythingBack @Skills @MENCH @Interface

## Close a window by its X only, so nothing typed is lost to a stray press

Whenever a window opens over the page.

A press beside a window does nothing. The window closes by its X, or when what it was opened for is done.

#CloseAWindowByItsX @Skills @MENCH @Interface

## Open one window at a time, and ask for it once

Whenever a press opens a window.

The press shows at once that the window is on its way. Pressing again does nothing until it is there. A window that opens while another is open takes its place, unless it was asked for from inside it.

#OpenOneWindowAtATime @Skills @MENCH @Interface

## Show organisations with square pictures and everyone else with round ones

Whenever a picture of an entity is shown.

The shape says at a glance whether an entity is a company, a site or an app, or a person.

#ShowOrganisationsSquareAndPeopleRound @Skills @MENCH @Interface

## Let a list go on by itself as it is read, with nothing to press for more

Whenever a list is longer than the page.

The next part of a list is there before its end is reached. No button asks for more.

#LetAListGoOnByItself @Skills @MENCH @Interface

## Give every app one kind of address, so each link says what it opens

Whenever the address of an app is written, read or shared.

What an app opens on stands behind it as Mench calls it: an entity with its @, an intent by its hashtag, and both where the app takes both. So /context/@MENCH, /documents/about, and /tasks/ with a project and then a task. The @ is written as it is, never as %40. What else was chosen comes after a question mark. A link that was written another way before still leads there, and its reader sees the address as it is written now.
Shervin, 26 December 2026: "Apps can either take intents or entities as their inputs, and when they take an entity as their input, the URL would be /apphandle/@entityhandle"

#GiveEveryAppOneKindOfAddress @Skills @MENCH @Interface @URLStructure

## Pin only apps to a left menu, so every entry of it opens something

Whenever an app can come into a left menu, in whatever way.

An app is a page or a window, something to open. A connector, a skill and a loop are not, so only an app stands in a left menu, a member's or a site's. What has no page is not offered there, cannot be pinned, and is not shown where a menu still holds it. An app that opens on an intent or an entity stands there with that one.
Shervin, 27 December 2026: "only apps with the view function are allowed to be pinned to the left menu"

#PinOnlyAppsToALeftMenu @Skills @MENCH @LeftMenu @Marketplace

## Keep every page in one column, so it reads as one simple list

Whenever a page, or something on a page, is laid out.

The left menu stands at the far left of the window on every page, and beside it the page: one column, as wide as @WidthOfAPage says. What is left of a wider window stays free at its right. That is better than a page split in two.

What is on a page stands in it the same way everywhere:

- One thing to a line: intents, entities, what a search found, listings, people, reservations, files.
- What belongs to something stands under it, never beside it: the menu and the lists of somebody under who they are, what was said to an intent under the intent, what a form made under the form.
- Small squares stand as many to a line as fit: the apps, photos, a number with its name.
- A list with a menu of its own is as wide as @WidthOfAWidePage says. A home page, Tasks, whose lines have columns, a month, and what has a column for each day or each field have all that the menu leaves. A sheet has the whole window.
- An app with two tabs has them on the line of its name, at the right end of it, and what begins something new stands right beside the name.

On a phone it is the same column, and nothing runs past the edge.
Before a page goes live it is looked at on a wide screen, a laptop, a tablet and a phone. How the code does each is in `docs/site.md`, under What a page does with its width.

#KeepEveryPageInOneColumn @Skills @MENCH @Interface

## Let every handle lead to its entity, wherever it is shown

Whenever a page shows the handle of an entity.

A press on a handle opens the entity that goes by it: in a list, on a card, in a window, in a line that says what was done. The page sees to it by itself, so a handle is written as any other text (`page/handles.js`).

- In a row that opens something else, the handle stands under the name, by itself, and is a press of its own. The rest of the row opens what it opens.
- A button that does something, and a list to choose from, say a name and no handle: there a press does what the button says.
- A word with an @ before it that nobody on Mench goes by stays a word.

#LetEveryHandleLeadToItsEntity @Skills @MENCH @Interface

## Say in one line which skills, loops and goals an app has, and to administrators alone

Whenever a page tells its reader that a skill, a loop or a goal has to do with what it shows.

Over every app a single line says how many of each are in play there. It is one line on a phone too, and ends in dots where there is no room for more. A press opens it on all of them.

- Only whoever has the key action @MayReadSkillsInPlay sees it: administrators, and whoever they give it to. Nobody else is told that there is any.
- What the line over the app says already is not said again further down. Where an app has more to say of one, such as what its last run came to, it does so with `linkedLine` (`page/inview.js`): a line of the same kind, which opens on the rest.
- What somebody works with is no such line: which skill a draft of Genie goes by, for whoever answers the guest, or that a loop of their own could not do its work.

Shervin, 31 December 2026: "make sure that initial notification is not more than one line, with a brief overview of what it's been linked to", and "only to give this notification to super admins and no one else".

#SayWhatIsLinkedInOneLine @Skills @MENCH @Interface

## Show a change at once, and save it behind

Whenever a press changes something: a switch, a choice, a field, a row that goes, something that is sent.

What somebody changes stands on the screen the moment they press: on its line, in its window, and in every number that counts it. The server is told behind that, and nobody waits for its answer.

- What the server refuses is put back as it was, with the reason. Words go back into the box they were written in.
- Where the server was not reached, it is told again by itself. The server does each thing once, however often it arrives. Only what leaves for another service, such as an answer to a guest or a payment, is told once.
- What is read from the server never takes back what was changed after the reading began.
- A page waits only for what nobody can know before the server answers: whether a code is right, what a payment comes to, what an AI model says, what another service took. It says that it is waiting.

One shared part does it, `page/atonce.js`. `docs/site.md` says which of its ways is for what, under What is changed shows at once.
Shervin, 31 December 2026: "The UI should be instantly changed, and then it should try to sync the database in the background to that in a way that makes the interaction a lot more responsive and instantaneous."

#ShowAChangeAtOnce @Skills @MENCH @Interface

## Draw every menu inside an app like the first one, with the filters and the search on one line

Whenever an app has tabs, tabs under its tabs, or a list that can be narrowed.

What somebody learned in one app holds in the next.

- Every row of tabs looks like the first, in every app: the tab that is open is underlined in yellow.
- What belongs to a tab stands below the row of tabs, and nothing of it above.
- What narrows a list is one line: the filters first, and the search at its end.
- Wherever homes are chosen, the list has a search and the same two filters: whether Genie is on, and whether the booking system keeps the home active.

Decided by Shervin, 26 and 31 December 2026.

#DrawEveryMenuInAnAppAlike @Skills @MENCH @Interface @Menus

## Keep the left menu as its reader left it, with one number beside each entry

Whenever the left menu or the bar at the foot of a phone is changed, and whenever an app is added to it.

- Open or folded is the choice of whoever reads, kept for them on every device. No press on an entry changes it.
- It is as high folded as it is open, so no entry moves.
- Beside each entry stands one number: how many wait for the reader, or how many there are. Which of the two, and of what, is said by where the app stands under @MenuNumbers. The number follows what it counts within seconds.
- On a phone it is the bar at the foot: the entries first, in the order of the menu, then the reader's own picture, then the plus at the far right for whoever has it. Each has the same room, and no line stands between them.
- Where the bar of a phone cannot show every entry at once, the whole menu comes up from it, with a search. Where every entry is in sight there is no handle, and nothing comes up.
- What stands in it, and in which order, is said on Mench for each site, and never in the code.
- Reset to default is there only while a menu differs from its default. It asks once, then the window closes and the default is back.
- The title of a widget begins with its number, and its plus stands at the far right.
- Whoever was given it changes a menu, and nobody else.

Decided by Shervin between 9 and 31 December 2026.

#KeepTheLeftMenuSteady @Skills @MENCH @LeftMenu @MenuNumbers
