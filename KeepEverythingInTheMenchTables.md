# Keep everything in the Mench tables, as entities, intents and the links between them

Whenever something new has to be kept.

There is no new table and no new column. A thing is an entity or an intent. What happens between them is a link: one intent leading to another, an entity named in an intent with the rest of the line as its value, a member's view of an intent, one entity following another. A setting is a field of a profile. A new kind of event is an entity that a link names, never a new type of link.
How to choose: who or what is an entity, such as a person, a company, a home or a product. Why somebody says, asks or does something is an intent, such as a message, a task, an order or an invoice. What happens between two of them is a link. A link says one fact, and where a fact joins two things the link joins them: its text never stands in for one of them. What a server remembers is a copy of Mench that follows it, and nothing else. What may stand outside Mench at all is a copy, a key of one device, or something on its way to Mench: each is listed with its reason in onlymench.test.js, which fails where the code keeps anything more. It fails too where a list of words is typed in the code, and where two facts are packed into one link.
Shervin, 10 December 2026: "The Mench tables are the only data structure you have to store stuff."
Shervin, 31 December 2026: "The entire knowledge in the world can be communicated as intents or entities, or the links between them, and there's nothing else to it."

#KeepEverythingInTheMenchTables @Skills @MENCH @Marketplace
