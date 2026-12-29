// App 7964246 on mench.com: Claude Code (@ClaudeCode), which writes down how an app is asked once somebody connects one that nobody connected before (apps/3900164.builds.js). What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever approves connectors makes a scheduled task at Claude Code once: with the words of the skill #WorkAsMenchAsks, the repository of Mench, and an API trigger. That trigger has an address of its
   own (the Fire URL) and a token, which starts that one task and opens nothing else. Both are kept as every credential is. A run works on the plan of whoever made the task.

     POST https://api.anthropic.com/v1/claude_code/routines/trig_…/fire   { text }, 65,536 letters at most: what this run is about, handed to it beside the words the task was made with
          → { type: 'routine_fire', claude_code_session_id, claude_code_session_url }: every answer of this kind has started a run, so one that got no answer is not sent a second time
          400 what was sent is not taken (too long, or the task is paused), 401 and 403 the token, 404 no such task, 429 too often, 500 and 503 later

   Read from code.claude.com/docs and platform.claude.com/docs, December 2026. It is a preview there, so the header that names its version goes with each request.

   Whether a token works is asked without starting a run: with a text that is too long. Where the token was taken, that is what is refused. */
const crypto = require('crypto');
const Sx = require('../say');
const { PmsError } = require('./43017');
const outbound = require('../outbound'), { stoodIn } = require('./3900164.said');
const skill = require('../skills').reads({ WorkAsMenchAsks: {} });      // the words the task is made with: shown to be copied
const HOST = 'https://api.anthropic.com', WAY = '/v1/claude_code/routines/', TAKES = 65536;      // (how many letters its maker takes with one run)
/** The task a Fire URL is of, or '' for any other address @param {string} address */
function taskOf(address) { let u; try { u = new URL(address); } catch (e) { return ''; } if (u.origin !== HOST || u.username || u.search || u.hash || !u.pathname.startsWith(WAY)) return ''; const [id, end = 'fire', ...more] = u.pathname.slice(WAY.length).split('/'); return /^\w+$/.test(id) && end === 'fire' && !more.length ? id : ''; }

module.exports = ({ base = '', call = base ? stoodIn(base) : outbound.call } = {}) => {
  const asks = [{ key: 'url', born: 'PMSDomain' }, { key: 'token', born: 'PMSPersonalToken', secret: true }], url = c => String(c.url || '').trim(), who = () => Sx('SayClaudeCode89s6', "Claude Code");
  const looksRight = c => (!taskOf(url(c)) ? Sx('SayThatIsNotTheFireURLOfATaskAtClaudeCodeItBegi3kde', "That is not the Fire URL of {a task} at Claude Code. It begins with https://api.anthropic.com") : !/^sk-ant-[\x21-\x7e]{12,400}$/.test(String(c.token || '').trim()) ? Sx('SayThatDoesNotLookLikeTheTokenOfATaskItBeginsWi3k2m', "That does not look like the token of {a task}. It begins with sk-ant-") : '');
  const issue = async c => ({ token: crypto.createHash('sha256').update('claudecode:' + String(c.token)).digest('hex').slice(0, 24), until: Date.now() + 3650 * 86400000 });      // nothing is exchanged for it: what is kept beside it tells one from another
  function open({ creds }) {
    const task = taskOf(url(creds)); let asked = 0;
    async function send(text) {
      if (!task) throw new PmsError(looksRight(creds), { kind: 'pair' });
      asked++; const r = await call(HOST + WAY + task + '/fire', { method: 'POST', ms: 60000, raw: true, body: { text }, headers: { authorization: 'Bearer ' + String(creds.token).trim(), 'anthropic-version': '2023-06-01', 'anthropic-beta': 'experimental-cc-routine-2026-04-01' } });
      return r;
    }
    const why = r => { const e = r.data && r.data.error, t = e && typeof e.message === 'string' ? e.message : ''; return t.split(String(creds.token).trim()).join('…').replace(/\s+/g, ' ').trim().slice(0, 200); };
    const no = r => new PmsError(r.status === 401 || r.status === 403 ? Sx('SayClaudeCodeDidNotAcceptThisTokenOpenTheTaskTh297x', "Claude Code did not accept this token. Open the {task} there, then Edit, and press Regenerate") : r.status === 404 ? Sx('SayClaudeCodeHasNoSuchTaskAnyMore69o0', "Claude Code has no such {task} any more") : r.status === 429 ? Sx('SayClaudeCodeWasAskedTooOften7m30', "Claude Code was asked too often") : r.status ? Sx('SayClaudeCodeAnswered7wfz', "Claude Code answered {}", r.status) : Sx('SayClaudeCodeDidNotAnswer07m1', "Claude Code did not answer"),
      { kind: [401, 403, 404].includes(r.status) ? 'pair' : r.status === 429 ? 'busy' : r.status ? 'error' : 'network', status: r.status, said: why(r) });
    return {
      /** Starts a run about this text. Gives the page where it can be watched @param {string} text */
      async fire(text) { const r = await send(String(text).slice(0, TAKES)); if (r.status < 200 || r.status > 299) throw no(r); const to = String((r.data && r.data.claude_code_session_url) || ''); return { watch: to.startsWith('https://claude.ai/') && !/\s/.test(to) ? to.slice(0, 300) : '' }; },
      // (should it ever be taken all the same, the run it starts is told to do nothing)
      async tries() { const r = await send((Sx('SayThisOnlyAsksWhetherTheConnectionWorksDoNothi41sm', "This only asks whether the {connection} works. Do nothing, and stop.") + '\n').padEnd(TAKES + 1, '.')); if (r.status !== 400 && !(r.status >= 200 && r.status < 300)) throw no(r); },
      task, spent: () => ({ requests: asked, limited: 0 })
    };
  }
  const account = async client => { await client.tries(); return { id: client.task, name: '', raw: { id: client.task, name: who() } }; };
  const kinds = [{ born: 'PMSAccount', read: async (c, ctx) => ({ total: 1, exact: true, sample: [ctx.account.raw] }), pull: async function* (c, ctx) { yield [ctx.account.raw]; }, shape: a => ({ id: a.id, fields: { AccountName: a.name } }) }];
  return { born: 'ClaudeCode', get who() { return who(); }, asks, looksRight, issue, keyed: true, creds: true, open, account, kinds, pace: { PMSAccount: 1440 }, get paste() { return skill.has('WorkAsMenchAsks') ? { at: 1, words: skill('WorkAsMenchAsks', {}) } : undefined; },
    get steps() { return [Sx('SayAtHttpsClaudeAiCodePressTheFirstControlUnder4h0i', "At https://claude.ai/code press the first control under the box you type in, then New environment. Give it a name, choose Full under Network access, and press Add environment: a run has to read what the maker of {an app} wrote."),
      Sx('SayAtHttpsClaudeAiCodeRoutinesPressNewTaskIfAMe05q7', "At https://claude.ai/code/routines press New {task}. If a menu opens, choose Set up manually. Give it a name, and paste these words as what it does:"),
      Sx('SayAsItsTriggerChooseAPIAsItsRepositoryAskmench3xnv', "As its trigger choose API, as its {repository} askmench/webapp, and as its cloud environment the one you made. Under Advanced settings, remove every {connector}. Press Create, and copy the token: it is shown once."),
      Sx('SayPressTheMenuBesideTheNameOfThatTaskThenEditA4obq', "Press the menu beside the name of that {task}, then Edit, and copy the Fire URL from its Trigger row.")]; },
    get where() { return Sx('SayMakeAScheduledTaskAtClaudeCodeAndGiveItAnAPI22f6', "Make a scheduled {task} at Claude Code, and give it an API trigger."); } };
};
