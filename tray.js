// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names an entity, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     entities   { handle, name, cover, bio, under: [[the handle of the entity it stands under, its place there, what that link says]], named }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other
     links     [the entity it stands under, the entity, its place, what the link says]: two entities the ledger holds already
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by what it names.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // a folder of a connected account, as a thing a connection brings in (apps/3900164.pmsmodel.js)
    { handle: 'PMSFolderProfile', name: 'Folder {Profile}', cover: '📁', named: 'Profile', under: [['DynamicProfiles', 930]], bio: 'What a connected account holds about a folder of its files.' },
    { handle: 'PMSFolders', name: 'Folders', cover: '📁', under: [['PMSObjects', 31], ['DynamicSources'], ['PMSFolderProfile']], bio: 'The folder of a connected account whose documents {Knowledge} can keep in step. Read lets {Knowledge} read what is in it, once you add it there. Nothing in it is changed, and no other folder is read.' },
    // an app that has no code of its own: what its page shows is said by an intent (saidapp.js)
    { handle: 'AppPage', name: '{App} Page', cover: 'far fa-table-layout', named: 'apps', under: [['NewNoteAdd', 7]], bio: 'The page of {an app}, said in {an intent}.\n{An intent} that references this, with {an app} after it on the same line, says what the page of that {app} shows: its {form}, what it lists, in which columns, and which buttons it has, each on a line of its own that begins with one of the {entities} under this. No code is needed. The title of the {intent} and its other words stand over the page. Whoever may read the {intent} may open the {app}, and is shown what they may read. It counts where {an administrator}, or whoever made the {entity} of the {app}, was the last to write it. The {app} is {an entity} under {Apps}, and stands among the tabs of another {app} once it is placed there.' },
    { handle: 'AppForm', name: 'Form of {an App}', cover: 'far fa-input-text', under: [['AppPage', 1]], bio: '{A form} on the page of {an app}.\nWrite the {intent} it begins with after this reference, on the same line. What {a member} fills in becomes one {intent} of theirs, kept to the {space} they choose, that leads to each {step} with what was given there. {A step} asks what it references asks: a number, a text, a date, a web address, one or several of its answers. {A step} that asks for a text and references {an entity} with others under it has one of them picked. {A step} that asks nothing is a heading.' },
    { handle: 'AppLists', name: 'What {an App} Lists', cover: 'far fa-list', under: [['AppPage', 2]], bio: 'What the page of {an app} lists.\nWrite {an entity} after this reference, on the same line. The {intents} that reference that {entity} are listed, the newest first, each to whoever may read it. Without this, the {app} lists what was written with its {form}.' },
    { handle: 'AppColumns', name: 'Columns of {an App}', cover: 'far fa-table-columns', under: [['AppPage', 3]], bio: 'The columns of what {an app} lists.\nWrite them after this reference, on the same line, in their order, each with the words it is called by behind it. {A step} of the {form} shows what was given there, and a heading adds up what was given under it. {An entity} shows what the {intent} says of it: the value behind it, or those of the {entities} under it that the {intent} references. The writer and the time of {a chain} show who wrote the {intent}, and when. Where the first is no {step} of the {form}, each line opens with the title of its {intent}.' },
    { handle: 'AppButtons', name: 'Buttons of {an App}', cover: 'far fa-arrow-pointer', under: [['AppPage', 4]], bio: 'What else opens from the page of {an app}.\nWrite {intents} and {apps} after this reference, on the same line, each with the words of its button behind it.' },
    { handle: 'AppAdds', name: 'What {an App} Adds', cover: 'far fa-circle-plus', under: [['AppPage', 5]], bio: 'What {an app} adds to each {intent} written with its {form}.\nWrite the references after this one, on the same line. With what makes {an intent} {a task}, and who it is given to, each becomes {a task} of theirs. With {an AI model}, that {model} answers each. A due date is written as so many days after the day the {form} is filled in.' },
    { handle: 'LinesOfAnAppShown', name: 'Lines of {an App} Shown at Once', cover: 'far fa-hashtag', under: [['IntentLimits', 42, '100']], bio: 'How many lines {an app} whose page is said in {an intent} shows at once. More follow as one goes down the list.' },
    { handle: 'ChoicesOfAListInAForm', name: 'Choices of a List in {a Form}', cover: 'far fa-hashtag', under: [['IntentLimits', 43, '500']], bio: 'How many {entities} of a list {a step} of {a form} lets one pick from, on the page of {an app}.' },
    // the pictures other companies serve, copied into the site's own storage (pictures.js)
    { handle: 'PicturesFromElsewhere', name: 'Pictures From Elsewhere', cover: 'far fa-images', under: [['MENCHPlatform', 60]], bio: 'The companies whose pictures are copied into the storage of the {site}, so that nobody who looks at one is sent there, and it stays when it is taken down there. Each stands here with its addresses. Place another here, and its pictures are copied too.' },
    { handle: 'JobPictures', name: 'Copy Pictures Here', cover: 'far fa-image', under: [['BackgroundJobs', 23]], bio: 'The work of the {loop} #KeepThePicturesWeShow.' },
    { handle: 'RecordsLookedUpAtOnce', name: 'Records Looked Up at Once', cover: 'far fa-hashtag', under: [['AskingLimits', 48, '40']], bio: 'How many {reservations}, {listings}, people, {tasks} or dates {an AI model} is given at the most when it looks them up on {Mench}. It is told how many more there are.' },
    { handle: 'NightsLookedUpAtOnce', name: 'Nights Looked Up at Once', cover: 'far fa-hashtag', under: [['AskingLimits', 49, '31']], bio: 'How many nights {an AI model} may ask about at once when it looks for free ones.' },
  ],
  /** @type {any[][]} */ links: [
    ['PMSFolderProfile', 'PMSTitle', 1],
    ['PicturesFromElsewhere', 'Cloudinary', 1, 'res.cloudinary.com'], ['PicturesFromElsewhere', 'Google', 2, 'google.com gstatic.com googleusercontent.com'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // Supplies has no code of its own any more: its page is said in an intent (saidapp.js)
    { intent: 'OrderSuppliesForAHome', was: '- Each order is an intent the people of the project read. You see your own orders, and whoever runs the project sees all of them.', now: '- Each order is {an intent} the people of the {space} read. All of them stand in a list under the {form}: which home, when it comes, how many things, who ordered it and when. Find one by a word, and put the list in the order you like.\n- What the page shows is said in {an intent} as well: its {form}, and the columns of its list. Change that, and the page follows.' },
    // only an app with a view stands in a left menu
    { intent: 'ChooseYourMenu', was: 'An app can stand in a menu with', now: 'To be in a menu {an app} needs {a view}, something to open: {a connector}, {a skill} or {a loop} alone has none. {An app} can stand there with' },
    { handle: 'LeftMenu', was: 'its entries and its buttons, in order.', now: 'its entries and its buttons, in order. An entry is {an app} with {a view}, something to open: {a connector}, {a skill} or {a loop} alone is in no menu.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    { intent: 'WorkInGitHub', by: '', was: `When an AI may act through a connection to GitHub. An action whose line is taken out is not offered.

repositories: Every repository the connection reaches, the most recently pushed first, with its default branch and whether it may be written to.
files: The files of a repository, each with its size in bytes. Ask for a folder when the repository is large.
  repository: its owner and name, as owner/name
  under: only the files under this folder
  branch: a branch, a tag or a commit: the default branch unless said
read_file: What a file holds. A long file is given {{lines}} lines at a time: ask for the next lines with from and to. Each line is given as it is, so that a passage can be quoted exactly when a change is proposed.
  repository: as owner/name
  path: the file
  branch: a branch, a tag or a commit: the default branch unless said
  from: the first line to read, from 1
  to: the last line to read
search_code: Where words are found in a repository's default branch: the files, with the passage around each find. GitHub allows ten searches a minute.
  repository: as owner/name
  words: what to look for
commits: The newest commits of a branch: what each says, who made it and when.
  repository: as owner/name
  branch: the default branch unless said
  path: only commits that changed this file or folder
  limit: how many, newest first: 15 unless said, 50 at most
commit: One commit: what it says and what it changed in each file.
  repository: as owner/name
  id: the id of the commit
branches: The branches of a repository, and the commit each is at.
  repository: as owner/name
pull_requests: The pull requests of a repository, the most recently changed first.
  repository: as owner/name
  state: open, closed or all: open unless said
pull_request: One pull request: what it says, whether it can be merged, and what it changes in each file.
  repository: as owner/name
  number: its number
commit_changes: Make one commit that changes, adds or deletes files. Read a file before changing it, and change it by passages: never send a whole file back to change a part of it.
  repository: as owner/name
  says: what the commit says: one line, then a blank line and more if needed
  changes: a list. Each names a "path" and gives either "find" (a passage of the file as it stands, quoted exactly and found once) with "replace" (what takes its place), or "content" (the whole of a new file), or "delete": true
  branch: the branch to commit to: the default branch unless said. One that does not exist yet is made
  from: for a new branch: the branch it starts from, the default branch unless said
open_pull_request: Open a pull request from one branch into another.
  repository: as owner/name
  from: the branch that holds the changes
  title: what it is called
  into: the branch it would be merged into: the default branch unless said
  says: what it is about
merge_pull_request: Merge an open pull request into its branch.
  repository: as owner/name
  number: its number
  method: merge, squash or rebase: merge unless said`, now: 'When {an AI model} may act through {a connection} to {GitHub}.\n\nEach {intent} below is one thing {an AI model} can do in {GitHub}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { intent: 'WorkInRender', by: '', was: `When an AI may act through a connection to Render. An action whose line is taken out is not offered.

services: Every service of the account, with what it is, where it runs, what it is built from and whether it is suspended.
service: One service as it stands now, with its newest deploy.
  service: its name or its id
deploys: The newest deploys of a service: what started each, the commit, how it ended and when.
  service: its name or its id
  limit: how many, newest first: 10 unless said, 50 at most
logs: The newest lines of a service's log. Ask for a narrow stretch and for the words you are looking for: a log is long.
  service: its name or its id
  minutes: how far back to look: 60 unless said, 10080 at most
  says: only lines that hold these words
  type: app, build or request
  level: error, warning, info or debug
  limit: how many lines, newest first: 50 unless said, 100 at most
environment_names: The names of a service's environment variables. Their values are never read: nobody is told them here, you included.
  service: its name or its id
deploy: Build and deploy a service again, from the newest commit of its branch or from the one you name.
  service: its name or its id
  commit: the full id of a commit of its branch: its newest unless said
  clear_cache: true to build without what earlier builds kept
restart: Restart a service as it is deployed now, without building it again.
  service: its name or its id
rollback: Put an earlier deploy of a service back in place. Its branch is not changed, and it goes on deploying by itself if it did.
  service: its name or its id
  deploy: the id of an earlier deploy of it, from "deploys"
cancel_deploy: Stop a deploy that is still under way.
  service: its name or its id
  deploy: the id of the deploy: the newest one unless said
suspend: Suspend a service: it stops answering until it is resumed. Nothing of it is deleted.
  service: its name or its id
resume: Resume a service that was suspended.
  service: its name or its id`, now: 'When {an AI model} may act through {a connection} to {Render}.\n\nEach {intent} below is one thing {an AI model} can do in {Render}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { intent: 'WorkInGoogleCalendar', by: '', was: `When an AI may act through a connection to Google Calendar. An action whose line is taken out is not offered.

list_events: The events of the calendars, from one day to another, earliest first: each with its id, when it starts and ends, where, and who is invited. A time is by the clock of the member's own calendar.
  from: the first day, as 2026-12-24
  to: the last day, as 2026-12-31
  words: only the events that hold these words
add_event: Propose an event. It is NOT added: it waits on your answer until the member approves it. Look at the days first with list_events, and say when something else is there at that time.
  title: what it is called
  start: when it starts: 2026-12-24 15:30, or 2026-12-24 alone for a whole day
  end: when it ends, written the same way: an hour later unless said
  place: where it is
  words: what it is about, as plain text
  guests: whom to invite, by their email addresses. Google does not email them
  calendar: the name of the calendar: the member's own unless said
change_event: Propose a change to an event. It is NOT changed until the member approves it. Say only what changes.
  event: the id of the event, as list_events gives it
  title: its new title
  start: when it starts now
  end: when it ends now
  place: where it is now
  words: what it is about now: these words replace the ones before
  guests: everyone invited now, by their email addresses
remove_event: Propose to remove an event. It is NOT removed until the member approves it.
  event: the id of the event, as list_events gives it`, now: 'When {an AI model} may act through {a connection} to {Google} {Calendar}.\n\nEach {intent} below is one thing {an AI model} can do in {Google} {Calendar}, once its {member} connected an account and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { intent: 'WorkInGmail', by: '', was: `When an AI may act through a connection to Gmail. An action whose line is taken out is not offered.

search_mail: The emails of the mailbox that match, newest first: each with its thread, who sent it, to whom, its subject, when, and its first words.
  words: what to look for, as in Gmail's own search box: from:ann@x.com, subject:keys, is:unread, newer_than:7d, or plain words
  limit: how many, newest first: 10 unless said, 25 at most
read_thread: Every email of a thread, oldest first, with what each says (the part it quotes left out).
  thread: the id of a thread, as search_mail gives it
send_email: Propose an email from this mailbox. It is NOT sent: it waits on your answer until the member approves it. Read the thread first when you answer one.
  to: who it goes to: one address or a list
  cc: who is copied
  subject: its subject: for a reply, the thread's own unless said
  body: what it says, as plain text, signed as the mailbox's owner would sign it
  thread: to answer a thread: its id, as search_mail gives it`, now: 'When {an AI model} may act through {a connection} to {Gmail}.\n\nEach {intent} below is one thing {an AI model} can do in {Gmail}, once its {member} connected a mailbox and allows it: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.' },
    { intent: 'LetAnAIModelActForYou', was: 'An AI model that answers you can look things up in the apps you connected.', now: '{An AI model} that answers you can look things up in the {apps} you connected, and in {Mench} itself: who arrives, which nights are free, which {tasks} are open, what stands in your {calendar}. In {Mench} it only reads, only what you can open, and only where nobody else reads the answer.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // what an AI model may do through an app, an intent for each (skills.js, actions)
    { key: 'SeeEveryRepository', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See every repository {a connection} reaches, the newest work first', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Every repository the connection reaches, the most recently pushed first, with its default branch and whether it may be written to.` },
    { key: 'SeeTheFilesOfARepository', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See which files a repository holds', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `The files of a repository, each with its size in bytes. Ask for a folder when the repository is large.

repository: its owner and name, as owner/name
under: only the files under this folder
branch: a branch, a tag or a commit: the default branch unless said` },
    { key: 'ReadAFileOfARepository', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Read a file of a repository, so a change can quote it exactly', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `What a file holds. A long file is given {{lines}} lines at a time: ask for the next lines with from and to. Each line is given as it is, so that a passage can be quoted exactly when a change is proposed.

repository: as owner/name
path: the file
branch: a branch, a tag or a commit: the default branch unless said
from: the first line to read, from 1
to: the last line to read` },
    { key: 'FindWordsInTheCode', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Find where words stand in the code of a repository', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Where words are found in a repository's default branch: the files, with the passage around each find. GitHub allows ten searches a minute.

repository: as owner/name
words: what to look for` },
    { key: 'SeeTheNewestCommits', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See what changed in a repository lately', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `The newest commits of a branch: what each says, who made it and when.

repository: as owner/name
branch: the default branch unless said
path: only commits that changed this file or folder
limit: how many, newest first: 15 unless said, 50 at most` },
    { key: 'SeeWhatOneCommitChanged', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See what one commit says, and what it changed', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `One commit: what it says and what it changed in each file.

repository: as owner/name
id: the id of the commit` },
    { key: 'SeeTheBranchesOfARepository', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See the branches of a repository', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `The branches of a repository, and the commit each is at.

repository: as owner/name` },
    { key: 'SeeThePullRequests', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'See which pull requests a repository has', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `The pull requests of a repository, the most recently changed first.

repository: as owner/name
state: open, closed or all: open unless said` },
    { key: 'ReadOnePullRequest', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Read one pull request, and whether it can be merged', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `One pull request: what it says, whether it can be merged, and what it changes in each file.

repository: as owner/name
number: its number` },
    { key: 'CommitAChangeOnceApproved', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Commit a change to a repository, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Make one commit that changes, adds or deletes files. Read a file before changing it, and change it by passages: never send a whole file back to change a part of it.

repository: as owner/name
says: what the commit says: one line, then a blank line and more if needed
changes: a list. Each names a "path" and gives either "find" (a passage of the file as it stands, quoted exactly and found once) with "replace" (what takes its place), or "content" (the whole of a new file), or "delete": true
branch: the branch to commit to: the default branch unless said. One that does not exist yet is made
from: for a new branch: the branch it starts from, the default branch unless said` },
    { key: 'OpenAPullRequestOnceApproved', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Open a pull request, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Open a pull request from one branch into another.

repository: as owner/name
from: the branch that holds the changes
title: what it is called
into: the branch it would be merged into: the default branch unless said
says: what it is about` },
    { key: 'MergeAPullRequestOnceApproved', by: '', after: 'WorkInGitHub', refs: ['GitHub', 'PMSActions'], title: 'Merge a pull request, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {GitHub}.',
      words: `Merge an open pull request into its branch.

repository: as owner/name
number: its number
method: merge, squash or rebase: merge unless said` },
    { key: 'SeeEveryServiceAtRender', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'See every service of an account at {Render}', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Every service of the account, with what it is, where it runs, what it is built from and whether it is suspended.` },
    { key: 'SeeOneServiceAtRender', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'See how one service at {Render} stands, with its newest deploy', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `One service as it stands now, with its newest deploy.

service: its name or its id` },
    { key: 'SeeHowTheDeploysWent', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'See how the newest deploys of a service went', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `The newest deploys of a service: what started each, the commit, how it ended and when.

service: its name or its id
limit: how many, newest first: 10 unless said, 50 at most` },
    { key: 'ReadTheLogOfAService', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Read the lines of a log that matter', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `The newest lines of a service's log. Ask for a narrow stretch and for the words you are looking for: a log is long.

service: its name or its id
minutes: how far back to look: 60 unless said, 10080 at most
says: only lines that hold these words
type: app, build or request
level: error, warning, info or debug
limit: how many lines, newest first: 50 unless said, 100 at most` },
    { key: 'SeeWhichVariablesAServiceHas', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'See which environment variables a service has, and never what they hold', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `The names of a service's environment variables. Their values are never read: nobody is told them here, you included.

service: its name or its id` },
    { key: 'DeployAServiceOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Deploy a service again, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Build and deploy a service again, from the newest commit of its branch or from the one you name.

service: its name or its id
commit: the full id of a commit of its branch: its newest unless said
clear_cache: true to build without what earlier builds kept` },
    { key: 'RestartAServiceOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Restart a service, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Restart a service as it is deployed now, without building it again.

service: its name or its id` },
    { key: 'PutAnEarlierDeployBackOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Put an earlier deploy back, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Put an earlier deploy of a service back in place. Its branch is not changed, and it goes on deploying by itself if it did.

service: its name or its id
deploy: the id of an earlier deploy of it, from "deploys"` },
    { key: 'StopADeployOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Stop a deploy that is under way, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Stop a deploy that is still under way.

service: its name or its id
deploy: the id of the deploy: the newest one unless said` },
    { key: 'SuspendAServiceOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Suspend a service, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Suspend a service: it stops answering until it is resumed. Nothing of it is deleted.

service: its name or its id` },
    { key: 'ResumeAServiceOnceApproved', by: '', after: 'WorkInRender', refs: ['Render', 'PMSActions'], title: 'Resume a suspended service, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Render}.',
      words: `Resume a service that was suspended.

service: its name or its id` },
    { key: 'SeeTheEventsOfSomeDays', by: '', after: 'WorkInGoogleCalendar', refs: ['GoogleCalendar', 'PMSActions'], title: 'See the events between two days', when: 'When {an AI model} works through {a connection} to {Google} {Calendar}.',
      words: `The events of the calendars, from one day to another, earliest first: each with its id, when it starts and ends, where, and who is invited. A time is by the clock of the member's own calendar.

from: the first day, as 2026-12-24
to: the last day, as 2026-12-31
words: only the events that hold these words` },
    { key: 'AddAnEventOnceApproved', by: '', after: 'WorkInGoogleCalendar', refs: ['GoogleCalendar', 'PMSActions'], title: 'Add an event, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Google} {Calendar}.',
      words: `Propose an event. It is NOT added: it waits on your answer until the member approves it. Look at the days first with "list_events", and say when something else is there at that time.

title: what it is called
start: when it starts: 2026-12-24 15:30, or 2026-12-24 alone for a whole day
end: when it ends, written the same way: an hour later unless said
place: where it is
words: what it is about, as plain text
guests: whom to invite, by their email addresses. Google does not email them
calendar: the name of the calendar: the member's own unless said` },
    { key: 'ChangeAnEventOnceApproved', by: '', after: 'WorkInGoogleCalendar', refs: ['GoogleCalendar', 'PMSActions'], title: 'Change an event, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Google} {Calendar}.',
      words: `Propose a change to an event. It is NOT changed until the member approves it. Say only what changes.

event: the id of the event, as "list_events" gives it
title: its new title
start: when it starts now
end: when it ends now
place: where it is now
words: what it is about now: these words replace the ones before
guests: everyone invited now, by their email addresses` },
    { key: 'RemoveAnEventOnceApproved', by: '', after: 'WorkInGoogleCalendar', refs: ['GoogleCalendar', 'PMSActions'], title: 'Remove an event, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Google} {Calendar}.',
      words: `Propose to remove an event. It is NOT removed until the member approves it.

event: the id of the event, as "list_events" gives it` },
    { key: 'FindEmailsInAMailbox', by: '', after: 'WorkInGmail', refs: ['Gmail', 'GoogleWorkspace', 'PMSActions'], title: 'Find the emails that match what is looked for', when: 'When {an AI model} works through {a connection} to {Gmail}.',
      words: `The emails of the mailbox that match, newest first: each with its thread, who sent it, to whom, its subject, when, and its first words.

words: what to look for, as in Gmail's own search box: from:ann@x.com, subject:keys, is:unread, newer_than:7d, or plain words
limit: how many, newest first: 10 unless said, 25 at most` },
    { key: 'ReadEveryEmailOfAThread', by: '', after: 'WorkInGmail', refs: ['Gmail', 'GoogleWorkspace', 'PMSActions'], title: 'Read every email of a thread', when: 'When {an AI model} works through {a connection} to {Gmail}.',
      words: `Every email of a thread, oldest first, with what each says (the part it quotes left out).

thread: the id of a thread, as search_mail gives it` },
    { key: 'SendAnEmailOnceApproved', by: '', after: 'WorkInGmail', refs: ['Gmail', 'GoogleWorkspace', 'PMSActions'], title: 'Send an email, once its {member} says yes', when: 'When {an AI model} works through {a connection} to {Gmail}.',
      words: `Propose an email from this mailbox. It is NOT sent: it waits on your answer until the member approves it. Read the thread first when you answer one.

to: who it goes to: one address or a list
cc: who is copied
subject: its subject: for a reply, the thread's own unless said
body: what it says, as plain text, signed as the mailbox's owner would sign it
thread: to answer a thread: its id, as search_mail gives it` },
    { key: 'LookIntoMench', by: '', after: 'ActOnlyWithApproval', refs: ['AIActions'], title: 'Look into {Mench} itself, as the {member} who asks and no further', when: 'What {an AI model} may look up here, with nothing to connect.',
      words: `Nobody has to connect {Mench}: {an AI model} may look up what its {member} can open here, and change nothing. It may do so where nobody but that {member} reads the answer. Name one of the {apps} in your {intent}, such as @@Reservations, and it is told at once what it may look up there. {A loop} looks there only where its {intent} names one.

Each {intent} below is one thing it may look up: the words the model is told, and a line for each thing it gives. Edit one, and the next answer goes by it. Delete one, and it is not offered any more.` },
    { key: 'SeeWhoArrivesAndLeaves', by: '', after: 'LookIntoMench', refs: ['Reservations'], title: 'See who arrives, stays and leaves, and in which {listing}', when: 'When {an AI model} is asked about guests or {reservations}, by the {member} whose {listings} they are.',
      words: `The {reservations} of the {listings} this {member} looks after, by day: the {listing}, the guest, when they arrive and leave, how many they are, the status, the {channel}, the total and the confirmation code. Today is said with it, so that "tomorrow" is a day.

by: arriving, leaving, staying or booked: which of their days lies between the two. Arriving unless said
from: the first day, as 2026-12-28: today unless said
to: the last day: the same as the first where only the first is given, and a week from today where neither is
words: part of a guest's name, of the {listing}'s, or a confirmation code
status: booked, all, or one status: booked unless said, which leaves out what was asked for or canceled` },
    { key: 'SeeWhichListingsThereAre', by: '', after: 'LookIntoMench', refs: ['Listings'], title: 'See which {listings} there are, and what each is', when: 'When {an AI model} is asked about homes, by the {member} who looks after them.',
      words: `The {listings} this {member} looks after, each with its name, where it is, how it is built (one home, a unit, a multi-unit), bedrooms, how many it sleeps, its base price, its {channels} and its tags.

words: only the ones whose name, place, kind, tag or {channel} holds these words
all: true for the ones that are not active any more too` },
    { key: 'SeeWhichNightsAreFree', by: '', after: 'LookIntoMench', refs: ['Listings', 'MultiCalendar'], title: 'See which nights of which {listing} are free', when: 'When {an AI model} is asked what is empty, by the {member} who looks after the {listings}.',
      words: `Which {listings} are free on which nights, the ones with the most free nights first, and how many of the others are booked or blocked. A night is free where no guest sleeps there and nobody blocked it. Its price stands with the pricing app and is not known here.

from: the first night, as 2026-12-31
to: the day after the last night, as 2027-01-02: one night unless said
words: only the {listings} whose name holds these words` },
    { key: 'FindSomebody', by: '', after: 'LookIntoMench', refs: ['people'], title: 'Find a guest, an owner or somebody who works there', when: 'When {an AI model} is asked about a person, by the {member} whose {listings} they stayed at, own or look after.',
      words: `The people of the {listings} this {member} looks after whose name holds the words: who each is, where they are from, how many {reservations} they had and how many {listings} are theirs. An email, a phone number and an address are never told: say that they stand in {People}.

words: a name, or part of one
who: guest, owner or staff: everybody unless said` },
    { key: 'SeeWhatIsToBeDone', by: '', after: 'LookIntoMench', refs: ['tasks'], title: 'See which {tasks} are open, and whose they are', when: 'When {an AI model} is asked what is to be done, by the {member} whose {tasks} they are.',
      words: `The {tasks} of this {member} and of the {spaces} they are in, by the day each is due: what it is called, its status, whom it is given to, its {space} and its address. One that is late says so.

state: open, done, all, or one status: open unless said
words: only the ones whose title or {space} holds these words
of: only the ones given to somebody of this name
from: only the ones due on this day or later, as 2026-12-28
to: only the ones due on this day or before` },
    { key: 'SeeWhatTheCalendarHolds', by: '', after: 'LookIntoMench', refs: ['calendar'], title: 'See what the {calendar} holds between two days', when: 'When {an AI model} is asked when something is, or whether somebody is free, by the {member} whose {calendar} it is.',
      words: `Everything with a day in the {calendar} of this {member}: the events of the calendars they connected, and every {intent} and {task} of theirs that has a date. Each with its day, its time, what it is called and what the day says of it.

from: the first day, as 2026-12-28: today unless said
to: the last day, four months later at the most: a week from today where neither is given` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // what the page of Supplies shows (saidapp.js), and how anybody makes such an app
    { key: 'ShowTheSuppliesOrdered', title: 'Order supplies, and see every order', words: '@@AppPage @@SupplyOrders\n@@AppForm ##SupplyOrderForm\n@@AppColumns ##SupplyOrderProperty Home, ##SupplyOrderDelivery Delivery, ##SupplyOrderItems Items, @@ChainUserCreator Ordered by, @@ChainTime Ordered' },
    { key: 'MakeAnAppWithoutCode', after: 'ChangeTheSiteOnItsLedger', title: 'Make {an app} without code', words: "Say in one {intent} what the page of {an app} shows, and the {app} is there: {a form} people fill in, a list of what they wrote, its columns and its buttons.\n\n1. Make {an entity} for the {app}, with its name and its picture, and have {an administrator} place it under {Apps}.\n2. Write its {form}: {an intent} for each thing it asks, each leading to the next.\n3. Write {an intent} that references the {app} behind {App} Page, and says the rest on lines of its own.\n\nWhoever may read that {intent} may open the {app}. What is filled in there is {an intent} of whoever wrote it, kept to the {space} they choose. It can be {a task} of somebody at once, or go to {an AI model}. {Supplies} works this way: ##ShowTheSuppliesOrdered is all there is to its page.", refs: ['AppPage'] },
    { key: 'KeepThePicturesWeShow', by: '', title: 'Keep the pictures we show', words: "Where the picture of {an entity} is served by another company, it is copied into the storage of the {site}, and the {entity} shows the copy. So nobody who looks at it is sent to that company, and it stays when it is taken down there. Which companies these are, @@PicturesFromElsewhere says.\n\n@@Loops 600\n@@JobPictures", after: 'WatchWhatMenchDoesByItself' },
    { key: 'PinOnlyAppsWithAView', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'LeftMenu', 'apps'],
      title: 'Pin only {apps} with {a view} to {a left menu}, so every entry of it opens something',
      words: 'Whenever {an app} can come into {a left menu}, in whatever way.\n\n{An app} has one function or several: {a connector}, {a view}, {a skill}, {a loop}. {A view} is something to open, so only {an app} that has one stands in {a left menu}, {a member}\'s or {a site}\'s. One without is not offered there, cannot be pinned, and is not shown where a menu still holds it. {An app} that opens on {an intent} or {an entity} stands there with that one.\nShervin, 27 December 2026: "only {apps} with the view function are allowed to be pinned to the {left menu}"' },
  ]
};
