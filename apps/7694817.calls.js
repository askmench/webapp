// App 7694817 on mench.com: Distill (@Distill). A call: its recording put into words, and what was said written down as notes and promises. What Mench is, in full: https://mench.com/about
'use strict';
/* A call is read as anything else Distill reads (apps/7694817.js), and three things are its own.

     what is read      a recording its member chose, or the words of a call. Of a recording, a film or a sound, only what is said is kept, locked (apps/12524.js, spoken). It is cut where nobody speaks into pieces of
                       @SecondsOfSoundAtOnce at most, and the first of their AI apps that can puts each into words, with their own key (apps/3467924.js, hear). The words stand as a document that is theirs alone and
                       about the recording, each piece after the minute it begins at: what was put into words once is not paid for again, and can be listened to where it was said
     what comes of it  #WriteDownWhatWasSaidInACall: a title, notes, and promises, each with who made it, by which day and at which minute. In the intent the model writes, the notes stand first, a numbered line each, and then
                       the promises, each with a line under it for these three: Jeka · 2027-01-05 · 12:30. It references @WordsOfACall, by which it is known as a call's
     what is kept      the notes as one intent of its member's, which leads to a task for each promise they said yes to: given to whom they chose, and due on the day they left there. Their member alone reads them, or the space
                       they are kept for. Nothing is made of a promise before that yes, and nobody who was in the call is written to */
const { objectOf } = require('./7704294.asks'), { inert, oneLine } = require('./7663199');
const skill = require('../skills').reads({ WriteDownWhatWasSaidInACall: { needs: 'words', may: 'space, day, names', holds: ['"title"', '"points"', '"promises"'], both: true } });      // what the model is told, as Mench has it
const CALL = require('../numbers')({ piece: 'SecondsOfSoundAtOnce', read: 'CharactersOfACallRead' });
const N = Number, NONE = '-', list = v => (Array.isArray(v) ? v : []), isDay = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(Date.parse(v)).toISOString().slice(0, 10) === v;

/** A second of a recording as it is said: 12:30, or 1:02:10 @param {number} sec */
const minuteOf = sec => { const s = Math.floor(N(sec) || 0), h = Math.floor(s / 3600), two = v => String(v).padStart(2, '0'); return (h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60); };
/** The pieces of a recording as the words of a document, each after the minute it begins at @param {{ at: number, text: string }[]} pieces */
const wordsOf = pieces => pieces.filter(p => String(p.text || '').trim()).map(p => '[' + minuteOf(p.at) + ']\n' + String(p.text).trim()).join('\n\n');
const ready = () => skill.has('WriteDownWhatWasSaidInACall');      // whether whoever runs Mench said yes to what the model is told. Nobody is offered it before that
/** What the model is told and shown @param {{ text: string, day?: string, names?: string, whose: string }} call */
const askFor = ({ text, day = '', names = '', whose }) => skill.both('WriteDownWhatWasSaidInACall', { space: whose, day, names, words: text.slice(0, CALL.read) });
/** What came back: { title, notes: [text], promises: [{ what, who, by, at }] }, or null where it cannot be read @param {any} raw @param {number} most of each */
function answerOf(raw, most) {
  const o = objectOf(raw); if (!o || (!Array.isArray(o.points) && !Array.isArray(o.promises))) return null; const said = (v, n) => oneLine(String(v ?? ''), n).replace(/\s*·\s*/g, ', ');
  return { title: said(o.title, 120), notes: list(o.points).map(v => said(v, 500)).filter(v => v.length > 2).slice(0, most),
    promises: list(o.promises).filter(p => p && typeof p === 'object').map(p => ({ what: said(p.what, 200), who: said(p.who, 60), by: isDay(String(p.by || '').trim()) ? String(p.by).trim() : '', at: /^\d{1,2}(:\d\d){1,2}$/.test(String(p.at || '').trim()) ? String(p.at).trim() : '' })).filter(p => p.what.length > 2).slice(0, most) };
}
/** ...as the words of its intent, each line numbered */
const bodyOf = ({ notes, promises }) => [...notes.map((t, i) => (i + 1) + '. ' + t), ...(notes.length && promises.length ? [''] : []), ...promises.flatMap((p, i) => [(notes.length + i + 1) + '. ' + p.what, [p.who, p.by, p.at].map(v => v || NONE).join(' · ')])].join('\n');
/** ...and the three of each promise read back: Map(its number → { who, by, at }) @param {string} words */
function saidOf(words) {
  const out = new Map(); let n = 0; const of = v => (v === NONE ? '' : v);
  for (const l of String(words || '').split('\n').map(x => x.trim())) { const head = /^(\d{1,3})\. /.exec(l), m = n && !head ? /^(.+) · (-|\d{4}-\d\d-\d\d) · (-|[\d:]+)$/.exec(l) : null; if (m) out.set(n, { who: of(m[1]), by: of(m[2]), at: of(m[3]) }); n = head ? N(head[1]) : 0; }
  return out;
}
/** Whom a promise was most likely made by, among those it may be given to: by the whole name, or the first, where one alone goes by it @param {string} who @param {{ handle: string, name: string }[]} people */
function meant(who, people) {
  const key = v => String(v || '').normalize('NFD').replace(/[^\p{L}\p{N} ]/gu, '').trim().toLowerCase(), w = key(who), by = f => { const hit = people.filter(p => f(key(p.name))); return hit.length === 1 ? hit[0].handle : ''; }; if (!w) return '';
  return by(x => x === w) || by(x => x.split(' ')[0] === w.split(' ')[0]);
}
/** The notes of a call as one intent: its title, who reads it, what it is, what it is about, and the tasks it leads to, each by its number */
const notesText = ({ title, reads, marks, notes, tasks }) => [inert(oneLine(title, 140)).replace(/^[\s`~]+/, '') || NONE, reads, ...marks, '', ...notes.map(t => '- ' + inert(t)), ...(tasks.length ? ['', ...tasks.map(id => '#' + id)] : [])].join('\n');
module.exports = { CALL, ready, minuteOf, wordsOf, askFor, answerOf, bodyOf, saidOf, meant, notesText, isDay };
