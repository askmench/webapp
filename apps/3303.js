// App 3303 on mench.com: Github (@Github).
// GitHub, the first coding app Connectors speaks to (apps/3900164.js). Like apps/43017.js, this file knows how to ask one service
// and nothing about Mench: the client and the tokens are handed in, and apps/3900164.js keeps them on the connection as
// private values.
//
//   What it is     where code is kept. An account reaches repositories; a repository holds branches, commits and
//                  pull requests. Nothing here is a listing, a guest or a booking
//   What is read   the repositories the sign-in reaches, each with what it says it is, who can see it and the branch
//                  it opens on. That is all that is brought onto Mench. What a repository holds (its code) is
//                  read from GitHub when an AI app is asked about it. What was read for an answer is kept for the
//                  member who asked alone (apps/5699954.js), unless they chose that nothing is
//   What it is for being asked of by an AI app (apps/5699954.js). A member writes an intent that names the connection and an AI
//                  app; the model is told what the connection holds and what may be done through it (`acts`, below),
//                  reads what it needs at once (files, commits, branches, pull requests), and proposes what would
//                  change something: a commit, a pull request, a merge. A change is made only once its member has
//                  read it, old lines beside new, and approved it, signed in on the site
//   A commit       is proposed as changes to files, not as whole files: where a passage is found in a file as it
//                  stands, and what takes its place. So a proposal is small, reads as a difference, and is kept on
//                  Mench as it was proposed. It is made only while GitHub still holds each file as the proposal found
//                  it: a file that changed since is not written over, and the member is told to ask again
//   What is not    done from here: anything under .github/workflows (what runs there holds the repository's secrets),
//                  a forced push, and deleting a branch or a repository. Those are done at GitHub
//   The sign-in    the member makes an application at GitHub (an OAuth App, or a GitHub App, which is narrower) and
//                  gives its client ID and secret; then signs in at GitHub, which answers with a code, exchanged here
//                  for a token. An OAuth App is asked for the scope `repo`: every repository the member can reach, and
//                  for `offline_access`: a token that runs out after eight hours, with one to renew it with. A GitHub
//                  App reaches only the repositories it was installed on. A token that runs out is renewed by itself;
//                  one that came with nothing to renew it with is kept for as long as GitHub takes it (`lasts`)
//   The limits     GitHub allows a signed-in member 5,000 requests an hour, and ten searches of code a minute; one
//                  request at a time is asked here, and a refusal for asking too often is waited out for up to a minute
//
// Read from GitHub's own description of its REST API and of authorizing OAuth apps (docs.github.com), December 2026:
//   GET  https://github.com/login/oauth/authorize?client_id=&redirect_uri=&scope=&state=       the member signs in and agrees
//   POST https://github.com/login/oauth/access_token   client_id, client_secret, code, redirect_uri (Accept: application/json)
//                                                      { access_token, scope, token_type } and, for a token that runs out,
//                                                      { expires_in, refresh_token }; a refusal answers 200 with { error }
//        ... grant_type=refresh_token, refresh_token   the same, for the token to renew with
//   every request to api.github.com                    Authorization: Bearer <token>, Accept: application/vnd.github+json
//   GET  /entity                                         { id, login, name }
//   GET  /entity/repos?per_page=100&page=&sort=pushed    [{ id, full_name, private, description, language, default_branch,
//                                                         html_url, archived, disabled, fork, pushed_at, created_at,
//                                                         permissions: { push, admin } }]
//   GET  /repos/{o}/{r}/git/ref/heads/{branch}         { object: { sha } }: the commit a branch is at
//   GET  /repos/{o}/{r}/git/commits/{sha}              { sha, tree: { sha }, message }
//   GET  /repos/{o}/{r}/git/trees/{sha}?recursive=1    { tree: [{ path, mode, type: blob | tree, sha, size }], truncated }
//   GET  /repos/{o}/{r}/git/blobs/{sha}                { content, encoding: base64, size }
//   POST /repos/{o}/{r}/git/trees                      { base_tree, tree: [{ path, mode, type: blob, content } | { ..., sha: null }] } → { sha }
//   POST /repos/{o}/{r}/git/commits                    { message, tree, parents: [sha] } → { sha }
//   PATCH /repos/{o}/{r}/git/refs/heads/{branch}       { sha, force: false }        POST .../git/refs { ref: refs/heads/..., sha }
//   GET  /repos/{o}/{r}/commits?sha=&path=&per_page=   [{ sha, commit: { message, author: { name, date } } }]
//   GET  /repos/{o}/{r}/commits/{sha}                  ... and files: [{ filename, status, additions, deletions, patch }]
//   GET  /repos/{o}/{r}/branches?per_page=100          [{ name, commit: { sha }, protected }]
//   GET  /repos/{o}/{r}/pulls?state=&per_page=         [{ number, title, state, draft, entity: { login }, head: { ref, sha }, base: { ref }, updated_at, html_url }]
//   GET  /repos/{o}/{r}/pulls/{n}  and  .../files      ... and body, merged, mergeable_state, additions, deletions; the files as a commit's
//   POST /repos/{o}/{r}/pulls                          { title, head, base, body } → { number, html_url }
//   PUT  /repos/{o}/{r}/pulls/{n}/merge                { merge_method: merge | squash | rebase, sha } → { merged, sha }
//   PATCH /repos/{o}/{r}/pulls/{n}                     { state: closed }              GET .../commits/{sha}/status → { state }
//   GET  /search/code?q=<words>+repo:<o>/<r>           { total_count, items: [{ path, text_matches: [{ fragment }] }] }
'use strict';
const lanes = require('./3900164.lanes');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto');
const { PmsError } = require('./43017'), { means } = require('../theirwords');

const BASE = 'https://api.github.com', AUTH = 'https://github.com/login/oauth/authorize', TOKEN = 'https://github.com/login/oauth/access_token', SCOPE = 'repo offline_access';
const N = Number;
const waitAtMost = ms => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
const MOST = Object.assign(require('../numbers')({ files: 'FilesChangedInOneProposal', changes: 'ChangesInOneProposal', file: 'CharactersInAFileToChange', made: 'CharactersInANewFile',
  lines: 'LinesOfCodeReadAtOnce', shown: 'CharactersOfCodeReadAtOnce', tree: 'FilesListedOfARepository' }), { changed: 1000000 });      // how much one proposal or one reading may hold

/* ---------- GitHub's answers, in the one shape (apps/3900164.pmsmodel.js) ---------- */
const text = v => typeof v === 'string' && v.trim() ? v.trim() : undefined;
const when = v => { const t = Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : undefined; };
const FULL = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}$/;      // an owner and a name, as GitHub allows them
// Which name of its own fills which field here: the skill #KnowWhichFieldOfAServiceIsWhich, a line for each (apps/3900164.theirfields.js)
const fieldsOf = require('./3900164.theirfields'), F = fieldsOf(fieldsOf.REST, { repository: 'a GitHub repository has' });
const link = v => { const s = text(v); return s && /^https:\/\/[^\s]+$/.test(s) ? s : undefined; };
// One repository as GitHub gives it. Its id is GitHub's number for it, which a new name does not change.
function repository(r) {
  if (!r || typeof r !== 'object' || !r.id || !FULL.test(String(r.full_name || ''))) return null;
  return { id: String(r.id), at: { full: String(r.full_name) }, name: String(r.full_name),
    fields: { ...F.read('repository', r, { any: text, url: link, time: when, About: v => (text(v) || '').slice(0, 500) }), Visibility: r.private === true ? 'Private' : r.private === false ? 'Public' : undefined,
      Active: r.archived === true || r.disabled === true ? 'No' : 'Yes' }, options: {}, links: {} };
}
// A path inside a repository, as it may be read or written: no way out of the repository, and nothing that is not a name.
// eslint-disable-next-line no-control-regex
const pathOf = p => { const s = String(p ?? '').replace(/^\/+/, ''); return s && s.length <= 300 && !/(^|\/)\.\.?(\/|$)/.test(s) && !/[\u0000-\u001f\\]/.test(s) && !/\/$/.test(s) && !/^\.git(\/|$)/.test(s) ? s : ''; };
const branchOf = b => { const s = String(b ?? '').trim(); return s && s.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(s) && !/\.\.|\/\/|\/$|\.lock$|@\{/.test(s) ? s : ''; };
const first = s => String(s || '').split('\n')[0].slice(0, 200);
// The name git gives a commit, a tree or a file: 40 letters, or 64 in a repository made with SHA-256. Whole, and as somebody may shorten it
const SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/, SHORT = /^[0-9a-f]{7,64}$/i;
// What a file holds, as words: null for one that is not text.
const wordsOf = b64 => { const buf = Buffer.from(String(b64 || ''), 'base64'); if (buf.includes(0)) return null; const s = buf.toString('utf8'); return Buffer.from(s, 'utf8').equals(buf) ? s : null; };
// Which files are documents: words written to be read, by how such a file is called. None in a folder that a program made or that
// holds what others wrote, none in one whose name begins with a dot, and not a license or a list for a machine (the names of both: theirwords.js)
const DOCUMENT = /\.(md|mdx|markdown|mdown|txt|rst|adoc|asciidoc|org|textile)$|(^|\/)readme$/i;
const isDocument = path => { const at = String(path).split('/'), file = at.pop() || ''; return DOCUMENT.test(path) && !at.some(f => f.startsWith('.') || means('others', f, true)) && !means('machine', file.replace(/\.[a-z]+$/i, ''), true); };
// How often one passage is found in another.
const times = (hay, needle) => { let n = 0; for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) n++; return n; };
// A change to a file, as the lines that go and the lines that come: for the member who has to approve it.
const goes = (was, now, most = 60) => { const cut = (s, mark) => { const all = String(s).split('\n'); if (all.length > 1 && all[all.length - 1] === '') all.pop(); return [...all.slice(0, most).map(l => mark + ' ' + l.slice(0, 300)), ...(all.length > most ? [mark + ' … ' + Sx('SayMoreLines4vu7', "({} more lines)", all.length - most)] : [])]; }; return [...(was === null ? [] : cut(was, '-')), ...(now === null ? [] : cut(now, '+'))]; };

module.exports = ({ fetch: ask = globalThis.fetch, base = BASE, authUrl = AUTH, tokenUrl = TOKEN, gap = 60, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now } = {}) => {
  const laneFor = lanes({ gap, sleep, now });                // one for each connection (apps/3900164.lanes.js)
  // What a member is asked for, by the handle the field was born with on Mench.
  const asks = [{ key: 'clientId', born: 'ClientID' }, { key: 'clientSecret', born: 'ClientSecret', secret: true }];
  const looksRight = c => !/^[A-Za-z0-9._-]{12,80}$/.test(String(c.clientId || '').trim()) ? Sx('SayThatDoesNotLookLikeTheClientIDOfAGitHubAppli4g4p', "That does not look like the client ID of {a GitHub} application")
    : !/^[\x21-\x7e]{20,200}$/.test(String(c.clientSecret || '').trim()) ? Sx('SayThatDoesNotLookLikeTheClientSecretOfAGitHubA5cvj', "That does not look like the client secret of {a GitHub} application") : '';
  // GitHub's answer to a request for a token, or why it gave none: in its own short word, never the secret or the code.
  async function token(form) {
    let res, got = null;
    try { res = await ask(tokenUrl, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json', 'user-agent': 'Mench' }, body: new URLSearchParams(form).toString(), signal: waitAtMost(30000) }); got = await res.json().catch(() => null); }
    catch (e) { throw new PmsError(Sx('SayGitHubDidNotAnswer4su0', "{GitHub} did not answer"), { kind: 'network' }); }
    if (!res.ok || !got || !got.access_token) {
      const why = got && typeof got.error === 'string' ? got.error.replace(/[^a-z_]/gi, '').slice(0, 40) : '';
      throw new PmsError(why === 'bad_refresh_token' || why === 'bad_verification_code' ? Sx('SayGitHubNoLongerTakesThisSignInSignInAtGitHubA1uaw', "{GitHub} no longer takes this sign-in. Sign in at {GitHub} again")
        : why === 'incorrect_client_credentials' ? Sx('SayGitHubDidNotAcceptThisClientIDAndSecret3ki1', "{GitHub} did not accept this client ID and secret")
        : why === 'redirect_uri_mismatch' ? Sx('SayGitHubDoesNotKnowThisReturnAddressGiveTheApp2l03', "{GitHub} does not know this return address: give the application the one shown here as its Authorization callback URL")
        : Sx('SayGitHubGaveNoToken1czh', "{GitHub} gave no token"), { kind: 'pair', said: why });
    }
    // a token that does not run out is kept for as long as GitHub takes it
    return { token: String(got.access_token), until: now() + (N(got.expires_in) > 0 ? Math.max(60, N(got.expires_in) - 120) * 1000 : 3650 * 86400000), refresh: got.refresh_token ? String(got.refresh_token) : '' };
  }
  // Signing in at GitHub: where the member is sent, and the code GitHub sends them back with exchanged for a token.
  const signin = {
    scope: SCOPE, lasts: true,                               // (apps/3900164.js keeps a sign-in that came with nothing to renew it with)
    url: (c, redirect, state, hint = '') => authUrl + '?' + new URLSearchParams({ client_id: String(c.clientId).trim(), redirect_uri: redirect, scope: SCOPE, state, allow_signup: 'false', ...(hint ? { login: hint } : {}) }).toString(),
    exchange: (c, code, redirect) => token({ client_id: String(c.clientId).trim(), client_secret: String(c.clientSecret).trim(), code: String(code), redirect_uri: redirect })
  };
  // A new token to ask with, for the one kept to renew it with (`had.r`). Without that one the member signs in again.
  const issue = async (c, had) => {
    if (!had || !had.r) throw new PmsError(Sx('SayThisAccountIsNotSignedInAtGitHubSignInAtGitH31wj', "This account is not signed in at {GitHub}. Sign in at {GitHub} to finish connecting it"), { kind: 'pair' });
    return token({ grant_type: 'refresh_token', refresh_token: String(had.r), client_id: String(c.clientId).trim(), client_secret: String(c.clientSecret).trim() });
  };

  // A way to ask one account. `lane` names it; `token` asks; `renew` gives a new token when GitHub stops taking this one.
  function open({ lane: laneKey, token: first$, renew = null }) {
    const lane = laneFor(String(laneKey));
    let key = String(first$ || ''), kept = null, renewed = false;
    async function call(method, path, body, accept) {
      for (let attempt = 1; ; attempt++) {
        let res, got = '';
        try { await lane.enter(); res = await ask(base + path, { method, headers: { authorization: 'Bearer ' + key, accept: accept || 'application/vnd.github+json', 'user-agent': 'Mench', ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body), signal: waitAtMost(60000) }); got = await res.text(); }
        catch (e) { res = null; }
        // a change that got no answer is not sent a second time: GitHub may have taken it
        if (!res) { if (method !== 'GET' || attempt >= 3) throw new PmsError(Sx('SayGitHubDidNotAnswer4su0', "{GitHub} did not answer"), { kind: 'network', path }); await sleep(800 * attempt); continue; }
        if (res.status >= 200 && res.status < 300) { if (!got.trim()) return null; try { return JSON.parse(got); } catch (e) { throw new PmsError(Sx('SayGitHubAnsweredWithSomethingThatIsNotJSON15ka', "{GitHub} answered with something that is not JSON"), { kind: 'error', path, status: res.status }); } }
        const said = (() => { try { const b = JSON.parse(got); return typeof b.message === 'string' ? b.message.replace(/\s+/g, ' ').trim().slice(0, 200) : ''; } catch (e) { return ''; } })();
        if (res.status === 401) {
          if (renew && !renewed) { renewed = true; try { const t = await renew(); if (t) { key = String(t); continue; } } catch (e) { /* said below */ } }
          throw new PmsError(Sx('SayGitHubNoLongerTakesThisSignInSignInAtGitHubA1uaw', "{GitHub} no longer takes this sign-in. Sign in at {GitHub} again"), { kind: 'pair', path, status: 401 });
        }
        const left = res.headers.get('x-ratelimit-remaining'), after = N(res.headers.get('retry-after'));
        if (res.status === 429 || (res.status === 403 && (left === '0' || after > 0 || means('busy', said)))) {
          const until = after > 0 ? after : Math.max(1, N(res.headers.get('x-ratelimit-reset')) - Math.floor(now() / 1000));
          lane.limited++;
          if (attempt >= 3 || method !== 'GET' || !(until <= 60)) throw new PmsError(Sx('SayGitHubIsRefusingForBeingAskedTooOftenTryAgai1980', "{GitHub} is refusing for being asked too often. Try again in a few minutes"), { kind: 'busy', path, status: res.status });
          lane.until = Math.max(lane.until, now() + (until + 1) * 1000); continue;
        }
        if (res.status >= 500 && method === 'GET' && attempt < 3) { await sleep(900 * attempt); continue; }
        if (res.status === 403) throw new PmsError(Sx('SayGitHubDoesNotLetThisSignInDoThat06ui', "{GitHub} does not let this sign-in do that"), { kind: 'refused', path, status: 403, said });
        throw new PmsError(Sx('SayGitHubAnswered35e6', "{GitHub} answered {}", res.status), { kind: res.status === 404 ? 'missing' : res.status === 409 || res.status === 422 || res.status === 405 ? 'refused' : 'error', path, status: res.status, said: key ? said.split(key).join('…') : said });
      }
    }
    const rp = full => '/repos/' + String(full).split('/').map(encodeURIComponent).join('/');
    const me = () => call('GET', '/user');
    // Every repository the sign-in reaches, the most recently pushed first: 500 at most.
    async function repos(fresh = false) {
      if (kept && !fresh) return kept;
      const all = [];
      for (let page = 1; page <= 5; page++) { const r = await call('GET', '/user/repos?per_page=100&sort=pushed&page=' + page); if (!Array.isArray(r) || !r.length) break; all.push(...r.filter(x => repository(x))); if (r.length < 100) break; }
      kept = all;
      return kept;
    }
    const one = full => call('GET', rp(full));
    const head = async (full, branch) => { const r = await call('GET', rp(full) + '/git/ref/heads/' + branch.split('/').map(encodeURIComponent).join('/')); const sha = r && r.object && String(r.object.sha || ''); if (!SHA.test(sha)) throw new PmsError(Sx('SayGitHubDidNotSayWhereThatBranchIs7ps0', "{GitHub} did not say where that branch is"), { kind: 'error' }); return sha; };
    const commitAt = (full, sha) => call('GET', rp(full) + '/git/commits/' + encodeURIComponent(sha));
    // Every file of a repository as it stands at a commit, a branch or a tag: Map(path → { sha, mode, size }), and whether GitHub cut the list short.
    async function tree(full, at) {
      const r = await call('GET', rp(full) + '/git/trees/' + encodeURIComponent(at) + '?recursive=1'), files = new Map();
      for (const t of r && Array.isArray(r.tree) ? r.tree : []) if (t && t.type === 'blob' && typeof t.path === 'string') files.set(t.path, { sha: String(t.sha), mode: String(t.mode || '100644'), size: N(t.size) || 0 });
      return { sha: r && String(r.sha || ''), files, cut: !!(r && r.truncated) };
    }
    const blob = async (full, sha) => { const r = await call('GET', rp(full) + '/git/blobs/' + encodeURIComponent(sha)); return r && r.encoding === 'base64' ? wordsOf(r.content) : null; };
    return { me, repos, one, head, commitAt, tree, blob, rp, call,
      spent: () => ({ requests: lane.made, limited: lane.limited }), ring: crypto.createHash('sha256').update('github:' + String(laneKey)).digest('hex').slice(0, 32) };
  }

  // Which account the sign-in opens: GitHub's number for it is its id, and it is called by its login.
  async function account(client) {
    const u = await client.me();
    if (!u || !u.id || !text(u.login)) throw new PmsError(Sx('SayGitHubDidNotSayWhichAccountThisIs10hb', "{GitHub} did not say which account this is"), { kind: 'error' });
    return { id: String(u.id), name: text(u.name) ? u.name.trim() + ' (' + u.login + ')' : String(u.login), raw: { login: String(u.login) } };
  }

  // The one kind a code account is read for: the repositories it reaches.
  const kinds = [{ born: 'PMSRepositories', read: async c => { const all = await c.repos(true); return { total: all.length, exact: all.length < 500, sample: all.slice(0, 20), weigh: all.slice(0, 20) }; }, pull: async function* (c) { yield await c.repos(true); }, shape: repository }];
  const one = { PMSRepositories: async (c, ctx, id) => { const hit = (await c.repos()).find(r => String(r.id) === String(id)); return hit ? c.one(hit.full_name) : null; } };
  const sends = { PMSRepositories: true };                  // read and write is offered for its repositories: what lets a change be proposed at all

  /* ---------- what an AI app may be asked to do through a connection (apps/5699954.js; the shape is said in apps/5700030.js) ---------- */
  // The repository a model means: by its owner and name, or by its name alone when one repository alone goes by it.
  async function found(client, given, writes = false) {
    const want = String(given && given.repository !== undefined ? given.repository : '').trim().replace(/^https:\/\/github\.com\//i, '').replace(/\.git$|\/$/g, ''), all = await client.repos();
    if (!want) throw new PmsError(Sx('SaySayWhichRepositoryByItsOwnerAndItsName3z9h', "Say which {repository}: by its owner and its name"), { kind: 'asked' });
    const hits = all.filter(r => r.full_name.toLowerCase() === want.toLowerCase()), named = hits.length ? hits : all.filter(r => r.full_name.split('/')[1].toLowerCase() === want.toLowerCase());
    if (named.length > 1) throw new PmsError(Sx('SayRepositoriesAreCalledSayWhichByItsOwnerAndIt6ptr', "{} {repositories} are called {}: say which by its owner and its name", named.length, want.slice(0, 80)), { kind: 'asked' });
    if (!named.length) throw new PmsError(Sx('SayThisConnectionReachesNoRepositoryCalled8df9', "This {connection} reaches no {repository} called {}", want.slice(0, 80)), { kind: 'missing' });
    const r = named[0];
    if (writes && (r.archived || r.disabled)) throw new PmsError(Sx('SayIsArchivedNothingCanBeChangedInIt5xfu', "{} is archived: nothing can be changed in it", r.full_name), { kind: 'asked' });
    if (writes && r.permissions && r.permissions.push === false) throw new PmsError(Sx('SayThisSignInMayReadAndNotWriteToIt8qzt', "This sign-in may read {} and not write to it", r.full_name), { kind: 'refused' });
    return r;
  }
  const told = r => { const x = repository(r), f = x.fields; return { repository: x.name, about: f.About || '', visibility: f.Visibility || '', language: f.CodeLanguage || '', default_branch: f.Branch || '', archived: f.Active === 'No', last_push: f.PushedAt || '', may_write: !(r.permissions && r.permissions.push === false) }; };
  const refOf = (r, given) => { const b = given.branch === undefined || given.branch === '' ? r.default_branch : branchOf(given.branch) || (SHORT.test(String(given.branch)) ? String(given.branch) : ''); if (!b) throw new PmsError(Sx('SayThatIsNotTheNameOfABranch', "That is not the name of a branch"), { kind: 'asked' }); return b; };
  const commitLine = c => ({ id: String(c.sha || ''), says: first(c.commit && c.commit.message), by: (c.commit && c.commit.author && String(c.commit.author.name || '')) || (c.author && String(c.author.login || '')) || '', at: when(c.commit && c.commit.author && c.commit.author.date) || '' });
  const fileLine = (f, patch) => ({ path: String(f.filename || ''), what: String(f.status || ''), added: N(f.additions) || 0, removed: N(f.deletions) || 0, ...(patch && typeof f.patch === 'string' ? { patch: f.patch.slice(0, 6000) } : {}) });
  const pullLine = p => ({ number: N(p.number), title: String(p.title || '').slice(0, 200), state: p.merged ? 'merged' : String(p.state || ''), draft: p.draft === true, by: (p.user && String(p.user.login || '')) || '', from: (p.head && String(p.head.ref || '')) || '', into: (p.base && String(p.base.ref || '')) || '', updated: when(p.updated_at) || '', address: String(p.html_url || '') });
  // What a set of changes makes of the files it names, read from the repository as it stands at `at`: the files as they
  // would be, what each was, and the lines that go and come. A passage has to be found exactly once in its file.
  async function worked(client, full, at, changes) {
    const t = await client.tree(full, at), files = new Map();                  // path → { was (words or null), now (words or null), sha (as found, '' for none), mode }
    if (!Array.isArray(changes) || !changes.length) throw new PmsError(Sx('SaySayWhatToChangeAPassageToFindInAFileAndWhatT3plc', "Say what to change: a passage to find in a file and what takes its place, a new file, or a file to delete"), { kind: 'asked' });
    if (changes.length > MOST.changes) throw new PmsError(Sx('SayThatIsMoreThanChangesAtOnceProposeThemInSmal2mri', "That is more than {} changes at once: propose them in smaller commits", MOST.changes), { kind: 'asked' });
    for (const c of changes) {
      const path = pathOf(c && c.path);
      if (!path) throw new PmsError(Sx('SayThatIsNotAPathInsideTheRepository', "That is not a path inside the {repository}"), { kind: 'asked' });
      if (/^\.github\/workflows\//i.test(path)) throw new PmsError(Sx('SayWhatRunsUnderGithubWorkflowsHoldsTheReposito9bx7', "What runs under .github/workflows holds the {repository}'s secrets: it is changed at {GitHub}, not from here"), { kind: 'refused' });
      if (!files.has(path)) {
        if (files.size >= MOST.files) throw new PmsError(Sx('SayThatIsMoreThanFilesAtOnceProposeThemInSmalle8nig', "That is more than {} files at once: propose them in smaller commits", MOST.files), { kind: 'asked' });
        const had = t.files.get(path);
        if (had && had.size > MOST.changed) throw new PmsError(Sx('SayIsTooLargeToChangeFromHere321g', "{} is too large to change from here", path), { kind: 'refused' });
        const was = had ? await client.blob(full, had.sha) : null;
        if (had && was === null) throw new PmsError(Sx('SayIsNotTextItCannotBeChangedFromHere84mg', "{} is not text: it cannot be changed from here", path), { kind: 'refused' });
        files.set(path, { was, now: was, sha: had ? had.sha : '', mode: had ? had.mode : '100644' });
      }
      const f = files.get(path);
      if (c.delete === true) { if (f.now === null) throw new PmsError(Sx('SayThereIsNoToDelete8nr7', "There is no {} to delete", path), { kind: 'asked' }); f.now = null; continue; }
      if (typeof c.find === 'string') {
        if (f.now === null) throw new PmsError(Sx('SayThereIsNoToChangeANewFileIsGivenWholeAsItsCo7a9a', "There is no {} to change: a new file is given whole, as its content", path), { kind: 'asked' });
        if (typeof c.replace !== 'string') throw new PmsError(Sx('SaySayWhatTakesThePlaceOfThePassageFoundIn3z3r', "Say what takes the place of the passage found in {}", path), { kind: 'asked' });
        const n = c.find ? times(f.now, c.find) : 0;
        if (n !== 1) throw new PmsError(n ? Sx('SayThePassageToChangeIsFoundTimesInGiveMoreOfWh4r3v', "The passage to change is found {} times in {}: give more of what surrounds it, so that it is found once", n, path) : Sx('SayThePassageToChangeIsNotFoundInAsItStandsRead5kzn', "The passage to change is not found in {} as it stands. Read the file again and give the passage exactly, to the letter and the {space}", path), { kind: 'asked' });
        f.now = f.now.replace(c.find, () => c.replace); continue;
      }
      if (typeof c.content === 'string') { if (c.content.length > MOST.made) throw new PmsError(Sx('SayWouldBeTooLargeToWriteFromHere4r0c', "{} would be too large to write from here", path), { kind: 'asked' }); f.now = c.content; continue; }
      throw new PmsError(Sx('SayEachChangeNamesAPathAndGivesAPassageToFindWi1n26', "Each change names a path and gives a passage to find with what replaces it, the whole content of a new file, or delete: true"), { kind: 'asked' });
    }
    const touched = [...files].filter(([, f]) => f.was !== f.now);
    if (!touched.length) throw new PmsError(Sx('SayThoseChangesLeaveEveryFileAsItIs', "Those changes leave every file as it is"), { kind: 'asked' });
    return { tree: t.sha, touched };
  }
  // The changes as they were proposed, kept small: a passage and its replacement, never a whole file that was only changed.
  const kept$ = changes => changes.map(c => c.delete === true ? { path: pathOf(c.path), delete: true } : typeof c.find === 'string' ? { path: pathOf(c.path), find: c.find, replace: String(c.replace) } : { path: pathOf(c.path), content: String(c.content) });

  const acts = require('../skills').actions([      // each is told by a skill of its own (`is`, the hashtag it was born with): what it does, and what each thing it is given means
    { key: 'repositories', is: 'SeeEveryRepository', kind: 'PMSRepositories', takes: [], run: async client => ({ repositories: (await client.repos(true)).map(told) }) },
    { key: 'files', is: 'SeeTheFilesOfARepository', kind: 'PMSRepositories', takes: ['repository', 'under?', 'branch?'],
      run: async (client, given) => { const r = await found(client, given), at = refOf(r, given), t = await client.tree(r.full_name, at), under = given.under ? pathOf(String(given.under).replace(/\/+$/, '')) : '';
        const all = [...t.files].filter(([p]) => !under || p === under || p.startsWith(under + '/'));
        return { repository: r.full_name, at, files: all.slice(0, MOST.tree).map(([p, f]) => p + ' (' + f.size + ')'), ...(all.length > MOST.tree ? { left_out: all.length - MOST.tree } : {}), ...(t.cut ? { mind: Sx('SayGitHubCutThisListShortAskForAFolder5kja', "{GitHub} cut this list short: ask for a folder") } : {}) }; } },
    { key: 'read_file', is: 'ReadAFileOfARepository', kind: 'PMSRepositories', takes: ['repository', 'path', 'branch?', 'from?', 'to?'],
      run: async (client, given) => { const r = await found(client, given), at = refOf(r, given), path = pathOf(given.path), t = path ? await client.tree(r.full_name, at) : null, f = t && t.files.get(path);
        if (!f) throw new PmsError(Sx('SayThereIsNoSuchFileInAt97nt', "There is no such file in {} at {}", r.full_name, at), { kind: 'missing' });
        if (f.size > 4000000) throw new PmsError(Sx('SayIsTooLargeToReadFromHere74zu', "{} is too large to read from here", path), { kind: 'refused' });
        const words = await client.blob(r.full_name, f.sha);
        if (words === null) throw new PmsError(Sx('SayIsNotText3v37', "{} is not text", path), { kind: 'refused' });
        const lines = words.split('\n'), a = Math.max(1, Math.round(N(given.from)) || 1), b = Math.min(lines.length, Math.max(a, Math.round(N(given.to)) || a + MOST.lines - 1), a + MOST.lines - 1);
        let body = lines.slice(a - 1, b).join('\n'), last = b;
        while (body.length > MOST.shown && last > a) { last = a + Math.max(0, Math.floor((last - a) / 2)) ; body = lines.slice(a - 1, last).join('\n'); }
        return { repository: r.full_name, at, path, lines: lines.length, from: a, to: last, content: body.slice(0, MOST.shown * 2) }; } },
    { key: 'search_code', is: 'FindWordsInTheCode', kind: 'PMSRepositories', takes: ['repository', 'words'], run: async (client, given) => { const r = await found(client, given), words = String(given.words || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        if (!words) throw new PmsError(Sx('SaySayWhatToLookFor', "Say what to look for"), { kind: 'asked' });
        const got = await client.call('GET', '/search/code?per_page=20&q=' + encodeURIComponent(words + ' repo:' + r.full_name), undefined, 'application/vnd.github.text-match+json');
        return { repository: r.full_name, found: N(got && got.total_count) || 0, files: (got && Array.isArray(got.items) ? got.items : []).map(i => ({ path: String(i.path || ''), passages: (Array.isArray(i.text_matches) ? i.text_matches : []).slice(0, 3).map(m => String(m.fragment || '').slice(0, 400)) })) }; } },
    { key: 'commits', is: 'SeeTheNewestCommits', kind: 'PMSRepositories', takes: ['repository', 'branch?', 'path?', 'limit?'], run: async (client, given) => { const r = await found(client, given), at = refOf(r, given), path = given.path ? pathOf(given.path) : '';
        const got = await client.call('GET', client.rp(r.full_name) + '/commits?' + new URLSearchParams({ sha: at, per_page: String(Math.min(50, Math.max(1, Math.round(N(given.limit)) || 15))), ...(path ? { path } : {}) }).toString());
        return { repository: r.full_name, branch: at, commits: (Array.isArray(got) ? got : []).map(commitLine) }; } },
    { key: 'commit', is: 'SeeWhatOneCommitChanged', kind: 'PMSRepositories', takes: ['repository', 'id'], run: async (client, given) => { const r = await found(client, given), id = String(given.id || '').trim();
        if (!SHORT.test(id)) throw new PmsError(Sx('SayThatIsNotTheIdOfACommit', "That is not the id of a commit"), { kind: 'asked' });
        const got = await client.call('GET', client.rp(r.full_name) + '/commits/' + id), files = got && Array.isArray(got.files) ? got.files : [];
        return { repository: r.full_name, ...commitLine(got || {}), says_in_full: String((got && got.commit && got.commit.message) || '').slice(0, 2000), files: files.slice(0, 40).map(f => fileLine(f, true)), ...(files.length > 40 ? { files_left_out: files.length - 40 } : {}) }; } },
    { key: 'branches', is: 'SeeTheBranchesOfARepository', kind: 'PMSRepositories', takes: ['repository'], run: async (client, given) => { const r = await found(client, given), got = await client.call('GET', client.rp(r.full_name) + '/branches?per_page=100');
        return { repository: r.full_name, default_branch: r.default_branch, branches: (Array.isArray(got) ? got : []).map(b => ({ name: String(b.name || ''), at: (b.commit && String(b.commit.sha || '')) || '', protected: b.protected === true })) }; } },
    { key: 'pull_requests', is: 'SeeThePullRequests', kind: 'PMSRepositories', takes: ['repository', 'state?'], run: async (client, given) => { const r = await found(client, given), state = ['open', 'closed', 'all'].includes(String(given.state)) ? String(given.state) : 'open';
        const got = await client.call('GET', client.rp(r.full_name) + '/pulls?sort=updated&direction=desc&per_page=30&state=' + state); return { repository: r.full_name, state, pull_requests: (Array.isArray(got) ? got : []).map(pullLine) }; } },
    { key: 'pull_request', is: 'ReadOnePullRequest', kind: 'PMSRepositories', takes: ['repository', 'number'], run: async (client, given) => { const r = await found(client, given), n = Math.round(N(given.number));
        if (!(n > 0)) throw new PmsError(Sx('SaySayWhichPullRequestByItsNumber9t1x', "Say which pull request, by its number"), { kind: 'asked' });
        const p = await client.call('GET', client.rp(r.full_name) + '/pulls/' + n), files = await client.call('GET', client.rp(r.full_name) + '/pulls/' + n + '/files?per_page=40');
        return { repository: r.full_name, ...pullLine(p || {}), says: String((p && p.body) || '').slice(0, 3000), can_be_merged: String((p && p.mergeable_state) || ''), files: (Array.isArray(files) ? files : []).map(f => fileLine(f, true)) }; } },
    { key: 'commit_changes', is: 'CommitAChangeOnceApproved', kind: 'PMSRepositories', changes: true,
      takes: ['repository', 'says', 'changes', 'branch?', 'from?'],
      plan: async (client, given, ctx = {}) => {
        const r = await found(client, given, true), branch = given.branch === undefined || given.branch === '' ? r.default_branch : branchOf(given.branch), says = String(given.says || given.message || '').replace(/\r/g, '').trim().slice(0, 3000);
        if (!branch) throw new PmsError(Sx('SayThatIsNotTheNameOfABranch', "That is not the name of a branch"), { kind: 'asked' });
        if (!says) throw new PmsError(Sx('SaySayWhatTheCommitSays', "Say what the commit says"), { kind: 'asked' });
        let at = '', from = '';
        try { at = await client.head(r.full_name, branch); } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; }
        if (!at) { from = given.from === undefined || given.from === '' ? r.default_branch : branchOf(given.from); if (!from) throw new PmsError(Sx('SayThatIsNotTheNameOfABranch', "That is not the name of a branch"), { kind: 'asked' }); at = await client.head(r.full_name, from); }
        const w = await worked(client, r.full_name, at, given.changes), message = says + (ctx.signs ? '\n\n' + ctx.signs : '');
        return { on: r.full_name, with: { full: r.full_name, branch, from, at, message, changes: kept$(given.changes), found: Object.fromEntries(w.touched.map(([p, f]) => [p, f.sha])) },
          says: from ? Sx('SayCommitToANewBranchOfMadeFrom0oqr', "Commit to {}, a new branch of {} made from {}: {}", branch, r.full_name, from, first(says)) : Sx('SayCommitToOf690u', "Commit to {} of {}: {}", branch, r.full_name, first(says)),
          shows: w.touched.map(([p, f]) => ({ path: p, what: f.was === null ? 'new' : f.now === null ? 'deleted' : 'changed', lines: f.was !== null && f.now !== null ? kept$(given.changes).filter(c => c.path === p).flatMap(c => typeof c.find === 'string' ? goes(c.find, c.replace) : goes(null, c.content)) : goes(f.was === null ? null : '', f.now === null ? null : f.now, 40).filter(l => l !== '- ') })) }; },
      run: async (client, w) => {
        // where the branch is now: GitHub may have moved on since this was proposed
        let at = '';
        try { at = await client.head(w.full, w.branch); } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing' || !w.from) throw e; }
        const made = !at;
        if (made) at = await client.head(w.full, w.from);
        const t = at === w.at ? null : await client.tree(w.full, at);
        if (t) for (const [p, sha] of Object.entries(w.found)) if (((t.files.get(p) || {}).sha || '') !== sha) throw new PmsError(Sx('SayChangedAtGitHubSinceThisWasProposedItIsNotWr8j44', "{} changed at {GitHub} since this was proposed: it is not written over. Ask again", p), { kind: 'refused' });
        const done = await worked(client, w.full, at, w.changes);
        const tree = await client.call('POST', client.rp(w.full) + '/git/trees', { base_tree: done.tree, tree: done.touched.map(([p, f]) => f.now === null ? { path: p, mode: f.mode, type: 'blob', sha: null } : { path: p, mode: f.mode, type: 'blob', content: f.now }) });
        if (!tree || !SHA.test(String(tree.sha || ''))) throw new PmsError(Sx('SayGitHubDidNotTakeTheChangedFiles5k1w', "{GitHub} did not take the changed files"), { kind: 'error' });
        const commit = await client.call('POST', client.rp(w.full) + '/git/commits', { message: w.message, tree: tree.sha, parents: [at] });
        if (!commit || !SHA.test(String(commit.sha || ''))) throw new PmsError(Sx('SayGitHubDidNotMakeTheCommit0i4g', "{GitHub} did not make the commit"), { kind: 'error' });
        if (made) await client.call('POST', client.rp(w.full) + '/git/refs', { ref: 'refs/heads/' + w.branch, sha: commit.sha });
        else await client.call('PATCH', client.rp(w.full) + '/git/refs/heads/' + w.branch.split('/').map(encodeURIComponent).join('/'), { sha: commit.sha, force: false });
        return { said: Sx('SayGitHubTookCommitOnOf4jc5', "{GitHub} took commit {} on {} of {}", String(commit.sha).slice(0, 7), w.branch, w.full) }; } },
    { key: 'open_pull_request', is: 'OpenAPullRequestOnceApproved', kind: 'PMSRepositories', changes: true, takes: ['repository', 'from', 'title', 'into?', 'says?'], plan: async (client, given, ctx = {}) => { const r = await found(client, given, true), from = branchOf(given.from), into = given.into === undefined || given.into === '' ? r.default_branch : branchOf(given.into), title = String(given.title || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        if (!from || !into || from === into) throw new PmsError(Sx('SaySayWhichBranchHoldsTheChangesAndWhichItWould6znh', "Say which branch holds the changes and which it would be merged into"), { kind: 'asked' });
        if (!title) throw new PmsError(Sx('SaySayWhatThePullRequestIsCalled', "Say what the pull request is called"), { kind: 'asked' });
        await client.head(r.full_name, from); await client.head(r.full_name, into);
        return { on: r.full_name, with: { full: r.full_name, from, into, title, says: String(given.says || '').slice(0, 5000) + (ctx.signs ? '\n\n' + ctx.signs : '') }, says: Sx('SayOpenAPullRequestInFromInto9pfw', "Open a pull request in {} from {} into {}: {}", r.full_name, from, into, title) }; },
      run: async (client, w) => { const p = await client.call('POST', client.rp(w.full) + '/pulls', { title: w.title, head: w.from, base: w.into, body: w.says }); return { said: Sx('SayGitHubOpenedPullRequestOf01uj', "{GitHub} opened pull request {} of {}", '#' + N(p && p.number), w.full), address: String((p && p.html_url) || '') }; } },
    { key: 'merge_pull_request', is: 'MergeAPullRequestOnceApproved', kind: 'PMSRepositories', changes: true, takes: ['repository', 'number', 'method?'], plan: async (client, given) => { const r = await found(client, given, true), n = Math.round(N(given.number)), method = String(given.method || '').trim().toLowerCase().slice(0, 20);      // (one GitHub knows: it refuses any other. Left out, it merges)
        if (!(n > 0)) throw new PmsError(Sx('SaySayWhichPullRequestByItsNumber9t1x', "Say which pull request, by its number"), { kind: 'asked' });
        const p = await client.call('GET', client.rp(r.full_name) + '/pulls/' + n);
        if (!p || p.state !== 'open') throw new PmsError(Sx('SayPullRequestOfIsNotOpen3gr3', "Pull request {} of {} is not open", '#' + n, r.full_name), { kind: 'asked' });
        if (p.draft === true) throw new PmsError(Sx('SayPullRequestOfIsADraftItIsMarkedReadyAtGitHub0xh4', "Pull request {} of {} is {a draft}: it is marked ready at {GitHub} first", '#' + n, r.full_name), { kind: 'asked' });
        return { on: r.full_name, with: { full: r.full_name, number: n, method, sha: String((p.head && p.head.sha) || '') }, says: Sx('SayMergePullRequestOfInto8nah', "Merge pull request {} of {} into {}: {}", '#' + n, r.full_name, (p.base && String(p.base.ref)) || '', String(p.title || '').slice(0, 160)) }; },
      run: async (client, w) => { const m = await client.call('PUT', client.rp(w.full) + '/pulls/' + w.number + '/merge', { ...(w.method ? { merge_method: w.method } : {}), ...(w.sha ? { sha: w.sha } : {}) }); return { said: m && m.merged ? Sx('SayGitHubMergedPullRequestOf9k8b', "{GitHub} merged pull request {} of {}", '#' + w.number, w.full) : Sx('SayGitHubDidNotMergePullRequestOf152t', "{GitHub} did not merge pull request {} of {}", '#' + w.number, w.full) }; } }], 'lines');
  // The documents of one repository, for Knowledge (apps/7694820.step.js), which keeps them in step. `t`: { full, branch }, as
  // Mench holds them. One request says where its branch stands, one more what every file is, and one each file its words
  const documents = { kind: 'PMSRepositories', at: (client, t) => client.head(t.full, t.branch), read: (client, t, f) => client.blob(t.full, f.sha),
    list: async (client, t, at) => { const got = await client.tree(t.full, at); return { cut: got.cut, files: [...got.files].filter(([p, f]) => isDocument(p) && f.size > 0 && f.size <= MOST.file).map(([path, f]) => ({ path, mark: f.sha.slice(0, 16), sha: f.sha, size: f.size })) }; } };
  // What the connection holds, in a few lines, for a model that is about to be asked: so that it need not ask first.
  const holds = async client => (await client.repos()).slice(0, 60).map(r => { const t = told(r); return t.repository + ' (' + [t.visibility.toLowerCase(), t.language, Sx('SayDefaultBranch8ns7', "default branch {}", t.default_branch), t.archived ? Sx('SayArchived5juz', "archived") : '', t.may_write ? '' : Sx('SayReadOnly39zn', "read only")].filter(Boolean).join(', ') + ')'; });

  return { born: 'GitHub', get who() { return Sx('SayGitHub87ld', "{GitHub}"); }, sizes: { get lines() { return MOST.lines; } }, asks, looksRight, issue, signin, open, account, kinds, one, sends, acts, holds, documents, pace: { PMSRepositories: 60 },      /* its repositories read whole every hour: a request or two (apps/3900164.js, in step by itself) */
    get steps() { return [Sx('SayOpenOAuthAppsAndPressNewOAuthApp08dh', "Open OAuth Apps, and press New OAuth App"), Sx('SayItsHomepageIsYourSitesAddressAndItsCallbackT5z65', "Its homepage is your {site}'s address, and its callback the address below. Then copy its client ID and a new client secret. To reach chosen {repositories} only, make {a GitHub} App instead.")]; },
    get where() { return Sx('SayAtGitHubSettingsThenDeveloperSettingsThenOAu5v2q', "At {GitHub}: Settings, then Developer settings, then OAuth Apps, then New OAuth App. Give it any name, your {site}'s address as its homepage, and the return address shown below as its Authorization callback URL. Copy its client ID and a new client secret here. You then sign in at {GitHub} and agree to what it may reach. To reach chosen {repositories} only, make {a GitHub} App instead, with Contents and Pull requests set to read and write, install it on those {repositories}, and give its client ID and secret here the same way."); } };      // read when it is said, never at load
};
module.exports.repository = repository;
module.exports.pathOf = pathOf;
module.exports.branchOf = branchOf;
module.exports.wordsOf = wordsOf;
module.exports.goes = goes;
module.exports.isDocument = isDocument;
module.exports.times = times;
