// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: what is kept of one page until it is on Mench. What Mench is, in full: https://mench.com/about
//
// The panel beside a page (snap.js) and the page that reads a whole website (website.js) go by the same: S, one page as it stands with its member,
//   { page, open, look, names, ideas, who, mode, found, done }      page: read.js; look: what Mench knows of it; names, ideas: what would be put, each as its member left it
import { Tx } from './words.js';

export const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
export const says = (t, name) => { const i = t.toLowerCase().indexOf(name.toLowerCase()), edge = c => !c || !/[\p{L}\p{N}]/u.test(c); return i >= 0 && edge(t[i - 1]) && edge(t[i + name.length]); };
export const shut = S => S.open !== 'open';
// who wrote it, offered as an entity and never ticked unasked
const writer = (S, again) => (S.page.writer && (again || !S.names.some(n => same(n.name, S.page.writer))) ? [{ name: S.page.writer, kind: (S.look.kinds.find(k => k.hand) || {}).name || '', hand: true, is: Tx('SayWritesFor22yu', "Writes for {}", S.page.website) }] : []);

// What Mench is asked of a page. Of one only its member can open: no more than which AI and which spaces they have
const sizeOf = S => S.page.size || S.page.text.length;
export const toLook = S => (shut(S) ? { closed: true, names: [], size: sizeOf(S) } : { url: S.page.url, names: S.page.names.map(n => n.name), size: sizeOf(S) });
export function looked(S, l) {
  S.look = l; const p = S.page, of = new Map(l.names.map(n => [n.name.toLowerCase(), n])), on = p.names.map(n => ({ ...n, ...(of.get(n.name.toLowerCase()) || {}) }));
  S.names = shut(S) ? [] : [...on.filter(n => n.on), ...writer(S), ...on.filter(n => !n.on && !n.no && !n.part && (n.title || n.n > 1) && (/\s/.test(n.name) || n.n > 2)).slice(0, 5)];
  S.who = shut(S) ? 'me' : l.first === 'me' || l.spaces.some(s => s.handle === l.first) ? l.first : 'all'; S.mode = l.model ? 'ai' : 'free';
}
// The one question to their own AI, and what it found
export const toRead = S => { const p = S.page; return { ...(shut(S) ? { closed: true } : { url: p.url }), title: p.title, website: p.website, writer: p.writer, day: p.day, text: p.text, names: S.names.filter(n => n.on).map(n => ({ name: n.name, use: n.on.handle })) }; };
export function found(S, r) {
  const had = S.names.filter(n => (n.on || n.want) && !r.names.some(x => same(x.name, n.name))); S.names = [...r.names.map(n => ({ ...n, want: !n.on && !n.no && !n.hand })), ...had, ...writer(S, true).filter(w => ![...r.names, ...had].some(n => same(n.name, w.name)))];
  S.ideas = [...r.ideas.map(x => ({ ...x, about: x.about.map(i => r.names[i].name), near: x.same, same: !!(x.same && x.same.sure), on: true })), ...S.ideas.filter(x => x.mine)]; S.found = { name: r.by.name, cost: r.cost };
}
// Which of them may be on Mench already. Of a page only its member can open, only among the ideas they wrote themselves
export const toNear = (S, list, long) => ({ ...(shut(S) ? { closed: true } : { url: S.page.url }), texts: list.map(x => x.t.slice(0, long)), names: S.names.filter(n => n.on).map(n => ({ use: n.on.handle })) });
export const nears = (list, r) => list.forEach((x, i) => { x.near = r.near[i]; x.same = !!(r.near[i] && r.near[i].sure); });
// What is chosen now: an idea that is on Mench with this page behind it already adds nothing
export const shown = S => S.ideas.filter(x => S.mode === 'ai' || x.mine), isNew = (S, x) => x.on && !(x.near && x.same && S.look && S.look.kept.some(k => k.hashtag === x.near.hashtag));
export const wanted = S => (S.who === 'all' ? S.names.filter(n => n.want && !n.on) : []), unsure = S => shown(S).filter(x => x.on && x.near && !x.near.sure && !x.told);      // unsure: close to one that is there, and its member has not said which
export function toPut(S) {
  const p = S.page, all = S.names, open = S.who === 'all';
  return { url: p.url, title: p.title, description: p.description, image: p.image, icon: p.favicon || p.icon, website: p.website, writer: p.writer, day: p.day, closed: shut(S), who: open || S.who === 'me' ? S.who : '@' + S.who, names: all.map(n => ({ name: n.name, kind: n.kind || '', is: n.is || '', use: n.on ? n.on.handle : '', make: open && !!n.want && !n.on })),
    ideas: shown(S).filter(x => x.on).map(x => ({ t: x.t, kind: x.kind ? x.kind.handle : '', by: x.by, about: all.map((n, i) => ((x.about || []).some(a => same(a, n.name)) || says(x.t, n.name) ? i : -1)).filter(i => i >= 0), same: x.near && x.same ? x.near.hashtag : '', other: !!x.told && !x.same })), ...(S.gone && S.gone.length ? { gone: S.gone.map(g => g.at), seen: S.seen } : {}) };
}
