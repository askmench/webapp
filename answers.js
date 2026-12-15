// @ts-check
'use strict';
// The answers to a post that asks several things at once, kept as one value (Shervin, 13 December 2026, 1:28 pm): "We
// would allow the same post to be of multiple form types at the same time ... the same post can be a starting post ... but
// it could also collect text, and it could collect a URL. If all of those options are selected, the user would only
// complete that form when they submit all those answers together. All those answers required by that form, combined,
// would be stored in the value message of the view that discovers that post, so that all data is stored for that user, no
// matter how many data inputs we're trying to collect from them. It's later accessible by them and by the admins of the
// post."
//
// A post that asks for one written thing keeps its answer as it always did: the words themselves. A post that asks for
// more than one keeps them together in the value of the member's link at the post (the link the walk writes, apps/44328.js):
// one object, a part for each form, by what the form asks for:
//
//     ⁣{"text":"We arrive late","url":"https://example.com/booking","number":"3"}
//
// It begins with the invisible mark that no written answer can begin with (U+2063), so it is never mistaken for words a
// member typed. What a post picks among (its choices) and a file it is sent are links of their own, as before.
const MARK = '⁣';
const PARTS = ['text', 'date', 'number', 'url', 'sign'];      // what is written, in the order it is kept

// the parts ({ text, url, ... }) as one value
function pack(parts) {
  const out = {};
  for (const k of PARTS) if (parts && parts[k] !== undefined && parts[k] !== null && String(parts[k]) !== '') out[k] = String(parts[k]);
  return Object.keys(out).length ? MARK + JSON.stringify(out) : '';
}
// a value read back: its parts when it holds several, null when it is the plain words of one answer
function unpack(value) {
  const v = String(value ?? '');
  if (!v.startsWith(MARK + '{')) return null;
  try { const o = JSON.parse(v.slice(1)); if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    const out = {}; for (const k of PARTS) if (typeof o[k] === 'string' && o[k]) out[k] = o[k]; return out; } catch (e) { return null; }
}
// one part of a value, whichever way it is kept: `kind` of a packed value, or the value itself where it holds one answer
const partOf = (value, kind) => { const u = unpack(value); return u ? u[kind] || '' : String(value ?? ''); };
// a value in words, for a list or a sheet: its parts one after another (a signature by the name signed with)
function plain(value) {
  const u = unpack(value);
  if (!u) return String(value ?? '');
  return PARTS.filter(k => u[k]).map(k => k === 'sign' ? u[k].split('\n')[0] : u[k]).join(' · ');
}
module.exports = { MARK, PARTS, pack, unpack, partOf, plain };
