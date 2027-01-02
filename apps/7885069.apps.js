// @7885069 on mench.com: Numbers That Decide (@NumbersThatDecide). Which numbers each app goes by. What Mench is, in full: https://mench.com/about
'use strict';
/* A number the site decides by is an entity on one of the lists under @NumbersThatDecide (numbers.js), and the code asks for it by the handle it was born with. So which app goes by which number is
   read from the code as it is written, and nothing is kept of it anywhere: a file of an app is named by the app's number, and says the numbers it asks for where it asks for them:

     require('../numbers')({ lines: 'LinesOfADay', wait: ['MinutesAnAnswerMayTake', 60000] })      what its server part goes by
     decides('LinesShownOfADay'), longest('CharactersInAName')                                      what its page goes by

   The line over an app that says what is in play in it counts them with its skills and loops, and shows each with what it decides and how much it is (apps/6287.js, page/inview.js). A test is no part of an app.

     asksFor(words)   the numbers a file asks for, by the handles they were born with
     byApp()          Map(the number of an app → those handles), read once
     of(ids)          what these apps go by, as Mench has it now: [{ handle, name, about, value, link, list: { handle, name } }], by name. One Mench holds no number for is left out */
const fs = require('fs'), path = require('path');
const mench = require('../interactions'), numbers = require('../numbers'), { INCLUDE } = require('../ids');
const N = Number, FILE = /^(\d+)\.(?:[\w-]+\.)*js$/, low = h => String(h).toLowerCase();
/** @param {string} words */
function asksFor(words) {
  const out = new Set();
  for (const m of words.matchAll(/require\('\.\.?\/numbers'\)\(\{([\s\S]*?)\}\)/g)) for (const h of m[1].matchAll(/'([A-Za-z][A-Za-z0-9]*)'/g)) out.add(low(h[1]));
  for (const m of words.matchAll(/\b(?:decides|longest)\('([A-Za-z][A-Za-z0-9]*)'/g)) out.add(low(m[1]));
  return out;
}
/* q, born     asks the database; the handles things were born with
   folder      where the files of the apps are */
module.exports = ({ q, born, folder = __dirname }) => {
  let kept = null;
  const byApp = () => { if (kept) return kept; const out = new Map();
    for (const name of fs.readdirSync(folder)) { const m = FILE.exec(name); if (!m || name.endsWith('.test.js')) continue; const its = asksFor(fs.readFileSync(path.join(folder, name), 'utf8')); if (its.size) out.set(m[1], new Set([...(out.get(m[1]) || []), ...its])); }
    return (kept = out); };
  async function of(ids) {
    const asked = [...new Set((ids || []).flatMap(id => [...(byApp().get(String(id)) || [])]))]; if (!asked.length) return [];
    const at = await born.idsOf(q, [numbers.LIST, ...asked]), top = N(at[low(numbers.LIST)]) || 0, its = asked.map(h => N(at[h]) || 0).filter(Boolean); if (!top || !its.length) return [];
    const lists = (await mench.links(q, { entity_in: top, entity_type: INCLUDE, alone: true }, 'entity_out AS id')).map(r => N(r.id)); if (!lists.length) return [];
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: lists, entity_out: its, entity_type: INCLUDE, alone: true }, `l.id AS link, l.entity_in AS list, l.value, u.id, u.handle, u.name, u.bio`, 'l.id'), named = new Map((await mench.entities(q, { id: lists }, 'id, handle, name')).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle }])), seen = new Set();
    return rows.filter(r => /^\s*\d/.test(String(r.value ?? '')) && !seen.has(N(r.id)) && !!seen.add(N(r.id))).map(r => ({ handle: r.handle, name: r.name || r.handle, about: String(r.bio || '').replace(/\s+/g, ' ').trim(), value: String(r.value).trim(), link: String(r.link), list: named.get(N(r.list)) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  return { of, byApp };
};
Object.assign(module.exports, { asksFor });
