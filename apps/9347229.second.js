// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). An AI model reads its rules a second time, each beside its official page.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that references @LawSecondLook does this once a run, as its writer and on their key, with the AI model it names, else the one that answers for them. How many rules a run reads stands behind that reference
   (@RulesReadTwiceInARun where it says none).

     which rules    those nobody held beside their page since they were written, or since the daily look (apps/9347229.check.js) found another text there, where a program can read that page. A loop that references
                    @LawPageNotOpened as well reads the others alone: those on that list, the longest unread first and none that was read in the last @DaysBetweenReadingsOfALaw days, so that a page the daily look cannot
                    read is looked at all the same
     beside what    what of the official page bears on a rule, @CharactersOfAPageBesideARule at the most, which the server opens and cuts out, so that no token is spent on the rest of it. Where a program cannot read the page (it turns programs away, is a file, or does
                    not show them the section) the rule goes on @LawPageNotOpened, and the AI model of the other loop opens the page itself. So it goes with one of which the text says nothing
     what it is told  the skill #ReadRulesOfTheLawBesideTheirPages
     what is kept   each answer, as an intent under the loop, for its writer alone. Each rule stands on the list @LawReadTwice from then on, in the name of the AI model, with the day, and where its page would not open for it
                    either, with that. One whose page says something else stands on @LawPageChanged as well, with what it says: it is read again by whoever keeps the law up to date (apps/9347229.found.js), and no rule is changed
                    here. One that stood there because its text is another one, and still says what that says, is off it: most texts that change, change elsewhere */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const mench = require('../interactions'), { onList } = require('../listed'), { objectIn } = /** @type {any} */ (require('./5699954')), { ANSWERS } = /** @type {any} */ (require('../readers')), { LISTED_INTENT: LISTED } = require('../ids'), pub = require('../publish'), { inert } = /** @type {any} */ (require('./7663199')), { pagesOf } = /** @type {any} */ (require('./9347229.check'));
const HOW = 'ReadRulesOfTheLawBesideTheirPages', skill = require('../skills').reads({ [HOW]: { needs: 'day', may: 'opens', holds: ['"rules"', '"rule"', '"same"', '"why"', '"unread"'] } });
const MOST = require('../numbers')({ run: 'RulesReadTwiceInARun', once: 'RulesReadTwiceInAQuestion', asks: 'QuestionsOnTheLawAtOnce', days: 'DaysBetweenReadingsOfALaw', pages: 'WebPagesReadInAnAnswer', shown: 'CharactersOfAPageBesideARule' });
const ROOM = 50000;      // how much of the official texts one question holds: an AI model is shown 60,000 letters of a question (aside in apps/3467924.js), and the rules take some of them
const N = Number, low = v => String(v || '').trim().toLowerCase(), line = (v, most = 400) => inert(String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most));

/* ---------- pure ---------- */
/** What a model said of the rules it was shown, each once: [{ r, same } | { r, other: what its page says } | { r, unread: why it was not read }], null where the answer cannot be read @param {string} said @param {any[]} rules */
function rowsOf(said, rules) {
  const j = objectIn(said); if (!j || !Array.isArray(j.rules)) return null; const of = new Map(j.rules.filter(x => x && x.rule).map(x => [low(x.rule).replace(/^#/, ''), x]));
  return rules.map(r => { const x = of.get(low(r.hashtag)) || {}, quote = line(x.quote, 200); return /^(yes|true)$/i.test(String(x.same || '')) ? { r, same: true } : line(x.why) ? { r, other: line(x.why) + (quote ? ' “' + quote + '”' : '') } : { r, unread: line(x.unread, 200) || Sx('SayItSaidNothingOfIt63m4', "it said nothing of it") }; });
}
/** The rules in as many questions as it takes: those whose text is at hand, so many at once and no more text in one than a question holds, and those whose page the model opens, no more pages in one than it may open
    @param {{ r: any, text: string }[]} list @param {{ once: number, pages: number }} most @returns {{ r: any, text: string }[][]} */
function questions(list, { once, pages }) {
  const out = /** @type {{ r: any, text: string }[][]} */ ([]); let left = 0; for (const x of list.filter(x => x.text)) { const last = out[out.length - 1]; if (last && last.length < once && x.text.length <= left) { last.push(x); left -= x.text.length; } else { out.push([x]); left = ROOM - x.text.length; } }
  let now = /** @type {{ r: any, text: string }[]} */ ([]), urls = new Set(); for (const x of list.filter(x => !x.text)) { const more = pagesOf(x.r).filter(u => !urls.has(u)); if (now.length && (now.length >= once || (more.length && urls.size + more.length > pages))) { out.push(now); now = []; urls = new Set(); } now.push(x); for (const u of pagesOf(x.r)) urls.add(u); }
  return now.length ? [...out, now] : out;
}
/** A rule as it is shown to the model @param {any} r @param {string} text */
const shown = (r, text) => ['#' + r.hashtag, 'of: ' + r.where, 'title: ' + r.title, 'when: ' + r.when, 'says: ' + r.says, r.value ? 'comes_to: ' + r.value : '', 'section: ' + r.cite, r.changes ? 'changes_on: ' + r.changes : '', text ? 'text:\n"""\n' + inert(text) + '\n"""' : 'page: ' + pagesOf(r).join(' and ')].filter(Boolean).join('\n');

/** @param {any} at q; born; law: the law as it stands (apps/9347229.js); check: opens an official page and finds what of it bears on a rule (apps/9347229.check.js); ai: asks an AI model; now; log */
module.exports = ({ q, born, law, check, ai, now = Date.now, log = () => {} }) => {
  /** One run: { found, trouble } @param {any} site @param {any} me @param {{ intent: number, hashtag: string }} loop @param {any} model who reads: { app, model } */
  async function run(site, me, loop, model) {
    const at = await born.idsOf(q, ['LawSecondLook', 'LawReadTwice', 'LawPageNotOpened', 'LawPageChanged']), its = N(at.lawsecondlook), twice = N(at.lawreadtwice), away = N(at.lawpagenotopened), changed = N(at.lawpagechanged), day = new Date(now()).toISOString().slice(0, 10); if (!its || !twice || !away || !changed) return { found: [], trouble: [] };
    const says = await mench.links(q, { intent_in: loop.intent, entity_in: [its, away], entity_out: mench.NONE, intent_out: mench.NONE }, 'entity_in, value', 'id'), most = parseInt((says.find(l => N(l.entity_in) === its) || {}).value, 10) || MOST.run, opens = says.some(l => N(l.entity_in) === away);
    const all = async list => (await mench.links(q, { with: { c: 'id' }, if: onList('l', list) }, 'l.id, l.intent_in, l.value, c.time', 'l.id')).map(l => ({ of: N(l.intent_in), id: N(l.id), says: l.value || '', time: new Date(l.time).getTime() })), on = async list => new Map((await all(list)).map(l => [l.of, { id: l.id, time: l.time, why: l.says.slice(11) }])), had = await on(twice), shut = await on(away), flags = (await all(changed)).filter(l => !l.says);
    const last = r => { const l = had.get(r.id); return l && l.id > r.version ? l.time : 0; }, flagged = r => flags.filter(l => l.of === r.id && l.id > r.version).map(l => l.id), due = (await law.now()).rules.filter(r => pagesOf(r).length && (opens ? shut.has(r.id) && (now() - last(r) > MOST.days * 86400000 || (shut.get(r.id).why && shut.get(r.id).time > last(r))) : !shut.has(r.id) && (!last(r) || flagged(r).length))).sort((a, b) => last(a) - last(b) || a.of - b.of || a.id - b.id), list = due.slice(0, most); if (!list.length) return { found: [], trouble: [] };
    if (!model) throw new pub.Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstTheLawIsR5jlh', "connect {an AI model} with your own key first: the law is read with it"));
    // the official pages, each opened once and one of a site at a time. A rule whose page a program could not read stands on the list of those from now on, and comes off it where that works again
    // (what a program reads of it was shown to an AI model before and says nothing of the rule, which stands beside it there: the model opens the page itself)
    const shows = await check.pages(list.filter(r => !(shut.get(r.id) || { why: '' }).why), (texts, r) => check.shown(texts, r, MOST.shown));
    const close = async (r, why = '') => { if (!shut.has(r.id)) shut.set(r.id, { id: N(await mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: away, value: (day + ' ' + why).trim() })), time: now(), why }); }, parts = /** @type {{ r: any, text: string }[]} */ ([]);
    for (const r of list) { const text = shows.get(r.id) || ''; if (!text) await close(r); else if (shut.has(r.id)) { await mench.takeBack(q, site.id, me.id, [shut.get(r.id).id]); shut.delete(r.id); } if (text || opens) parts.push({ r, text }); }
    const types = await pub.types(q), reply = types.byId.get(ANSWERS[0]), mark = reply ? (reply.prefix || '') + reply.sign : '', [about] = await mench.entities(q, { id: its }, 'handle'), rows = /** @type {any[]} */ ([]), trouble = []; let cost = 0, by = '';
    const ask = async some => {
      const open = !some[0].text, rules = some.map(x => x.r); let said = /** @type {any[] | null} */ (null);
      try {
        const made = await ai.aside(site, me, { app: model.app.handle, model: model.model || '', title: Sx('SayTheLawBesideItsOfficialPages95xp', "The law beside its official pages: {}", [...new Set(rules.map(r => r.where))].join(', ')), system: skill(HOW, { day, opens: open }), text: some.map(x => shown(x.r, x.text)).join('\n\n'), web: open ? { searches: 1, reads: MOST.pages } : null, may: () => true, by: loop.intent, refs: [about.handle], limits: [';@' + me.id], more: mark ? [mark + loop.hashtag] : [],
          reshape: answer => { said = rowsOf(answer, rules); return said ? said.map(x => '#' + x.r.hashtag + ' ' + (x.same ? Sx('SaySaysWhatItsPageSays6vky', "says what its page says") : x.other ? x.other : Sx('SayWasNotRead1bwn', "was not read: {}", x.unread))).join('\n') : ''; } });
        const [u] = await mench.entities(q, { named: made.by.handle }, 'id'), who = N(u.id); cost += N(made.cost) || 0; by = made.by.name || made.by.handle;
        for (const x of said || []) {
          if (open || !x.unread) await mench.write(q, site.id, who, LISTED, { intent_in: x.r.id, entity_out: twice, value: x.unread ? day + ' ' + x.unread : day, replaces: had.has(x.r.id) ? had.get(x.r.id).id : undefined });
          if (x.unread) await close(x.r, x.unread); else await mench.takeBack(q, site.id, who, flagged(x.r)); if (x.other) await mench.write(q, site.id, who, LISTED, { intent_in: x.r.id, entity_out: changed, value: x.other });
        }
        rows.push(...(said || []));
      } catch (e) { if (!(e instanceof pub.Say)) log('[law] rules were not held beside their pages: ' + String(e && e.message).slice(0, 200)); trouble.push(e instanceof pub.Say ? e.message : Sx('SayItDidNotWorkThisTime8w9g', "it did not work this time")); }
    };
    const queue = questions(parts, { once: MOST.once, pages: MOST.pages }); await Promise.all(Array.from({ length: MOST.asks }, async () => { for (let some = queue.shift(); some; some = queue.shift()) await ask(some); }));
    const other = rows.filter(x => x.other), unread = rows.filter(x => x.unread), tags = list$ => list$.slice(0, 30).map(x => '#' + x.r.hashtag).join(' '), found = [];
    log('[law] ' + rows.length + ' of ' + list.length + ' rules were held beside their pages' + (opens ? ', which a program cannot read' : '') + ': ' + (rows.length - other.length - unread.length) + ' say the same, ' + other.length + ' are to be read again and ' + unread.length + ' could not be read there; ' + (due.length - list.length) + ' have their turn later; $' + cost.toFixed(4) + (opens ? '' : check.why(list)));
    if (rows.length) found.push(Sx('SayHeldRulesBesideTheirOfficialPagesAndSayWhatT5f0x', "{} held {} rules beside their official pages, and {} say what the law says", by, rows.length, rows.length - other.length - unread.length)); if (other.length) found.push(Sx('SayTheseAreToBeReadAgain8uzv', "these are to be read again: {}", tags(other))); if (unread.length) found.push(Sx('SayThePageOfTheseCouldNotBeRead4z51', "the page of these could not be read: {}", tags(unread)));
    return { found, trouble: [...new Set(trouble)].slice(0, 3) };
  }
  return { run };
};
require('../numbers').live(module.exports, { rowsOf, questions, shown });
