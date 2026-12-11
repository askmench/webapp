// Guardrails (Shervin, 10 December 2026): what the harness checks before a post is sent to an AI, and before an answer
// is written. Kept wholly in the Mench protocol: every rule is a field of a dynamic profile, @AIGuardrails, which each
// member fills in the editor like any other profile. A choice is the link that places the member under an option; a
// list of words is the value of their link under a field.
//
//   @AIMask            a choice of several: what is replaced by a stand-in before a model sees it
//     @MaskKeys          keys, tokens and what follows a word such as "password:"
//     @MaskCards         card numbers (13 to 19 digits that pass the card check)
//     @MaskEmails        email addresses
//     @MaskPhones        phone numbers
//   @AIMaskWords       words or phrases of the member's own, masked the same way
//   @AINeverSend       words or phrases: a post that holds one, or answers or leads to a post that does, is sent to no AI
//   @AINeverAnswer     words or phrases: an answer that holds one is held back, and says so in its place
// A workspace takes the same profile: its maker fills it, and its rules hold, beside each member's own, for every post
// that names the workspace and is written by one of its people.
//
// A mask goes both ways. What is sent holds "[email 1]" where the address stood, the same stand-in for the same
// address throughout one answer. What comes back (the answer, and what a model asks a connection for) has each
// stand-in for an address, a phone number or a word of the member's put back, so the answer reads as if nothing had
// been hidden, and its maker never saw it. A key and a card number are not put back: an answer never repeats one.
//
// Every test here is a fixed rule: a pattern or a word found in a text. No AI is asked and no tokens are spent to
// check. When a rule changes what is sent, the answer says so on a line of its own, as it says its token counts; when
// one stops a post from being sent, a link of the hidden type @FailedAnswer at the post names the rule.
'use strict';
const N = Number;
const BORN = { mask: 'aimask', keys: 'maskkeys', cards: 'maskcards', emails: 'maskemails', phones: 'maskphones', words: 'aimaskwords', never: 'aineversend', neverAnswer: 'aineveranswer' };
const KINDS = ['keys', 'cards', 'emails', 'phones'];
// what a model reads in place of each: said to a model, so it stays in the code
const LABEL = { keys: 'key', cards: 'card', emails: 'email', phones: 'phone', words: 'masked' };
const RESTORED = new Set(['emails', 'phones', 'words']);     // put back in what comes back; a key and a card number never are

/* ---------- the rules: pure, no ledger ---------- */
// the words or phrases of a list a member typed: separated by commas, semicolons or new lines
const listOf = value => [...new Set(String(value ?? '').split(/[,;\n]+/).map(s => s.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').replace(/\s+/g, ' ')).filter(s => s.length >= 2 && s.length <= 80))].slice(0, 80);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// one pattern that finds any of the words as a whole word, in any script and any case; the longer of two that begin alike first
const finder = words => { const list = (words || []).filter(Boolean); return list.length ? new RegExp('(?<![\\p{L}\\p{N}_])(?:' + list.slice().sort((a, b) => b.length - a.length).map(w => esc(w).replace(/ /g, '\\s+')).join('|') + ')(?![\\p{L}\\p{N}_])', 'giu') : null; };
// the first of the words a text holds, as its member typed it; '' when it holds none
function holds(text, words) {
  const re = finder(words), m = re ? re.exec(String(text ?? '')) : null;
  if (!m) return '';
  const got = m[0].replace(/\s+/g, ' ').toLowerCase();
  return words.find(w => w.toLowerCase() === got) || m[0];
}
// a card number: 13 to 19 digits that pass the check every card number passes
const luhn = digits => { let sum = 0, alt = false; for (let i = digits.length - 1; i >= 0; i--) { let d = digits.charCodeAt(i) - 48; if (alt) { d *= 2; if (d > 9) d -= 9; } sum += d; alt = !alt; } return digits.length >= 13 && digits.length <= 19 && sum % 10 === 0 && !/^0+$/.test(digits); };
// what reads as a key: the shapes the well-known makers give theirs, a signed web token, a private key, what follows "Bearer"
const KEY_SHAPES = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g,
  /\b(?:sk|pk|rk)[-_](?:live|test|proj|ant|or|svcacct)[-_][A-Za-z0-9_-]{12,}/g,
  /\bsk-[A-Za-z0-9_-]{20,}/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/g, /\bgithub_pat_[A-Za-z0-9_]{30,}\b/g,
  /\bxox[abeprs]-[A-Za-z0-9-]{10,}/g, /\bAKIA[0-9A-Z]{16}\b/g, /\bAIza[0-9A-Za-z_-]{35}\b/g, /\brnd_[A-Za-z0-9]{20,}\b/g, /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/g,
  /\bBearer\s+([A-Za-z0-9._~+/-]{20,}=*)/g];
// and what follows a word that names one: "password: hunter22", "api_key = abc123def"; the word stays, its value is masked
const KEY_NAMED = /\b(?:pass(?:word|code|phrase)?|pwd|secret|token|api[ _-]?key|access[ _-]?key|client[ _-]?secret)\b(\s*[:=]\s*)(["'`]?)([^\s"'`,;]{6,200})\2/gi;
const EMAIL = /[A-Za-z0-9][A-Za-z0-9._%+-]{0,63}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const CARD = /(?<![\d-])\d(?:[ -]?\d){12,18}(?![\d-])/g;
const PHONE = /(?<![\w.,$#/+-])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{2,4}(?:[\s.-]\d{2,4}){1,5}(?![\w-])|(?<![\w.,$#/+-])\+?\d{10,14}(?![\w.-])/g;
// a phone number, and not a date, a time, an amount or a code: 9 to 15 digits; a group of two digits only in a number that opens with + or has four groups
const phoneLike = (s, text, at) => {
  const digits = s.replace(/\D/g, ''), groups = s.replace(/^\+/, '').split(/[\s.()-]+/).filter(Boolean);
  if (digits.length < 9 || digits.length > 15) return false;
  if (/^(?:19|20)\d{2}[-./]\d{1,2}[-./]\d{1,2}/.test(s) || /^\d{1,2}[-./]\d{1,2}[-./](?:19|20)\d{2}$/.test(s)) return false;      // a date
  if (/^[:]\d/.test(text.slice(at + s.length, at + s.length + 2))) return false;                                           // a time follows: a date and an hour
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(s)) return false;                                                                 // an address on a network
  if (groups.some(g => g.length === 2) && !s.startsWith('+') && groups.length < 4) return false;
  if (groups.length === 1 && !s.startsWith('+') && digits.length !== 10 && digits.length !== 11) return false;
  return true;
};
// Every stretch of a text a rule masks: [{ at, end, kind, value }], none overlapping, in the text's order. Keys first, so
// a key is never read as a phone number; then cards, emails, phones, and the member's own words.
function findAll(text, rules) {
  const t = String(text ?? ''), found = [], kinds = rules.kinds || new Set();
  const take = (at, value, kind) => { if (value && !found.some(f => at < f.end && at + value.length > f.at)) found.push({ at, end: at + value.length, kind, value }); };
  if (kinds.has('keys')) {
    for (const re of KEY_SHAPES) for (const m of t.matchAll(re)) m[1] ? take(m.index + m[0].length - m[1].length, m[1], 'keys') : take(m.index, m[0], 'keys');
    for (const m of t.matchAll(KEY_NAMED)) take(m.index + m[0].length - m[3].length - m[2].length, m[3], 'keys');
  }
  if (kinds.has('cards')) for (const m of t.matchAll(CARD)) if (luhn(m[0].replace(/\D/g, ''))) take(m.index, m[0], 'cards');
  if (kinds.has('emails')) for (const m of t.matchAll(EMAIL)) take(m.index, m[0].replace(/[.]+$/, ''), 'emails');
  if (kinds.has('phones')) for (const m of t.matchAll(PHONE)) { const s = m[0].trim(); if (phoneLike(s, t, m.index)) take(m.index + m[0].indexOf(s), s, 'phones'); }
  const re = finder(rules.words);
  if (re) for (const m of t.matchAll(re)) take(m.index, m[0], 'words');
  return found.sort((a, b) => a.at - b.at);
}
// One answer's masks: the same stand-in for the same thing in everything sent, and each put back in what comes back.
//   out(text)    the text with what the rules mask replaced by stand-ins
//   back(text)   the text with the stand-ins for addresses, numbers and words put back
//   backIn(x)    the same, for every text inside an object (what a model asks a connection for)
//   counts()     { keys, cards, emails, phones, words }: how many different things were masked
//   mark()       a short mark of what was masked, the same for the same things in the same order: a batch that comes
//                back much later is put back only when the question it was sent with would be masked the same way
function masker(rules) {
  const on = !!rules && ((rules.kinds && rules.kinds.size > 0) || (rules.words && rules.words.length > 0));
  const seen = new Map(KINDS.concat('words').map(k => [k, new Map()])), stood = new Map(), order = [];
  const stand = (kind, value) => {
    const key = kind === 'words' ? value.replace(/\s+/g, ' ').toLowerCase() : kind === 'cards' || kind === 'phones' ? value.replace(/[^\d+]/g, '') : value, m = seen.get(kind);
    let n = m.get(key);
    if (!n) { n = m.size + 1; m.set(key, n); order.push(kind + ':' + key); if (RESTORED.has(kind)) stood.set(LABEL[kind] + ' ' + n, value); }
    return '[' + LABEL[kind] + ' ' + n + ']';
  };
  const out = text => {
    const t = String(text ?? '');
    if (!on || !t) return t;
    let done = '', at = 0;
    for (const f of findAll(t, rules)) { done += t.slice(at, f.at) + stand(f.kind, f.value); at = f.end; }
    return done + t.slice(at);
  };
  const back = text => !on || !stood.size ? String(text ?? '') : String(text ?? '').replace(/\[\s*(email|phone|masked)\s*(\d{1,4})\s*\]/gi, (all, label, n) => { const v = stood.get(label.toLowerCase() + ' ' + N(n)); return v === undefined ? all : v; });
  const backIn = x => typeof x === 'string' ? back(x) : Array.isArray(x) ? x.map(backIn) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, backIn(v)])) : x;
  const counts = () => Object.fromEntries([...seen].map(([k, m]) => [k, m.size]).filter(([, n]) => n > 0));
  const mark = () => { let h = 2166136261; for (const ch of order.join('\n')) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return order.length ? h.toString(36) : ''; };
  return { on, out, back, backIn, counts, mark };
}

/* ---------- the ledger ---------- */
module.exports = ({ q, idsOf, PLACED = [4230, 41011], log = () => {} }) => {
  // the users the rules are kept under, found by the handles they were born with: { mask: { id, handle, name }, ... }
  let memo = { at: 0, by: null };
  async function users() {
    if (memo.by && Date.now() - memo.at < 60000) return memo.by;
    const at = await idsOf(q, Object.values(BORN)), ids = Object.values(at), rows = ids.length ? await q(`SELECT id, handle, name FROM mench.users WHERE id = ANY($1::bigint[])`, [ids]) : [], by = {};
    for (const [k, born] of Object.entries(BORN)) { const r = rows.find(x => N(x.id) === at[born]); if (r) by[k] = { id: N(r.id), handle: r.handle, name: r.name || r.handle }; }
    memo = { at: Date.now(), by };
    return by;
  }
  const reread = () => { memo.at = 0; };
  // What a member set: { kinds: Set of keys|cards|emails|phones, words, never, neverAnswer, users, any }. One read of their links.
  // `also`: the ids of the workspaces a post names. A workspace takes the same profile, filled by its maker, and its rules
  // hold beside the member's own for a post that names it: what either masks is masked, what either never sends is not sent.
  async function of(me, also = []) {
    const U = await users(), none = { kinds: new Set(), words: [], never: [], neverAnswer: [], users: U, any: false };
    const ids = Object.values(U).map(u => u.id);
    if (!me || !ids.length) return none;
    const rows = await q(`SELECT l.user_in, l.value FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.user_in = ANY($2::bigint[]) AND l.type = ANY($3) AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id`, [[me.id, ...also.map(N).filter(Boolean)], ids, PLACED]);
    const on = k => !!U[k] && rows.some(r => N(r.user_in) === U[k].id), list = k => U[k] ? listOf(rows.filter(r => N(r.user_in) === U[k].id).map(r => r.value || '').join('\n')) : [];
    const out = { kinds: new Set(KINDS.filter(on)), words: list('words'), never: list('never'), neverAnswer: list('neverAnswer'), users: U };
    out.any = out.kinds.size > 0 || out.words.length > 0 || out.never.length > 0 || out.neverAnswer.length > 0;
    return out;
  }
  // what an answer says its masks did: the name of each kind as the ledger has it, with how many: "Email Addresses 2, Phone Numbers 1"
  const masked = (set, counts) => [...KINDS.map(k => [k, set.users[k]]), ['words', set.users.words]].filter(([k, u]) => u && counts[k]).map(([k, u]) => u.name + ' ' + counts[k]).join(', ');
  return { users, of, masked, reread };
};
Object.assign(module.exports, { BORN, KINDS, LABEL, listOf, holds, finder, luhn, findAll, masker });
