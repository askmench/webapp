# Tell every AI model the same context

An AI model is only as good as what it is told, and most apps keep what you told them for one model. On Mench your context is your own intents and entities, told to every model you connect in the same way. Change models, or ask several, without starting again.
What a model is told follows what your intent references: an entity brings what is known of it, and an intent brings every intent it leads to. Nothing else is told, nothing is spent on choosing, and every answer says what it was told.

[@WhatAnAIModelIsTold](https://s3foundation.s3.us-west-2.amazonaws.com/m/418e7cd7b2a275fcaeb1b2403c13328ed4e6e0c7658809dc446f1030ac57f612.mp4) A central white circle with a symbol, connected by lines to multiple yellow squares with symbols and a blue circle with text at the bottom.

#TellEveryAIModelTheSameContext @WhatAnAIModelIsTold @ContextManagement

## Build your context once

Write an intent that references what it is about: a project, a home, a product, yourself. From then on it goes with every intent that references the same entity, and what you write about yourself goes with every question of yours. Documents, web pages and the conversations you had elsewhere are added the same way.

@ContextBuild:

- **My Data** (@MyData): Bring your conversations, memory and project documents in from ChatGPT, Claude, Gemini, Grok and other AI services, and take what you have on Mench out in a shape they read. What another service remembers of you is offered as lines, and you tick the ones to keep. What you bring in is written as intents only you and administrators can open, and the file is kept in your Drive.
- **Distill** (@Distill): Point it at a conversation, a document, a web page or words you paste, and one of your models breaks it into facts, decisions, tasks and open questions. You tick what to keep: each kept piece is an intent of yours about the entity you say, and leads back to what was read. It also names the people, places and things in it: tick one, and it is the entity Mench has of it already or a new one, and what you keep references it.
- **Knowledge** (@Knowledge): A PDF, a file of Word, Excel or PowerPoint, a text file or a web address becomes an intent about the entity you add it to, split into parts. An AI model is told it when an intent references that entity, the parts that share words with the question first. A page from a web address is read again when you ask for it. The documents of a GitHub repository or of a folder of Google Drive you connected stay in step by themselves.

#BuildYourContextOnce

## Choose what each AI model is told

Reference an entity in your intent and the model is told of it; leave it out and it is not. Of an entity it is told the intents that reference it, not the ones that entity wrote. Of a project it is told those of the projects under it too, as far as there is room. What you keep private is told only for an intent that is as private. Over the box where you ask, and under the words of a new intent, stands what the model goes by: you, a project, a home. Press the x of one, and nothing of it is told there from then on. Press the plus to add one. Press yourself away, and you ask off the record: nothing about you is told, and nothing is looked up for the answer. Where an intent is not right, say so on it, and what you say is told in its place.

@ContextAssemble:

- **AI Commands** (@AICommands): What an intent references beside its AI models to change how they answer it. Each command is an entity: reference one in an intent and the AI models you asked answer that way, for that intent alone. No word of an intent does this: only these references do.
- **Send Preview** (@SendPreview): Before you publish an intent that asks an AI: which models would answer, what each would be sent beyond your words, how large that is and what it is taken to cost at list price. It is one row of the New window, and the button says the price. To leave something out, take its reference out of your words. No AI is asked and nothing is written until you publish.
- **Context** (@Context): What an AI model is told of an entity or an intent, in the very words it is told. Add to it, say what is not right in it, and see which of it a question would bring.

#ChooseWhatEachAIModelIsTold

## Use your context with any AI model

Ask one model, several, a team of them, or an agent of your own. All are told the same.

@ContextRun:

- **Auto** (@Auto): Reference it in an intent and one model answers: the one fixed rules choose among the AI models you have connected, by what the intent needs, what each model costs and scores, and your budget. Choosing spends no tokens, and the answer says which model was chosen and why. Set how it chooses in AI Settings.
- **All Model Versions** (@AllModelVersions): Reference it in an intent and every version of every AI model you have connected answers, each as a reply of its own, so you can compare them. @TopModels asks only the latest version of each.
- **AI Team** (@AITeam): Each intent this one leads to is a part: one AI answers each, and one draws them together.
- **AI Workflow** (@AIWorkflow): The intents this one leads to are steps, done in order.
- **Loops** (@Loops): Intents that run again and again. Reference @Loops on a line of its own, followed by when to run as five cron fields in UTC (minute, hour, day of month, month, day of week): @Loops 0 9 * * * runs every day at 9:00. Each time, the AI models the intent references answer it afresh, shown the whole tree it starts, on its writer's own keys. In place of a time, reference what starts it on a line of its own, such as @WhenAGuestWrites: the AI models are asked each time that happens, and told exactly what did. Starting one is for members who were given it, as Superpowers says. What it does stands on its page in four rows: when, only if, do, ask first (@LoopLines). A loop is in place from the moment it is written: edit it to change what it does or when, or pause it on its own page. Those that Mench keeps for itself say a number of seconds instead.
- **Agents** (@Agents): An agent does one kind of work for whoever asks it, with the apps, the connectors and the skills its own intents name, and asks other agents. Write to one in Messages, or reference it in an intent or a loop: an AI model of yours answers as it, and opens what you may open. What it would change waits for your yes. Members who were given it, as Superpowers says, make one of their own, say what it is for, and choose what it may use and spend.
- **Agent and Loop Notebooks** (@AgentAndLoopNotebooks): An agent or a loop can keep a notebook between its runs: what it did, what it learned, what is pending. Each answer it writes starts from the notebook and hands it back as it should stand. You can read, rewrite or clear it. A loop that references an agent uses the agent's.

#UseYourContextWithAnyAIModel

## Test what your context brings

Put the same question to several models, and see which answer is best and what it cost.

@ContextTest:

- **AI Ranking** (@AIRanking): Several AIs rank the very same things, and one table sums them up.
- **Best Answer** (@BestAnswer): The answer its asker picked as the best of those the AIs gave their intent: it stands here for them. One for each question: picking another moves it. AI Settings adds the picks up for each model, and My Picks routes by them.
- **AI Settings** (@AISettings): Everything about how your AI models work for you, in one place: your budgets and the limits that keep to them, which model answers, what happens when a model cannot, how long it waits before answering, and your guardrails. Under them, the tokens your AI answers took and what they cost at list price, by AI model and version, over the stretch of time you choose.
- **Model Arena** (@ModelArena): An intent answered by several models opens side by side: the answer, tokens, cost and seconds for each, with the names hidden until you pick the best if you choose. Reference AI Review and one model checks another's answer; reference AI Consensus and one answer says where they agree and where they differ.

#TestWhatYourContextBrings

## Share your context, and what came of it

With your projects, with the AI agents you use elsewhere, or with everyone. You can also take all of it along, as one file that any AI model reads.

@ContextShare:

- **API** (@API): Read and write Mench from your own code. Make a key, send it with a request, and everything the site does with entities and intents is yours to do: this page lists every endpoint, and /api.md says the same to any AI or bot. Making a key is for members who were given it, as Superpowers says.
- **Project Context** (@ProjectContext): What everybody who works in a project builds of it together: an intent that references it, or is kept to it, is told to the AI models of every member who asks about it, by the same limits that say who reads it. What the projects under it hold is told with it, as far as there is room.
- **Context Server** (@ContextServer): Claude, ChatGPT and other AI models you connect from outside Mench are given the context of whatever they name, as an AI model on Mench is told it. Of what is not open to everyone they are given only what you turn on: your own intents, a project, a line for each of your connections, for every app or for one of them. A line they send back waits until you say yes.
- **Share Results** (@ShareResults): Share a chat, an answer or a whole run with only you, a project, named people, whoever has its link or everyone, with or without the context behind it. A link opens it to somebody with no account until you take it back, and any copy can be kept as a Word file or a PDF. What you share is a copy of your own: what it was made from stays as it was, and a shared copy never carries private context or words somebody else wrote for a few.

#ShareYourContext

## Guide AI with goals, rules, skills and loops

Four things guide an AI model, and anything on Mench can have them: an agent, a project, a person, a home, a city.

- A goal says what to reach and by when, with the numbers that show how far it is.
- A rule says what must always or never happen. It beats everything else an AI model is told.
- A skill says how something is done.
- A loop says when it is done by itself.

Each is an intent. Everybody writes goals. Rules, skills and loops are written by members who were given it, as Superpowers says. Write one on the page of what it is for, under Context, and every AI model and every agent that deals with it goes by it. Nothing is said twice: what is known of a home stands at that home, and whoever is asked about it is told.

What others wrote is there to be adopted, with one press and for as long as you like: an agent, or one rule, skill or loop of theirs, for you or for a project you run. Nothing is copied. Change or leave out any part of an agent: yours counts for you, that of your project for the project, and the shared one for everybody else. Only a rule from above always holds.

Where two rules disagree, the one from above holds: of whoever runs Mench, then of the agent, then of whoever runs the project, then your own.

#GuideAIWithGoalsRulesSkillsAndLoops
