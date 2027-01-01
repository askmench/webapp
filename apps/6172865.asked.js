// @ts-check
// App 6172865 on mench.com: Background View (@BackgroundView). What this server is asked most, for its own line in the log. What Mench is, in full: https://mench.com/about
'use strict';
/* A page that asks in a loop, and a robot that opens one page after another with a browser of its own, are seen by nothing else: each of their answers is quick and none is an error, and together they take the
   time of everybody. So every answer is counted under the site it was for, what asked for it, and the kind of its address. The kind holds only words this server gave its addresses itself: a name, a number, a file's
   own name and all that follows the ? are left out, and who asks is what a browser, a robot or a program calls itself: never whose it is. Nothing of it is written on Mench. */
const MOST = 400, FROM = 600, LINES = 2, KINDS = 6;          // how many kinds are kept apart between two lines, from how many answers a site's visitor is said (one a second), how many of them, and how many kinds of each

/** The kind of an address: '/icons/….woff2', '/api/entities/…', '/tasks/…', '/@…' @param {string} url @returns {string} */
function kindOf(url) {
  const path = String(url || '/').split('?')[0], at = /^\/(?:api\/)?[a-z][a-z.-]{0,30}(?=\/|$)/.exec(path), file = /\.[a-z0-9]{2,5}$/i.exec(path), first = at ? at[0] : path === '/' ? '/' : '/' + (path[1] === '@' ? '@' : '') + '…';
  return first.length === path.length || first === '/' ? first : (at ? first + '/…' : first) + (file ? file[0].toLowerCase() : '');
}
/** What asks, as it calls itself: the names of its parts, in their order and without their versions. 'Mozilla AppleWebKit Chrome Safari' is a browser, 'Mozilla Googlebot' a robot @param {string} agent @returns {string} */
const whoOf = agent => [...new Set([...String(agent).slice(0, 400).matchAll(/([A-Za-z][\w.-]{1,40})\/\d/g)].map(m => m[1]))].join(' ') || 'who does not say';
module.exports = () => {
  /** @type {Map<string, { n: number, kinds: Map<string, number> }>} */ let by = new Map(); let held = 0;
  return {
    /** one more answer @param {{ url?: string, headers: Record<string, any> }} req */
    count(req) {
      const who = String(req.headers.host || '').slice(0, 80) + ' by ' + whoOf(String(req.headers['user-agent'] || '')), kind = kindOf(req.url || ''); let one = by.get(who);
      if (!one) { if (held >= MOST) return; by.set(who, one = { n: 0, kinds: new Map() }); held++; }
      one.n++; if (!one.kinds.has(kind) && ++held > MOST) return; one.kinds.set(kind, (one.kinds.get(kind) || 0) + 1);
    },
    /** what the log says of the time since it last said it, or nothing where nobody asked that much. The count begins again @returns {string} */
    says() {
      const all = [...by].filter(([, x]) => x.n >= FROM).sort((a, b) => b[1].n - a[1].n).slice(0, LINES); by = new Map(); held = 0;
      return all.map(([who, x]) => x.n + ' for ' + who + ' (' + [...x.kinds].sort((a, b) => b[1] - a[1]).slice(0, KINDS).map(([kind, n]) => kind + ' ' + n).join(', ') + ')').join('; ');
    },
  };
};
Object.assign(module.exports, { kindOf, whoOf });
