/* What a change sets off (apps/7931624.js): Mench's list decides, and nothing is written without a word about what follows. */
'use strict';
const assert = require('assert'), fs = require('fs'), cp = require('child_process'), path = require('path');
const entities = require('../entities'), setsOff = require('./7931624');
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } };

// Who writes an intent and sets nothing off, each with the reason. A file that writes and is not here has to say what happened: after('When…', { site, me, done })
const SILENT = {
  'publish.js': 'it is the writing itself: whoever called it says what happened', 'apps/3904406.run.js': 'the lines of a loop, set on its page: a condition or a number asks nobody', 'apps/3467924.js': 'an AI model\'s own answer: an answer never asks another model', 'apps/3467924.edits.js': 'what AI models answered takes the limits of the intent it answers: whom it names stays the same',
  'apps/5699954.js': 'what a model read through a connection, kept to its member', 'apps/3287.translate.js': 'an AI model\'s translation', 'skills.js': 'what the site is told by, laid from the tray',
  'apps/3897375.repeats.js': 'the next of a task that repeats: nobody pressed anything for it, so no AI model it names is asked',
  'apps/7686812.js': 'values alone: it refuses an edit that would name anybody else', 'apps/3453406.js': 'a report to the moderators: Messages shows it to them',
  'apps/3900164.js': 'how an app is asked, once somebody connected it first: it names nobody, and whoever waits for it, and whoever may approve one, is told by its own word (WhenAConnectorIsBuilt, WhenAConnectorIsRequested)',
  'apps/3900164.pmsimport.js': 'an import: hundreds at once, and what a guest wrote, and what came in that is new, is told by its own word (WhenAGuestWrites, WhenAnAppBringsSomethingNew)',
  'apps/5707369.a2aout.js': 'an outside agent\'s own answer', 'apps/7663199.js': 'a history brought in from another AI', 'apps/7663199.asked.js': 'what its member asked before, out of that history, for them alone', 'apps/9347229.many.js': 'the law, brought in by whoever runs Mench: it names places and authorities, and nobody who is to be told', 'apps/9347229.found.js': 'what an AI model found that changed in the law, kept to whoever asked, who is told by its answer', 'apps/7691979.checkout.js': 'a loop\'s cleaning, whose people are the ones it had',
  'apps/3900252.ratingsread.js': 'a loop\'s reading of reviews', 'apps/3904406.ties.js': 'the template of messages that went out by themselves, kept to who reads those messages', 'apps/3904406.asks.js': 'what the work of a loop took, kept to whoever has the loop', 'apps/7763693.js': 'the first intent of a site, and the word to its owner', 'apps/3904955.journeys.js': 'a trial, taken back at once',
  'apps/7694820.js': 'parts of a file kept as knowledge', 'apps/7694820.step.js': 'the same, kept up to date', 'apps/7694841.js': 'lines an outside app proposed, kept to their member', 'apps/7694844.js': 'an answer shared as it stands',
  'apps/7694817.js': 'what was read of a text, kept to its member', 'apps/7722704.snap.js': 'ideas kept from a page of the web', 'apps/7722704.story.js': 'the same, of several pages', 'apps/7722704.sites.js': 'a website that is read page by page: for its reader alone', 'apps/7723776.js': 'an intent pinned into a context: no name is added',
  'apps/7704290.js': 'a skill: it names what it is about, and asks nobody', 'apps/5733853.js': 'an invoice', 'apps/43758.js': 'an invoice', 'apps/7687070.js': 'the skill a payroll is made by', 'apps/7687070.sheet.js': 'a payroll\'s own intent: a task of whoever runs its project, who made it or has the loop that did', 'apps/7930782.tasks.js': 'the words of a task that asks for what is overdue, written anew: it is given to the same people', 'apps/7970737.own.js': 'what a project offers its guests: whoever wrote it knows, and guests find it on the page of their stay', 'apps/20326.disputes.js': 'the words of a task the loop keeps are said anew, as the dispute goes on', 'apps/7687070.items.js': 'an amount a payroll pays or takes off: whoever approves it has it among their tasks',
  'apps/7966811.js': 'what somebody answers on the page of a stay: its guest reads it there, and it names nobody',
  'apps/7970733.tasks.js': 'the steps of a task of Listing Studio, written with it: the task itself is told by its own word (WhenATaskIsWritten), and a step names nobody but whoever made it',
  'apps/5699101.leads.js': 'a lead, added by hand or from a list: it names nobody, and stands where the people of its space look for it',
  'apps/5699101.talk.js': 'the talk of an agent with whoever sent a page of Leads: it is read there and in the lead, it asks no other model, and whoever answers for the space is told by name (hear)',
  'apps/7694826.greet.js': 'what an agent says first to somebody who signs in: it is kept to them, and asks nobody',
  'apps/7938657.js': 'what a new app is made of: the steps of its form and what its page shows, which name nobody',
  'apps/9884069.js': 'a goal is a task, whose people are told by its own word (apps/3897375.js); its key results, and one shared for others to begin with, name nobody',
  'apps/6287.updates.js': 'what an update of the site changed, written down by a loop: it names apps, and nobody who is to be told',
  'apps/9884071.js': 'a line on the canvas of a space: it names nobody',
  'apps/3541686.views.js': 'a view of Messages: a tab for its writer or for a space, which names what it finds and tells nobody',
  'apps/7703601.js': 'the pages a space buys its supplies at, a line for each: it names things, and nobody who is to be told',
  'apps/3904406.coding.js': 'what a loop found out about an error and did to it: it is kept to whoever wrote the loop, and names nobody',
  'apps/7756197.js': 'a question with a yes and a no: it names nobody but whoever is asked, and waits for them in At Work, under the loop that asks and in the email of their day'
};
// Who asks an AI, or sends an email, besides the works of server.js
const ASKS = { 'server.js': 1, 'apps/3467924.js': 1, 'apps/3904406.run.js': 'a loop at its time asks the models it names', 'apps/5707369.a2aout.js': 'it is how an agent is asked' };

(async () => {
  const stand = lists => { const was = entities.tree; entities.tree = async () => (lists ? { kids: Object.entries(lists).map(([born, kids]) => ({ born, kids: kids.map(b => ({ born: b })) })) } : null); return () => { entities.tree = was; }; };
  const world = (lists, works) => { const errors = [], back = stand(lists); const s = setsOff({ q: async () => [], made: (w, f) => f(), works, error: l => errors.push(l) }); return { ...s, errors, back }; };
  await test('the works of a list are done in its order, and give back what they did', async () => {
    const did = [], w = world({ whenithappens: ['second', 'first', 'unknownhere'] }, { First: { needs: ['a'], does: x => { did.push('first ' + x.a); return 1; } }, Second: { needs: [], does: () => { did.push('second'); } } });
    assert.deepStrictEqual(await w.after('WhenItHappens', { a: 7 }), { Second: undefined, First: 1 }); assert.deepStrictEqual(did, ['second', 'first 7']); w.back();
  });
  await test('a work that has not what it needs is passed over, and one taken off the list is not done', async () => {
    let ran = 0; const works = { Email: { needs: ['to'], does: () => { ran++; } } }, w = world({ sent: ['email'], other: [] }, works);
    await w.after('Sent', { to: undefined }); await w.after('Other', { to: 1 }); await w.after('NobodyKnows', { to: 1 }); assert.strictEqual(ran, 0); await w.after('Sent', { to: 1 }); assert.strictEqual(ran, 1); w.back();
  });
  await test('one that fails is said, without an address, and the next is done', async () => {
    const w = world({ x: ['bad', 'good'] }, { Bad: { needs: [], does: () => { throw new Error('no answer for ann@example.com'); } }, Good: { needs: [], does: () => 'did' } });
    assert.deepStrictEqual(await w.after('X', {}), { Good: 'did' }); assert.strictEqual(w.errors.length, 1); assert.ok(!/example\.com/.test(w.errors[0])); w.back();
  });
  await test('a Mench that cannot be read undoes nothing that was written', async () => { const w = world(null, {}); assert.deepStrictEqual(await w.after('X', {}), {}); assert.strictEqual(w.errors.length, 1); w.back(); });

  const files = cp.execSync('git ls-files "*.js"; git ls-files -o --exclude-standard "*.js"', { cwd: path.join(__dirname, '..') }).toString().trim().split('\n').filter(f => !/\.test\.js$|^(tools|page|extension|web|db)\/|\.page/.test(f) && fs.existsSync(path.join(__dirname, '..', f)));
  const code = new Map(files.map(f => [f, fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')]));
  await test('whoever writes an intent says what happened, or is silent for a reason', () => {
    const writes = [...code].filter(([, s]) => /\bpub\.(publish|writeOne)\(/.test(s)).map(([f]) => f);
    assert.deepStrictEqual(writes.filter(f => !SILENT[f] && !/\bafter\('When/.test(code.get(f)) && f !== 'server.js'), [], 'these write an intent and say nothing of what follows');
    assert.deepStrictEqual(Object.keys(SILENT).filter(f => f !== 'publish.js' && !writes.includes(f)), [], 'these no longer write: take them out');
  });
  await test('an AI is asked after a write in one place', () => assert.deepStrictEqual([...code].filter(([f, s]) => /\b(ai|agentsOut)\.wake\(/.test(s) && !ASKS[f]).map(([f]) => f), []));
  await test('what a file says happened is laid down once, and spelled the same', () => {
    const said = new Set([...code].flatMap(([, s]) => [...s.matchAll(/\bafter\((?:edit \? '(\w+)' : )?'(\w+)'/g)].flatMap(m => [m[1], m[2]]).filter(Boolean)));
    assert.deepStrictEqual([...said].sort(), ['WhenACleaningFollowsItsStay', 'WhenACommentIsWritten', 'WhenAConnectorIsBuilt', 'WhenAConnectorIsRequested', 'WhenAGuestWrites', 'WhenALeadComesIn', 'WhenAMessageIsSent', 'WhenASpendAlertIsDue', 'WhenATaskIsChanged', 'WhenATaskIsWritten', 'WhenAnAIModelIsDone', 'WhenAnAppBringsSomethingNew', 'WhenAnAppChangesSomething', 'WhenAnIntentIsChanged', 'WhenAnIntentIsWritten', 'WhenErasingIsTakenBack', 'WhenErasingWaitsForAYes', 'WhenManyIntentsAreChanged', 'WhenSomebodyAsksToBeErased', 'WhenSomebodyComesIn', 'WhenSomebodyStepsOffATask', 'WhenTheStatusOfATaskChanges', 'WhenTransactionsAreRead']);
  });
  console.log('sets off: ' + n + ' tests passed');
})();
