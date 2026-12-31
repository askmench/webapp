// The three tables of what stands get their names of today, wherever the code names one: mench.entities → mench.active_entities, mench.intents → mench.active_intents,
// mench.links → mench.active_links, and their indexes and rules with them. What Mench is, in full: https://mench.com/about
//
//   node toactive.js <the folder of the repository>        says how many files it changed. Run twice, it changes nothing the second time
//
// It touches the words of a text (SQL), of a regular expression and of a comment, and never the code itself: mench.entities(q, …), mench.intents(…) and mench.links(…) are the
// words the code asks in (interactions.js), and stay.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(process.argv[2] || '.'), acorn = require(process.env.ACORN || path.join(root, 'node_modules', 'acorn'));
// the indexes and the rules of the three tables, as db/schema.sql names them
const OF = ['entities_handle', 'entities_handle_ok', 'entities_handle_like', 'entities_name_search', 'entities_name_like', 'entities_bio_search', 'intents_hashtag', 'intents_hashtag_ok', 'intents_hashtag_like', 'intents_creator', 'intents_name_search', 'intents_text_search',
  'links_of_intent', 'links_to_intent', 'links_thread', 'links_entity_intent', 'links_member', 'links_under', 'links_by', 'links_contact', 'links_left_out', 'links_dated', 'links_value_like'];
const INDEX = new RegExp('(?<!\\w)(' + OF.join('|') + ')(?!\\w)', 'g');
const text = s => s.replace(/(?<![\w])(INTO )?mench\.(entities|intents|links)\b(\()?/g, (m, into, t, call) => (call && !into ? m : (into || '') + 'mench.active_' + t + (call || ''))).replace(INDEX, 'active_$1');
const pattern = s => s.replace(/(mench\\?\.)(entities|intents|links)\b(?!\\\()/g, '$1active_$2').replace(INDEX, 'active_$1');
function js(src) {
  const parts = []; let seen = [];
  const opt = { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, onComment: (b, t, s, e) => seen.push([s, e, 'comment']), onToken: t => { if (['string', 'template', 'regexp'].includes(t.type.label)) seen.push([t.start, t.end, t.type.label]); } };
  try { acorn.parse(src, opt); } catch (e) { seen = []; for (const t of acorn.tokenizer(src, opt)) void t; }      // (a part of the page is not whole by itself: read word by word)
  let at = 0; for (const [s, e, kind] of seen.sort((a, b) => a[0] - b[0])) { if (s < at) continue; parts.push(src.slice(at, s), (kind === 'regexp' ? pattern : text)(src.slice(s, e))); at = e; }
  return parts.join('') + src.slice(at);
}
const sql = s => s.replace(/\bmench\.(entities|intents|links)\b/g, 'mench.active_$1').replace(INDEX, 'active_$1');
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(f => /\.(js|sql)$/.test(f) && !/(^|\/)(toactive\.js|rename(\.test)?\.js)$/.test(f) && fs.existsSync(path.join(root, f)));
let n = 0; for (const f of files) {
  const at = path.join(root, f), was = fs.readFileSync(at, 'utf8'); if (!/entities|intents|links/.test(was)) continue;
  let is = was; try { is = f.endsWith('.sql') ? sql(was) : js(was); } catch (e) { console.log('left as it is, it could not be read: ' + f + ' (' + e.message + ')'); }
  if (is !== was) { fs.writeFileSync(at, is); n++; if (process.env.SAY) console.log(f); }
}
console.log(n + ' files say the tables by their names of today');
