// What an AI model is told of a left menu by the member who asks it, and what it may propose to change of one. What Mench is, in full: https://mench.com/about
'use strict';
/* The left menu is where a member finds things, so whoever asks a model where something is done, or what waits for them, is answered from it: each entry as they have it, with what it is for, its address, and its number with
   what that counts. Any answer that its member alone reads may look (#SeeTheLeftMenu references @InEveryAnswer).

   What a model would change of one is a proposal like every other (apps/5699954.js): the whole menu as it would stand, what is new marked and what goes struck out. It is looked at by the rules of the window of the cog before
   it is shown (whose menu they may change, what can stand in one: apps/3904759.js), and once its member says yes it is saved as that window saves it. It is offered where the intent names @LeftMenu.

   Both are given things as a person says them. Whose menu: left out, their own; `everyone`, the one of the site; or a space by its name. An entry or a widget: by its name, or as the window knows it, "@Handle", "#Hashtag", and
   either with the app that opens it, "#about @Documents". */
const Sx = require('../say');
const { some, bare, short, fits } = require('./5699954.pages'), named = require('./5699954.named'), { refuse, low } = named, { meant } = named({ q: null }), one = v => named.one(v, 120);
const yes = v => v === true || low(v) === 'true', given = v => (Array.isArray(v) ? v.length > 0 : low(v) !== '');
/** What was named, one by one: at the commas, and at an "and" where nothing goes by the whole of it (`known`). Pure @param {any} v @param {(t: string) => any} known */
const each = (v, known) => (Array.isArray(v) ? v : String(v ?? '').split(/[,;\n]+/)).map(one).flatMap(x => (known(x) ? [x] : x.split(/(?:^|\s+)and\s+/i))).map(x => x.trim()).filter(Boolean);
const same = (a, b) => low(a.key) === low(b.key), not = (list, of) => of.filter(x => !list.some(y => same(x, y)));
/** A menu as it would stand, line by line: its entries in their order, the new ones marked, then what goes; and the widgets that come or go. Pure @param {{ was: any[], now: any[], feet?: any[], next?: any[] }} x `feet`: the widgets that are on, `next`: those that would be */
const shown = ({ was, now, feet = [], next = [] }) => { const foot = x => Sx('SayWidget7o4y', "{Widget}: {}", x.name), says = x => x.name + (x.gated ? ' ' + Sx('SayOnlyWhoeverMayOpenItIsShownIt0uvv', "(only whoever may open it is shown it)") : '');
  return [...now.map(x => '+' + (was.some(y => same(x, y)) ? says(x) : Sx('SayNew8ax4', "{} (new)", says(x)))), ...not(now, was).map(x => '-' + x.name), ...not(feet, next).map(x => '+' + foot(x)), ...not(next, feet).map(x => '-' + foot(x))]; };
/** How a menu stands, in one line: a yes that comes late is given to the menu that was shown, and to no other. Pure @param {any} d what the window opens with */
const mark = d => [...d.list, { key: '|' }, ...d.widgets.filter(w => w.on)].map(x => x.key).join(' ');
/** What is proposed, as the window saves it: a widget that is not named is off. Pure @param {any} d @param {any} w */
const bodyOf = (d, w) => ({ of: w.of, space: w.space || '', ...(w.reset ? { reset: true } : { items: w.items, out: w.out, widgets: w.widgets && [...w.widgets.map(k => [k, true]), ...not(w.widgets.map(key => ({ key })), d.widgets).map(x => [x.key, false])] }) });

/* site(site, on)          the site that is meant, whole: by its handle, its name or its address, else the one they ask on
   mine(site, me)          the menu this member has there, whosever it is, and whose they may change (apps/3904759.js)
   numbers(site, me, keys) the numbers beside these entries, as the menu shows them (apps/7950527.js)
   open, save(site, me, …) what the window of the cog opens with, and saves; `try`: it is looked at and not written
   Say, Refuse             what those throw where they do not do it: said to the model, and on the proposal once it was approved */
module.exports = ({ site: siteOf, mine, numbers, open, save, Say, Refuse }) => {
  const as = async work => { try { return await work(); } catch (e) { if (e instanceof Say || e instanceof Refuse) refuse(e.message); throw e; } };
  const everyone = at => Sx('SayEveryoneOn9wc7', "everyone on {}", at.host || at.name), ownOf = (me, asked) => ['', 'me', low(me.handle)].includes(low(asked).replace(/^@/, ''));
  // the menu somebody names, as the window opens it, and what it is called: '' for their own
  async function menuOf(at, me, asked) {
    const of = ownOf(me, asked) ? 'own' : low(asked) === 'everyone' ? 'site' : 'space', may = of === 'space' ? (await as(() => mine(at, me))).may.spaces : [];
    const t = of === 'space' ? meant(may, asked, may.length ? Sx('SayNoSpaceWhoseMenuYouMayChangeIsCalledThoseAre97ua', "No {space} whose menu you may change is called {}. Those are: {}", one(asked), may.map(x => x.name).join(', ')) : Sx('SayThisMenuIsNotYoursToChange', "This menu is not yours to change")) : null;
    return { ...(await as(() => open(at, me, { of, space: t ? t.handle : '' }))), called: t ? Sx('SayOn2yf6', "{} on {}", t.name, at.host || at.name) : of === 'site' ? everyone(at) : '' };
  }

  return require('../skills').actions([
    { key: 'left_menu', is: 'SeeTheLeftMenu', takes: ['whose?', 'on?', 'words?'], run: async ({ me, site }, g) => {
      const at = await as(() => siteOf(site, g.on)), fit = r => !given(g.words) || fits(g.words, r.entry, r.for);
      if (!ownOf(me, g.whose)) { const d = await menuOf(at, me, g.whose); return { ...bare({ whose: d.called, people: d.space && d.space.people, widgets: d.widgets.filter(w => w.on).map(w => w.name) }), ...some(d.list.map(x => ({ entry: x.name, as: x.key })).filter(fit)) }; }
      const m = await as(() => mine(at, me)), line = x => ({ entry: x.name, as: x.key, opened_by: x.app, for: short(x.about, 200), address: (at.id === Number(site && site.id) ? '' : 'https://' + at.host) + x.href }), count = x => x.born || (x.app ? '' : low(x.href)), n = await numbers(at, me, m.list.map(count).filter(Boolean));
      const number = k => { const v = n.counts[k], kind = (n.kinds || {})[k]; return v === undefined || v === null ? {} : { number: kind === 'share' ? v + '%' : kind === 'dollars' ? v + ' USD' : v, counts: (n.means || {})[k] || Sx('SayWhatItHolds4nv7', "what it holds"), waits_for_them: kind === 'new' && v > 0 ? true : undefined }; };
      const more = m.more.map(line).filter(fit).map(bare); return { ...bare({ whose: m.from === 'space' ? m.spaces.join(', ') : m.from === 'site' ? everyone(at) : Sx('SayEveryoneOnMench6qti', "everyone on {Mench}"), changed_by_them: m.changed || undefined,
        menus_they_may_change: [m.may.own && Sx('SayTheirOwn9x27', "their own"), m.may.site && everyone(at), ...m.may.spaces.map(t => t.name)].filter(Boolean), widgets: m.widgets }), ...some(m.list.map(x => bare({ ...line(x), ...number(count(x)) })).filter(fit)), apps_not_in_it: given(g.words) ? some(more) : m.more.length };
    } },

    { key: 'change_left_menu', is: 'ChangeALeftMenuOnceApproved', takes: ['whose?', 'on?', 'entries?', 'add?', 'take_out?', 'widgets?', 'reset?'],
      plan: async (client, g, { me, site }) => {
        const at = await as(() => siteOf(site, g.on)), d = await menuOf(at, me, g.whose), own = d.of === 'own', turned = d.widgets.filter(w => w.on), people = d.space && d.space.people, kept = new Set(own ? [] : d.apps.filter(a => a.gated).map(a => '@' + low(a.handle)));
        const was = d.list, is = { on: at.handle, of: d.of, space: d.space ? d.space.handle : '', was: mark(d) }, path = own ? Sx('SayYourLeftMenu', "Your {left menu}") : people ? d.called + ' · ' + (people === 1 ? Sx('Say1Person17jk', "1 person") : Sx('SayPeople4zq0', "{} people", people)) : d.called;
        const proposal = async (w, now, next, says) => { await as(() => save(at, me, { ...bodyOf(d, w), try: true })); return { on: d.called, with: w, says, shows: [{ path, what: 'change', lines: shown({ was, now: now.map(x => ({ ...x, gated: kept.has(low(x.key)) })), feet: turned, next }) }] }; };
        if (yes(g.reset)) { if (!d.saved) refuse(Sx('SayThatIsTheDefaultAlready', "That is the default already"));
          return proposal({ ...is, reset: true }, d.back.list, d.back.widgets.filter(([, on]) => on).map(([key]) => d.widgets.find(w => same(w, { key }))).filter(Boolean), own ? Sx('SayResetYourLeftMenuToItsDefault', "Reset your {left menu} to its default") : Sx('SayResetTheLeftMenuOfToItsDefault64e4', "Reset the {left menu} of {} to its default", d.called)); }
        // an entry as it is named: one of the menu or one of the apps, by its name or as the window knows it; and any other intent or entity by its hashtag or its handle
        const called = x => ({ ...x, handle: x.key.replace(/^[@#]/, '') }), here = was.map(called), all = [...here, ...not(was, d.apps.filter(a => !a.held).map(a => ({ key: '@' + a.handle, name: a.name })))].map(called), is$ = (list, t) => list.find(x => [x.key, x.name].some(v => low(v) === low(t)));
        const entry = t => is$(all, t) || (/^[@#][A-Za-z0-9_]{1,80}(?: @[A-Za-z0-9_]{1,80})?$/.test(t) ? { key: t, name: t } : meant(all, t, Sx('SayNothingThatCanBeInALeftMenuIsCalled1ob2', "Nothing that can be in {a left menu} is called {}", t))), there = t => is$(here, t) || meant(here, t, Sx('SayIsNotInThatMenu59f0', "{} is not in that menu", t));
        const feet = d.widgets.filter(w => w.view !== false).map(called), foot = t => is$(feet, t) || meant(feet, t, Sx('SayNoWidgetIsCalled9fz0', "No {widget} is called {}", t)), read = (v, list, of) => each(v, t => is$(list, t)).map(of).filter((x, i, l) => l.findIndex(y => same(x, y)) === i);
        const base = given(g.entries) ? read(g.entries, all, entry) : was, now = not(read(g.take_out, here, there), [...base, ...not(base, read(g.add, all, entry))]), next = !given(g.widgets) ? turned : low(g.widgets) === 'none' ? [] : read(g.widgets, feet, foot), as$ = l => l.map(x => low(x.key)).join(' ');
        if (as$(now) === as$(was) && as$(next) === as$(turned)) refuse(Sx('SayThatMenuStandsSoAlready', "That menu stands so already"));
        return proposal({ ...is, items: now.map(x => x.key), out: own ? not(now, d.back.list).map(x => x.key) : undefined, widgets: given(g.widgets) ? next.map(x => x.key) : undefined }, now, next, own ? Sx('SayChangeYourLeftMenu', "Change your {left menu}") : Sx('SayChangeTheLeftMenuOf5dwa', "Change the {left menu} of {}", d.called));
      },
      run: async (client, w, { me, site }) => {
        const at = await as(() => siteOf(site, w.on)), d = await as(() => open(at, me, { of: w.of, space: w.space || '' })); if (mark(d) !== w.was) refuse(Sx('SayThatMenuWasChangedSinceAskAgainAndYouAreShow5cgs', "That menu was changed since. Ask again, and you are shown it as it stands now"));
        await as(() => save(at, me, bodyOf(d, w))); return { said: Sx('SayTheLeftMenuIsSaved', "The {left menu} is saved") };
      } }
  ]);
};
Object.assign(module.exports, { shown, mark, each, bodyOf });
