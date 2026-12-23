// What a person decided about the change to "space": which words stay, which sentences are said another way, what each source is called now.
const births = ['AITeam', 'BillingTeamColumns', 'BillingTeamColumnsInvoices', 'BillingTeamColumnsTeam', 'BillingTeamColumnsUnpaid', 'ChannelTaskProjects', 'ClosedTeams', 'ContextFromSetByYourTeams', 'GoogleWorkspace',
  'MyDataPartsTheDocumentsOfYourTeams', 'NewNoteForTeam', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'PayrollTabsTeamMembers', 'PayrollTabsTeamPayroll', 'PayrollTasksByByTeam', 'PayrollTeamColumns', 'PayrollTeamColumnsHourlyRate',
  'PayrollTeamColumnsIn', 'PayrollTeamColumnsPerson', 'PayrollTeamColumnsRentEachPayroll', 'ProjectContext', 'ProjectCurrency', 'ProjectLanguage', 'ProjectTeamUser', 'ShareWithATeam', 'SiteKindsAPersonOrAProject', 'SubTeam',
  'TaskTeamMenu', 'TaskTeamMenuArchive', 'TaskTeamMenuBringBack', 'TaskTeamMenuDelete', 'TaskTeamMenuDuplicate', 'TaskTeamMenuEdit', 'TeamDefaults', 'TeamDefaultsCurrency', 'TeamDefaultsLanguage', 'TeamMenuAddUnder', 'TeamMenuMoveUnder',
  'TeamOrder', 'TeamRoles', 'TeamRolesAdministrator', 'TeamRolesMember', 'TeamRolesStaffMember', 'TeamUsers', 'TeamsMenus', 'WorkspaceNow', 'Workspaces', 'DrawATeamsAnswersTogether'];
const lower = births.map(b => b.toLowerCase()).filter(b => !['workspaces', 'subteam'].includes(b));
exports.births = new Set([...births, ...lower]);
// words that are no space: another company's, the PMS's team user, a part of another word
exports.stay = /^(?:steam\w*|Connecteam|Teamtailor|MicrosoftTeams|OpertoTeams|ZohoProjects|WrikeProjects|a2aproject|project_memories|projector|projection\w*|projected|GenerateRequestsPerDayPerProjectPerModel|teamUsers?|TeamUsers?)$/i;
// what each source is called once the ledger has followed, by what it is called today or was born as
exports.handles = { Teams: 'Spaces', Workspaces: 'Spaces', Projects: 'Spaces', Team: 'Space', workspace: 'Space', Workspace: 'Space', Project: 'Space', SubTeam: 'SubSpace', TeamMember: 'SpaceMember', ProjectTeamUser: 'SpaceMember', OnlyThisTeam: 'OnlyThisSpace', OnlyWhoRunsTheTeam: 'OnlyWhoRunsTheSpace',
  TeamOrder: 'SpaceOrder', ClosedTeams: 'ClosedSpaces', TeamCurrency: 'SpaceCurrency', ProjectCurrency: 'SpaceCurrency', TeamLanguage: 'SpaceLanguage', ProjectLanguage: 'SpaceLanguage', TeamContext: 'SpaceContext', ProjectContext: 'SpaceContext', ChannelTaskTeams: 'ChannelTaskSpaces', ChannelTaskProjects: 'ChannelTaskSpaces',
  NewNoteForTeam: 'NewNoteForSpace', ShareWithATeam: 'ShareWithASpace', TeamRoles: 'SpaceRoles', TaskTeamMenu: 'TaskSpaceMenu', TeamsMenus: 'SpacesMenus', TeamDefaults: 'SpaceDefaults', WorkspaceNow: 'SpaceInUse' };

/* ---------- the sentences of the site ---------- */
const plainSaid = t => t.replace(/\b(teams?|Teams?)\b/g, w => ({ team: 'space', teams: 'spaces', Team: 'Space', Teams: 'Spaces' })[w]);
exports.sentences = [
  // the PMS's team users, and a team in everyday words
  ['Team User', null], [/^Guests and owners of your Genie listings, and your team/, null], [/^Reading your team from your connections/, null], [/^Your team is still being read/, null], [/^The guests, team, owners, vendors and contacts/, null],
  [/some of it is your team's own/, t => plainSaid(t.replace("your team's own", 'your \u0003 own')).replace('your \u0003 own', "your team's own")],
  // another company's words
  [/^Render did not say which team/, null], [/^In the Render Dashboard/, null], [/^A Business or Enterprise team cannot export/, null], [/^In Google Cloud, inside your Workspace/, null],
  [/^The export holds your conversations and your (?:teams|projects|spaces)' documents/, t => t.replace(/your (?:teams|spaces)' documents/, "your projects' documents")], [/^(?:team|project|space) documents$/, 'project documents'],
  [/the people and (?:teams|projects|spaces) I mention/, t => t.replace(/people and (?:teams|spaces) I mention/, 'people and projects I mention')],
  // AI Team: several AI models that work on one note
  [/^Part \{\} of \{\} of the team's work on/, null], [/^Answered with (?:the team's \{\}|\{\} of the team's \{\}) parts in view/, null], [/^None of the team's \{\} parts was answered/, null],
];

/* ---------- what stays as it is written ---------- */
exports.keepAll = [
  /born `?@[Ww]orkspaces?`?/g, /`?mench\.project\b(?:\(\))?`?/g, /Google Workspace/g, /Google Cloud project/g, /[Tt]eam users?\b/g, /[Tt]eam members? of (?:Guesty|the PMS)/g, /\b(?:AI|[Aa]n AI) [Tt]eam\b/g, /["'`]AITeam["'`]/g, /@AITeam/g,
  // the handles sources were born with, where the code finds them by it
  /(?<=\b(?:W|pic|appHead)\()'workspace'/g, /(?<=workspace: )'workspace'/g, /(?<='Workspaces', )'workspace'/g, /(?<='DomainsAtMost', )'workspace'/g, /\b(?:at|ids|L|extra)\.workspaces?\b/g, /\b(?:at|ids|L)\.subteam\b/g, /\bg\.workspace\b/g,
  /(?<=\{ )workspaces: \d+, workspace: \d+(?:, subteam: \d+)?/g, /\bworkspace: 0(?=, DueDate)/g, /\bsubteam: \d+/g, /(?<=\bk === |\bk: )'workspaces'/g,
];
exports.keep = {
  'AGENTS.md': [], 'words.test.js': [/const OLD = [^\n]*/g],
  // AI Team
  'ai.js': [/\bteam(?:App|Parts|Run|Said|Ids|PartSays|LeadSays|NoneSays)?\b/g, /\bTEAM_MOST\b/g], 'harness.js': [/\bteam(?:PartSays|LeadSays|NoneSays)\b/g, /\bteam: 'aiteam'/g, /A team \(@AITeam\)/g], 'a2a.js': [/a\.team \? 'team'/g],
  'apps/3467947.js': [/!a\.team\b/g], 'apps/3467947.test.js': [/\bteam: true/g], 'apps/3895805.page.js': [/a\.team\b/g], 'page/aiapps.js': [/ai\.team\b/g], 'apps/5736774.page.js': [/ai\.team\b/g], 'commands.js': [/a team, a batch/g],
  // who works for a host: the PMS's word, and every day's
  'apps/3900164.pmsimport.js': [/\bteam\b(?!s? (?:a connection|to have|is|are))/g], 'apps/43017.js': [/\bteam\b/gi], 'apps/3900252.ratingsread.js': [/\bteam\b/g], 'page/cover.js': [/\bteam: 'users'/g, /'team'/g], 'apps/3541686.page.js': [/a note of the team's/g],
  // other companies' projects and workspaces
  'a2a.js+': [], 'apps/3904529.js': [/[\s\S]*/g], 'apps/3904529.test.js': [/[\s\S]*/g], 'apps/5700030.js': [/\b[Ww]orkspaces?\b/g, /\bteam\b/g], 'apps/5700030.test.js': [/\b[Ww]orkspaces?\b/g, /\bteam\b/g],
  'apps/7663199.js': [/\bprojects?\b/g], 'apps/7663199.page.js': [/\bprojects?\b/g], 'apps/7663199.browser.js': [/[\s\S]*/g], 'apps/7663199.browser.test.js': [/[\s\S]*/g], 'apps/7663199.md': [/\bprojects?\b/g],
  'jsconfig.json': [/[\s\S]*/g], 'tools/words.js': [/\bproject's?\b|\bproject\b/g], 'docs/site.md': [/package of this project/g], 'born.js': [/[\s\S]*/g], 'merge.js': [/[\s\S]*/g], 'refnames.js': [/[\s\S]*/g],
  'apps/README.md': [], 'phrases.test.js': [/[\s\S]*/g], 'apps/7763693.md': [/the whole workspace/g], 'docs/ai.md': [], 'apps/44403.md': [],
};
exports.skip = /^(?:package(?:-lock)?\.json|web\/emoji\.json|db\/.*|engine\/mench\.js|extension\/.*|apps\/5707369\..*)$/;
exports.moves = [['teams.js', 'spaces.js'], ['teams.test.js', 'spaces.test.js'], ['apps/5734145.page.team.js', 'apps/5734145.page.space.js']];

/* ---------- by hand, file by file ---------- */
exports.edits = {};
const E = exports.edits;
// "task group" is what Tasks called a space before; the PMS's own field keeps its name (Cleaning Task Group)
exports.groups = /(?<!Cleaning )\b([Tt])ask group(s?)\b/g;

/* the AI code: a team there is several AI models at work on one note (AI Team), but for these lines */
E['ai.js'] = [
  ['const guardOf = async (me, spaces = []) => { const set = await guard.of(me, [...new Set(spaces.flatMap(w => [w.id, ...teams.above(teams.held(), w.id)]))]);', 'const guardOf = async (me, named = []) => { const set = await guard.of(me, [...new Set(named.flatMap(w => [w.id, ...spaces.above(spaces.held(), w.id)]))]);'],
  ['projects: me => teams.told(me), agents:', 'theirSpaces: me => spaces.told(me), agents:'],
  ['one shared with a team the agent is shared with', 'one shared with a space the agent is shared with'], ['(a team keeps to what the teams above it set', '(a space keeps to what the spaces above it set'], ['shared with the team the note is for', 'shared with the space the note is for'],
  ['shares a connection of theirs with a team by placing the team under the connection', 'shares a connection of theirs with a space by placing the space under the connection'], ['A post that names that team, written by', 'A post that names that space, written by'], ['or in a team above it), is then', 'or in a space above it), is then'],
  ['to the people of the team\n     least of all', 'to the people of the space\n     least of all'], ['whose key it is, and of the team. */', 'whose key it is, and of the space. */'], ['// share a connection with a team, or stop', '// share a connection with a space, or stop'],
  ["' with the team @' + w.handle", "' with the space @' + w.handle"], ["' with the team @' + c.shared.workspace.handle", "' with the space @' + c.shared.workspace.handle"], ['// a task of a team answered:', '// a task of a space answered:'],
  ["a team's connections and AI keys marked as the team's", "a space's connections and AI keys marked as the space's"], ['// the AI keys shared with a team the post names: an answer for the team may be paid', '// the AI keys shared with a space the post names: an answer for the space may be paid'],
  ['service: c.service, team: c.team || undefined, own: c.own', 'service: c.service, space: c.space || undefined, own: c.own'], ['// a key shared with a team the draft names', '// a key shared with a space the draft names'],
];
E['harness.js'] = [];
E['apps/3895805.page.js'] = [];

/* a skill on the ledger says {{team}} until it is written anew: the name is read as the one the code has for it now */
E['skills.js'] = [
  ["const HOLD = '\\u0001', SHUT", "const WAS = { ⟦team⟧: 'space', ⟦'of team'⟧: 'of space' }, nameOf = n => WAS[n] || n;      // a value is named by the word the code has for it now; a skill written before that word still reads\nconst HOLD = '\\u0001', SHUT"],
  ['when: cond[2].trim(), not:', 'when: nameOf(cond[2].trim()), not:'], ["else if (NAME.test(say)) { names.add(say); top().to.push({ value: say }); }", "else if (NAME.test(say)) { names.add(nameOf(say)); top().to.push({ value: nameOf(say) }); }"],
];
E['brief.js'] = [
  ['admins = () => [], projects = async _me => [],', 'admins = () => [], theirSpaces = async _me => [],'], ['// projects(me): the teams a member opens', '// theirSpaces(me): the spaces a member opens'], ['await projects(me).catch(() => [])', 'await theirSpaces(me).catch(() => [])'], ['leftOutFor, projects, agents, MOST', 'leftOutFor, theirSpaces, agents, MOST'],
];
E['apps/7694814.js'] = [[/\bbrief\.projects\(/g, 'brief.theirSpaces(']];
E['apps/7723776.js'] = [["seen: MAY_SEE = () => 'TRUE', projects = async _me => [],", "seen: MAY_SEE = () => 'TRUE', theirSpaces = async _me => [],"], ['const list = await projects(me).catch(() => []); if (theirs.size', 'const list = await theirSpaces(me).catch(() => []); if (theirs.size']];
E['readers.test.js'] = [["'OnlyThisTeam'", "'OnlyThisSpace'"]];
E['page/whoreads.test.js'] = [["{ list: teams }, h => h, h => ({ OnlyThisTeam:", "{ list: spaces }, h => (h === 'OnlyThisTeam' ? 'OnlyThisSpace' : h), h => ({ OnlyThisTeam:"]];
exports.keep['ai.again.test.js'] = [/\bvia\.team(?:Said)?\b/g, /a workflow, a team, a batch/g]; exports.keep['ai.test.js'] = [/\bteam 12\w*/g]; exports.keep['sendpreview.test.js'] = [/teamRun\(/g]; exports.keep['apps/3904406.test.js'] = [/e-mail to the team/g];

/* two names that would have become one */
E['apps/3897375.js'] = [
  ['async function workspaces(run, me) {', 'async function theirSpaces(run, me) {'], [/const spaces = await workspaces\(q, me\)/g, 'const known = await theirSpaces(q, me)'],
  ['async function describe(rows, me, k, spaces) {', 'async function describe(rows, me, k, known) {'], [/, me, k, spaces\)/g, ', me, k, known)'], [/\bspaces\.(has|get|values)\(/g, 'known.$1('],
  ["the people of its task group. Where that is the only reason they may (group), whoever they add must be one\n  // of the group's people.", "the people of its space. Where that is the only reason they may (group), whoever they add must be one\n  // of the space's people."],
];
E['apps/3898351.js'] = [['async function rows(me, since = 0, most = MOST, spaces = since) {      // spaces: from which', 'async function rows(me, since = 0, most = MOST, untaken = since) {      // untaken: from which'], ['await printId(), spaces, [...every.keys()]', 'await printId(), untaken, [...every.keys()]']];
E['apps/7703601.js'] = [["const projects = await projectsOf(me), want = String(body.project || '')", "const mine = await projectsOf(me), want = String(body.project || '')"], ["const p = projects.find(x => x.handle.toLowerCase() === want);\n    if (!p) throw", "const p = mine.find(x => x.handle.toLowerCase() === want);\n    if (!p) throw"]];

/* the PMS's team users are the staff of a space */
E['apps/7687070.js'] = [
  ['who run it or not), and its team: the\n   team users', 'who run it or not), and its staff: the\n   team users'], ['they are in its team too.', 'they are on its staff too.'], ['has its own payroll, its team members and its tasks beside that', 'has its own payroll, its members and its tasks beside that'],
  ['its members, and its team (see the top of this file)', 'its members, and its staff (see the top of this file)'], ['const team = await portfolio.teamUsers(me).catch(() => null), pid', 'const staff = await portfolio.teamUsers(me).catch(() => null), pid'], ['if (team) for (const t of team) {', 'if (staff) for (const t of staff) {'],
  ["cover: '', kind: 'team', job", "cover: '', kind: 'staff', job"], ['return { people: out, team, reading: team === null };', 'return { people: out, staff, reading: staff === null };'],
  ['//   team      { project, person, on, confirmed }           a team user added to its team, or taken out (confirmed)', '//   staff     { space, person, on, confirmed }             a team user added to its staff, or taken out (confirmed)'],
  ["what === 'person' || what === 'team'", "what === 'person' || what === 'staff'"], ["if (what === 'team') {", "if (what === 'staff') {"], ['const team = await portfolio.teamUsers(me, 30000);', 'const staff = await portfolio.teamUsers(me, 30000);'], ['const t = (team || []).find(', 'const t = (staff || []).find('],
  ['const { people, team, reading } = await peopleOf(me, k, p), inIt = people.filter(x => x.kind === \'team\')', 'const { people, staff, reading } = await peopleOf(me, k, p), inIt = people.filter(x => x.kind === \'staff\')'], ['reading, team: inIt.map(', 'reading, staff: inIt.map('],
  ['others: (team || [])', 'others: (staff || [])'], ['off: (team || [])', 'off: (staff || [])'], ['const team = await portfolio.teamUsers(me, 1500)', 'const staff = await portfolio.teamUsers(me, 1500)'], ['if (!team) return null;', 'if (!staff) return null;'], ['out.set(pid, team.filter(', 'out.set(pid, staff.filter('],
];
E['apps/7687070.menus.js'] = [["payroll: 'PayrollTabsTeamPayroll', team: 'PayrollTabsTeamMembers'", "payroll: 'PayrollTabsTeamPayroll', members: 'PayrollTabsTeamMembers'"]];
E['menus.test.js'] = [["['team', 'Team Members'], ['payroll', 'Team Payroll']", "['members', '⟦Team Members⟧'], ['payroll', '⟦Team Payroll⟧']"]];
E['apps/7687070.page.js'] = [
  ['its team members (their rate and rent)', 'its members (their rate and rent)'], ["pr.tab === 'team' ? prTeam(r)", "pr.tab === 'members' ? prMembers(r)"], ['function prTeam(r) {', 'function prMembers(r) {'], [/\.kind === 'team'/g, ".kind === 'staff'"], ['class="pftable prteam"', 'class="pftable prmembers"'],
  ['totalled by person or by task\n     group. */', 'totalled by person or by\n     space. */'],
];
E['apps/7687070.reimburse.js'] = [['The team is the project; its currency', 'The space says its currency']];
E['web/styles.css'] = [['.prteam th', '.prmembers th']];
E['apps/5734145.page.team.js'] = [[/\bp\.team\b/g, 'p.staff'], [/data-wsteam\b/g, 'data-wsstaff'], [/\bd\.wsteam\b/g, 'd.wsstaff'], ["{ do: 'team', workspace: w.handle, person", "{ do: 'staff', workspace: w.handle, person"], ["{ do: 'team', person", "{ do: 'staff', person"]];
E['apps/3541686.js'] = [
  ['idsOf = null, team = null, aside', 'idsOf = null, staff = null, aside'], ['async function teamOf(me, source, wait) {\n    if (!team) return null;\n    const all = await team(me, wait)', 'async function staffOf(me, source, wait) {\n    if (!staff) return null;\n    const all = await staff(me, wait)'], [/\bteamOf\(/g, 'staffOf('], [/\bteamName\b/g, 'staffName'], [/\bteam: tm \?/g, 'staff: tm ?'],
];
E['apps/3541686.page.conversation.js'] = [["const team = r.team && r.team.length > 1", "const staff = r.staff && r.staff.length > 1"], ['r.team.map(', 'r.staff.map('], ["'\">' + team + '<span class=\"inacts\"", "'\">' + staff + '<span class=\"inacts\""]];
E['portfolio.js'] = [["who a project's team is, by default", "who a space's staff is, by default"], ["What is the team's own is never told", "What is the ⟦team's⟧ own is never told"], ['owns such a listing. Team members,', 'owns such a listing. ⟦Team members⟧,'],
  ['Which of its events', 'Which of its events']].slice(0, 3);
E['apps/3900164.pmsimport.js'] = [["// The team a connection's tasks are in: one of its own, made by the connection and placed on the list of teams.", "// The space a connection's tasks are in: one of its own, made by the connection and placed on the list of spaces."], ['Who wants them there follows the team.', 'Who wants them there follows the space.'], ['follow this team to have them in your task list', 'follow this space to have them in your task list']];
exports.keep['apps/3900164.pmsimport.js'] = [/\bteam\b/g];

/* the server's own tables */
E['server.js'] = [
  ["team: (me, wait) => portfolio.teamUsers(me, wait)", 'staff: (me, wait) => portfolio.teamUsers(me, wait)'], ["site: () => HOME, projects: async me => (await teams.told(me)).filter(t => t.opens), hidden:", "site: () => HOME, theirSpaces: async me => (await spaces.told(me)).filter(t => t.opens), hidden:"],
  ["const r = body.do === 'team' ? await payroll.act(site, me, { do: 'team', project: body.workspace,", "const r = body.do === 'staff' ? await payroll.act(site, me, { do: 'staff', space: body.workspace,"], ["'teams/project': (site, me, arg) => told(payroll.projectView(me, arg('project')))", "'spaces/one': (site, me, arg) => told(payroll.spaceView(me, arg('space')))"],
  ["failed('workspaces', 'the standing projects", "failed('spaces', 'the standing spaces"], ['a connection shared with it (pms); the team a person works in (payroll)', 'a connection shared with it (pms); the space a person works in (payroll)'],
  [/^(  )workspaces: async \(site, me\) => teamsApp\.count\(me\)/m, '$1⟦workspaces⟧: async (site, me) => spacesApp.count(me)'], ["workspaces: '/api/teams',", "⟦workspaces⟧: '/api/spaces',"],
];
E['apps/6287.js'] = [["workspaces: ['live', 'self',", "⟦workspaces⟧: ['live', 'self',"]];
E['menucount.js'] = [["workspaces: 'total',      // Workspaces: the workspaces they belong to", "⟦workspaces⟧: 'total',      // Spaces: the spaces they belong to"], ['workspaces: () => Sx(', '⟦workspaces⟧: () => Sx(']];
E['page/shell.js'] = [
  ["    if (spelled === '/workspaces') return ['workspaces', second || ''];      // Teams' old address still leads to it", "    if ([⟦'/teams', '/projects', '/workspaces'⟧].includes(spelled)) { history.replaceState(null, '', urlOf('spaces') + (second ? '/' + second : '') + location.search + location.hash); return ['spaces', second || '']; }      // the addresses Spaces had before still lead to it"],
  ["    if (!path) return ['home'];", "    const asks = new URLSearchParams(location.search), was = asks.get(⟦'team'⟧) || asks.get(⟦'project'⟧);      // a link written before Spaces had its name asks for a space by one of these\n    if (was) { asks.delete(⟦'team'⟧); asks.delete(⟦'project'⟧); asks.set('space', was); history.replaceState(null, '', location.pathname + '?' + asks + location.hash); }\n    if (!path) return ['home'];"]];
E['page/cover.js'] = [["'by', 'team', 'inc'", "'by', ⟦'team'⟧, 'space', 'inc'"]];
exports.keep['page/cover.js'] = [/\bteam: 'users'/g];
E['page/writing.js'] = [["'<a href=\"/projects\">'", "'<a href=\"' + urlOf('spaces') + '\">'"]];
E['apps/7694826.js'] = [['// a team they are in: its members may ask the agent', '// a space they are in: its members may ask the agent']];


/* somebody's own words, quoted: they stay as they were said */
const quoted = { 'apps/43758.js': [/any project that's assigned/g], 'apps/7687070.js': [/The Canadian project would have their payroll, and the US\s+project would have their payroll\. Each project member's/g], 'apps/7687070.reimburse.js': [/allows our team members/g, /the team that that user belongs to and the currency of that team/g],
  'apps/7703989.js': [/of that project to deal/g], 'apps/7703989.test.js': [/of that team to deal/g], 'page/writing.js': [/\[then\] 'project' and/g], 'server.js': [/any project that's assigned/g, /to that specific project, which/g], 'apps/3900164.js': [/add MENCH as a project and\s+\/\/ TalkToGenie as a project,/g, /all those three projects/g],
  'web/styles.css': [/and the project exist, you're/g, /as much of the project as possible"/g], 'apps/5734145.test.js': [/access that team because they already have access to the parent team\. Also, show me who doesn't have access to that team that belongs to a child team/g], 'docs/ai.md': [/say 'project' and then/g], 'apps/3900164.md': [/"a team's administrator can reorganize and rename it\. Someone who is only a member can see the teams and change nothing"/g] };
for (const [f, l] of Object.entries(quoted)) exports.keep[f] = [...(exports.keep[f] || []), ...l];
exports.keep['apps/3900164.pmsimport.test.js'] = [/\bteam\b/g];
exports.keep['docs/ai.md'] = [...exports.keep['docs/ai.md'], /each part of a team,/g, /the parts of a team,/g, /## A team: `@AITeam`/g, /is worked on by a team:/g, /of the team's work on PlanSpringOpening/g, /Answered with the team's 3 parts in view/g, /so a team spends no tokens/g, /a team, a workflow and a ranking/g, /`teamParts`, `teamRun`/g];
exports.keep['apps/3895805.md'] = [/the further parts of a team or a workflow/g, /a part of a team or a workflow/g];

/* what a document said of how things were called before: said as they are now */
E['harness.js'] = [['What a site, a\n// workspace or a project sets for every answer is not theirs to switch off (Context Hub says so), and is told as\n// always.', 'What a site or a\n// space sets for every answer is not theirs to switch off (Context Hub says so), and is told as always.']];
E['docs/ai.md'] = [['what a site, a workspace or a project sets', 'what a site or a space sets']];
E['apps/7687070.reimburse.js'] = [['The team is the project; its currency is the expense\'s.', "The space's currency is the expense's."]];
E['page/composer.js'] = [["'@Team', or several with a space between, and", "'@Team', or several with a blank between, and"]];
E['AGENTS.md'] = [['**The site says source, note, team and AI model.** The code, the tables and the addresses of the API still say user, post,\nproject and AI app: names of the code, which nobody but a developer reads.', '**The site says source, note, space and AI model.** The code, the tables and the addresses of the API still say user, post\nand AI app: names of the code, which nobody but a developer reads. A space that was born under an older word is found by the\nhandle it was born with (`Workspaces`, `SubTeam`, `OnlyThisTeam`), which never changes.']];
E['apps/3900164.md'] = [["## Projects, and what assigning a connection to MENCH means\n\nA workspace is a project: the app is **Projects**, at `/projects`. Its user was born `@Workspaces`, which is the name this code finds it by (`asApp('Workspaces')`, `APP_VIEWS.workspaces`, `/api/teams`). `/workspaces` goes on leading to it, as any old handle does. A post that held the name `#Projects` is moved aside to `#ProjectsPost` first, as its own author, by the rule that a name after the slash is an app's. The words on screen say project wherever they mean one of these; the Tasks app's workspaces, the sources under `@workspace` that group tasks, were another thing, and are teams like the others since.",
  "## Spaces, and what assigning a connection to MENCH means\n\nThe app is **Spaces**, at `/spaces`. Its user was born ⟦`@Workspaces`⟧, which is the name this code finds it by (⟦`asApp('Workspaces')`, `APP_VIEWS`⟧). `/spaces` is read from `/api/spaces`; the addresses it had before (⟦`/workspaces`, `/projects`, `/teams`⟧) go on leading to it, as any old handle does. The sources under `@Space` (born ⟦`@workspace`⟧), which Tasks made to group tasks, are spaces like the others."]];
E['apps/3895805.md'] = [['(Named **Projects** on the ledger and on screen: see "Projects, and what assigning a connection to MENCH means" above. This part keeps the word the code uses.)\n\n', ''],
  ['Workspaces (`apps/5734145.js`, and `apps/3900164.js` for what a connection belongs to) is what was called a company: a company, a team or a client that larger teams collaborate in.', 'Spaces (`apps/5734145.js`, and `apps/3900164.js` for what a connection belongs to): a company, a crew or a client, each with its people, and one under another.']];
E['apps/3897375.md'] = [['## Task groups\n\nA group of tasks in Tasks is a **task group**. A task group is made and managed in Tasks, apart from the projects of the Projects app, which are what connections belong to.', '## The spaces of tasks\n\nTasks stand in the spaces of Spaces (`apps/5734145.js`), in the tree they stand in there. One can be made from Tasks too. Tasks reads and changes them through that app, and keeps nothing of them itself.'], ['- **Two lists, then the workspaces.**', '- **Two lists, then the spaces.**']];


exports.everywhere = [['/api/teams/project?project=', '/api/spaces/one?space='], ['`/api/teams/project`', '`/api/spaces/one`']];
exports.keep['docs/ai.md'].push(/if I choose a team and\s+I reference that, then the context of that\s+team would also be included/g);
exports.keep['apps/5699101.md'] = [/Team Users?/g]; exports.keep['apps/7704294.md'] = [/[Tt]he team's own/g];
E['apps/3897375.md'].push(['- **Workspaces.** A member makes one', '- **Spaces.** A member makes one']);
E['apps/3900164.md'].push(['and its Team (the team users its connections brought in)', 'and its staff (the team users its connections brought in)'], ['under `@Teams`, under `@team` (the teams', 'under `@Teams`, under `@Team` (the teams'], ['or shared on the Workspaces page)', 'or shared on the Spaces page)']);
E['apps/44403.md'] = [['- **The Team button is gone from the bar** (it was Project until 5:15 am): the bar is the plus,', '- **A space has no button of its own in the bar**: the bar is the plus,'], ['What follows is the button as it was first built, an hour earlier, when Project still stood beside it.', 'What follows is the button as it was first built, when a space still had a button of its own beside it.'], ['- After the plus, **Reply** and **Project** stands a button', '- After the plus, **Reply** and **Space** stands a button']];
E['page/writing.js'].push(["   the projects.", "   the projects."]);
E['page/writing.js'].pop();


E['ai.js'].push(['// who opens a team, and which teams are above one', '// who opens a space, and which spaces are above one']);
// the short forms of "project"
exports.short = { projData: 'spaceData', projWords: 'spaceWords', projFind: 'spaceFind', projKept: 'spaceKept', PROJMANY: 'SPACEMANY', wprojq: 'wspaceq', prproj: 'prspaces', spoproj: 'spospace', skproj: 'skspace', gaproj: 'gaspace' };
exports.shortIn = { 'page/composer.js': { proj: 'mySpaces' }, 'page/writing.js': { proj: 'mySpaces' }, 'apps/5734145.page.js': { proj: 'mySpaces' }, 'page/whoreads.test.js': { proj: 'mySpaces' }, 'apps/7687070.page.js': { proj: 'chosen' }, 'apps/3897375.page.edit.js': { proj: 'mySpaces' }, 'apps/5734145.test.js': { proj: 'mySpaces' } };

// (for the check alone: without what is filled in twice for a while, and without the new lines, so that both programs hold the same names)
if (process.env.SP_PLAIN) { const no = /const WAS = |nameOf\(|replaceState|urlOf\('spaces'\)|=== 'OnlyThisTeam'/; for (const f of Object.keys(E)) E[f] = E[f].filter(e => !no.test(String(e[1]))); }

E['words.test.js'] = [
  ['// The words Mench uses: a source, a note, a team, an AI model.', '// The words Mench uses: a source, a note, a space, an AI model.'],
  ["// user, a project in Google Cloud), a login's user name, and a name of the API, in `quotes` like these.", "// user, a ⟦project⟧ in Google Cloud, the documents of a ⟦project⟧ in Claude), a login's user name, a name of the API, in `quotes` like these,\n// and a ⟦team⟧ that is one: who works for a host, and the AI models that share a note out (AI Team)."],
  ["says user, post, project, workspace, task group or AI app'", "says user, post, ⟦project, workspace, team, task group⟧ or AI app'"],
  [/const OLD = [^\n]*/, "⟦const OLD = /(?<!`)\\b(users?|posts?|posted|posting|projects?|workspaces?|(?:sub)?teams?|task groups?|AI apps?)\\b/i, tray = require('./tray');⟧\n  ⟦const THEIRS = /user name|fa-user|\\bIAM\\b|s3:|system user|takes POST|Cleaning Task Group|Google Cloud|as \"user\"|^Team User$|your team's own|your team, vendors|^The guests, team, owners|^(?:Reading your team|Your team is still being read)|of the team's work on|(?:the|of the) team's \\{\\} parts|which team this key opens|every team you belong to\\. Connecting|Enterprise team cannot|your projects' documents|^project documents$|people and projects I mention/i;⟧"],
  ['a post a note, a project or a workspace a team, an AI app an AI model', 'a post a note, a ⟦project, a workspace or a team⟧ a space, an AI app an AI model'],
];
exports.keep['words.test.js'] = [];
