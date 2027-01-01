// App 7256 on mench.com: Search (@Search). What an AI model may ask of Mench by its links, as the member who asks it, and only to read. What Mench is, in full: https://mench.com/about
'use strict';
/* A question in words, which guests this week speak Spanish, which homes have an airport within 10 km, is put by the model as a list and what has to be said of each in it (7256.links.js), and answered by the links themselves: it guesses nothing,
   and says of each why it is there. How it is put is told by a skill on Mench (`is`, the hashtag it was born with). */
const { PmsError } = require('./43017');
const text = says => says.map(x => (x.to ? '@' + x.to.handle + (x.far ? ' (' + (x.far / 1000).toFixed(1) + ' km)' : '') : x.text)).filter(Boolean).join(', ');

/* links   what answers it: ask(me, question);  Say: what that throws where it cannot */
module.exports = ({ links, Say }) => require('../skills').actions([
  { key: 'find_by_links', is: 'FindWhatItsLinksSay', takes: ['list', 'where?', 'from?', 'to?', 'order?', 'show?'], run: async (client, g, { me }) => {
    let r; try { r = await links.ask(me, { ...g, order: g.order }); } catch (e) { if (e instanceof Say) throw new PmsError(e.message, { kind: 'asked' }); throw e; }
    return { of: r.list.name, found: r.n, ...(r.n > r.rows.length ? { left_out: r.n - r.rows.length } : {}), ...(r.unknown ? { nobody_knows_where_they_are_from: r.unknown, guests_in_all: r.of } : {}), rows: r.rows.map(x => ({ name: x.name, ...(x.stay ? {} : { handle: '@' + x.handle }), ...Object.fromEntries(r.columns.map((c, i) => [c, text(x.says[i])]).filter(([, v]) => v)) })) };
  } }
]);
