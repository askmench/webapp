// what is renamed and what stays. ⟪ ⟫ mark the token in a context
const PART = { user: 'entity', users: 'entities', post: 'intent', posts: 'intents', note: 'intent', notes: 'intents', source: 'entity', sources: 'entities' };
const NS = /note|source/i;
// names that belong to somebody else, or mean another thing
const KEEP = new Set(`userChoice username userAgent user_id from_user_id recipient_user_id user_profile user_instructions error_user_msg reposted_by repost reposts reposted Reposted posted Posted postMessage postfix POSTFIX namePostfix
 resource resources Resources resourceOf resourceMeta resourceTemplates resource_name resource_documentation resource_link resource_metadata findresource RESOURCE_EXHAUSTED notebook notebooks Notebook Notebooks notebookOf notebookSet notebookFor loopNotebook
 noted cposted wnote fxnote ganote gaNote gaAutoNote dcnote lgnote mdnote2 mdNotes houseRules houseRule user_settings user_input user_changed_number user_editable_context current_user superuser_reserved_connections userRateLimitExceeded googleusercontent
 userinfo utm_source read_user_list login_username Username ROLE_USER postal postgres PostgreSQL posting EventSource house-user user-agent User-agent oauth-protected-resource RESOURCE spostep postage poster open_source PostHog posthog impostor nImpostor
 user-plus user-check user-gear user-group user-secret fa-user fa-user-gear notemplate CheckoutsShowNoTemplate CheckoutStatesNoTemplate goodToKnowNotes cancellationNote cleaningNotes otherNotes guestNotes noteLen note$ sourceTwins_ licSources sourceSaid inSource
 teamUsers TeamUsers sourceValue sourceRead shownSource readSource sourceOf_ APP_SOURCE saySources NOTE_EVERY notesRead aiNote agNotes USERISH NOTUSER sourceType sourceOf CommunityNotes`.split(/\s+/));
// words glued together that the splitting cannot see
const GLUED = { ON_A_POST: 'ON_AN_INTENT', NOT_A_SOURCE: 'NOT_AN_ENTITY', userbtn: 'memberbtn', postbtn: 'intentbtn', lgusers: 'lgentities', lgposts: 'lgintents', npost: 'nintent', hpost: 'hintent', qpost: 'qintent', agrpost: 'agrintent', prhpost: 'prhintent', refposts: 'refintents', refpost: 'refintent', mdpost: 'mdintent',
  dpost: 'dintent', duser: 'dentity', ctxuser: 'ctxentity', newuser: 'newentity', aenote: 'aeintent', dnote: 'dintentof', dmnote: 'dmintent', vcopyuser: 'vcopyname', namePost: 'nameIntent', userdupes: 'entitydupes', findpost: 'findintent',
  'data-newuser': 'data-newentity', 'data-user': 'data-entity', 'data-post': 'data-intent', 'data-mdpost': 'data-mdintent', 'data-refpost': 'data-refintent', 'data-dnote': 'data-dintentof', 'data-vcopyuser': 'data-vcopyname', 'data-repost': 'data-repost', 'data-agnotes': 'data-agnotes' };
// the words the page borrows by an id: what the code calls each is its own to say (server.js, WORDS)
const BY_ID = { NewSource: 'NewEntity', userhandle: 'entityhandle', UserBio: 'EntityBio', SourceEditor: 'EntityEditor', posts: 'intents', users: 'entities', usercover: 'entitycover', chainusertype: 'chainentitytype', chainuserinput: 'chainentityinput', chainuseroutput: 'chainentityoutput',
  SourceAdd: 'EntityAdd', LinkSource: 'LinkEntity', SourceDeleted: 'EntityDeleted', ReportUser: 'ReportEntity', ReportPost: 'ReportIntent' };
// where "note" is a note of Mench, and where "source" is a source of Mench, file by file (a test goes by what it tests)
const NOTE = new Set(`born conversation context versions aiedit page/aiedit spaces pins social skills harness sharecard related registry tray terms server page/leftmenueditor page/related page/sendpreview sendpreview ai manage inside readers given
 apps/3898351 apps/3901682 apps/3904955.journeys apps/44403 apps/7663199 apps/7694817 apps/7694817.about apps/7694820 apps/7694820.step apps/7694826 apps/7694841 apps/7694841.page apps/7723776 apps/7723776.page apps/7763693 apps/7763693.page apps/7691979.checkout
 db/measure engine/mench refnames naming publish merge linkvalues unique points replies commands doors wordsdecide db/schema pulse apps/7703601 page/writing apps/7704966 apps/43758 apps/5734145 apps/44348 apps/6172865_ page/posts_ types layout`.split(/\s+/));
const SOURCE = new Set(`context pins social skills sharecard related registry tray terms server bookings profiles sources ai apps/3897375 apps/3901682 apps/3904406.run apps/44348 apps/44348.page apps/5734145 apps/5734145.page apps/5734145.page.space apps/7663199 apps/7694841 apps/7694841.page
 apps/7722704 apps/7723776 apps/7723776.page db/measure db/schema extension/read extension/shared extension/background extension/popup extension/snap extension/content extension/words memory born wordsdecide apps/7694820 X apps/7694817 apps/7694817.page`.split(/\s+/));
// variables that stay as they are: file, name, and what their making begins with
const KEEP_VARS = [
  ['apps/7722704.js', 'user', /^user = oneLine\(body\.username/], ['apps/7722704.js', 'post', /^post = req\.method/], ['apps/43017.js', 'teamUser', /./],
  ['page/whoreads.test.js', 'post', /./],
  ['page/start.js', 'post', /^post = async \(path, body\)/], ['apps/5707023.js', 'post', /^post\(message, headers, id\)/], ['ai.js', 'note', /^note = ''/], ['ai.js', 'source', /^source = pub\.named/], ['acts.js', 'note', /./], ['acts.js', 'notes', /./],
  ['server.js', 'source', /./], ['apps/3897375.js', 'source', /./], ['profiles.js', 'note', /./], ['apps/7694817.js', 'sources', /^sources = rows\.map/], ['apps/7694817.js', 'source', /./], ['page/posts.js', 'note', /./], ['page/writing.js', 'note', /./],
  ['apps/3900164.pmsimport.js', 'sources', /^sources,/], ['context.js', 'NOTE_', /./],
];
// variables that would run into another of the same scope
const VAR_TO = [
  ['apps/3900164.pmsimport.js', 'sources', /^sources = require/, 'entities'],
  ['pins.js', 'notes', /./, 'intentsOf'], ['pins.js', 'sources', /./, 'entitiesOf'],
  ['apps/7694841.test.js', 'post', /./, 'lastIntent'], ['apps/7723776.test.js', 'post', /./, 'lastIntent'], ['context.test.js', 'post', /./, 'lastIntent'],
];
// tokens that stay as they are, by what stands around them
const FORCE_CTX = { 'apps/7694826.page.js': [/do: '⟪notes⟫'/], 'apps/7703601.page.js': [/s\.kind === '⟪note⟫'/], 'words.test.js': [/tray\.⟪(sources|notes)⟫/], 'names.test.js': [/tray\.⟪sources⟫/], 'apps/3897349.js': [], 'terms.test.js': [/tray\.⟪(sources|notes)⟫/] };
const KEEP_ALL = [/TYPE\.⟪notes⟫/, /⟪notes⟫: 42337/, /[/]⟪source⟫/, /<⟪user⟫>/, /\]\.⟪post⟫\.security/];
const KEEP_CTX = {
  'apps/43758.js': [/⟪note⟫: Sx\(/],
  'apps/3900164.pmsimport.test.js': [/\/⟪posts\$?⟫/, /by\('[a-z0-9]+'\)\.⟪posts⟫/, /⟪posts⟫: (all|\[msg)/, /weigh\[0\]\.⟪posts⟫/, /type: '⟪user⟫'/],
  'apps/43017.js': [/⟪posts⟫/, /idOf\(m\.⟪user⟫\)/, /m\.⟪userId⟫/], 'apps/3303.js': [/p\.⟪user⟫/], 'tools/words.js': [/'get', '⟪post⟫'/],
  'apps/6287.js': [/⟪post⟫: '\/\{/, /⟪post⟫: \['live'/], 'apps/5990204.js': [/FOLDERS = \[\['⟪users⟫'/, /'users'\], \['⟪posts⟫'/],
  'apps/43017.test.js': [/"⟪note⟫"/, /⟪posts⟫/, /idOf\(m\.⟪user⟫\)/],
  'page/whoreads.test.js': [/⟪post⟫/], 'terms.js': [/⟪source⟫: '⟪|⟪users⟫',/, /source: '⟪users⟫'/], 'applayer.js': [/\|\| '⟪post⟫'/], 'apps/7694820.js': [/⟪source⟫/, /\.⟪source⟫/],
  'ai.js': [/\b(row|r)\.⟪note⟫/, /offered: 0, ⟪note⟫: ''/, /batch: true, ⟪note⟫:/, /type: 'image', ⟪source⟫:/, /role: '⟪user⟫'/],
  'server.js': [/⟪note⟫: m => console/, /⟪source⟫: \(/, /api\.⟪source⟫\(/, /wording\.⟪sources⟫/, /, ⟪source⟫: \(site/, /async ⟪source⟫\(site, tag/, /what\) => .*⟪source⟫/, /some\(arg, '⟪source⟫'/, /'genie', '⟪source⟫'/, /⟪source⟫ code/],
  'page/sendpreview.js': [/\br\.⟪note⟫/], 'sendpreview.js': [/\br\.⟪note⟫/], 'apps/3901682.js': [/⟪note⟫: r\./, /⟪note⟫: EG\.holds/, /r\.⟪note⟫/, /⟪source⟫: 'https/, /\/⟪source⟫'/], 'apps/7694841.js': [/⟪note⟫: names/, /\bnote⟫?: names/, /, ⟪note⟫:/], 'apps/7694841.page.js': [/\bt\.⟪note⟫/],
  'apps/7694817.js': [/\.⟪source⟫/, /⟪source⟫:/, /⟪source⟫ }/], 'apps/7694817.page.js': [/\.⟪source⟫/], 'extension/content.js': [/e\.⟪source⟫/, /: '⟪user⟫'/], 'apps/7691979.checkout.js': [/report\.⟪notes⟫/, /, ⟪notes⟫: \[\]/], 'words.js': [/⟪sources⟫/], 'words.test.js': [/words\.⟪sources⟫/, /, ⟪sources⟫ = words/, /⟪sources⟫\.filter/],
  'terms.test.js': [/words\.⟪sources⟫/, /⟪users⟫: '/], 'wordsdecide.test.js': [/\.⟪sources⟫\(/], 'names.test.js': [/words\.⟪sources⟫/], 'apps/3897375.js': [/⟪source⟫/], 'apps/3904406.run.js': [/rep\.⟪notes⟫/], 'harness.js': [/⟪note⟫: harness/], 'profiles.js': [/⟪note⟫/], 'apps/3900164.pmsimport.js': [/⟪source⟫/, /\.⟪sources⟫/, /⟪sources⟫:/],
  'apps/7663199.js': [/sum\.⟪notes⟫/], 'manage.js': [/⟪source⟫/], 'linkvalues.js': [/, ⟪source⟫,/, /await ⟪source⟫\(/, /⟪source⟫: async/],
};
const STAY = /^(extension\/(content|popup)|apps\/(19997|20382))\.js$/;
const base = f => f.replace(/^web\//, '').replace(/(\.test|\.again\.test|\.room\.test|\.duplicate\.test|\.turns\.test)?\.(js|sql|ts)$/, '');
const kept = file => KEEP_CTX[file] || KEEP_CTX[file.replace(/\.test\.js$/, '.js')] || [];
const forced = (file, around) => (FORCE_CTX[file] || []).some(re => re.test(around));
const node = (file, w) => (/note/i.test(w) ? NOTE : SOURCE).has(base(file));
const parts = s => s.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z]+|[0-9]+|[^A-Za-z0-9]+/g) || [s];
const like = (w, to) => w === w.toUpperCase() && w.length > 1 ? to.toUpperCase() : /^[A-Z]/.test(w) ? to[0].toUpperCase() + to.slice(1) : to;
/** a name of the code in the new words, or itself */
function name(s, file, o = {}) {
  if (KEEP.has(s) || !/user|post|note|source/i.test(s)) return s;
  if (Object.hasOwn(GLUED, s)) return GLUED[s];
  if (/^[A-Z][a-z]/.test(s) && !o.free) return s;                 // a source's birth on Mench, or a field of a PMS
  if (/^API[A-Z][a-z]|^AI[A-Z][a-z]/.test(s)) return s;
  return parts(s).map(p => { const to = PART[p.toLowerCase()]; if (!to) return p; if (NS.test(p) && !o.all && !node(file, p)) return p; return like(p, to); }).join('');
}
module.exports = { STAY, kept, forced, KEEP_ALL, VAR_TO, PART, KEEP, GLUED, BY_ID, KEEP_VARS, KEEP_CTX, name, node, parts, like, base, NOTE, SOURCE };
