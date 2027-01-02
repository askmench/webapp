// https://mench.com/@4341 Interactions
// What the code keeps, it keeps on Mench: no table beside its four, no file on the server, no setting there but two, and in a browser nothing that a member would
// miss in another one. Run: node onlymench.test.js. What Mench is, in full: https://mench.com/about
//
// Each list below says what stands outside Mench today and why it may. A line is added only for one of these reasons:
//
//   a copy          of what Mench holds, so that a page stands at once. Mench is right where the two differ
//   of this device  a key, or who is signed in here: it means nothing anywhere else
//   on its way      to Mench, or from one page to the next, and gone once it is there
//
// Anything else is an entity, an intent or a link between them: https://mench.com/KeepEverythingInTheMenchTables. A choice of a member goes to apps/5736774.keeps.js.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), acorn = require('acorn');
const ROOT = __dirname, read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), ls = d => fs.readdirSync(path.join(ROOT, d)).filter(f => /\.(js|html)$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.join(d, f)).sort();
const isPage = f => /^(page|web)\/|\.page(\.|$)/.test(f), CODE = ['.', 'apps', 'db', 'engine', 'page', 'web'].flatMap(ls), SERVER = CODE.filter(f => !isPage(f)), PAGE = CODE.filter(isPage), EXTENSION = ls('extension').filter(f => /\.js$/.test(f) && !/suffixes/.test(f));
const all = (files, re) => files.flatMap(f => [...read(f).matchAll(re)].map(m => ({ f, m }))), one = list => [...new Set(list)].sort();
const RULE = 'keep it on Mench, as an entity, an intent or a link (https://mench.com/KeepEverythingInTheMenchTables), or say here why it may stand outside';
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const only = (found, may, what) => { const odd = one(found).filter(x => !may.includes(x)), gone = may.filter(x => !found.includes(x)); assert.deepStrictEqual(odd, [], what + ': ' + odd.join(', ') + '. ' + RULE); assert.deepStrictEqual(gone, [], 'kept nowhere any more, so take it out of the list here: ' + gone.join(', ')); };

test('the database has the four tables of Mench and no other, and only those who make another Mench write to one by themselves', () => {
  const made = [...read('db/schema.sql').matchAll(/^\s*CREATE\s+(?:UNLOGGED\s+)?TABLE\s+(?:IF NOT EXISTS\s+)?([a-z_.]+)/gim)].map(m => m[1].toLowerCase());
  only(made, ['mench.interactions', 'mench.active_entities', 'mench.active_intents', 'mench.active_links'], 'a table beside the four');
  const files = SERVER.filter(f => !/^db\//.test(f)); assert.deepStrictEqual(all(files, /\bCREATE\s+(?:UNLOGGED\s+|TEMP(?:ORARY)?\s+)?(?:TABLE|MATERIALIZED VIEW)\b/g).map(x => x.f), [], 'a table is made by the code. ' + RULE);
  // the Fork writes a Mench of its own (apps/5705313.js) and brings it what is new later (apps/5705313.follow.js), and a night's copy is written into an empty one (apps/7880109.js). Everything else goes through mench.append()
  only(one(all(files, /\b(?:INSERT INTO|DELETE FROM|TRUNCATE(?: TABLE)?|UPDATE)\s+(?:mench\.|\$\{)/g).map(x => x.f)), ['apps/5705313.follow.js', 'apps/5705313.js', 'apps/7880109.js'], 'writes to a table by itself');
});

test('the server keeps no file: what is uploaded lies in a folder of the moment on its way to where it is kept', () => {
  only(one(all(SERVER, /\b(?:writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|copyFile|copyFileSync|cp|cpSync|mkdir|mkdirSync)\(/g).map(x => x.f)), ['apps/12524.js'], 'writes a file on the server');
});

test('the server has two settings. What else it is told, its host says of itself, or a test or a copy of the site', () => {
  const SETTINGS = ['DATABASE_URL', 'MENCH_SITE_KEY'], HOST = ['PORT', 'RENDER', 'RENDER_EXTERNAL_HOSTNAME', 'RENDER_GIT_BRANCH', 'RENDER_GIT_COMMIT', 'RENDER_GIT_REPO_SLUG', 'RENDER_INSTANCE_ID', 'RENDER_SERVICE_ID'];
  const TRIED = ['AI_BASE_ENDPOINTS', 'DOMAINS_STAND_IN', 'KNOWLEDGE_STAND_IN', 'MENCH_DEV', 'MENCH_NEW_SITE_KEY', 'MENCH_SEARCH_TIMES', 'MODELS_AA_PRO_URL', 'MODELS_AA_URL', 'MODELS_ARENA_URL', 'RATES_BASE', 'REGISTRY_WAIT_MS', 'VERIFY_STUB'];
  only(all(SERVER, /\bprocess\.env\.([A-Za-z_][A-Za-z0-9_]*)/g).map(x => x.m[1]), [...SETTINGS, ...HOST, ...TRIED], 'a setting on the server (https://mench.com/KeepTwoSettingsOnTheServer)');
});

test('a page keeps nothing in its browser that a member would miss in another', () => {
  const MAY = {
    'mench.me': 'a copy: who is signed in here and their menu, for this very sign-in alone, so that a page stands at once while the server is busy', 'mench.fold': 'a copy: how the left menu stood, so that the page is drawn that way at once', 'mench.theme': 'a copy: light or dark, before the page is drawn', 'mench.guide': 'a copy of the names of the Style Guide', REF_KEY: 'a copy of the names a reference completes to',
    'mench.walk': 'on its way: how far a visitor went through a tree and what they answered, until they sign in from it (apps/44328.page.js)',
    'mench.invite': 'on its way: whom somebody was invited by, until they are signed in', 'mench.stay': 'on its way: the address of a stay, while its guest pays elsewhere',
    menchCompose: 'on its way: what another program hands to the window New', menchKeep: 'on its way: what the extension hands to be kept', menchLead: 'on its way: what the extension hands to Leads'
  };
  const given = all(PAGE, /\bstore\('([^']+)'/g).map(x => x.m[1]), put = all(PAGE, /\b(?:local|session)Storage\.setItem\(\s*('?)([^',)]+)\1/g).map(x => x.m[2]).filter(k => k !== 'k');      // (k: what store() is given, page/shell.js)
  only([...given, ...put], Object.keys(MAY), 'kept in one browser alone');
  const other = all(PAGE, /\b(?:indexedDB|document\.cookie|cookieStore|navigator\.storage|caches\.(?:open|match|has))\b|\b(?:local|session)Storage(?!\.(?:setItem|getItem|removeItem)\()/g).filter(x => !/^\s*\/\//.test(read(x.f).slice(0, x.m.index).split('\n').pop()));
  assert.deepStrictEqual(other.map(x => x.f + ': ' + x.m[0]), [], 'another way to keep something in a browser. ' + RULE);
  only(one(all(SERVER, /'(mench_[a-z]+)=/g).map(x => x.m[1])), ['mench_back', 'mench_known', 'mench_session'], 'a cookie: who is signed in on this device, who signed in on it before, and who an administrator was before they looked at the site as somebody else, are all there is');
});

test('Mench for Chrome keeps on a computer its keys, copies, and what is on its way', () => {
  const MAY = {
    token: 'of this device: its connection to Mench', member: 'a copy: who that is', server: 'of this device: which Mench it speaks to', auto: 'a copy: a setting of theirs', latest: 'a copy: the newest version of the extension, and its words',
    vault: 'a copy, locked', newest: 'of this device: the newest of each vault it saw, so that an older one is not taken for it', sites: 'a copy: of which websites the vault holds a password, unreadable', pass: 'of this device: the key of the vault, locked under their password', key: 'of this device: the vault while it is open',
    never: 'a copy: where it is not to ask', each: 'a copy: whether it asks each time', noAsks: 'a copy: whether a website may ask', 'Object.fromEntries(Object.entries(now).map(([what, x]) => [HERE[what], x]))': 'the three before',
    neverSaid: 'on its way: what was said while the vault was locked', quiet: 'of this device: no password is to be kept here, said before there was a vault to say it in',
    pair: 'on its way: this browser is being connected', typed: 'on its way: a password just typed, until it is kept or refused', first: 'on its way: what waits for a yes', sure: 'of this device: a yes of the last two minutes', name: 'on its way: what a website or an agent asks for (asks, signing)',
    websitesOf: 'of this device: whose the websites being read are', readings: 'a copy: the websites they read, and how far', websites: 'of this device: the websites read here', KEY: 'a copy: one of them, with what Mench was not told yet', KEPT: 'on its way: a page that was read', 'keptAt(w.u)': 'the same', AT: 'on its way: the page being read just now'
  };
  const found = []; for (const f of EXTENSION) { const src = read(f), text = n => src.slice(n.start, n.end); let tree; try { tree = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e) { tree = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' }); }
    (function walk(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk);
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && text(n.callee.property) === 'set' && /(^|\.)storage\.(local|session|sync|managed)$|^box$/.test(text(n.callee.object))) (function names(a) {
        if (a.type === 'ObjectExpression') a.properties.forEach(p => p.type === 'SpreadElement' ? names(p.argument) : found.push(p.computed ? text(p.key) : String(p.key.name || p.key.value))); else if (a.type === 'ConditionalExpression') { names(a.consequent); names(a.alternate); } else found.push(text(a)); })(n.arguments[0]);
      for (const k of Object.keys(n)) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k]); })(tree.body); }
  only(found, Object.keys(MAY), 'kept on one computer alone');
  only(all(EXTENSION, /\bindexedDB\.open\('([^']+)'/g).map(x => x.m[1]), ['mench'], 'a store of its own (`mench` holds the key this browser signs with)');
  only(all(EXTENSION, /\b(?:local|session)Storage\.setItem\('([^']+)'/g).map(x => x.m[1]), ['menchUser'], 'kept in the page of a website');
});

/* A list of words typed in the code is one nobody can add to without changing the code. Eight words or more are found, in an array, a text that is split, or a pattern, but where each (all but one, for some were born in small letters) is the handle
   an entity was born with: that list is read from Mench. What may be typed is no list of anything but the code itself, and stands here by its file and its first two words */
test('no list of words is typed in the code, but the ones the code is made of', () => {
  const MAY = {
    'words of a language it is written in, or of a program it runs': ['pageparts.js: return typeof', 'page/start.js: b i', 'apps/7694820.browser.js: script style', 'apps/42582.fonts.js: serif sans-serif', 'apps/42145.js: text number', 'apps/3904406.cron.js: jan feb', 'apps/3467924.makers.js: -v error'],
    'the columns of the tables of Mench': ['apps/5705313.js: id time', 'apps/7880109.js: id time'],
    'how a file ends, or what its first bytes say it is': ['server.js: jpg png', 'apps/12524.js: jpg png', 'apps/12524.js: heic heix', 'apps/3303.js: md mdx'],
    'the headers of HTTP': ['apps/3900164.said.js: authorization cookie', 'apps/5707369.js: host content-length'],
    'what goes wrong with a connection, as the database and the network say it': ['registry.js: 57P01 57P02', 'registry.js: shutting down'],
    'names that lead nowhere on the internet': ['outbound.js: local localhost', 'apps/7763693.js: local localhost'],
    'the fields of what a program is asked for or sends, as it names them': ['apps/3467924.js: "language" "kind"', 'apps/3467924.makers.js: code type', 'apps/3900252.ratings.js: "ratings" "n"', 'apps/6287.adds.js: "name" "about"', 'apps/7694817.js: "about" "n"', 'apps/7722704.snap.js: "ideas" "t"', 'apps/3900164.said.js: access_token accesstoken', 'apps/5699954.doing.js: would_be name?', 'apps/5699954.hosts.js: listing arrives', 'apps/7994493.js: name street', 'apps/5707369.a2a.js: TASK_STATE_UNSPECIFIED TASK_STATE_SUBMITTED'],
    'what the code itself tells apart, by a key nobody reads': ['apps/3445693.page.js: kind type', 'apps/3541686.messaging.js: sms fate', 'apps/3541686.page.js: state space', 'apps/3895805.page.js: credit busy', 'page/intents.js: credit busy', 'apps/3900264.page.change.js: in out', 'apps/3900264.page.reserve.js: listing in', 'apps/3901966.js: popup snap', 'apps/44328.page.js: single multi', 'apps/5705434.js: lowest best', 'apps/6287.adds.js: text number', 'apps/6287.js: forms presentation', 'apps/6287.js: login logout', 'apps/7938657.js: pick picks', 'page/inview.js: home entity', 'apps/3900176.js: sentiment ratings'],
    'what entities were born as, whom Mench is asked for': ['apps/3900164.builds.js: pmsapikey clientid'],
    'files of this repository': ['apps/6172865.timed.js: interactions.js: memory.js:', 'apps/6287.code.js:  apps'],
    'for the tool that lays the texts of the site, before they are on Mench': ['apps/7780728.js: Mench Genie', 'apps/7780728.js: link goal', 'apps/7780728.js: voice note']
  };
  const found = [], text = n => !!n && n.type === 'Literal' && typeof n.value === 'string', lists = n => n.type === 'ArrayExpression' && n.elements.every(text) ? n.elements.map(e => e.value) : n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'split' && text(n.callee.object) ? n.callee.object.value.split(/[ ,|\n]+/)
    : n.regex ? (/(?:^|[(:])((?:[\w -]+\|){7,}[\w -]+)(?:\)|$)/.exec(n.regex.pattern) || ['', ''])[1].split('|') : [];
  for (const f of CODE.filter(x => /\.js$/.test(x) && x !== 'tray.js')) { const src = read(f), how = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }; let tree; try { tree = acorn.parse(src, how); } catch (e) { tree = acorn.parse('async () => {' + src + '\n}', how); }
    (function walk(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk); if (typeof n.type !== 'string') return; const words = lists(n); if (words.length >= 8 && words.filter(w => !/^[A-Z][A-Za-z0-9]+$/.test(w)).length > 1) found.push(f + ': ' + words.slice(0, 2).join(' ').split(' ').slice(0, 2).join(' ')); Object.values(n).forEach(walk); })(tree); }
  only(found, Object.values(MAY).flat(), 'a list typed in the code: place its entities under one and read them there (https://mench.com/MakeAMenuAListOfEntities), or make it a line of a skill (theirwords.js)');
});

/* A link says one thing: what else there is to say has a list, a field or a place of its own (`num`, a second entity), and where a list says several things of one entity each is a link (onebyone.js). So nothing is written of several parts
   joined into one value, and no value is read in pieces. What stands here is one thing to everybody, or is read as somebody typed it in a text */
test('a link says one thing: no two facts are packed into its value', () => {
  // what is locked or signed is one thing to everybody but whoever opens it
  const MAY = { 'apps/27238.link.js': 'signed as a whole: an account that a link opens', 'apps/5840354.keep.js': 'locked: how a vault is opened', 'apps/7663199.erase.js': 'locked: a key of a vault' };
  only(one(all(SERVER, /\bvalue: *(?:JSON\.stringify\(|\[[^\]]*,[^\]]*\](?:\.filter\([^)]*\))?\.join\()/g).map(x => x.f)), Object.keys(MAY), 'several facts in one link: write a link for each (https://mench.com/SayWhatALinkIsAboutByAnEntity)');
});
test('and no value is read in pieces', () => {
  const MAY = {
    'the words of an intent or an entity, line by line, as every version holds them': ['server.js', 'skills.js', 'apps/3445693.told.js', 'apps/3467924.js', 'apps/3897375.log.js', 'apps/3900164.aimodels.js', 'apps/3900164.said.js', 'apps/5705313.follow.js', 'apps/5705313.js', 'apps/7694826.store.js', 'apps/7722704.snap.js', 'apps/7775451.js', 'apps/3904406.js', 'apps/12759919.js', 'apps/44335.drafts.js'],
    'a line of a text, as somebody typed it: a view of Messages, when a loop runs, whom a listing says it is cleaned by, words that are masked, the days somebody is paid on, how the numbers of a country begin': ['apps/3541686.views.js', 'apps/3904406.run.js', 'apps/7691979.checkout.js', 'apps/5706500.js', 'apps/7687070.skill.js', 'apps/4269.js'],
    'an amount of money with its currency, or a stretch of time from one moment to another': ['apps/43758.kept.js', 'apps/5733853.js', 'apps/7970737.js', 'apps/3898243.js'],
    'the letters ISO has for a province, CA-BC, of which the province is the last': ['apps/3900164.places.js', 'apps/9347229.js'],
    'an app as Google knows it, with the prints of its certificates behind its name': ['apps/3901682.phone.js'],
    'how a color looks, on a light page and on a dark one': ['apps/7888518.js'],
    'which record of its service a thing is, and the print it had as it was last read: a mark, by which only what changed is read again': ['apps/3900164.js', 'apps/3900164.pmsimport.js', 'apps/3900176.js'],
    'one part of a change an AI model proposed: what it is of, and its lines': ['apps/5699954.kept.js'],
    'gone within a minute: a call that waits for the server after this one (facts.js)': ['apps/3900164.waits.js'],
    'which update of the site it is: when it was made, and its number in the code': ['apps/6287.updates.js'],
    'typed at once, and said one by one': ['onebyone.js'],
    'the lines of an email, which no link says': ['apps/3904529.js']
  };
  const found = []; for (const f of SERVER) { const src = read(f), how = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }; if (!/\.split\(/.test(src)) continue; let tree; try { tree = acorn.parse(src, how); } catch (e) { tree = acorn.parse('async () => {' + src + '\n}', how); }
    (function walk(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk); if (typeof n.type !== 'string') return; const o = n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'split' ? n.callee.object : null; if (o && o.end - o.start < 90 && /\bvalue\b/.test(src.slice(o.start, o.end))) found.push(f); Object.values(n).forEach(walk); })(tree); }
  only(found, Object.values(MAY).flat(), 'the value of a link is read in pieces: say each of them by a link of its own (https://mench.com/SayWhatALinkIsAboutByAnEntity), or in its number');
});

console.log(process.exitCode ? 'only mench: some tests failed' : 'only mench: ' + passed + ' tests passed');
