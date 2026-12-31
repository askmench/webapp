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
  // the Fork writes a Mench of its own (apps/5705313.js), and a night's copy is written into an empty one (apps/7880109.js). Everything else goes through mench.append()
  only(one(all(files, /\b(?:INSERT INTO|DELETE FROM|TRUNCATE(?: TABLE)?|UPDATE)\s+(?:mench\.|\$\{)/g).map(x => x.f)), ['apps/5705313.js', 'apps/7880109.js'], 'writes to a table by itself');
});

test('the server keeps no file: what is uploaded lies in a folder of the moment on its way to where it is kept', () => {
  only(one(all(SERVER, /\b(?:writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|copyFile|copyFileSync|cp|cpSync|mkdir|mkdirSync)\(/g).map(x => x.f)), ['apps/12524.js'], 'writes a file on the server');
});

test('the server has two settings. What else it is told, its host says of itself, or a test or a copy of the site', () => {
  const SETTINGS = ['DATABASE_URL', 'MENCH_SITE_KEY'], HOST = ['PORT', 'RENDER', 'RENDER_EXTERNAL_HOSTNAME', 'RENDER_GIT_COMMIT', 'RENDER_GIT_REPO_SLUG', 'RENDER_INSTANCE_ID', 'RENDER_SERVICE_ID'];
  const TRIED = ['AI_BASE_ENDPOINTS', 'DOMAINS_STAND_IN', 'KNOWLEDGE_STAND_IN', 'MENCH_DEV', 'MENCH_HANDOVER', 'MENCH_NEW_SITE_KEY', 'MENCH_SEARCH_TIMES', 'MODELS_AA_PRO_URL', 'MODELS_AA_URL', 'MODELS_ARENA_URL', 'RATES_BASE', 'REGISTRY_WAIT_MS', 'VERIFY_STUB'];
  only(all(SERVER, /\bprocess\.env\.([A-Za-z_][A-Za-z0-9_]*)/g).map(x => x.m[1]), [...SETTINGS, ...HOST, ...TRIED], 'a setting on the server (https://mench.com/KeepTwoSettingsOnTheServer)');
});

test('a page keeps nothing in its browser that a member would miss in another', () => {
  const MAY = {
    'mench.fold': 'a copy: how the left menu stood, so that the page is drawn that way at once', 'mench.theme': 'a copy: light or dark, before the page is drawn', 'mench.guide': 'a copy of the names of the Style Guide', REF_KEY: 'a copy of the names a reference completes to',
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
    websitesOf: 'of this device: whose the websites being read are', websites: 'on its way: the websites being read', "'news:' + k": 'on its way: how many of its pages are new', KEY: 'on its way: a website being read', KEPT: 'on its way: a page that was read', 'keptAt(w.u)': 'the same', AT: 'on its way: the page being read just now'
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

console.log(process.exitCode ? 'only mench: some tests failed' : 'only mench: ' + passed + ' tests passed');
