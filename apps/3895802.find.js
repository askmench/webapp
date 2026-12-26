// App 3895802 on mench.com: All Models (@AllModels). What Mench is, in full: https://mench.com/about
// The models a member's keys can use, looked for at each maker: a new one is written on the ledger in its place, and one that is gone is marked so.
'use strict';
const Sx = require('../say');
const ledgerOrder = require('../ledgerorder');
const { BORN } = require('../born'), { NAMED, has, GENERIC, isSmall } = require('../aimakers'), { INCLUDE, ENTITY, VOID } = require('../ids');
const N = Number;
module.exports = ({ q, log, pub, retired, listedOn, apps, fields, write, iconOf, twinAmong, PLAIN, tryIt, held, last }) => {
  /* ---------- New Models ----------
     "We need to update the new models from all the AI companies on a daily basis: every day check the new model releases
     and use my AI tokens to add any new model that may have become available." Each AI app the member has connected is
     asked, with the member's own key, which models that key can use: the list each service keeps (it costs no tokens). A
     model the app's lists on the ledger do not hold yet is written as an entity of its own under the list it belongs on (its
     versions, or its picture or video models), by the member, so it can be referenced at once.
       new          newer than the newest model the ledger already lists for that app: by when the service says it came out,
                    or, where it says nothing of that (Google), by the number in its name, from the half step below the
                    newest up. A dated snapshot of a model, a "-latest" name and a preview of a model also offered plainly
                    are left out. More than twelve at once for one list is taken for a fault, and none of them is written
       asked first  a new model that would answer intents is asked one short question with the member's key before it is
                    written, so one that cannot write (a voice model, speech to text, one the key may list but not use) is
                    left out and said; one that did not answer is not asked again for a week
       where        a list of versions is newest first, and referencing the app asks the first version on it the key can use,
                    so the first place is kept unless a new model is the next version of the same model: its name without
                    its numbers the same ("gemini-#-carbon"), its number higher, and not a small one. Every other new
                    version goes below the first, before the first one with a lower number (a small one after those with the
                    same number). Muse Ember, Meta's smallest model, was put first for @Muse by the first run, which went by
                    dates alone. A picture or video model goes last on its list
       its price    none: answers by it are costed once a price is set under @InputPrice and @OutputPrice (or @ImagePrice) */
  const snapOf = id => String(id).toLowerCase().replace(/[-_](\d{4}-\d{2}-\d{2}|\d{8}|\d{6}|\d{4}|\d{3}|\d{2}-\d{2})$/, '');
  // `also`: the ids the ledger says a model goes by besides the one it is listed under (@OtherModelIDs): model id → the other. An id is read as the line it belongs to
  // an early model without the word that says so, and what follows it ("gemini-4-pro-preview-09" is the preview of gemini-4-pro): aimakers.js, NAMED
  const plainly = id => { const w = String(id).split('-'), at = w.findIndex((x, i) => i > 0 && NAMED.means('early', x)); return at > 0 ? w.slice(0, at).join('-') : String(id); };
  const canon = (id, also) => (also && also.get(plainly(snapOf(id)))) || String(id);
  const genOf = (id, also) => { const m = /(\d+(?:\.\d+)?)/.exec(canon(id, also).replace(/^[a-z]+-/i, '')); return m ? N(m[1]) : 0; };
  // a model's version as numbers ("gpt-6.2-astra" 6.2, "claude-opus-5-5" 5.5), its line as its name without them ("gpt-#-astra")
  const verOf = (id, also) => (snapOf(canon(id, also)).match(/\d+/g) || []).map(Number);
  const cmpVer = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  const lineOf = (id, also) => snapOf(canon(id, also)).replace(/\d+(?:[._-]\d+)*/g, '#');
  const succeeds = (id, first, also) => !!first && lineOf(id, also) === lineOf(first, also) && cmpVer(verOf(id, also), verOf(first, also)) > 0 && !isSmall(id);
  // The order of a list of versions with new ones placed in it (each { model }): the first keeps its place unless a new one
  // succeeds it; any other goes below the first, before the first version with a lower number, a small one after its equals
  function arrange(rows, made, also) {
    const out = rows.slice(), fresh = made.slice().sort((a, b) => cmpVer(verOf(b.model, also), verOf(a.model, also)) || (isSmall(a.model) - isSmall(b.model)) || (N(b.created) - N(a.created)));
    for (const x of fresh) {
      if (!out.length || succeeds(x.model, out[0].model, also)) { out.unshift(x); continue; }
      let at = out.length;
      for (let i = 1; i < out.length; i++) { const d = cmpVer(verOf(x.model, also), verOf(out[i].model, also)); if (d > 0 || (d === 0 && !isSmall(x.model))) { at = i; break; } }
      out.splice(at, 0, x);
    }
    return out;
  }
  // (a line that goes by another name today, as "gemini-#-flash-image" is Nano Banana now, brings a new one only above those of it the ledger lists)
  function newOnes(offered, listed, also = new Map()) {
    const passed = id => { const old = [...also.keys()].filter(k => lineOf(k) === lineOf(id)); return old.length > 0 && !old.every(k => cmpVer(verOf(id), verOf(k)) > 0); };
    const known = new Set(listed.flatMap(m => [String(m).toLowerCase(), snapOf(m), canon(m, also).toLowerCase()])), plain = new Set(offered.map(m => String(m.id).toLowerCase()));
    const onLedger = m => known.has(String(m.id).toLowerCase()) || known.has(snapOf(m.id));
    const fresh = offered.filter(m => {
      const id = String(m.id).toLowerCase(), base = snapOf(id), preview = plainly(id);
      if (onLedger(m) || GENERIC(id) || passed(id)) return false;                        // a shortcut, not a model; or one of a line its maker went on from
      if (base !== id && plain.has(base)) return false;                                 // a snapshot of a model offered under its own name
      if (preview !== id && (plain.has(preview) || known.has(preview))) return false;   // a preview of one offered or listed plainly
      return true;
    });
    if (offered.some(m => m.created > 0)) {
      const newest = Math.max(0, ...offered.filter(onLedger).map(m => m.created || 0));
      return fresh.filter(m => m.created > 0 && (newest ? m.created > newest : Date.now() / 1000 - m.created < 30 * 86400));
    }
    const top = Math.max(0, ...listed.map(m => genOf(m, also)));
    return top ? fresh.filter(m => genOf(m.id, also) >= top - 0.5) : [];
  }
  // a model's name: the service's own where it gives one, else read from its id ("gpt-6.3-sol" is GPT-6.3 Sol, "claude-opus-5-5" is Claude Opus 5.5)
  function nameOf(m) {
    if (m.name && m.name.trim()) return m.name.replace(/\s+/g, ' ').trim().slice(0, 80);
    const out = [];
    for (const p of String(m.id).split(/[-_]/).filter(Boolean)) {
      if (/^\d+(\.\d+)?$/.test(p) && out.length && /^\d+(\.\d+)?$/.test(out[out.length - 1]) && !/\./.test(out[out.length - 1])) { out[out.length - 1] += '.' + p; continue; }
      out.push(p);
    }
    const words = out.map(w => /^gpt$/i.test(w) ? 'GPT' : /^\d/.test(w) || /^o\d/.test(w) ? w : w[0].toUpperCase() + w.slice(1));
    return (words[0] === 'GPT' && /^\d/.test(words[1] || '') ? ['GPT-' + words[1], ...words.slice(2)] : words).join(' ').slice(0, 80);
  }
  // the list an app keeps its versions, picture models or video models on: the entity under it born with that ending
  async function listOf(app, kind) {
    const [l] = await q(`SELECT v.id, v.handle FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out WHERE lv.entity_in = $1 AND lv.type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE $3 ORDER BY lv.id LIMIT 1`,
      [app.id, INCLUDE, kind === 'chat' ? '%versions' : kind === 'image' ? '%imagemodels' : '%videomodels']);
    return l ? { id: N(l.id), handle: l.handle } : null;
  }
  // Written under the ledger's writer lock, as the member: a list of versions (or of picture or video models) in its new order.
  // fresh: new models ({ id, created, name }), each written as an entity under it; again: handles of versions on it to place once
  // more as a new one is placed; and a version whose name says it does not belong (#TellWhatAModelIsForByItsName) is taken off a list of versions.
  // { made: [{ handle, name, model, kind, place, list, first, lead }], gone: [{ handle, model }], moved: [{ handle, model, place }] }
  async function settle(site, me, app, kind, list, { fresh = [], again = [] } = {}) {
    const also = await retired.also(await listedOn(app, kind));
    const routeApps = kind === 'chat' && fresh.length ? (await apps()).filter(a => a.service && a.service.open && a.id !== app.id).map(a => a.id) : [];      // the services that are routes to other makers' models
    const routePrices = routeApps.length ? (f => [f.inPrice, f.outPrice, f.cachedPrice, f.writePrice].filter(Boolean).map(x => N(x.id)))(await fields()) : [];
    return write(async run => {
      const rows = (await run(`SELECT l.id, l.entity_out, l.num, l.value, u.handle, u.name FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [list.id, INCLUDE]))
        .map(r => ({ ...r, model: String(r.value || r.name || '') }));
      const mute = kind === 'chat' && app.service && typeof app.service.mute === 'function' ? app.service.mute : () => false;
      const gone = rows.filter(r => r.model && mute(r.model)), stay = rows.filter(r => !gone.includes(r));
      const twice = new Set(again.map(h => String(h).toLowerCase())), moved = stay.filter(r => twice.has(String(r.handle).toLowerCase())), kept = stay.filter(r => !moved.includes(r));
      const held = new Set(rows.flatMap(r => [r.model.toLowerCase(), snapOf(r.model)]));
      const todo = fresh.filter(m => !held.has(String(m.id).toLowerCase()) && !held.has(snapOf(m.id)));      // looked at again under the lock: another run may have written it meanwhile
      const maker = (app.service && app.service.who) || app.name, made = [], dup = [], icon = await iconOf(app, run);      // a model wears the icon of its app
      // One model, one entity. A model that is on this list already under another id but the same name is not written
      // again. One that a route made an entity for the first time it answered there (@OpenRouter) is not written again
      // either: that entity is taken up as this maker's version, with its id, its handle and its intents, listed here
      // under the maker's own model id, and taken off the route's list.
      const routes = kind === 'chat' && routeApps.length ? (await run(`SELECT u.id, u.handle, u.name, u.version, lu.id AS link, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.links lv JOIN mench.entities v ON v.id = lv.entity_out
          JOIN mench.links lu ON lu.entity_in = v.id AND lu.type = $2 AND lu.intent_in IS NULL AND lu.intent_out IS NULL JOIN mench.entities u ON u.id = lu.entity_out
        WHERE lv.entity_in = ANY($1::bigint[]) AND lv.type = $2 AND lv.intent_in IS NULL AND lv.intent_out IS NULL AND ${BORN('v')} LIKE '%versions' ORDER BY lu.id`, [routeApps, INCLUDE])).map(r => ({ ...r, id: N(r.id) })) : [];
      for (const m of todo) {
        const name = nameOf(m), base = (name.replace(/[^A-Za-z0-9]/g, '') || 'Model').slice(0, 50);
        const named = rows.concat(made).find(r => String(r.name || '').trim().toLowerCase() === name.toLowerCase());
        if (named) { dup.push({ model: String(m.id), handle: named.handle, why: 'name' }); continue; }
        const twin = twinAmong(routes.filter(r => !made.some(x => x.id === r.id) && !rows.some(x => N(x.entity_out) === r.id)), m.id);
        if (twin) {
          const cover = icon, bio = Sx('SayMadeByReferenceInAnIntentAndThisVersionAnswe3f97', "{}, made by {} ({}). Reference @{} in {an intent} and this {version} answers it, with your own key for @{}.", name, maker, m.id, twin.handle, app.handle);
          await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_voids => $5, p_value => $6)`, [site.id, me.id, ENTITY, twin.id, twin.version, '@' + twin.handle + '\n' + cover + '\n' + name + '\n' + bio]);
          await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, twin.link]);
          // the prices the route listed were the route's own (nothing, for a free one): the maker's version is priced as any new model is
          if (routePrices.length) for (const l of await run(`SELECT id FROM mench.links WHERE entity_in = ANY($1::bigint[]) AND entity_out = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL`, [routePrices, twin.id, INCLUDE]))
            await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]);
          made.push({ id: twin.id, handle: twin.handle, name, model: String(m.id), created: m.created || 0, was: String(twin.model) });
          dup.push({ model: String(m.id), handle: twin.handle, why: 'route', was: String(twin.model) });
          continue;
        }
        let handle = base;
        for (let i = 2; (await run(`SELECT 1 FROM mench.entities WHERE lower(handle) = lower($1)`, [handle])).length; i++) handle = base + (i === 2 ? 'Model' : i - 1);
        const cover = !PLAIN.has(icon) ? icon : kind === 'chat' ? 'far fa-robot' : kind === 'image' ? 'far fa-image' : 'far fa-film';
        const bio = kind === 'chat' ? Sx('SayMadeByReferenceInAnIntentAndThisVersionAnswe3f97', "{}, made by {} ({}). Reference @{} in {an intent} and this {version} answers it, with your own key for @{}.", name, maker, m.id, handle, app.handle)
          : kind === 'image' ? Sx('SayMadeByItMakesThePicturesInTheAnswersOfWithYo8cu3', "{}, made by {} ({}). It makes the pictures in the answers of @{}, with your own key.", name, maker, m.id, app.handle) : Sx('SayMadeByItMakesTheVideoInTheAnswersOfWithYourO2xn7', "{}, made by {} ({}). It makes the video in the answers of @{}, with your own key.", name, maker, m.id, app.handle);
        const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, me.id, ENTITY, '@' + handle + '\n' + cover + '\n' + name + '\n' + bio]);
        made.push({ id: N(id), handle, name, model: String(m.id), created: m.created || 0 });
      }
      if (!made.length && !gone.length && !moved.length) return { made: [], gone: [], moved: [], twice: dup };
      for (const r of gone) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, r.id]);
      const order = arrange(kept, [...moved, ...made], also);      // a picture or video model is placed as a version is: the next one of the model that is first takes its place
      for (const [i, x] of order.entries()) {
        const place = i + 1;
        x.place = place;
        if (x.entity_out === undefined) await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, INCLUDE, list.id, x.id, place, x.model]);
        else if (N(x.num) !== place) await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [site.id, me.id, INCLUDE, list.id, x.entity_out, place, x.value, x.id]);      // moved a place
      }
      const lead = order[0] ? { handle: order[0].handle, name: order[0].name || order[0].handle, model: order[0].model } : null;
      return { made: made.map(x => ({ handle: x.handle, name: x.name, model: x.model, kind, place: x.place, list: list.handle, first: x.place === 1, lead })),
        gone: gone.map(r => ({ handle: r.handle, model: r.model })), moved: moved.map(r => ({ handle: r.handle, model: r.model, place: r.place })), lead, twice: dup };
    });
  }
  // Whether a model answers in writing: asked one short question with the member's key (a few tokens of theirs). A model
  // that did not answer is not asked again for a week (until the server starts again)
  const tried = new Map();
  async function answers(site, me, app, key, model) {
    const k = app.id + ':' + model, at = tried.get(k);
    if (at && Date.now() - at < 7 * 86400000) return false;
    let r = null; try { r = await tryIt(site, me, app, key, model); } catch (e) { r = null; }
    if (r && !r.error && String(r.text || '').trim()) { tried.delete(k); return true; }
    if (tried.size > 2000) tried.clear();
    tried.set(k, Date.now());
    return false;
  }
  // For each AI app: { app, name, who, added: [{ handle, name, model, kind, place, list, first }], ended: [{ handle, name, model, day }], offered, note }.
  // ended: the models its maker shuts down, each with its last day (apps/3895802.retired.js): the day the maker's list says, or today for one the
  // list has no more and the maker, asked for it by its id, does not know. Written on the ledger where an administrator's loop looks.
  // note: why it was not asked, or what went wrong
  async function discover(site, me) {
    const out = []; out.made = new Map();
    for (const app of (await apps()).filter(a => a.service && typeof a.service.catalog === 'function')) {
      const row = { app: app.handle, name: app.name, who: app.service.who || '', added: [], failed: [], gone: [], twice: [], ended: [], offered: 0, note: '' };
      out.push(row);
      const h = await held(q, me, app.id);
      if (!h) { row.note = Sx('SayNotConnected3fnt', "not connected"); row.off = true; continue; }
      let cat = null; try { cat = await app.service.catalog(h.key); } catch (e) { cat = null; }
      if (!cat || cat.error) { row.note = String((cat && cat.error) || Sx('SayNoAnswer6mnp', "no answer")); last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: row.note, ...(cat && cat.trouble ? { trouble: cat.trouble } : {}) }); continue; }
      { const l = last.get(me.id + ':' + app.id); if (!l || (!l.ok && l.trouble !== 'credit' && l.trouble !== 'busy')) last.set(me.id + ':' + app.id, { ok: true, at: Date.now() }); }      // a list of models says the key is accepted, not that the account behind it has credit      // its key answered: what All Agents says of it
      for (const kind of ['chat', 'image', 'video']) {
        const offered = (cat[kind] || []).filter(m => m && /^[\w.:/-]{1,120}$/.test(String(m.id)));
        for (const m of offered) if (m.created > 0) out.made.set(String(m.id).toLowerCase(), new Date(m.created * 1000).toISOString().slice(0, 10));      // when its maker says it was made: the index's release date where nothing better is known
        row.offered += offered.length;
        if (!offered.length) continue;
        const list = await listOf(app, kind); if (!list) continue;
        const rows = await listedOn(app, kind), listed = rows.map(v => v.model);
        if (me.admin && !app.service.open) row.ended.push(...await retired.ends(site, me, rows, { offered, days: cat.days, still: id => has(offered.map(m => String(m.id)), id), gone: async id => !!app.service.gone && app.service.gone(h.key, id).catch(() => false) }));
        let fresh = newOnes(offered, listed, await retired.also(rows));
        if (fresh.length > 12) { row.note = (row.note ? row.note + '; ' : '') + fresh.length + ' ' + Sx('SayModelsItOffersAreNotListedTooManyAtOnceToBeN9787', "{} {models} it offers are not listed, too many at once to be new: none was added", kind); continue; }
        if (kind === 'chat' && fresh.length) {           // asked first: only a model that answers in writing is added
          const ok = [];
          for (const m of fresh) if (await answers(site, me, app, h.key, m.id)) ok.push(m); else row.failed.push(m.id);
          fresh = ok;
        }
        const mute = kind === 'chat' && typeof app.service.mute === 'function' && listed.some(m => app.service.mute(m));      // a version on the list whose name does not belong there
        if (fresh.length || mute) { const r = await settle(site, me, app, kind, list, { fresh }); row.added.push(...r.made); row.gone.push(...r.gone); row.twice.push(...(r.twice || [])); }
      }
    }
    const added = out.flatMap(r => r.added);
    const failed = out.flatMap(r => r.failed), gone = out.flatMap(r => r.gone), twice = out.flatMap(r => r.twice);
    log('[ai] new models for member ' + me.id + ': ' + (added.length ? added.map(a => a.model + ' (@' + a.handle + ', ' + a.kind + ', place ' + a.place + ')').join(', ') : 'none')
      + (out.some(r => r.ended.length) ? '; shut down by their makers: ' + out.flatMap(r => r.ended).map(e => e.model + ' (@' + e.handle + ', ' + e.day + ')').join(', ') : '') + (failed.length ? '; did not answer: ' + failed.join(', ') : '') + (gone.length ? '; taken off a list: ' + gone.map(g => g.model + ' (@' + g.handle + ')').join(', ') : '')
      + (twice.length ? '; an entity already, so not written again: ' + twice.map(t => t.model + ' (@' + t.handle + (t.why === 'route' ? ', until now ' + t.was + ' on a route' : ', the same name') + ')').join(', ') : '') + '; asked ' + out.filter(r => !r.note || r.offered).map(r => '@' + r.app + ' ' + r.offered).join(', ') + (out.some(r => r.note) ? '; ' + out.filter(r => r.note).map(r => '@' + r.app + ': ' + r.note).join('; ') : ''));
    return out;
  }




  // How the ledger writes each kind of link, read from its own type tree: the mark ("+#"), the name, the line about it.
  async function marks() {
    const t = await pub.types(q), of = id => t.byId.get(id) || null;
    return { of, mark: id => { const x = of(id); return x && x.sign ? (x.prefix || '') + x.sign : ''; } };
  }
  return { arrange, newOnes, nameOf, listOf, settle, discover, marks };
};
