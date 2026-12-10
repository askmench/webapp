const M = require('./mench.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : (fail++, console.log('FAIL', name, extra)); };

// 1. genesis and a small conversation
const L = M.genesis(), R = M.reader(L), home = L.home;
ok('genesis verifies', L.verify().bad.length === 0);
const U = (h, n, c, b) => L.append({ domain: home, creator: home, kind: 1, type: L.type('User'), value: `@${h}\n${c}\n${n}\n${b}` }).user_in;
const ada = U('ada', 'Ada', 'A', 'Bakes'), you = U('you', 'You', 'Y', ''), crew = U('CampCrew', 'Crew', 'CC', '');
const pub = (who, text, hashtag) => M.publish(L, { domain: home, creator: who, text, hashtag });

pub(ada, 'Builder\nYou raise the shade. Dues are 250.\n+@CampCrew', 'RoleBuilder');
pub(ada, 'Sound', 'RoleSound');
pub(ada, 'What should we call you?\n@LongText\n@required', 'YourName');
pub(ada, 'Agree\n@MultipleChoice\n@required\n@MinSelection 2\n#LeaveNoTrace\n#ConsentFirst', 'Agreements');   // two unknown hashtags -> stubs
const root = pub(ada, 'Join the camp\nSix questions. Mention `@start` to begin, see `#NotAPost`.\n@start\n#YourName\n#PickRole\n#Agreements\n#YouAreIn', 'JoinCamp');
ok('stubs created for unknown hashtags', !!L.post('LeaveNoTrace') && !!L.post('PickRole') && !!L.post('YouAreIn'));
ok('code spans are not references', !L.post('NotAPost') && root.parsed.refs.length === 5, root.parsed.refs.length);
ok('stored form uses ids', /\n#\d+\n#\d+/.test(root.post.body) && !/#YourName/.test(root.post.body));
ok('display turns ids back into names', M.display(L, root.post.body).includes('#YourName'));
// fill in the stubs by editing them (same id, new version)
const before = L.post('PickRole').id;
const edited = M.publish(L, { domain: home, creator: ada, edit: before, text: 'Pick your role\n@SingleChoice\n@required\n#RoleBuilder\n#RoleSound' });
ok('edit keeps the post id', edited.post.id === before && edited.post.title === 'Pick your role');
M.publish(L, { domain: home, creator: ada, edit: L.post('YouAreIn').id, text: 'You are in\nWelcome.\n:#Agreements\n*@ada' });
const gated = pub(ada, 'Crew briefing\nFor crew only.\n;@CampCrew\n@start', 'CrewBriefing');

const s = R.settings(L.post('Agreements'));
ok('settings read from mentions', s.input === 'multi' && s.required && s.min === 2, JSON.stringify(s));
const t = R.tree(root.post);
ok('tree size', t.posts === 9 && t.choices === 2, JSON.stringify({ posts: t.posts, choices: t.choices, depth: t.depth }));
ok('gate closed before joining', !R.gate(you, gated.post).open && /@CampCrew/.test(R.gate(you, gated.post).why[0]), R.gate(you, gated.post).why[0]);

// walk it
const J = root.post, go = (p, o) => R.step(you, home, J, p, o);
ok('first step is the root', R.nextStep(you, J).id === J.id);
go(J);
ok('then #YourName', R.nextStep(you, J).hashtag === 'YourName');
let threw = ''; try { go(L.post('YourName'), {}); } catch (e) { threw = e.message; }
ok('required text refuses an empty answer', threw === 'Answer to continue', threw);
go(L.post('YourName'), { answer: 'Sam' });
ok('then #PickRole', R.nextStep(you, J).hashtag === 'PickRole');
threw = ''; try { go(L.post('PickRole'), { skip: true }); } catch (e) { threw = e.message; }
ok('required choice cannot be skipped', threw === 'Pick an option to continue', threw);
go(L.post('PickRole'), { picks: [L.post('RoleBuilder').id] });
ok('chosen option with a body is the next step', R.nextStep(you, J).hashtag === 'RoleBuilder');
go(L.post('RoleBuilder'));
ok('+@ put the reader under @CampCrew', R.under(you, crew));
ok('gate now open', R.gate(you, gated.post).open);
ok('unchosen option is never offered', R.nextStep(you, J).hashtag === 'Agreements');
threw = ''; try { go(L.post('Agreements'), { picks: [L.post('LeaveNoTrace').id] }); } catch (e) { threw = e.message; }
ok('min selection enforced', threw === 'Pick at least 2', threw);
ok(':# gate holds until Agreements is viewed', !R.gate(you, L.post('YouAreIn')).open);
go(L.post('Agreements'), { picks: [L.post('LeaveNoTrace').id, L.post('ConsentFirst').id] });
ok('leaf options complete when picked', R.viewed(you, L.post('LeaveNoTrace').id) && R.viewed(you, L.post('ConsentFirst').id));
ok('then #YouAreIn', R.nextStep(you, J).hashtag === 'YouAreIn');
const last = go(L.post('YouAreIn'));
ok('*@ wrote a delivery fact with no body', last.some(c => L.typeOf(c.type).handle === 'Email' && c.user_out === ada && c.value === null));
ok('conversation complete', R.nextStep(you, J) === null);
const pr = R.progress(you, J);
ok('progress', pr.viewed === 8 && pr.posts === 9 && pr.picks === 3, JSON.stringify({ viewed: pr.viewed, posts: pr.posts, picks: pr.picks }));
ok('stats count live views', L.post('JoinCamp').stats[L.type('start')] === 1);

// restart voids the path; the ledger still verifies
const n = L.chains.length; R.restart(you, home, J);
ok('restart voids the path', R.nextStep(you, J).id === J.id && L.chains.length > n && !R.viewed(you, L.post('YourName').id));
ok('membership survives a restart', R.under(you, crew));
ok('ledger verifies', L.verify().bad.length === 0);

// once, or once per start (Shervin, 10 December): a post viewed from one start counts in another, unless it references @ViewPerStart
U('ViewPerStart', 'View Per Start', 'R', '');
pub(ada, 'Your profile\nOnce is enough.', 'FillProfile');
pub(ada, 'Wipe the counters\nEvery cleaning.\n@ViewPerStart', 'WipeCounters');
const c1 = pub(ada, 'Cleaning one\n#FillProfile\n#WipeCounters', 'CleanOne').post, c2 = pub(ada, 'Cleaning two\n#FillProfile\n#WipeCounters', 'CleanTwo').post;
ok('@ViewPerStart is a setting', R.settings(L.post('WipeCounters')).perStart && !R.settings(L.post('FillProfile')).perStart);
R.step(you, home, c1, c1); R.step(you, home, c1, L.post('FillProfile')); R.step(you, home, c1, L.post('WipeCounters'));
ok('first start done', R.nextStep(you, c1) === null);
ok('a view carries its start', R.viewChains(you, L.post('WipeCounters').id).every(l => l.post_out === c1.id));
R.step(you, home, c2, c2);
ok('a new start skips what is done once, and asks again what is done per start', R.nextStep(you, c2).hashtag === 'WipeCounters', (R.nextStep(you, c2) || {}).hashtag);
R.step(you, home, c2, L.post('WipeCounters'));
ok('second start done', R.nextStep(you, c2) === null && R.progress(you, c2).viewed === 3);
R.restart(you, home, c2);
ok('restarting one start keeps what another left', R.viewedIn(you, L.post('WipeCounters'), c1) && !R.viewedIn(you, L.post('WipeCounters'), c2));

// editing: reorder and remove references, only the difference is written
const e1 = M.publish(L, { domain: home, creator: ada, edit: J.id, text: 'Join the camp\nSix questions.\n@start\n#PickRole\n#YourName\n#Agreements' });
ok('edit writes only the difference', e1.written.length === 1 + 2 + 1, e1.written.map(c => c.kind).join(','));   // version + 2 reordered + 1 void
ok('order follows the text', R.nexts(L.post('JoinCamp')).map(p => p.hashtag).join() === 'PickRole,YourName,Agreements');

// guards
threw = ''; try { U('ADA', 'x', 'x', ''); } catch (e) { threw = e.message; } ok('handle taken, case-insensitive', threw === '@ADA is taken', threw);
threw = ''; try { pub(ada, 'x', '12345'); } catch (e) { threw = e.message; } ok('name needs a letter', /not a valid name/.test(threw), threw);
threw = ''; try { L.append({ domain: home, creator: ada, kind: 6, type: L.type('NextPost'), post_in: J.id }); } catch (e) { threw = e.message; } ok('shape enforced', /missing a slot/.test(threw), threw);

// a written chain is never changed
const victim = L.chains[40]; const keep = victim.value; try { victim.value = (victim.value || '') + ' (edited)'; } catch (e) { /* refused */ }
ok('a written chain cannot be changed', victim.value === keep && L.verify().bad.length === 0);

// grammar edge cases
const g = t => M.read(L, t).refs.map(r => r.prefix + r.sign + r.name).join(' ');
ok('email is not a mention', g('write to sam@ada.com today') === '');
ok('url fragment is not a hashtag', g('see https://x.org/page#JoinCamp now') === '');
ok('trailing punctuation ends the name', g('start with #JoinCamp, then @ada.') === '#JoinCamp @ada');
ok('markdown heading is not a hashtag', g('# Heading') === '');
ok('prefix needs a word boundary', g('fine.#JoinCamp') === '' && g('ok .#JoinCamp') === '.#JoinCamp');
ok('unknown handle stays text', M.read(L, 'hi @nobody').refs.length === 0 && M.read(L, 'hi @nobody').problems.length === 1);
ok('fenced code is literal', g('```\n#JoinCamp\n```') === '');
ok('value is the rest of the line', M.read(L, '@MinSelection 2').refs[0].value === '2');

// scoped handles, the copy prefix, and the title line of a user
const ig = U('Instagram', 'Instagram', 'I', ''), dl = U('Instagram.dusty_lantern', 'Dusty Lantern', 'DL', 'A camp');
ok('scoped handle resolves', g('follow @Instagram.dusty_lantern!') === '@Instagram.dusty_lantern' && L.user('instagram.DUSTY_lantern').id === dl);
ok('user lines are handle, cover, title, bio', L.user('Instagram.dusty_lantern').cover === 'DL' && L.user('Instagram.dusty_lantern').name === 'Dusty Lantern' && L.user('Instagram.dusty_lantern').bio === 'A camp');
threw = ''; try { U('bad_name', 'x', 'x', ''); } catch (e) { threw = e.message; } ok('underscore only after a scope', /not a valid name/.test(threw), threw);
ok('hashtags are never scoped', g('see #JoinCamp.Extra') === '#JoinCamp');
ok('=# is the copy prefix', M.read(L, '=#JoinCamp').refs[0].type.handle === 'PostCopy' && g('x#JoinCamp') === '');

console.log(`${pass} passed, ${fail} failed, ${L.chains.length} chains in the test ledger`);
process.exit(fail ? 1 : 0);
