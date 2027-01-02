# Use your context with any AI model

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
