// App 44349 on mench.com: Calendar (@Calendar), as pages of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* One day after another: what is due, begins or happens on it, each a press from the intent that says so. */
const Sx = require('../say');
const MOST = require('../numbers')({ lines: 'LinesOfAnAppShown' }), DAY = 86400000, { INTENT } = require('./3901682.pages');

module.exports = async c => {
  const now = Date.now(), ahead = Array.from({ length: 14 }, (_, i) => c.today(new Date(now + i * DAY))), day = /^\d{4}-\d\d-\d\d$/.test(c.a.day || '') ? c.a.day : ahead[0], title = (await c.called('Calendar')).name, r = await c.read('calendar', { from: day, to: day, show: 'all', today: ahead[0] }), no = c.not(r, title); if (no) return no;
  const its = (r.items || []).filter(x => x.intent && String(x.date || '').slice(0, 10) === day).sort((a, b) => String(a.time || '').localeCompare(String(b.time || ''))), line = x => ({ title: x.intent.title || '#' + x.intent.hashtag, about: x.field ? x.field.name : undefined, when: x.time ? c.hour(x.time) : undefined, tone: x.over ? 'muted' : undefined, at: x.intent.task ? 'task/' + x.intent.hashtag : c.to(INTENT, { intent: x.intent.hashtag }) }), some = its.slice(0, MOST.lines);
  return { title, about: c.day(day, true), tabs: [...new Set([day, ...ahead])].sort().map(d => ({ name: d === ahead[0] ? Sx('SayToday', "Today") : d === ahead[1] ? Sx('SayTomorrow', "Tomorrow") : c.day(d), at: c.here({ day: d }), on: d === day || undefined })), rows: some.length ? some.map(line) : [{ words: Sx('SayNothingIsPlanned', "Nothing is planned"), quiet: true }] };
};
