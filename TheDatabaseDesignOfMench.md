# The Database Design of Mench

Exactly four tables.
**interactions** is the primary one. It remembers all that ever happened, one row after another.
The other three are its caches. They hold only what is active now, so that every page is fast:
- **active_entities**
- **active_intents**
- **active_links**
Photos and videos lie beside them, as files.

[@FourTables](https://s3foundation.s3.us-west-2.amazonaws.com/m/bedb5ff4dfa8ed1a5acdf5b8bac9d841495e54a9b4155178750cc0ef3563b447.mp4) A dark screen with a translucent menu showing lists of interactions, active entities, intents, and links.

#TheDatabaseDesignOfMench @FourTables

## Write everything in one place, one interaction after another

Everything that happens on Mench is one interaction: an entity, an intent or a link that is made, changed or removed. It is one row of the table **interactions**, written after the one before it and never changed.
An edit is a new interaction that takes the place of the one before, and a removal is an interaction too, so it is always known who wrote what, and when.
One thing is taken off Mench: what somebody was and wrote, when they ask to be erased. The interaction stays where it is, blank, and another says who asked.
Three more tables hold what stands now, to be read fast. They can be made again from the interactions at any time.

[@TheTableThatOnlyGrows](https://s3foundation.s3.us-west-2.amazonaws.com/m/92a380e16a9e40e2db84a2f8805071d726455056b3cc7bfb47c1d093d09623a3.mp4) A dark screen with a translucent menu showing a list of interactions with text and icons.

#WriteEverythingInOnePlace @TheTableThatOnlyGrows @Interactions @stats

## See what one interaction holds

Every interaction has the same thirteen fields:
- **id**, its number, and **time**, when it was written
- **entity_domain** and **entity_app**, the site and the app it was written through
- **entity_creator**, who wrote it: a member, a site, or the exact version of an AI model
- **entity_type**, what it is: an entity, an intent, a removal, or one of the types of link
- **entity_in**, **entity_out**, **intent_in** and **intent_out**, what it joins
- **num**, a number it carries, such as its place in a list
- **replaces**, the earlier interaction whose place it takes, or that it takes away
- **value**, its words

History shows them one by one, to whoever was given that action.

[@ThirteenFields](https://s3foundation.s3.us-west-2.amazonaws.com/m/922f9a0664172d708a541757e13d5013c2bce1cacffcc491721cadb1e5bf3a28.mp4) A dark screen with a translucent menu displaying text and fields about an id and time.

#SeeWhatOneInteractionHolds @ThirteenFields @InteractionType @history

## Keep what is active close at hand

What was changed or taken back is history. The three cache tables hold only what is active, so a page finds it at once.
The database changes them in the same moment as it writes the interaction, so they are never behind. They are copies: all three can be made again from the interactions, and every night they are compared with them.
What every page asks for is held in the server's memory as well, until an interaction touches it.

[@WhyAPageIsFast](https://s3foundation.s3.us-west-2.amazonaws.com/m/d7b7afe6800923c8a674b747c8f1708ab0bca60bf7d9fbe6b8c0c098f1c8085e.mp4) A software interface diagram with a main window connected to three smaller panels, with several greyed-out bars below on a dark background.

#KeepWhatIsActiveCloseAtHand @WhyAPageIsFast

## See how much is in it

On the last day of 2026 Mench held **6.5 million interactions**.
What was active of all that: **238,000 entities**, **524,000 intents** and **4.3 million links**.
A program reads the numbers of this minute at https://mench.com/api/v1/numbers

#SeeHowMuchIsInIt
