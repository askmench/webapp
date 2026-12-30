// App 5700030 on mench.com: Render (@Render).
// Render, the first DevOps app Connectors speaks to (apps/3900164.js). Like apps/43017.js, this file knows how to ask one service
// and nothing about Mench: the key is handed in, and apps/3900164.js keeps it as a private value on the connection.
//
//   What it is     hosting. An account runs services: web services, static sites, private services, background workers
//                  and cron jobs. Nothing here is a listing, a guest or a booking
//   What is read   the account's services, each with what it is, where it runs and what it is built from. That is all
//                  that is brought onto Mench. A service's deploys and its logs change by the minute, so they are
//                  read from Render when they are asked for and never written
//   What it is for being asked of by an AI app (apps/5699954.js). A member writes an intent that names the connection and an AI
//                  app; the model is told what the connection holds and what may be done through it (`acts`, below),
//                  reads what it needs at once, and proposes what would change something: a deploy, a restart, a
//                  rollback, a cancelled deploy, a suspension. A change is carried out only once its member has read
//                  it and approved it, signed in on the site
//   What is never  read: the value of an environment variable. Render sends each beside its name; the value is dropped
//                  in this file, the moment it arrives, and goes no further: not to Mench, not to the log and not
//                  to a model. Nor is anything here that makes, deletes or resizes a service or a database: those cost
//                  money or cannot be undone, and are done at Render
//   The key        an API key made in the Render Dashboard, sent with every request. It opens every workspace its
//                  maker belongs to. There is no token to ask for and none to keep: `keyed` tells apps/3900164.js to read the
//                  kept key each time
//   The limits     Render refuses an account that asks too often (429); one request at a time is asked here, a moment
//                  apart, and a refusal is waited out
//
// Read from Render's own description of its API (api-docs.render.com, its OpenAPI document), December 2026:
//   every request  Authorization: Bearer <key>. A list answers [{ <thing>, cursor }], a hundred at most; the next page is
//                  asked for with the last cursor. An error answers { id, message }
//   GET  /v1/owners                                    [{ owner: { id, name, email, type: entity | team }, cursor }]
//   GET  /v1/services?limit=&cursor=                   [{ service: { id, name, ownerId, type: web_service | static_site |
//                                                         private_service | background_worker | cron_job, repo, branch,
//                                                         autoDeploy: yes | no, suspended: suspended | not_suspended,
//                                                         createdAt, updatedAt, slug, dashboardUrl, rootDir,
//                                                         serviceDetails: { url, plan, region, runtime, env, numInstances } }, cursor }]
//   GET  /v1/services/{id}                             that service
//   GET  /v1/services/{id}/deploys?limit=              [{ deploy: { id, status: created | queued | build_in_progress |
//                                                         update_in_progress | live | deactivated | build_failed |
//                                                         update_failed | canceled | pre_deploy_in_progress |
//                                                         pre_deploy_failed, trigger, commit: { id, message, createdAt },
//                                                         createdAt, updatedAt, finishedAt }, cursor }]
//   POST /v1/services/{id}/deploys                     { clearCache: clear | do_not_clear, commitId } → 201 the deploy, or 202 queued
//   POST /v1/services/{id}/deploys/{deployId}/cancel   → 200 the deploy
//   POST /v1/services/{id}/rollback                    { deployId } → 201 the deploy
//   POST /v1/services/{id}/restart                     → 200            POST .../suspend and .../resume → 202
//   GET  /v1/services/{id}/env-vars                    [{ envVar: { key, value }, cursor }]: only `key` is kept
//   GET  /v1/services/{id}/custom-domains              [{ customDomain: { id, name, domainType: apex | subdomain, redirectForName,
//                                                         verificationStatus: verified | unverified, createdAt }, cursor }]
//   POST /v1/services/{id}/custom-domains              { name } → 201 the domains it made: a root domain brings its www
//   POST .../custom-domains/{name}/verify              → 202            DELETE .../custom-domains/{name} → 204
//   GET  /v1/logs?ownerId=&resource=&startTime=&endTime=&direction=backward&limit=&type=&text=&level=
//                                                      { hasMore, logs: [{ id, timestamp, message, labels: [{ name, value }] }] }
'use strict';
const lanes = require('./3900164.lanes');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto');
const { PmsError } = require('./43017');

const BASE = 'https://api.render.com/v1';
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const enc = encodeURIComponent;

/* ---------- Render's answers, in the one shape (apps/3900164.pmsmodel.js) ---------- */
const text = v => typeof v === 'string' && v.trim() ? v.trim() : undefined;
const when = v => { const t = Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : undefined; };
const typeOf = t => ({ web_service: () => Sx('SayWebService', "Web service"), static_site: () => Sx('SayStaticSite', "Static site"), private_service: () => Sx('SayPrivateService', "Private service"), background_worker: () => Sx('SayBackgroundWorker', "Background worker"), cron_job: () => Sx('SayCronJob', "Cron job") }[t] || (() => ''))();
// The repository a service is built from, as its owner and its name: never the whole address, which may carry a token.
const repoOf = url => { const m = /^(?:https?:\/\/|ssh:\/\/|git@)?(?:[^/@\s]+@)?(?:github\.com|gitlab\.com|bitbucket\.org)[/:]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/i.exec(String(url || '').trim()); return m ? m[1] + '/' + m[2] : undefined; };
// Which name of its own fills which field here: the skill #KnowWhichFieldOfAServiceIsWhich, a line for each (apps/3900164.theirfields.js)
const fieldsOf = require('./3900164.theirfields'), F = fieldsOf(fieldsOf.REST, { service: 'a Render service has' });
const link = v => { const s = text(v); return s && /^https:\/\/[^\s]+$/.test(s) ? s : undefined; };
// One service as Render gives it, alone or beside its cursor in a list.
function service(s) {
  if (s && typeof s === 'object' && s.service && typeof s.service === 'object') s = s.service;
  if (!s || typeof s !== 'object' || !text(s.id)) return null;
  return { id: String(s.id).trim(), at: { id: String(s.id).trim(), owner: text(s.ownerId) || '' }, name: text(s.name) || String(s.id).trim(),
    fields: { ...F.read('service', s, { any: text, url: link, time: when, Repository: repoOf }), ServiceType: typeOf(s.type) || text(s.type),
      AutoDeploy: s.autoDeploy === 'yes' ? 'Yes' : s.autoDeploy === 'no' ? 'No' : undefined, Active: s.suspended === 'suspended' ? 'No' : s.suspended === 'not_suspended' ? 'Yes' : undefined }, options: {}, links: {} };
}
// A deploy, as a model and a member are told it: never more of a commit's message than its first line.
function deploy(d) {
  if (d && typeof d === 'object' && d.deploy && typeof d.deploy === 'object') d = d.deploy;
  if (!d || typeof d !== 'object' || !text(d.id)) return null;
  const c = d.commit && typeof d.commit === 'object' ? d.commit : {};
  return { id: String(d.id), status: text(d.status) || '', trigger: text(d.trigger) || '', commit: text(c.id) ? String(c.id).slice(0, 40) : '', message: String(text(c.message) || '').split('\n')[0].slice(0, 200),
    created: when(d.createdAt) || '', finished: when(d.finishedAt) || '' };
}
// A line of a log, as it is passed on: when, what kind, and what it says. The address a request came from is a
// visitor's, not the server's: it is taken out before anything is handed on.
const HIDES = /\bclientIP="[^"]*"\s*/g;
function line(l) {
  if (!l || typeof l !== 'object' || typeof l.message !== 'string') return null;
  const label = n => { const hit = (Array.isArray(l.labels) ? l.labels : []).find(x => x && x.name === n); return hit ? String(hit.value) : ''; };
  const req = label('type') === 'request' ? [label('method'), label('path').split('?')[0], label('statusCode')].filter(Boolean).join(' ') + ' ' : '';
  // eslint-disable-next-line no-control-regex
  return { at: when(l.timestamp) || '', type: label('type'), level: label('level'), says: (req + l.message.replace(HIDES, '').replace(/\u001b(?:\[[0-9;?]*[A-Za-z]|[()][A-Za-z0-9])/g, '')).replace(/\s+/g, ' ').trim().slice(0, 500) };
}
// A domain a service answers for: its name, whether Render has seen its DNS lead here, and the name it only sends on to.
function domain(d) {
  if (!d || typeof d !== 'object' || !text(d.name)) return null;
  return { id: text(d.id) || '', name: String(d.name).trim().toLowerCase(), root: d.domainType === 'apex', verified: d.verificationStatus === 'verified', goesTo: text(d.redirectForName) || '', created: when(d.createdAt) || '' };
}
const DONE = new Set(['live', 'deactivated', 'build_failed', 'update_failed', 'canceled', 'pre_deploy_failed']);      // a deploy that is over, however it ended

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, gap = 250, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const laneFor = lanes({ gap, sleep, now });                // one for each key (apps/3900164.lanes.js)

  // What a member is asked for, by the handle the field was born with on Mench.
  const asks = [{ key: 'apiKey', born: 'PMSAPIKey', secret: true }];
  const looksRight = c => /^rnd_[A-Za-z0-9_-]{16,200}$/.test(String(c.apiKey || '').trim()) ? '' : Sx('SayThatDoesNotLookLikeARenderAPIKeyItStartsWith7wl5', "That does not look like {a Render} API key: it starts with rnd_");
  // The key is what Render takes on every request: nothing is exchanged for it, and it does not run out until it is revoked there.
  const issue = async c => ({ token: String(c.apiKey).trim(), until: now() + 3650 * 86400000 });

  // What Render said went wrong, in its own few words: about the request, never about the key.
  const saidBy = body => { let b = null; try { b = JSON.parse(body); } catch (e) { return ''; } const e = b && (b.message || b.error); return typeof e === 'string' ? e.replace(/\s+/g, ' ').trim().slice(0, 200) : ''; };

  // A way to ask one account. `lane` names it; `token` is its key.
  function open({ lane: laneKey, token }) {
    const lane = laneFor(String(laneKey)), key = String(token || '');
    let kept = null, mine = null;                            // its services and its workspaces, as last read through this way of asking
    async function call(method, path, body) {
      for (let attempt = 1; ; attempt++) {
        let res, got = '';
        try { await lane.enter(); res = await ask(base + path, { method, headers: { authorization: 'Bearer ' + key, accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body), signal: waitAtMost(60000) }); got = await res.text(); }
        catch (e) { res = null; }
        // a change that got no answer is not sent a second time: Render may have taken it
        if (!res) { if (method !== 'GET' || attempt >= 3) throw new PmsError(Sx('SayRenderDidNotAnswer', "{Render} did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (res.status >= 200 && res.status < 300) { if (!got.trim()) return null; try { return JSON.parse(got); } catch (e) { if (method !== 'GET') return null; throw new PmsError(Sx('SayRenderAnsweredWithSomethingThatIsNotJSON8bv2', "{Render} answered with something that is not JSON"), { kind: 'error', path, status: res.status }); } }
        if (res.status === 429) {
          const s = N(res.headers.get('retry-after')) || N(res.headers.get('ratelimit-reset'));
          lane.limited++; lane.until = Math.max(lane.until, now() + Math.min(120, s > 0 ? s : 5 * attempt) * 1000);
          if (attempt >= 5 || method !== 'GET') throw new PmsError(Sx('SayRenderKeptRefusingForBeingAskedTooOften', "{Render} kept refusing for being asked too often"), { kind: 'busy', path, status: 429 });
          continue;
        }
        if (res.status >= 500 && method === 'GET' && attempt < 3) { await sleep(900 * attempt); continue; }
        if (res.status === 401 || res.status === 403) throw new PmsError(res.status === 401 ? Sx('SayRenderDidNotAcceptThisAPIKeyMakeANewOneInThe30hj', "{Render} did not accept this API key. Make a new one in the {Render} Dashboard, under Account Settings, API Keys") : Sx('SayRenderDoesNotLetThisAPIKeyDoThat5uf9', "{Render} does not let this API key do that"), { kind: res.status === 401 ? 'pair' : 'refused', path, status: res.status });
        throw new PmsError(Sx('SayRenderAnswered0bry', "{Render} answered {}", res.status), { kind: res.status === 404 ? 'missing' : 'error', path, status: res.status, said: key ? saidBy(got).split(key).join('…') : saidBy(got) });      // its own words, and never the key, should it ever repeat
      }
    }
    // Every page of a list, a hundred at a time, up to `most` of them.
    async function pages(path, params, pick, most = 2000) {
      const all = []; let cursor = '';
      for (let turn = 0; turn < 60 && all.length < most; turn++) {
        const r = await call('GET', path + '?' + new URLSearchParams({ ...params, limit: '100', ...(cursor ? { cursor } : {}) }).toString());
        if (!Array.isArray(r) || !r.length) break;
        const before = cursor;
        for (const row of r) { const v = row && typeof row === 'object' ? pick(row) : null; if (v !== null && v !== undefined) all.push(v); if (row && row.cursor) cursor = String(row.cursor); }
        if (r.length < 100 || cursor === before) break;
      }
      return all.slice(0, most);
    }
    const owners = async () => mine || (mine = await pages('/owners', {}, r => r.owner && typeof r.owner === 'object' && text(r.owner.id) ? r.owner : null, 200));
    // Every service the key reaches. Previews of a pull request are left out: they come and go by themselves.
    async function services(fresh = false) {
      if (kept && !fresh) return kept;
      kept = await pages('/services', { includePreviews: 'false' }, r => r.service && typeof r.service === 'object' && text(r.service.id) ? r.service : null);
      return kept;
    }
    const one = id => call('GET', '/services/' + enc(id));
    const deploys = async (id, limit = 10) => { const r = await call('GET', '/services/' + enc(id) + '/deploys?limit=' + Math.min(50, Math.max(1, Math.round(N(limit)) || 10))); return (Array.isArray(r) ? r : []).map(deploy).filter(Boolean); };
    // Only the names: the value Render sends beside each is dropped here.
    const envNames = id => pages('/services/' + enc(id) + '/env-vars', {}, r => r.envVar && typeof r.envVar === 'object' && typeof r.envVar.key === 'string' ? r.envVar.key.slice(0, 200) : null, 500);
    // The newest lines of a service's log within a stretch of time: { lines, more }.
    async function logs(svc, { minutes = 60, limit = 50, type = '', says = '', level = '' } = {}) {
      const p = new URLSearchParams({ ownerId: String(svc.ownerId || ''), direction: 'backward', limit: String(Math.min(100, Math.max(1, Math.round(N(limit)) || 50))),
        startTime: new Date(now() - Math.min(7 * 1440, Math.max(1, N(minutes) || 60)) * 60000).toISOString(), endTime: new Date(now()).toISOString() });
      p.append('resource', String(svc.id));
      if (type) p.append('type', String(type)); if (says) p.append('text', String(says).slice(0, 200)); if (level) p.append('level', String(level));
      const r = await call('GET', '/logs?' + p.toString());
      return { lines: (r && Array.isArray(r.logs) ? r.logs : []).map(line).filter(Boolean), more: !!(r && r.hasMore) };
    }
    // The domains a service answers for (asked by apps/7763693.js, Domains). Adding a root domain also adds its www, which Render
    // sends on to the root. Nothing here costs anything by itself; Render bills a domain past the ones its plan holds, so what
    // asks this decides how many there may be.
    const names = id => '/services/' + enc(id) + '/custom-domains';
    const domains = id => pages(names(id), {}, r => domain(r.customDomain), 1000);
    const addDomain = async (id, name) => { const r = await call('POST', names(id), { name: String(name) }); return (Array.isArray(r) ? r : [r]).map(x => domain(x && x.customDomain ? x.customDomain : x)).filter(Boolean); };
    const oneDomain = async (id, name) => { try { const r = await call('GET', names(id) + '/' + enc(name)); return domain(r && r.customDomain ? r.customDomain : r); } catch (e) { if (e.kind === 'missing' || e.status === 404) return null; throw e; } };
    const checkDomain = async (id, name) => { await call('POST', names(id) + '/' + enc(name) + '/verify'); return oneDomain(id, name); };      // looks at its DNS again, and asks for its certificate
    const dropDomain = async (id, name) => { try { await call('DELETE', names(id) + '/' + enc(name)); return true; } catch (e) { if (e.kind === 'missing' || e.status === 404) return false; throw e; } };
    const change = async (path, body) => { const r = await call('POST', path, body); kept = null; return r; };
    return { owners, services, one, deploys, envNames, logs, domains, addDomain, oneDomain, checkDomain, dropDomain,
      deploy: (id, what) => change('/services/' + enc(id) + '/deploys', what || {}),
      cancel: (id, dep) => change('/services/' + enc(id) + '/deploys/' + enc(dep) + '/cancel'),
      rollback: (id, dep) => change('/services/' + enc(id) + '/rollback', { deployId: String(dep) }),
      restart: id => change('/services/' + enc(id) + '/restart'), suspend: id => change('/services/' + enc(id) + '/suspend'), resume: id => change('/services/' + enc(id) + '/resume'),
      spent: () => ({ requests: lane.made, limited: lane.limited }), ring: crypto.createHash('sha256').update('render:' + key).digest('hex').slice(0, 32) };
  }

  // Which account the key opens: the workspaces its maker belongs to. It is known by the first of them, and called what they are called.
  async function account(client) {
    const all = (await client.owners()).slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
    if (!all.length) throw new PmsError(Sx('SayRenderDidNotSayWhichTeamThisKeyOpens', "{Render} did not say which team this key opens"), { kind: 'error' });
    return { id: String(all[0].id), name: all.map(o => text(o.name)).filter(Boolean).slice(0, 3).join(', ') || String(all[0].id), email: text(all[0].email) || '', raw: { workspaces: all.length, type: text(all[0].type) || '' } };
  }

  // The one kind a hosting account is read for: its services.
  const kinds = [{ born: 'PMSServices', read: async c => { const all = await c.services(true); return { total: all.length, exact: true, sample: all.slice(0, 20), weigh: all.slice(0, 20) }; }, pull: async function* (c) { yield await c.services(true); }, shape: service }];
  const one = { PMSServices: async (c, ctx, id) => c.one(id) };
  const sends = { PMSServices: true };                      // read and write is offered for its services: what lets a change be proposed at all

  /* ---------- what an AI app may be asked to do through a connection (apps/5699954.js) ----------
     Each: `key` what a model asks for it by; `is` the skill that tells it (skills.js); `kind` the kind of thing it is about, whose word (read, or read and write)
     decides whether it is offered; `takes` what it is given, a `?` after the name of one that may be left out. What it does
     and what each thing it is given means stands in that skill, an intent under #WorkInRender. One that reads has `run(client, given)`: what it found, as
     plain words and numbers, never a secret. One that changes something has `plan(client, given)`: what would be done,
     looked up and said in one line for the member who has to approve it, with what `run` then needs; and
     `run(client, planned)`: done, and what came of it. */
  // The service a model means: by its id, or by its name when one service alone goes by it.
  async function found(client, given) {
    const want = String(given && given.service !== undefined ? given.service : '').trim(), all = await client.services();
    if (!want) throw new PmsError(Sx('SaySayWhichServiceByItsNameOrItsId2jti', "Say which service: by its name or its id"), { kind: 'asked' });
    const hits = all.filter(s => String(s.id) === want), named = hits.length ? hits : all.filter(s => String(s.name || '').toLowerCase() === want.toLowerCase());
    if (named.length > 1) throw new PmsError(Sx('SayServicesAreCalledSayWhichByItsId4uot', "{} services are called {}: say which by its id", named.length, want.slice(0, 80)), { kind: 'asked' });
    if (!named.length) throw new PmsError(Sx('SayThisConnectionHoldsNoServiceCalled2p29', "This {connection} holds no service called {}", want.slice(0, 80)), { kind: 'missing' });
    return named[0];
  }
  const told = s => { const r = service(s), f = r.fields; return { id: r.id, name: r.name, type: f.ServiceType || '', plan: f.ServicePlan || '', region: f.Region || '', address: f.WebAddress || '', repository: f.Repository || '', branch: f.Branch || '', deploys_by_itself: f.AutoDeploy || '', suspended: f.Active === 'No', updated: f.UpdatedAt || '' }; };
  const newest = async (client, id) => (await client.deploys(id, 1))[0] || null;
  const acts = require('../skills').actions([      // each is told by a skill of its own (`is`, the hashtag it was born with): what it does, and what each thing it is given means
    { key: 'services', is: 'SeeEveryServiceAtRender', kind: 'PMSServices', takes: [], run: async client => ({ services: (await client.services(true)).map(told) }) },
    { key: 'service', is: 'SeeOneServiceAtRender', kind: 'PMSServices', takes: ['service'], run: async (client, given) => { const s = await found(client, given), fresh = await client.one(s.id).catch(() => s); return { service: told(fresh || s), newest_deploy: await newest(client, s.id) }; } },
    { key: 'deploys', is: 'SeeHowTheDeploysWent', kind: 'PMSServices', takes: ['service', 'limit?'], run: async (client, given) => { const s = await found(client, given); return { service: s.name, deploys: await client.deploys(s.id, given.limit) }; } },
    { key: 'logs', is: 'ReadTheLogOfAService', kind: 'PMSServices', takes: ['service', 'minutes?', 'says?', 'type?', 'level?', 'limit?'],
      run: async (client, given) => { const s = await found(client, given); const type = ['app', 'build', 'request'].includes(String(given.type)) ? String(given.type) : '', level = ['error', 'warning', 'info', 'debug'].includes(String(given.level)) ? String(given.level) : '';
        const got = await client.logs(s, { minutes: given.minutes, limit: given.limit, type, says: given.says, level }); return { service: s.name, lines: got.lines, older_lines_left: got.more }; } },
    { key: 'environment_names', is: 'SeeWhichVariablesAServiceHas', kind: 'PMSServices', takes: ['service'], run: async (client, given) => { const s = await found(client, given); return { service: s.name, names: await client.envNames(s.id) }; } },
    { key: 'deploy', is: 'DeployAServiceOnceApproved', kind: 'PMSServices', changes: true, takes: ['service', 'commit?', 'clear_cache?'],
      plan: async (client, given) => { const s = await found(client, given), commit = /^[0-9a-f]{7,64}$/i.test(String(given.commit || '')) ? String(given.commit).toLowerCase() : '', clear = given.clear_cache === true || given.clear_cache === 'true';
        if (given.commit && !commit) throw new PmsError(Sx('SayThatIsNotTheIdOfACommit', "That is not the id of a commit"), { kind: 'asked' });
        const says = commit ? (clear ? Sx('SayDeployFromCommitBuildingWithoutTheCache6115', "Deploy {} from commit {}, building without the cache", s.name, commit.slice(0, 7)) : Sx('SayDeployFromCommit5dsq', "Deploy {} from commit {}", s.name, commit.slice(0, 7)))
          : text(s.branch) ? (clear ? Sx('SayDeployFromTheNewestCommitOfBuildingWithoutTh42r8', "Deploy {} from the newest commit of {}, building without the cache", s.name, s.branch) : Sx('SayDeployFromTheNewestCommitOf1kca', "Deploy {} from the newest commit of {}", s.name, s.branch))
          : clear ? Sx('SayDeployAsItStandsBuildingWithoutTheCache7ref', "Deploy {} as it stands, building without the cache", s.name) : Sx('SayDeployAsItStands6pan', "Deploy {} as it stands", s.name);
        return { on: s.name, with: { id: s.id, commit, clear }, says }; },
      run: async (client, w) => { const d = deploy(await client.deploy(w.id, { clearCache: w.clear ? 'clear' : 'do_not_clear', ...(w.commit ? { commitId: w.commit } : {}) })); return { said: d ? Sx('SayRenderStartedDeploy9o75', "{Render} started deploy {}: {}", d.id, d.status || '–') : Sx('SayRenderQueuedTheDeploy', "{Render} queued the deploy") }; } },
    { key: 'restart', is: 'RestartAServiceOnceApproved', kind: 'PMSServices', changes: true, takes: ['service'], plan: async (client, given) => { const s = await found(client, given); return { on: s.name, with: { id: s.id }, says: Sx('SayRestart6i9d', "Restart {}", s.name) }; },
      run: async (client, w) => { await client.restart(w.id); return { said: Sx('SayRenderIsRestartingIt', "{Render} is restarting it") }; } },
    { key: 'rollback', is: 'PutAnEarlierDeployBackOnceApproved', kind: 'PMSServices', changes: true, takes: ['service', 'deploy'], plan: async (client, given) => { const s = await found(client, given), d = (await client.deploys(s.id, 50)).find(x => x.id === String(given.deploy || '').trim());
        if (!d) throw new PmsError(Sx('SayThatIsNotOneOfTheNewestDeploysOf68tu', "That is not one of the newest deploys of {}", s.name), { kind: 'missing' });
        return { on: s.name, with: { id: s.id, deploy: d.id }, says: Sx('SayRollBackToDeploy6r2e', "Roll {} back to deploy {} ({})", s.name, d.id, [d.commit.slice(0, 7), d.message, d.created.slice(0, 10)].filter(Boolean).join(', ') || d.status) }; },
      run: async (client, w) => { const d = deploy(await client.rollback(w.id, w.deploy)); return { said: d ? Sx('SayRenderStartedDeploy9o75', "{Render} started deploy {}: {}", d.id, d.status || '–') : Sx('SayRenderIsRollingItBack', "{Render} is rolling it back") }; } },
    { key: 'cancel_deploy', is: 'StopADeployOnceApproved', kind: 'PMSServices', changes: true, takes: ['service', 'deploy?'], plan: async (client, given) => { const s = await found(client, given), all = await client.deploys(s.id, 20), d = given.deploy ? all.find(x => x.id === String(given.deploy).trim()) : all[0];
        if (!d) throw new PmsError(Sx('SayThatIsNotOneOfTheNewestDeploysOf68tu', "That is not one of the newest deploys of {}", s.name), { kind: 'missing' });
        if (DONE.has(d.status)) throw new PmsError(Sx('SayDeployOfIsOver9uh4', "Deploy {} of {} is over: {}", d.id, s.name, d.status), { kind: 'asked' });
        return { on: s.name, with: { id: s.id, deploy: d.id }, says: Sx('SayCancelDeployOfWhichIsUnderWay7h14', "Cancel deploy {} of {}, which is under way", d.id, s.name) }; },
      run: async (client, w) => { const d = deploy(await client.cancel(w.id, w.deploy)); return { said: d ? Sx('SayRenderSaysTheDeployIs5vr1', "{Render} says the deploy is {}", d.status || '–') : Sx('SayRenderCancelledTheDeploy', "{Render} cancelled the deploy") }; } },
    { key: 'suspend', is: 'SuspendAServiceOnceApproved', kind: 'PMSServices', changes: true, takes: ['service'], plan: async (client, given) => { const s = await found(client, given); if (s.suspended === 'suspended') throw new PmsError(Sx('SayIsSuspendedAlready4z9x', "{} is suspended already", s.name), { kind: 'asked' }); return { on: s.name, with: { id: s.id }, says: Sx('SaySuspendItStopsAnsweringUntilItIsResumed51ab', "Suspend {}: it stops answering until it is resumed", s.name) }; },
      run: async (client, w) => { await client.suspend(w.id); return { said: Sx('SayRenderIsSuspendingIt', "{Render} is suspending it") }; } },
    { key: 'resume', is: 'ResumeAServiceOnceApproved', kind: 'PMSServices', changes: true, takes: ['service'], plan: async (client, given) => { const s = await found(client, given); if (s.suspended !== 'suspended') throw new PmsError(Sx('SayIsNotSuspended3kxu', "{} is not suspended", s.name), { kind: 'asked' }); return { on: s.name, with: { id: s.id }, says: Sx('SayResume423h', "Resume {}", s.name) }; },
      run: async (client, w) => { await client.resume(w.id); return { said: Sx('SayRenderIsResumingIt', "{Render} is resuming it") }; } }]);
  // What the connection holds, in a few lines, for a model that is about to be asked: so that it need not ask first.
  const holds = async client => (await client.services()).slice(0, 60).map(s => { const t = told(s); return t.name + ' (' + [t.id, t.type, t.suspended ? Sx('SaySuspended890p', "suspended") : '', t.repository ? Sx('SayBuiltFrom345y', "built from {}", t.repository + (t.branch ? ' ' + t.branch : '')) : ''].filter(Boolean).join(', ') + ')'; });

  return { born: 'Render', get who() { return Sx('SayRender', "{Render}"); }, asks, looksRight, issue, keyed: true, open, account, kinds, one, sends, acts, holds, pace: { PMSServices: 30 },      /* its services read whole every half hour: a request or two (apps/3900164.js, in step by itself) */
    get steps() { return [Sx('SayOpenAccountSettingsThenAPIKeys038y', "Open Account Settings, then API Keys"), Sx('SayPressCreateAPIKeyAndCopyItRenderShowsItOnceI0hja', "Press Create API Key, and copy it: {Render} shows it once. It opens every team you belong to. Connecting changes nothing at {Render}.")]; },
    get where() { return Sx('SayInTheRenderDashboardAccountSettingsThenAPIKe9y4w', "In the {Render} Dashboard: Account Settings, then API Keys, then Create API Key. Copy the key here: {Render} shows it once. It opens every team you belong to. Connecting changes nothing at {Render}."); } };      // read when it is said, never at load
};
module.exports.service = service;
module.exports.deploy = deploy;
module.exports.line = line;
module.exports.repoOf = repoOf;
module.exports.domain = domain;
