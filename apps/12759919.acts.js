// App 12759919 on mench.com: As It Was (@AsItWas). What something said on a day, looked up by an AI model as the member who asks it. What Mench is, in full: https://mench.com/about
'use strict';
const { PmsError } = require('./43017');
const one = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
/* page   told(me, { of, on, only }) of 12759919.js;  named: what a name means to this member (5699954.named.js);  Say, Refuse: what the page throws where it has nothing to give */
module.exports = ({ page, named, Say, Refuse }) => {
  // an address, a handle or a hashtag as it is, and any other name by what this member means with it
  const whom = async (me, typed) => { const [, at] = /^(?:https?:\/\/[^/\s]+)?\/(@?[A-Za-z0-9_.]+)$/.exec(typed) || []; return at ? (at[0] === '@' ? at : '#' + at) : /^[@#][A-Za-z0-9]/.test(typed) ? typed : '@' + (await named.subjectOf(me, typed)).handle; };
  return require('../skills').actions([
    { key: 'see_as_it_was', is: 'SeeWhatSomethingSaidOnADay', takes: ['of', 'on?', 'only?'], run: async (client, g, { me }) => {
      try { return await page.told(me, { of: await whom(me, one(g.of, 200)), on: one(g.on, 40), only: one(g.only, 300) }); }
      catch (e) { if (e instanceof Say || e instanceof Refuse) throw new PmsError(e.message, { kind: 'asked' }); throw e; }
    } }
  ]);
};
