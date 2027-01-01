// App 7704290 on mench.com: Skills (@Skill). A skill as the file other AI agents read, SKILL.md: taken out of Mench, and brought in.
// What Mench is, in full: https://mench.com/about
'use strict';
/* SKILL.md is an open format (https://agentskills.io/specification): a folder with one file of Markdown, which begins with the name of the skill and with what it does and when, between two lines of ---. Claude, ChatGPT and
   many others read it.

     out   any skill somebody may read, as that folder: /Hashtag/SKILL.md for a program, /Hashtag/SKILL.zip for a person. Its name is made of its hashtag, its description of its title and of when it applies. The intents it leads to are
           parts of it; where it is long, each is a file of its own, which an agent opens when it needs it
     in    a file, a folder packed as a .zip or .skill, words somebody pasted, or an address. It is read, and shown to whoever brings it in, before anything is written. What they keep is an intent of theirs, and one for each further text it
           has, which it leads to. A sign before a name in it names nothing, so nothing in it takes effect by itself. What it would run is left out, and named: Mench runs no code */
const mench = require('../interactions'), often = require('../often'), outbound = require('../outbound');
const Sx = require('../say');
const { inert, oneLine, whole } = require('./7663199'), { zip } = require('./7722704');
const N = Number, MOST = require('../numbers')({ text: 'CharactersInAnIntent', title: 'CharactersInATitleInContext', parts: 'PartsOfASkillBroughtIn', hour: 'SkillsBroughtInAnHour', alone: 'CharactersOfASkillInOneFile' });
const NAME = 64, ABOUT = 1024;      // (how long the name and the description of a skill may be, as the format says)

/* ---------- what needs no database ---------- */
const unquoted = s => { const v = s.trim(); if (/^"(?:[^"\\]|\\.)*"$/.test(v)) { try { return String(JSON.parse(v)); } catch (e) { return v.slice(1, -1); } } return /^'(?:[^']|'')*'$/.test(v) ? v.slice(1, -1).replace(/''/g, "'") : v.replace(/(^|[ \t])#.*$/, '').trim(); };
/** What stands between the two lines of ---: a line for each field, its value behind a colon, on the lines under it, or a list of its own. Pure @param {string} head */
function fieldsOf(head) {
  const out = /** @type {Record<string, any>} */ ({}), lines = String(head).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = /^([A-Za-z][\w-]*)[ \t]*:(?:[ \t]+(.*))?$/.exec(lines[i]); if (!m) continue;
    const key = m[1].toLowerCase(), first = (m[2] || '').trim(), more = []; while (i + 1 < lines.length && (/^[ \t]+\S/.test(lines[i + 1]) || /^- /.test(lines[i + 1]) || !lines[i + 1].trim())) more.push(lines[++i]);
    const said = more.filter(l => l.trim()), block = /^([|>])[+-]?\d*$/.exec(first);
    if (block) { const by = Math.min(...said.map(l => /^[ \t]*/.exec(l)[0].length), 80), text = more.map(l => l.slice(by)); out[key] = (block[1] === '|' ? text.join('\n') : text.join('\n').replace(/([^\n])\n(?!\n)/g, '$1 ')).trim(); }
    else if (!first && said.length && said.every(l => /^[ \t]+[\w.-]+[ \t]*:/.test(l))) out[key] = Object.fromEntries(said.map(l => { const at = l.indexOf(':'); return [l.slice(0, at).trim().toLowerCase(), unquoted(l.slice(at + 1))]; }));
    else if (!first && said.length && said.every(l => /^[ \t]*- /.test(l))) out[key] = said.map(l => unquoted(l.replace(/^[ \t]*- /, ''))).join(', ');
    else out[key] = unquoted([first, ...said.map(l => l.trim())].join(' '));
  }
  return out;
}
const folderOf = name => name.split('/').slice(0, -1).join('/'), base = name => String(name).split('/').pop() || '', isText = name => /\.(md|markdown|txt)$/i.test(name), spoken = name => { const s = String(name).replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
const headed = text => { const m = /^\s*#[ \t]+(.+?)[ \t#]*(?:\n|$)/.exec(text); return m ? { title: m[1].replace(/[*_`]/g, '').trim(), rest: text.slice(m[0].length).trim() } : { title: '', rest: text.trim() }; };

/** A skill as its files say it, or null where none of them is one: { name, title, when, words, parts: [{ file, title, text }], left: [the files that stay out], license, needs, tools, by }. Pure
 *  @param {{ name: string, text: string | null }[]} files their names with the folders they lie in, and their words, or null where one is no text @param {{ title: number, parts: number }} [most] */
function read(files, most = MOST) {
  const all = files.map(f => ({ name: String(f.name || '').replace(/^\.?\//, ''), text: f.text === null || f.text === undefined ? null : whole(f.text).replace(/^\uFEFF/, '') })), named = all.filter(f => /^skill\.md$/i.test(base(f.name)) && f.text).sort((a, b) => a.name.split('/').length - b.name.split('/').length), main = named[0] || (all.length === 1 && all[0].text ? all[0] : null); if (!main) return null;
  const m = /^\s*---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(String(main.text)), head = m ? fieldsOf(m[1]) : {}, body = headed(m ? String(main.text).slice(m[0].length) : String(main.text)), name = oneLine(String(head.name || ''), NAME), at = folderOf(main.name), within = all.filter(f => f !== main && (!at || f.name.startsWith(at + '/'))).map(f => ({ ...f, name: at ? f.name.slice(at.length + 1) : f.name })).filter(f => !/(^|\/)(\.|__MACOSX)/.test(f.name));
  const texts = within.filter(f => f.text && f.text.trim() && isText(f.name) && !/^license/i.test(base(f.name))), when = String(head.description || '').replace(/\s+/g, ' ').trim(), title = oneLine(body.title || (name ? spoken(name) : ''), most.title); if (!title || !(body.rest || when)) return null;
  return { name, title, when, words: body.rest, parts: texts.slice(0, most.parts).map(f => { const t = headed(String(f.text)); return { file: f.name, title: oneLine(t.title || spoken(base(f.name)), most.title), text: t.rest }; }), left: [...within.filter(f => !texts.includes(f)), ...texts.slice(most.parts)].map(f => f.name),
    license: oneLine(String(head.license || ''), 120), needs: oneLine(String(head.compatibility || ''), 500), tools: oneLine(String(head['allowed-tools'] || ''), 300), by: oneLine(String((head.metadata && typeof head.metadata === 'object' && head.metadata.author) || head.author || ''), 120) };
}
/** The further texts a skill speaks of, by where they lie beside it: references/FORMS.md. Pure @param {string} text */
const besides = text => [...new Set([...String(text).matchAll(/(?:^|[\s(`"'<[])((?:\.\/)?(?:[A-Za-z0-9_-]+\/){0,2}[A-Za-z0-9_.-]+\.(?:md|markdown|txt))(?=$|[\s)`"'>\],.;:#])/gim)].map(m => m[1].replace(/^\.\//, '')))].filter(f => !/^skill\.md$/i.test(base(f)) && !/^(https?|www)/i.test(f));
/** Where the file of a skill lies, of an address somebody typed: the page of a file or of a folder at GitHub is one of it. Pure @param {string} address */
function fileAt(address) {
  const s = String(address || '').trim().replace(/[?#].*$/, ''), m = /^https:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)(?:\/(blob|tree|raw)\/([^/]+)(?:\/(.+?))?)?\/?$/i.exec(s); if (!m) return /\.(md|markdown|txt)$/i.test(s) ? s : s.replace(/\/+$/, '') + '/SKILL.md';
  const at = ['https://raw.githubusercontent.com', m[1], m[2].replace(/\.git$/, ''), m[4] || 'HEAD', m[5] || ''].filter(Boolean).join('/'); return m[3] === 'blob' || m[3] === 'raw' ? at : at + '/SKILL.md';
}

const slugOf = (tag, most = NAME) => String(tag).replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, most).replace(/-+$/, '') || 'skill';
const ONLY = /^[ \t]*[-+!?:;.,|=_~^*]{0,2}[@#][A-Za-z0-9_.]+[ \t]*$/;      // (a line that is a reference and no more: what the intent is, who reads it, where it leads)
/** The words of an intent for a reader elsewhere: what it names by its name, with its address. Pure @param {string} text @param {Map<string, string>} names by their handles, in lower case @param {string} where */
const told = (text, names, where) => String(text || '').split('\n').filter(l => !ONLY.test(l)).map(l => { const m = /^[ \t]*@([A-Za-z0-9_.]+)[ \t]+(.+)$/.exec(l), called = m && names.get(m[1].toLowerCase()); return called ? '- **[' + called + '](' + where + '/@' + m[1] + ')**: ' + m[2] : l; }).join('\n')
  .replace(/(?<![\w/@[])[-+!?:;.,|=_~^*]?@([A-Za-z0-9_.]*[A-Za-z0-9_])/g, (all, h) => (names.has(h.toLowerCase()) ? '[' + names.get(h.toLowerCase()) + '](' + where + '/@' + h + ')' : all)).replace(/\u2060/g, '').replace(/\n{3,}/g, '\n\n').trim();
/** A skill as its files: [{ name, text }], SKILL.md first. Pure
 *  @param {{ hashtag: string, title: string, text: string, depth: number }[]} tree the skill and the intents it leads to, in their order @param {{ names: Map<string, string>, where: string, version: number, by: string }} of @param {number} [alone] how long it may be before each part is a file of its own */
function write(tree, { names, where, version, by }, alone = MOST.alone) {
  const [top, ...rest] = tree, clean = t => String(t || '').replace(/\u2060/g, '').replace(/\s+/g, ' ').trim(), words = told(top.text, names, where), when = clean(words.split(/\n\s*\n/)[0]).replace(/^- /, ''), about = [clean(top.title).replace(/[.!?]?$/, '.'), when].filter(Boolean).join(' '), parts = /** @type {{ hashtag: string, title: string, says: string[] }[]} */ ([]);
  for (const p of rest) { const says = told(p.text, names, where); if (p.depth <= 1 || !parts.length) parts.push({ hashtag: p.hashtag, title: clean(p.title), says: [says] }); else parts[parts.length - 1].says.push('#'.repeat(Math.min(p.depth + 1, 6)) + ' ' + clean(p.title) + (says ? '\n\n' + says : '')); }
  const long = words.length + parts.reduce((n, p) => n + p.says.join('').length, 0) > alone, of = p => p.says.filter(Boolean).join('\n\n'), files = long ? parts.map(p => ({ name: Sx('SayReferencesMd9kut', "references/{}.md", slugOf(p.hashtag)), text: '# ' + p.title + '\n\n' + of(p) + '\n' })) : [];
  const q = s => JSON.stringify(s), head = ['---', 'name: ' + slugOf(top.hashtag), 'description: ' + q(about.length > ABOUT ? about.slice(0, ABOUT - 1).replace(/\s+\S*$/, '') + '…' : about), 'metadata:', '  source: ' + q(where + '/' + top.hashtag), '  version: ' + q(String(version)), ...(by ? ['  author: ' + q(by)] : []), '---'];
  const said = long ? parts.map((p, i) => '- [' + p.title.replace(/[[\]]/g, '') + '](' + files[i].name + ')').join('\n') : parts.map(p => '## ' + p.title + (of(p) ? '\n\n' + of(p) : '')).join('\n\n');
  return [{ name: 'SKILL.md', text: [head.join('\n'), '# ' + clean(top.title), words, said].filter(Boolean).join('\n\n') + '\n' }, ...files];
}

/* q, Say, Refuse      the database, and what is said where something is not so
   read(site, tag, me)   a skill and what it leads to, as this reader may read them (apps/44348.js, read)
   guides                which of these intents are skills, and who wrote each and who improved it (apps/7723776.guides.js)
   born                  entities by the handles they were born with
   write(site, me, body) an intent written as the member, through the door every one goes through
   places(me)            for whom they may keep one: [{ handle, name, mark: how a line says so }], themselves first
   call                  asks an address somebody typed (outbound.js) */
module.exports = ({ q, pub, born, read: readTree, guides, write: writeIntent, places, call = outbound.call, log = () => {} }) => {
  const { Say, Refuse } = pub, asks = often(() => MOST.hour);
  const signed = me => { if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };

  /** A skill as its files, for whoever may read it: { name: its folder, files }, or null where there is none they may open @param {any} site @param {string} tag @param {any} me @param {string} where */
  async function out(site, tag, me, where) {
    const d = await readTree(site, tag, me), top = d && d.intents[0]; if (!top || top.closed || !(await guides.skillsAmong([top.id])).has(N(top.id))) return null;
    const tree = d.intents.filter(p => !p.closed), handles = [...new Set(tree.flatMap(p => (p.known || []).map(k => String(k).split(' ')[0]).filter(h => h[0] === '@').map(h => h.slice(1).toLowerCase())))], names = new Map((handles.length ? await mench.entities(q, { named: handles }, `handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [u.handle.toLowerCase(), u.name]));
    const [row] = await mench.intents(q, { id: N(top.id) }, 'id, version, entity_creator AS creator'), who = row ? (await guides.credit([row])).get(N(top.id)) : null, by = who ? [who.by, ...(who.also || [])].filter(Boolean).map(u => u.name || u.handle).join(', ') : '';
    return { name: slugOf(top.hashtag), files: write(tree, { names, where, version: row ? N(row.version) : N(top.id), by }) };
  }
  /** That folder, packed @param {{ name: string, files: { name: string, text: string }[] }} s */
  const packed = s => zip(s.files.map(f => ({ name: s.name + '/' + f.name, data: Buffer.from(f.text, 'utf8') })));

  // what an address holds: the skill, and the further texts it speaks of that lie beside it
  async function fetched(me, address) {
    if (!asks(me.id)) throw new Say(Sx('SayYouBroughtInManySkillsJustNowTryAgainInAWhil5yjj', "You brought in many {skills} just now. Try again in a while")); const at = fileAt(address), text = async url => { const r = await call(url, { headers: { accept: 'text/markdown, text/plain, */*' }, raw: true, whole: true, most: 1024 * 1024 }); return r.status === 200 && !/<html[\s>]/i.test(String(r.text).slice(0, 400)) ? String(r.text || '') : r.refused ? undefined : null; };
    const main = outbound.endpoint(at) ? await text(at) : undefined; if (main === undefined) throw new Say(Sx('SayTypeTheWholeAddressOfTheFileBeginningWithHtt9woz', "Type the whole address of the file, beginning with https://")); if (!main) throw new Say(Sx('SayNoSkillWasFoundAtThatAddressOpenTheFileThere4j60', "No {skill} was found at that address. Open the file there, and copy its words instead"));
    const files = [{ name: base(at), text: main }]; for (const f of besides(main).slice(0, MOST.parts)) { const t = await text(folderOf(at) + '/' + f).catch(() => null); if (t) files.push({ name: f, text: t }); }
    return { files: files.map((f, i) => (i ? f : { ...f, name: 'SKILL.md' })), address: at };
  }
  /* POST { do: 'read', files: [{ name, text or null }] } or { do: 'read', address }: what it says, and nothing written */
  async function look(me, body) {
    const got = body.address ? await fetched(me, String(body.address)) : { files: (Array.isArray(body.files) ? body.files : []).slice(0, 400).map(f => ({ name: String((f && f.name) || 'SKILL.md').slice(0, 300), text: f && typeof f.text === 'string' ? f.text : null })), address: '' }, s = read(got.files);
    if (!s) throw new Say(Sx('SayThatIsNoSkillAFileNamedSKILLMdBeginsWithItsN4bdn', "That is no {skill}: a file named SKILL.md begins with its name and what it is for")); return { ok: true, skill: { ...s, address: got.address || undefined }, places: (await places(me)).map(({ mark, ...p }) => p), most: { text: MOST.text, title: MOST.title } };
  }
  /* POST { do: 'keep', title, when, words, parts: [{ title, text }], for, address, license }: what they read, as an intent of theirs, and one for each further text */
  async function keep(site, me, body) {
    const title = oneLine(body.title, MOST.title), when = whole(body.when).replace(/\n{2,}/g, '\n').trim(), words = whole(body.words).replace(/\n{3,}/g, '\n\n').trim(), all = await places(me), place = all.find(p => p.handle.toLowerCase() === String(body.for || '').replace(/^@/, '').toLowerCase()) || all[0]; if (title.length < 3) throw new Say(Sx('SayGiveItATitle', "Give it a title")); if (!when && !words) throw new Say(Sx('SayItSaysNothingYet', "It says nothing yet"));
    const parts = (Array.isArray(body.parts) ? body.parts : []).slice(0, MOST.parts).map(p => ({ title: oneLine(p && p.title, MOST.title), text: whole(p && p.text).trim() })).filter(p => p.title && p.text), at$ = inert(oneLine(body.address, 300)), license = inert(oneLine(body.license, 120)), from = [at$ && Sx('SayBroughtInFrom7xi1', "Brought in from {}", at$), license && Sx('SayItsLicense05fu', "Its license: {}", license)].filter(Boolean), tags = [], reads = place.reads ? [place.reads] : [];
    const long = [words, ...parts.map(p => p.text)].find(t => t.length > MOST.text - 2000); if (long) throw new Say(Sx('SayOneTextOfItIsTooLongForAnIntentCharactersAtT95fr', "One text of it is too long for {an intent}: {} characters at the most", MOST.text - 2000));
    for (const p of parts) tags.push((await writeIntent(site, me, { text: [inert(p.title), '', inert(p.text), ...(reads.length ? ['', ...reads] : [])].join('\n') })).hashtag);
    const [skill] = await mench.entities(q, { id: N((await born.idsOf(q, ['Skill'])).skill) }, 'handle'), done = await writeIntent(site, me, { text: [inert(title), ...(when ? [inert(when)] : []), ...(words ? ['', inert(words)] : []), ...(from.length ? ['', ...from] : []), '', ...tags.map(t => '#' + t), '@' + skill.handle, ...place.mark, ...reads].join('\n') });
    log('member ' + me.id + ' brought in the skill #' + done.hashtag + (parts.length ? ' with ' + parts.length + ' parts' : '')); return { ok: true, skill: done.hashtag, parts: tags.length };
  }
  async function act(site, me, body) {
    signed(me); const b = body && typeof body === 'object' ? body : {};
    if (b.do === 'read') return look(me, b); if (b.do === 'keep') return keep(site, me, b); throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { out, packed, act };
};
Object.assign(module.exports, { fieldsOf, read, write, told, besides, fileAt, slugOf, MOST });
