'use strict';
/* What an AI model's answer is made of: the one standard for every model, so that several answers to one intent can be laid side by side.
   What Mench is, in full: https://mench.com/about

     What has a name is an entity     a product, a company, a place, a word offered as a name. The answer references it on a line of its own,
                                      with what it says of it as the rest of the line
     What a reader can do, choose     an intent of its own, of one kind. The kinds are the entities under @IntentKinds, and an intent says which
     or doubt                         it is by a reference to it, alone on a line. The line after may be the entity it speaks of
     The rest is plain text           the title, the few words that say why, and a text the reader asked to be written, whole
     Numbers it looked up             a table in a block that begins with ```chart, which the page draws (page/markdown.js)

   An answer as it stands on Mench:

     Bet on Google                                       the title
     Its own chips decide a race for computing power.    why, in a few words, and what was asked to be written
     @Decision                                           its kind, which begins the list of what it names
     @Google its own chips                               an entity, and what is said of it. In the order of the answer: the best first, where
     @OpenAI ships what the others answer                its kind is one whose entities are ranked (the link that lists it says @BestFirst)
     - Ana Diaz: has led it for ten years                a name that is no entity: somebody, or what an intent only some may read asks about
     +#WhichOneWouldYouBetOn                             the intent it answers
     #TheMarketPaysForOneDay                             the intents it leads to, each written the same way:

     The market pays for one day, not for the months before
     @ReasonAgainst
     @Anthropic

   A person may write an intent of a kind too: the reference decides, and never a word. Which kinds there are, what each is called and what a
   model is told of it are Mench's: one more is an entity placed in the list.

   This file reads what a model wrote (planOf), also where its JSON is broken or was cut off (read), says the lines an intent of it ends its words
   with (linesOf), and reads them back from Mench (partsOf). It asks no model and writes nothing: apps/3467924.js does. The entity behind a name is
   apps/7880057.js. What a model is told is the skill #AnswerInEntitiesAndIntents. */
const { made } = require('../memory'), entities = require('../entities');
const { plain, key } = require('./5710276'), { MENTION, NEXT, REPLY, WARNING } = require('../ids');

const N = Number, LIST = 'IntentKinds', ORDER = require('../named')({ ranked: 'BestFirst' });
// how many intents and entities one answer is made of, how deep one stands under another, and characters
const MOST = require('../numbers')({ ideas: 'IdeasInAnAnswer', entities: 'EntitiesInAnAnswer', deep: 'LevelsOfIdeasInAnAnswer', pictures: 'PicturesInAnAnswer', videos: 'VideosInAnAnswer',
  title: 'CharactersInTheTitleOfAnAnswer', summary: 'CharactersInTheSummaryOfAnAnswer', writing: 'CharactersInAPieceOfWriting',
  text: 'CharactersInAnIdea', plain: 'CharactersInAPlainAnswer', name: 'CharactersInANameInAnAnswer', says: 'CharactersSaidOfAnEntityInAnAnswer',
  is: 'CharactersOnWhatAnEntityIs', prompt: 'CharactersInTheWordsForAPicture', caption: 'CharactersInACaption', notebook: 'CharactersInANotebook', lines: 'LinesInATableOfAnAnswer', columns: 'ColumnsInATableOfAnAnswer' });

/* ---------- the kinds, as Mench lists them ---------- */
/** @param {Mench.Query} q @returns {Promise<{ id: number, handle: string, name: string, cover: string, about: string, ranked: boolean }[]>} */
const kindsOf = q => made('the kinds of intent', async () => {
  const top = (await entities.named(q, [LIST]))[LIST.toLowerCase()];
  return top ? (await entities.under(q, top.id)).map(k => ({ id: k.id, handle: k.handle, name: k.name, cover: k.cover, about: k.about, ranked: ORDER.of(k.value) === 'ranked' })) : [];
});
// a line for each, as a model is told them
const kindsSay = kinds => kinds.map(k => '- ' + k.name.toLowerCase() + ': ' + k.about).join('\n');
// the kind a model named: by its name as it was told, or by a word of it that no other kind holds ("question" for Open Question)
function kindOf(said, kinds) {
  const k = key(said); if (!k) return null;
  const same = kinds.find(x => key(x.name) === k || key(x.handle) === k); if (same) return same;
  const near = k.length > 2 ? kinds.filter(x => key(x.name).includes(k) || (key(x.name).length > 2 && k.includes(key(x.name)))) : [];
  return near.length === 1 ? near[0] : null;
}

/* ---------- what a model wrote ---------- */
const CUT = '\uE000';                                          // stands where a string was cut off: a text is shown so, and a name that was is no name
const line = (v, most) => String(v ?? '').replace(CUT, '…').replace(/\s+/g, ' ').trim().slice(0, most);
const body = (v, most) => String(v ?? '').replace(CUT, '…').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, most);
const parsed = t => { try { const j = JSON.parse(t); return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch (e) { return null; } };

// Two halves of one reply: the words that were cut off, and those the model went on with. What it said twice is said once: a model begins with its own last words
// now and then, or with the whole reply again. One that answers anew, whole and in other words, has said it all: that reply stands
function joined(had, more) {
  const next = String(more || '').replace(/^```(?:json)?\s*\n/i, ''), a = String(had || ''), begin = a.replace(/^```(?:json)?\s*/i, '').slice(0, 40);
  if (begin.length > 20 && next.trimStart().startsWith(begin)) return next.length > a.length ? next.trimStart() : a;
  const anew = parsed(next.replace(/\s*```\s*$/, '').trim()); if (anew && ['summary', 'entities', 'ideas'].some(k => k in anew)) return next.trim();
  for (let k = Math.min(400, next.length, a.length); k > 0; k--) if (a.endsWith(next.slice(0, k))) return a + next.slice(k);
  return a + next;
}
// Whether a reply began its JSON object and never closed it, whatever its maker says of it: some services cut an answer off and do not say so
function unfinished(raw) { const t = String(raw || '').replace(/\s*```\s*$/, '').trim(), a = t.indexOf('{'); return a >= 0 && !t.slice(0, a).replace(/^```(?:json)?/i, '').trim() && !t.endsWith('}') && !parsed(t.slice(a, t.lastIndexOf('}') + 1)); }
/* The JSON object of a reply, or null. It may stand in a code fence or between words. One that is not whole is read as far as it goes:
   a line break inside a string is one, a quotation mark inside a string is one (what comes after it says whether the string ends there), a comma too
   many is dropped, and where the reply stops, or is no JSON any more, what is open is closed. Where that is no JSON yet, it is read up to the last value
   that was finished. */
const SHUTS = /\s*(?:$|[:}\]]|,\s*(?:$|["{[\]}\d-]|(?:true|false|null)\b))/y, WORD = /true|false|null|(?<=\d)e/iy;
function read(raw) {
  const words = String(raw || '').replace(/\r/g, '').trim(), bare = words.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = bare.indexOf('{'), b = bare.lastIndexOf('}');
  if (a < 0) return null;
  const whole = b > a ? parsed(bare.slice(a, b + 1)) : null; if (whole) return whole;
  let out = '', text = false, slip = false; const open = [], ends = [], t = bare.slice(a);      // ends: where a value was finished, with what was open there
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (text) { if (slip) slip = false; else if (c === '\\') slip = true;
      else if (c === '"') { SHUTS.lastIndex = i + 1; if (SHUTS.test(t)) { text = false; out += c; ends.push([out.length, open.join('')]); } else out += '\\"'; continue; }
      out += c === '\n' ? '\\n' : c === '\t' ? '\\t' : c < ' ' ? ' ' : c; continue; }
    if (c === '"') { text = true; out += c; continue; }
    if (c === '{' || c === '[') { open.push(c === '{' ? '}' : ']'); out += c; continue; }
    if (c === '}' || c === ']') { if (open[open.length - 1] !== c) break; out = out.replace(/[\s,]+$/, '') + c; open.pop(); ends.push([out.length, open.join('')]); if (!open.length) break; continue; }
    if (/[a-z]/i.test(c)) { WORD.lastIndex = i; const w = WORD.exec(t); if (!w) break; out += w[0]; i += w[0].length - 1; continue; }
    out += c;
  }
  const shut = (t, of) => t.replace(/[\s,]+$/, '') + [...of].reverse().join('');
  const tail = slip ? out.slice(0, -1) : out, first = parsed(shut(tail + (text ? CUT + '"' : ''), open.join(''))); if (first) return first;
  for (const [at, of] of ends.reverse().slice(0, 60)) { const j = parsed(shut(tail.slice(0, at), of)); if (j) return j; }
  return null;
}

// A title that begins with the name of its kind ("For: it is cheaper") says it twice: the kind stands beside it wherever it is shown
function ownTitle(title, kind) { const m = kind && /^(.+?)\s*[:\u2013\u2014]\s+(\S.*)$/.exec(title); return m && key(m[1]) === key(kind.name) ? m[2][0].toUpperCase() + m[2].slice(1) : title; }
/* Ideas as they stand under one another. A model puts an idea under another for three reasons, and only one of them is that it belongs to it:
     the steps of a list, each under the one before    an idea that is alone under one of its own kind comes after that one, beside it
     all of them under the answer said once more       where the answer leads to one idea alone, of its own kind, what stands under that one stands beside it,
                                                       and one that is no more than a heading over them is left out
     what belongs to it                                stays under it, MOST.deep levels down
   One that stands under itself stands on its own. Gives the ideas in the order they are read, and `now`: the place each had → the one it has. */
function laid(said, kind) {
  const same = (a, b) => !!a && !!b && a.id === b.id, up = i => said[i].under;
  said.forEach((x, i) => { for (let u = x.under, seen = new Set([i]); u >= 0; u = up(u)) { if (seen.has(u)) { x.under = -1; return; } seen.add(u); } });
  const order = [], first = treeOf(said), walk = i => { order.push(i); (first.under.get(i) || []).forEach(walk); }; first.top.forEach(walk);
  const now = said.map((x, i) => order.indexOf(i)), ideas = order.map(i => ({ ...said[i], under: up(i) < 0 ? -1 : now[up(i)] }));
  for (const [i, kids] of treeOf(ideas).under) if (kids.length === 1 && same(ideas[i].kind, ideas[kids[0]].kind)) ideas[kids[0]].beside = i;
  for (const x of ideas) if (x.beside !== undefined) { let u = x.beside; while (ideas[u].beside !== undefined) u = ideas[u].beside; x.under = ideas[u].under; }
  for (const x of ideas) delete x.beside;
  const { top, under } = treeOf(ideas), kids = top.length === 1 && same(ideas[0].kind, kind) ? under.get(0) || [] : [];      // (alone, it is the first)
  for (const i of kids) ideas[i].under = -1;
  if (kids.length && !ideas[0].text) { ideas.shift(); for (const x of ideas) if (x.under > 0) x.under--; now.forEach((k, i) => { now[i] = k - 1; }); }
  ideas.forEach(x => { let deep = 1; for (let u = x.under; u >= 0; u = ideas[u].under) if (++deep > MOST.deep) { x.under = -1; return; } });
  return { ideas, now };
}

// numbers as a model gives them, { columns: ['Channel', 'Left in CAD'], rows: [['Airbnb', 2650.5]] }, and the lines an intent holds them in
const cellOf = v => (typeof v === 'number' ? (Number.isFinite(v) ? String(Math.round(v * 100) / 100) : '') : plain(v === null || typeof v === 'object' ? '' : v, MOST.name).replace(CUT, '…').replace(/\|/g, '/'));
function tableOf(v) {
  const many = x => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x) : []), columns = many(v && v.columns).slice(0, MOST.columns).map(cellOf), rows = many(v && v.rows).slice(0, MOST.lines).map(r => columns.map((c, i) => cellOf(many(r)[i]))).filter(r => r[0] && r.slice(1).some(Boolean));
  return columns.length > 1 && rows.length ? { columns, rows } : null;
}
const tableSays = t => (t ? ['```chart', ...[t.columns, t.columns.map(() => '---'), ...t.rows].map(r => '| ' + r.join(' | ') + ' |'), '```'].join('\n') : '');
/* The answer a model was asked for, read from what it wrote:
     { kind, title, summary, writing, table: { columns, rows }, entities: [{ name, kind, maker, is, says }], ideas: [{ title, text, kind, about, under }], pictures, videos, language, notebook, finished, leads, laws, remember, shaped }
   `kind` is one of `kinds` or null (of an entity: what the model called it); `about` the name of the entity an idea speaks of; `under` the place in
   `ideas` of the one it belongs to, or -1. `leads`: whom it found, as it wrote them, where it was asked for that (apps/5699101.found.js, which reads them), `laws` what changed in the law (apps/9347229.found.js), and `remember` what its member said that is worth remembering (apps/7723776.learned.js): never a word of the answer. `table`: numbers beside its words, or null: what each line is of comes first. `finished`: an agent says that all of the task it was given is done (apps/3897375.agents.js).
   An answer that is no such object is taken as it is: its first line the title, the rest the summary. */
function planOf(raw, kinds = [], { pictures = MOST.pictures, videos = MOST.videos, seconds = v => v } = {}) {
  const words = String(raw || '').replace(/\r/g, '').trim(), j = read(words), none = { kind: null, writing: '', table: null, entities: [], ideas: [], pictures: [], videos: [], language: '', notebook: '', finished: false, leads: [], laws: [], remember: [] };
  if (!j || !(j.title || j.summary || j.writing)) { const [first, ...rest] = words.split('\n'); return { ...none, title: line(first, MOST.title), summary: body(rest.join('\n'), MOST.plain), shaped: false }; }
  const list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []), told = list(j.ideas).length ? list(j.ideas) : list(j.intents);
  const at = new Map(), said = [];      // at: the place a model gave an idea, and the one it has here
  told.forEach((x, i) => { const kind = kindOf(x.kind, kinds), title = ownTitle(line(x.title, MOST.title), kind), text = body(x.text, MOST.text); if ((!title && !text) || said.length >= MOST.ideas) return;
    at.set(i, said.length); said.push({ title, text, kind, about: line(x.about, MOST.name).replace(/^@/, ''), under: Number.isInteger(x.under) ? x.under : -1 }); });
  for (const x of said) x.under = at.has(x.under) ? at.get(x.under) : -1;
  const { ideas, now } = laid(said, kindOf(j.kind, kinds)); for (const [i, k] of at) at.set(i, now[k]);
  const names = new Set(), things = [];
  for (const x of list(j.entities)) { const name = plain(x.name, MOST.name), k = key(name) || name.toLowerCase(); if (!name || name.includes(CUT) || names.has(k) || things.length >= MOST.entities) continue; names.add(k);
    things.push({ name, kind: plain(x.kind, 40), maker: plain(x.maker, MOST.name), is: plain(x.is, MOST.is).replace(CUT, '…'), says: plain(x.says, MOST.says).replace(CUT, '…') }); }
  // the pictures it asks to be made: words to make each from, a caption, and which idea it belongs to (none: the lead)
  // (one that changes a picture or a video of the conversation, or goes on from it, says which: `from`, its @name, with `change` or `extend`)
  const piece = x => { const from = line(x.from, 80).replace(/^@/, ''), change = body(x.change, MOST.prompt), extend = body(x.extend, MOST.prompt), idea = Number.isInteger(x.idea) ? x.idea : x.intent;
    return { prompt: body(x.prompt, MOST.prompt) || change || extend, caption: line(x.caption, MOST.caption), idea: Number.isInteger(idea) && at.has(idea) ? at.get(idea) : -1, ...(from && (change || extend) ? { from, change, extend } : {}) }; };
  const rows = v => list(v).slice(0, 200).map(x => Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v === 'string' || typeof v === 'number').map(([k, v]) => [k, body(v, MOST.text)])));      // what it hands over beside its words
  const code = String(j.language || '').trim().toLowerCase(), writing = body(j.writing, MOST.writing), summary = body(j.summary, MOST.summary);
  return { kind: kindOf(j.kind, kinds), title: line(j.title, MOST.title) || line(summary || writing, MOST.title), summary, writing, table: tableOf(j.table), entities: things, ideas,
    pictures: list(j.pictures).map(piece).filter(x => x.prompt).slice(0, pictures), videos: list(j.videos).map(x => ({ ...piece(x), seconds: seconds(x.seconds) })).filter(x => x.prompt).slice(0, videos),
    language: /^[a-z]{2}$/.test(code) ? code : '', notebook: typeof j.notebook === 'string' ? body(j.notebook, MOST.notebook) : '', finished: j.finished === true, leads: rows(j.leads), laws: rows(j.laws), remember: rows(j.remember), shaped: true };
}
/* What a reply has said so far while it is written, in whole sentences: { title, text, ideas: [{ title, text }] }, or null where there is nothing of it yet. A title waits until it
   is whole, and a sentence until it has ended: whoever reads along reads no half thought, and nothing of a word that may have to be held back. The addresses a model writes
   after what it took from a page are left out: the finished answer references those pages. */
const ENDED = /^[\s\S]*(?:[.!?…。！？]["'”’»)\]]*(?=\s)|\n)/, ADDRESS = /\s*[([]?\bhttps?:\/\/[^\s)\]]+[)\]]?/g;
function soFar(raw) {
  const j = read(raw); if (!j) return null;
  const bare = v => String(v ?? '').replace(/\r/g, '').replace(/\[([^\]\n]*)\]\(https?:[^)\s]*\)/g, '$1').replace(ADDRESS, '');
  const title = v => (String(v ?? '').includes(CUT) ? '' : line(bare(v), MOST.title)), words = v => { const t = String(v ?? ''), at = t.indexOf(CUT); return body(bare(at < 0 ? t : (ENDED.exec(t.slice(0, at)) || [''])[0]), MOST.writing); };
  const ideas = (Array.isArray(j.ideas) ? j.ideas : Array.isArray(j.intents) ? j.intents : []).filter(x => x && typeof x === 'object').map(x => ({ title: title(x.title), text: words(x.text) })).filter(x => x.title || x.text).slice(0, MOST.ideas);
  const out = { title: title(j.title), text: [words(j.summary), words(j.writing)].filter(Boolean).join('\n\n'), ideas };
  return out.title || out.text || ideas.length ? out : null;
}
// everything an answer says, as one text: what a word its member never wants is looked for in
const wordsOf = plan => [plan.title, plan.summary, plan.writing, ...(plan.table ? [plan.table.columns, ...plan.table.rows].flat() : []), ...plan.entities.flatMap(x => [x.name, x.is, x.says]), ...plan.ideas.flatMap(x => [x.title, x.text, x.about]), ...plan.pictures.map(x => x.caption), ...plan.videos.map(x => x.caption), ...[...(plan.leads || []), ...(plan.laws || []), ...(plan.remember || [])].flatMap(x => Object.values(x))].filter(Boolean).join('\n');
// the ideas that stand on their own, and those under each: { top: [place], under: Map(place → [place]) }
function treeOf(ideas) { const under = new Map(), top = []; ideas.forEach((x, i) => { if (x.under < 0) top.push(i); else under.set(x.under, [...(under.get(x.under) || []), i]); }); return { top, under }; }

/* ---------- what an intent on Mench says of itself ---------- */
// the lines after the words of an intent: its kind, then what it names. `named`: [{ handle, name, says }], a name without a handle being no entity
const linesOf = (kind, named) => [kind ? '@' + kind.handle : '', ...named.map(x => (x.handle ? '@' + x.handle + (x.says ? ' ' + x.says : '') : '- ' + x.name + (x.says ? ': ' + x.says : '')))].filter(Boolean).join('\n');
const REF = /^@(\d+)(?:[ \t]+(\S.*))?$/, NAME = /^- (.{1,120}?)(?:: (\S.*))?$/;
/* From its words as Mench keeps them (references by id): { kind, about, named: [{ id, name, says }], bare }, or null where it is of no kind. Its
   kind is the reference to one that stands alone on a line, the first of them; right after it, line by line, what it names. One entity with nothing
   said of it is what an intent is about. `bare`: it says nothing more than its title, its kind, that entity, who asked and who reads it. `kinds`: the ids of the kinds; `quiet`, `says`: the entities, and the values, of the lines an answer ends with (who
   asked, what it took) */
function partsOf(words, kinds, { quiet = new Set(), says = new Set() } = {}) {
  const lines = String(words || '').replace(/\r/g, '').split('\n').map(l => l.trim()), at = lines.findIndex(l => { const m = REF.exec(l); return !!m && !m[2] && kinds.has(N(m[1])); }); if (at < 1) return null;      // (the first line is a title)
  const named = [];
  for (const l of lines.slice(at + 1)) {
    const m = REF.exec(l), n = m ? null : NAME.exec(l), id = m ? N(m[1]) : 0; if (!m && !n) break;
    if (m && (kinds.has(id) || quiet.has(id) || (m[2] && says.has(m[2])))) break;
    if (m ? !named.some(x => x.id === id) : true) named.push(m ? { id, name: '', says: m[2] || '' } : { id: 0, name: n[1], says: n[2] || '' });
  }
  const about = named.length === 1 && !named[0].says ? named[0] : null, own = l => { const m = REF.exec(l.replace(/^[;:.,_](?=@)/, '')); return !!m && (l[0] !== '@' || quiet.has(N(m[1])) || says.has(m[2])); };      // (a line of an answer about itself, or a limit)
  return { kind: N(REF.exec(lines[at])[1]), about, named, bare: (!!about || !named.length) && !lines.slice(1, at).some(l => l && !own(l)) && !lines.slice(at + 1 + named.length).some(l => l && !own(l)) };
}

// the kinds of link an AI may write in its answer, by their ids on Mench: Mention, Repost (leads to), Public Reply,
// Community Notes. Restrictions, automations and reports are for members to write, not for an answer.
const AI_LINKS = [MENTION, NEXT, REPLY, WARNING];
module.exports = { LIST, AI_LINKS, MOST, kindsOf, kindsSay, kindOf, joined, unfinished, read, soFar, planOf, tableSays, wordsOf, treeOf, linesOf, partsOf };
