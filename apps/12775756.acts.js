// App 12775756 on mench.com: Day by Day (@DayByDay). What a day held, looked up by an AI model as the member who asks it. What Mench is, in full: https://mench.com/about
'use strict';
/* told   told(site, me, on, where) of 12775756.js;  where: the address of a site */
module.exports = ({ told, where }) => require('../skills').actions([
  { key: 'see_a_day', is: 'SeeWhatADayHeld', takes: ['on?'], run: (client, g, { me, site }) => told(site, me, String(g.on ?? '').slice(0, 40), where(site)) }
]);
