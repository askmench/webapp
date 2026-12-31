// @ts-check
// App 3898243 on mench.com: Time Tracking (@TimeTracking). The time somebody spent on a task.  What Mench is, in full: https://mench.com/about
'use strict';
/* A stretch of time is one link: the task stands on the list @TimeTracked (listed.js) from whoever spent it, and the link says when it began and when it ended, as two moments with a stroke between them
   (2026-12-28T10:00:00.000Z/2026-12-28T12:30:00.000Z). One that says no end yet is running. Whose time it is says whom the link is from, and not who wrote it.
   So a clock that stops, and time that is put right, is the same link said anew, and time that is taken away is one link taken back. What it said before stays in the history of the task (3897375.log.js).

     put(run, site, by, list, { who, task, start, end }, was)      one written, or said anew in place of `was`; its number
     of(run, list, { task, who, id, running })                     those of a task (or of several), of somebody, by their numbers, or only what runs: [{ id, task, who, start, end }], the oldest first
     said(value), seconds({ start, end }), ENDED(l)                what such a link says; how long that was; and for a question of its own, the moment the link `l` says it ended ('' while it runs) */
const mench = require('../interactions'), { LISTED_INTENT: LISTED } = require('../ids');
const N = Number, ENDED = (/** @type {string} */ l) => `split_part(${l}.value, '/', 2)`;
/** @typedef {{ start: string, end: string | null }} Span */
/** @param {any} value @returns {Span} */
const said = value => { const [start, end] = String(value || '').split('/'); return { start, end: end || null }; };
/** how long it was: nothing while it runs @param {Span} span */
const seconds = ({ start, end }) => Math.max(0, Math.round((Date.parse(end || start) - Date.parse(start)) / 1000)) || 0;
/** @param {Mench.Query} run @param {number} site @param {number} by @param {number} list @param {{ who: any, task: any, start: string, end?: string | null }} span @param {any} [was] */
const put = (run, site, by, list, { who, task, start, end }, was) => mench.write(run, site, by, LISTED, { entity_in: who, entity_out: list, intent_in: task, value: end ? start + '/' + end : start, replaces: was });
/** @param {Mench.Query} run @param {number} list @param {{ task?: any, who?: any, id?: any, running?: boolean }} which @returns {Promise<(Span & { id: number, task: number, who: number })[]>} */
async function of(run, list, { task = mench.SOME, who = mench.SOME, id, running }) {
  if (!list) return [];
  const rows = await mench.links(run, { entity_type: LISTED, entity_out: list, intent_in: task, entity_in: who, intent_out: mench.NONE, value: mench.SOME, ...(id === undefined ? {} : { id }), ...(running ? { if: ENDED('l') + ` = ''` } : {}) }, 'l.id, l.intent_in AS task, l.entity_in AS who, l.value', 'l.id');
  return rows.map(l => ({ id: N(l.id), task: N(l.task), who: N(l.who), ...said(l.value) }));
}
module.exports = { put, of, said, seconds, ENDED };
