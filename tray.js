// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* Shervin, 22 December 2026: "Every single note and source must be on-chain and not referenced in the codebase ... Everything,
   at all times, is consistently referenced on-chain and controlled by the data that's on-chain."

   So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]] }
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     changes   { handle, was, now }: words of a source's description that this change of the code makes untrue, said anew where it still says them
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     notes     any other note the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are sources, each on a line of its own; `leads` the notes it leads to; `after` the note that is to lead to it.
               In the words @@Name is a reference to a source and ##Name to a note; a sign written once is that sign and nothing more

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @RequireMemberApps where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /** In whose name they are written: 'Shervin' once he has read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[] }[]} */ sources: [
    // The journeys people depend on, as test cases (Shervin, 22 December 2026, 1:27 pm; apps/3904955.journeys.js), above the others
    { handle: 'TestJourneys', name: 'What People Do Here', cover: 'far fa-person-walking', bio: 'What people come here to do, gone through from end to end. What is tried is taken back at once: nobody sees it, and nothing is sent.', under: [['TestCases', 1]] },
    { handle: 'TestSignIn', name: 'A member can sign in', cover: 'far fa-right-to-bracket', bio: 'A code is asked for as an administrator, and handed to this case in place of an email. A wrong one has to be refused, the right one taken, also by a server that started after it was asked for, and the page has to know who came.', under: [['TestJourneys', 1]] },
    { handle: 'TestJoin', name: 'Somebody new can join', cover: 'far fa-user-plus', bio: 'An address nobody has gets a code, and an account is made with it. The account is taken back at once.', under: [['TestJourneys', 2]] },
    { handle: 'TestPublish', name: 'A note can be published', cover: 'far fa-pen', bio: 'Whoever just joined publishes a note that references a source, and both have to be on the ledger. The note is taken back at once.', under: [['TestJourneys', 3]] },
    { handle: 'TestTaskDone', name: 'A task can be given and finished', cover: 'far fa-square-check', bio: 'A task is given to whoever just joined, who sets it to Finished. The task is taken back at once.', under: [['TestJourneys', 4]] },
    { handle: 'TestAIAnswers', name: 'An AI that is asked answers', cover: 'far fa-robot', bio: 'Every answer asked for in the last day, by everybody: how many came, and how soon. Nothing is asked for this case, since an answer is paid for by the member who asks. It fails when most of them did not come.', under: [['TestJourneys', 5]] },
    { handle: 'TestGuestMessages', name: "A guest's message arrives", cover: 'far fa-comment-dots', bio: 'Every message guests wrote in the last day: how long after it was written it was here. It fails when most of those of the last six hours took more than ten minutes.', under: [['TestJourneys', 6]] },
    { handle: 'TestCasesTold', name: 'Told That Test Cases Fail', cover: 'far fa-envelope-circle-check', bio: 'Written when administrators were told by email that test cases fail, and taken back when they were told that all is well: so nobody is told twice. Its value says which cases. One of the hidden types.', under: [['HiddenTransaction']] }
  ],
  /** @type {any[][]} */ links: [
    // the order a member gave the teams at the top of their list is said on their own page and on the team's, to them and to administrators
    // (it stays under @HiddenTransaction; Shervin, 22 December 2026, 5:48 pm: "to see if ... those orders are recorded on-chain")
    ['Followers', 'TeamOrder'], ['Followings', 'TeamOrder']
  ],
  /** @type {{ handle: string, was: string, now: string }[]} */ changes: [
    { handle: 'JobTestCases', was: 'Nothing is written and nothing is sent by the check; when what passes changes, that is kept here.', now: 'When what passes changes, that is kept here. When a case fails, and fails again five minutes later, administrators get one email, and one more once nothing has failed for an hour.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
