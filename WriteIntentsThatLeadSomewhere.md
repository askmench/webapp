# Write intents that lead somewhere

An intent can lead on to others, and each of those to more. That makes a guide, a form, a course or a decision tree. The page you are reading is one.

#WriteIntentsThatLeadSomewhere

## Write an intent in plain text

This is a whole intent, as it is typed:

How to brew filter coffee
Six steps, about four minutes.
@CoffeeClub
#GrindTheBeans
;@Members

It names a club, leads on to the first step, and opens to members only. When a line opens with an entity, the rest of the line is kept with the link: a date, a price, a caption.
Where plain words are not enough, write Markdown, and it shows:
- `**bold**`, `*italic*`, `~~struck through~~` and `[words](https://an.address)`
- `# A heading`, `- an entry of a list`, `1. a numbered one`, `- [ ] a box` and `> a quote`
- `| a | table |` with a line of dashes under its first row, and three backticks above and below what is to stay as it is

#WriteAnIntentInPlainText @New

## Say what a link means, with one mark in front of a name

A plain # leads on to an intent, and a plain @ names an entity. One character in front of the sign says something else: an answer, a limit, work given to somebody. These are all of them, to an intent and to an entity.

@Ideas:

- **Leads To** (@LeadsTo): An intent leads on to another: a #hashtag on a line of its own. Readers walk from intent to intent along these links.
- **Reply** (@Reply): An intent that answers another in public, written with +# and the hashtag.
- **Warning** (@Warning): An intent that adds context to another or disagrees with it, written with !# and the hashtag.
- **Report** (@Report): A member reported an intent to the moderators, written with ?#. Hidden.
- **Viewed All** (@ViewedAll): Limit: only members who have viewed every intent named with :# can read the intent.
- **Viewed Any** (@ViewedAny): Limit: only members who have viewed at least one of the intents named with ;# can read the intent.
- **Unviewed All** (@UnviewedAll): Limit: nobody who has viewed all the intents named with .# can read the intent.
- **Unviewed Any** (@UnviewedAny): Limit: nobody who has viewed any of the intents named with ,# can read the intent.
- **Intent Unview** (@IntentUnview)
- **Intent Copy** (@IntentCopy)

@Mentions:

- **Mention** (@Mention): An intent names an entity with a plain @Handle.
- **Locate** (@Locate)
- **Admin Entity** (@AdminEntity): An intent names an entity with _@ to let them read it, change its words and manage it, whatever its limits.
- **Block Entity** (@BlockEntity): An administrator blocked an entity from the platform. Hidden.
- **Report Entity** (@ReportEntity): A member reported an entity to the moderators, written with ?@. Hidden.
- **Includes All** (@IncludesAll): Limit: only members under every entity named with :@ can read the intent.
- **Includes Any** (@IncludesAny): Limit: only members under at least one of the entities named with ;@ can read the intent. Naming yourself makes it private.
- **Excludes All** (@ExcludesAll): Limit: nobody who is under all the entities named with .@ can read the intent. Its writer still can, and so can whoever it names with _@.
- **Excludes Any** (@ExcludesAny): Limit: nobody under any of the entities named with ,@ can read the intent. Its writer still can, and so can whoever it names with _@.
- **Entity Include** (@EntityInclude): An intent names an entity with +@ to add them to it, as a task adds the people it is given to: they set its status, check its steps and track time on it, and read it whatever its limits, unless one of them leaves them out. They do not rewrite it. On a step of a form it says what the answer is added to: the number given there is written as said of that entity.
- **Entity Exclude** (@EntityExclude)
- **Entity Notify** (@EntityNotify): An intent names an entity with *@ so that they are notified about it.

#SayWhatALinkMeans

## Join intents into a path

A # name on a line of its own makes that intent the next step. Name several, and the path goes on in each of them. Readers walk it one step at a time, read it whole as a document, or watch it as slides. Two apps walk it: Slide, over its photos and videos, and Discover, on a quiet page.

#JoinIntentsIntoAPath @Documents @presentation @slide @DiscoveryTree

## Let readers choose their way

Reference @SingleChoice and the reader takes one of the intents yours leads to. With @MultipleChoice they take any of them. Each choice leads its own way, as deep as you like, and is kept as a link.

#LetReadersChooseTheirWay @Choose

## Ask for answers, and read them all in one sheet

A step can ask its reader for something, by referencing one of these.

@HumanReplies:

- **Start Form** (@Start): An intent that references @Start is a form: it is where the form begins, and the tree it leads to is the form, opened with @Forms. Also the link written when a member starts filling one in.
- **Single Choice** (@SingleChoice): An intent that references it asks the reader to pick one of the intents it leads to.
- **Multiple Choice** (@MultipleChoice): An intent that references it asks the reader to pick one or more of the intents it leads to.
- **Text Answer** (@TextAnswer): An intent that references it asks the reader to type an answer before going on.
- **File Upload** (@FileUpload): An intent that references it asks the reader to send a photo or a video. Also the name of the upload button.
- **Date Answer** (@DateAnswer): An intent that references it asks the reader for a date.
- **Number Answer** (@NumberAnswer): An intent that references it asks the reader for a number.
- **URL Answer** (@URLAnswer): An intent that references it asks the reader for a web address.
- **Event RSVP** (@EventRSVP)
- **PayPal Pay** (@PayPalPay): An intent that references it is a payment step: the reader pays through PayPal before going on.
- **PayPal Invoice** (@PayPalInvoice): An intent that references it sends the reader a PayPal invoice for the amount it names.
- **To Do** (@ToDo): An intent that references @ToDo is a task: it has a status, people, a due date and steps.
- **Agreement Sign** (@AgreementSign): A form: whoever walks through the intent signs it, with their full name written as a signature or drawn by hand, after agreeing to the terms of signing. The signatures of an intent are kept for its author and its administrators in Agreements.

- @sheet then has a row for every reader and a column for every question.

#AskAndReadEveryAnswer

## Show photos and videos where they belong

A photo or a video is an entity of its own. It shows where your intent references it, the rest of that line is its caption, and several in a row stand together. Camera data is taken out of a photo before it is kept. A picture kept on another site waits for your press, because that site would see that you opened the intent.

#ShowPhotosAndVideosInPlace @Image @Video

## Write in your own language

An intent that is not in English says which language it is in. Mench adds that by itself, without AI. With an AI model connected you can have any open intent translated. The translation is an intent of its own, so nobody pays for the same one twice.

#WriteInYourOwnLanguage @Languages

## Put intents inside an intent

Write an intent's # name in another intent, and it shows inside that intent. On an intent's own page the intents inside it are open. Everywhere else each is one line: press it and it opens where it stands, as deep as you like.
A path shows its steps one at a time. Reference @IntentsOpen or @IntentsClosed in your intent to say otherwise for it. On a phone, hold any name to see who or what it is.

#PutIntentsInsideAnIntent

## Change a date, a number or a setting where you read it

A line such as "@DueDate 2026-12-31 17:00" reads as a person says it: Thu, Dec 31, 2026, 5:00 PM.

Whoever may change the intent presses the value and changes it right there: its writer, whoever it names as its admin with _@, and administrators. A day is chosen in a calendar and a currency in a menu, a number or an address is typed in its place, and a setting such as Required is switched off and on. Only that line changes, and the version before it is kept.

It is the same for every field of a form. What a field holds is said by the data type it stands under, so a field of your own reads and changes this way once you place it under one of @DataTypes.

#ChangeAValueWhereItStands @Editor
