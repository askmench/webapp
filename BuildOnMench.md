# Build on Mench

An intent is plain text with two signs, so whoever can write text can write Mench: a person, a program or an AI agent.

#BuildOnMench

## Read Mench as a program

What is open answers without a sign-in, on every site:
/about.md: this page as plain text
/llms.txt: a short index for AI models
/hashtag.md: an open intent and all it leads to, as text
The address of an entity with .md after it: what it is, what is linked to it and the open intents about it, as text
/json/hashtag: the same as data
/@number and /number: an entity or an intent by the number it keeps for good
/api/v1/numbers: the newest record, and Mench in numbers

#ReadMenchAsAProgram @JSON

## Read and write from your own code

Make a key in API and send it with each request. /api.md says how an intent is written and lists every endpoint with an example, /openapi.json says the same to tools, and the API answers at /api/v1.
An AI agent connects at /mcp and works as you, with no more than you may do. Other agents call this site at /a2a.

#WriteFromYourOwnCode @API

## Connect an AI agent to Mench

There are two ways to use an AI agent with Mench, and you can use both.
With partial access the agent comes to Mench. You give Mench a key of your own from the agent's maker, and the agent answers the intents where you reference it. It is shown that intent and what on Mench bears on it, and nothing of your chats with it elsewhere.
With full access Mench goes to the agent. You add Mench as a connector inside the agent's own app. You talk to the agent there, where it remembers every chat you had with it, and it searches, reads and writes Mench as you.
The steps for each agent are in the replies to this intent, and on Context Server, which says by itself when one works.

#ConnectAnAIAgent @PartialAccess @FullAccess

## Read the code

Mench is open source under the AGPL-3.0 licence: https://github.com/askmench/webapp
It is plain Node.js and PostgreSQL, with no framework and no build step, so it can be read from top to bottom. AGENTS.md tells a person or an AI where to begin, and every push runs all of its tests.

#ReadTheCode @GitHub

## Start a Mench of your own

Fork hands you everything a new Mench begins with as one file, and the code is open. The first member to join it is its administrator.

#StartAMenchOfYourOwn @fork

## Change the site on Mench, not in its code

Every name, picture, menu and sentence on a page is an entity, read live. Rename one, and every open page says the new name. Sort a list, and the menu stands in that order.
- @Menus every menu, app by app
- @Words every sentence the site says
- @Terminology the words Mench calls things by. Rename one, and every sentence that says it follows
- @NamedAfter what takes its name from another entity, as New Entity does from Entities. Rename Entities, and New Entity is shown to you in the new words
- @Interface every icon it draws
- @LeftMenu the menu at the left
- @Dropdowns what the menus on entities, intents and links offer

#ChangeTheSiteOnMench

### Make an app without code

Say in one intent what the page of an app shows, and the app is there: a form people fill in, a list of what they wrote, its columns and its buttons.

1. Make an entity for the app, with its name and its picture, and have an administrator place it under Apps.
2. Write its form: an intent for each thing it asks, each leading to the next.
3. Write an intent that references the app behind App Page, and says the rest on lines of its own.

Whoever may read that intent may open the app. What is filled in there is an intent of whoever wrote it, kept to the project they choose. It can be a task of somebody at once, or go to an AI model. Supplies works this way: #ShowTheSuppliesOrdered is all there is to its page.

#MakeAnAppWithoutCode @AppPage

## Read the rules Mench works by

Every rule Mench is built by, and every instruction it gives an AI model, is an intent. The site reads them and does as they say, so making Mench better can be as small as editing an intent. All of them stand under #RunMenchFromItsOwnIntents.

#ReadTheRulesMenchWorksBy
