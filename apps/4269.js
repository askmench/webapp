// App 4269 on mench.com: Login / Register (@login).
// Signing in: a code by email or text, then a session (apps/4269.session.js); and somebody new, whose account is made from their first profile.
'use strict';
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const often = require('../often');
const together = require('../together');
const crypto = require('crypto');
const born = require('../born'), pub = require('../publish'), siteKey = require('../sitekey'), { made } = require('../memory'), { UNDER } = require('../listorder'), { INCLUDE, PIN_ENTITY: PIN } = require('../ids');
const Sx = require('../say');

const MAY = require('../numbers')({ name: 'CharactersInAName', about: 'CharactersInADescription', codes: 'SignInCodesAnHour', apart: ['SecondsBetweenSignInCodes', 1000], codesHere: 'SignInCodesFromOneAddress', tries: 'TriesOfASignInCode',
  textsHome: 'TextsToNewNumbersAtHome', textsHomeRange: 'TextsToOneRangeAtHome', textsAway: 'TextsToNewNumbersInOneCountry',
  textsAwayRange: 'TextsToOneRangeOfACountry', newHere: 'NewPeopleFromOneAddress', newEmails: 'NewPeopleEmailedAnHour',
  newTexts: 'NewPeopleTextedAnHour', joinsHere: 'NewAccountsFromOneAddress', joins: 'NewAccountsAnHour' });
module.exports = ({ ACTIVE, ADMINS, ANIMALS, DEV, EMAIL, GUEST, HOME, LEGEND, PHONE, UNTIL_BACK, ENTITY_KIND, beat, contactOf,
  findMember, freeHandle, adminsOnMench, legend, memberBy, members, oneLine, pool, q, quiet, reach, sendEmail, sendText, session,
  sign, social, textsVia, first, log = line => console.log(line) }) => {
  // one member, as they sign in or join: their session is given what the interaction says now
  async function checkAdmin(uid) {
    const yes = (await adminsOnMench(uid)).includes(Number(uid));
    if (yes) ADMINS.add(Number(uid)); else ADMINS.delete(Number(uid));
    return yes;
  }
  // Whoever asks for a code is handed a slip with it, signed with the site key over the address, the code and when it expires. It says
  // nothing of the code, and is good with it and only with it, on this server and, after a deploy, on the next. So a code stands by
  // itself: nothing somebody else asks for or types in the same name takes it away.
  const slip = async (key, code, until) => until + '.' + await sign('code:' + key + ':' + code + ':' + until);
  async function slipHolds(text, key, code) {
    const m = /^(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(String(text || '')), now = Date.now(); if (!m || !key || Number(m[1]) < now || Number(m[1]) > now + 3600000) return false;
    const want = Buffer.from(await sign('code:' + key + ':' + code + ':' + m[1])), got = Buffer.from(m[2]);
    return want.length === got.length && crypto.timingSafeEqual(want, got);
  }
  /* How often a code may be asked for: each person has a count of their own, and none is shared by everybody, so whatever is done to one
     account or from one place, everybody else signs in as ever.
       from a browser that member signed in with before   5 an hour, whatever strangers ask for in their name
       from anywhere else                                 5 an hour for one person, and 30 an hour from one address
     45 seconds apart in both; and a code that was used is no longer counted, so a full house signs in from one address. */
  const sends = often(), tries = often(() => MAY.tries);                   // (in this server's memory; tries: five to a slip)
  const counted = (target, ip, theirs) => theirs ? ['theirs ' + target] : [target, 'from ' + ip];
  function mayAsk(target, ip, theirs, now) {
    const keys = counted(target, ip, theirs), [a, b = []] = keys.map(k => sends.did(k));
    if (a.length >= MAY.codes || (a.length && now - a[a.length - 1] < MAY.apart) || b.length >= MAY.codesHere) return false;
    return keys.every(k => sends(k));
  }
  // A code goes to whoever asks: to a member at the address on their account, and to someone new at the address they typed,
  // which is how a new account begins. The answer is the same either way, so nobody can test which addresses are members.
  // Codes for people who are not members yet are rationed more tightly. A text goes to a number in any country, but texts
  // to numbers that are not members' are rationed by where they go (see mayText): a sign-up form that texts the whole world
  // is what "SMS pumping" fraud runs up bills through, and it shows as a burst of texts to one country or one range.
  async function codeFor(site, body, ip, req) {
    const typed = String(body.contact || '').trim().toLowerCase().slice(0, 254), who = await findMember(typed), now = Date.now();
    const fresh = who ? null : siteKey.email(typed) ? { field: EMAIL, text: siteKey.email(typed) } : siteKey.phone(typed) ? { field: PHONE, text: siteKey.phone(typed) } : null;
    if (!mayAsk(who ? 'member ' + who.id : fresh ? fresh.text : typed, ip, !!who && await session.knows(req, who.id), now)) return { ok: false, error: Sx('SayPleaseWaitALittleBeforeAskingForAnotherCode', "Please wait a little before asking for another code") };
    const nowhere = async () => ({ ok: true, ticket: await slip(crypto.randomUUID(), '', now + 600000) });      // nothing was sent, and the answer looks like every other
    if (!who && !fresh) return nowhere();                 // not an address at all
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0'), valid = Math.round(((await legend()).codeSeconds || 600) / 60);
    const words = (await legend()).words, called = (words.logincode || {}).name || Sx('SaySignInCode3gs1', "sign-in code");
    // The code's own message is said as Mench has it, like every text of the server (say.js). Words that lost the code,
    // through a text renamed with no place left for it, would lock everyone out: then it is said as it is written here.
    const withCode = (said, written) => Sx.carrying(said, written, code);
    const line = withCode(Sx('SayIsYourForItExpiresInMinutes8dop', "{} is your {} for {}. It expires in {} minutes.", code, called, site.name, valid), code + ' is your ' + called + ' for ' + site.name + '. It expires in ' + valid + ' minutes.');
    const until = now + valid * 60000; let field, to;
    if (who) {
      const where = async f => who.field === f ? who.text : contactOf(who.id, f);
      field = body.by === 'text' ? PHONE : EMAIL; to = await where(field);
      // one that cannot be reached (a phone that answered STOP or whose last code failed, an address that bounced) gives way to the other
      const fails = async (f, text) => f === PHONE ? await stopped(site, text) || await reach.textFails(text) : await reach.never(text) === 'bounced';
      const other = field === PHONE ? EMAIL : PHONE, also = !to || await fails(field, to).catch(() => false) ? await where(other) : '';
      if (also && !(to && await fails(other, also).catch(() => false))) { field = other; to = also; }
      if (DEV) console.log('[dev] sign-in code for member ' + who.id + ' by ' + (field === PHONE ? 'text' : 'email') + ': ' + code);
    } else {
      field = fresh.field; to = fresh.text;
      if (field === PHONE && !(await mayText(to))) { log('[sign-in] a text to a new number was held back: too many to its country or range this hour, or none goes there'); return nowhere(); }
      if (!mayInvite(ip, field === PHONE)) return { ok: false, error: Sx('SayPleaseWaitALittleBeforeAskingForAnotherCode', "Please wait a little before asking for another code") };
      if (DEV) console.log('[dev] sign-up code by ' + (field === PHONE ? 'text' : 'email') + ': ' + code);
      // a new Mench, which nobody has joined: the code is said to whoever runs the server, where they alone read it, and the page says so (apps/5705313.first.js)
      else if (await first.nobody()) { log('[start] nobody has joined this Mench yet, and whoever does first runs it. The code to join it with: ' + code); return { ok: true, log: true, ticket: await slip(to, code, until) }; }
    }
    if (!DEV) (field === PHONE ? sendText(to, line, site) : sendEmail(to, withCode(Sx('SayIsYourFor13ed', "{} is your {} for {}", code, called, site.name), code + ' is your ' + called + ' for ' + site.name), line + '\n\n' + Sx('SayIfYouDidNotAskForItYouCanIgnoreThisMessage29ga', "If you did not ask for it, you can ignore this message."), site))
      .then(() => { log('[sign-in] a code went out by ' + (field === PHONE ? 'text' : 'email') + (who ? '' : ' to someone new')); return reach.wentOut(who ? who.id : 0, field === PHONE ? 'text' : 'email', 'LoginCode'); }, e => console.error('[sign-in] the code was not sent by ' + (field === PHONE ? 'text' : 'email') + ': ' + quiet(e)));
    return { ok: true, ticket: await slip(who ? who.text : to, code, until) };
  }
  // The number a code comes from by text is said to whoever asks for one, member or not, where it is known without asking Twilio:
  // somebody who once answered STOP to it sends it START
  const stopped = async (site, phone) => { const via = await textsVia(site); return !!(via && via.conn) && await reach.textHeld(via.conn.id, phone); };
  async function loginStart(site, body, ip, req) {
    const r = await codeFor(site, body, ip, req), via = r.ok && body.by === 'text' ? await textsVia(site) : null, from = via ? via.value || via.from || '' : '';
    return from ? { ...r, from } : r;
  }
  // Texts to numbers that are not members' yet, by where they go. Outside North America: 6 an hour to one country (the
  // first three digits), 3 an hour to one range (the first six). North America: 30 and 6. Which numbers get one at all is said on
  // Mench, by how they begin, as the value of what stands in two lists ("1", "44, 61", "371 90"): with anything under
  // @CountriesThatGetTexts only the numbers of the countries there, and never one that begins as @NumbersThatGetNoTexts says.
  const texted = often();
  const textsGo = () => made('which new numbers get a text', async () => {
    const ids = await born.idsOf(q, ['CountriesThatGetTexts', 'NumbersThatGetNoTexts']), begins = async list => (list ? (await mench.links(q, { entity_in: list, entity_out: mench.SOME, entity_type: pub.INCLUDE, alone: true }, 'l.value')).map(r => String(r.value || '').split(',').map(v => v.replace(/\D/g, '')).filter(Boolean)) : []);
    const only = await begins(ids.countriesthatgettexts); return { only: only.length ? only.flat() : null, never: (await begins(ids.numbersthatgetnotexts)).flat() };
  });
  async function mayText(to) {
    const d = String(to).replace(/\D/g, ''), home = d.startsWith('1'), { only, never } = await textsGo();
    if (!/^\+\d{8,15}$/.test(to) || (only && !only.some(c => d.startsWith(c))) || never.some(c => d.startsWith(c))) return false;
    const keys = [['country ' + d.slice(0, home ? 1 : 3), home ? MAY.textsHome : MAY.textsAway], ['range ' + d.slice(0, home ? 7 : 6), home ? MAY.textsHomeRange : MAY.textsAwayRange]];
    return !keys.some(([k, most]) => texted.did(k).length >= most) && keys.every(([k]) => texted(k));
  }
  const invited = often();                                   // codes sent to people who are not members: 6 an hour from one address; 200 emails and 40 texts an hour in all
  function mayInvite(ip, byText) {
    const all = byText ? 'texts' : 'emails';
    if (invited.did('from ' + ip).length >= MAY.newHere || invited.did(all).length >= (byText ? MAY.newTexts : MAY.newEmails)) return false;
    return invited('from ' + ip) && invited(all);
  }
  async function loginVerify(site, body, ip, req) {
    const email = siteKey.email(body.contact), key = email || siteKey.phone(body.contact) || '', digits = String(body.code || '').replace(/\D/g, ''), ticket = String(body.ticket || '').slice(0, 80);
    // five tries to a slip; and one that was taken is used up, also for whoever sent it at the same moment
    if (!key || !tries(ticket) || !(await slipHolds(ticket, key, digits)) || !tries(ticket, MAY.tries + 1, MAY.tries + 1)) return { ok: false, error: Sx('SayThatCodeIsNotRightOrItHasExpiredYouCanAskFor9o5i', "That code is not right, or it has expired. You can ask for a new one") };
    const who = await findMember(key);
    counted(who ? 'member ' + who.id : key, ip, !!who && await session.knows(req, who.id)).forEach(sends.back);
    if (who) {
      await backAgain(who.id).catch(() => {}); await checkAdmin(who.id).catch(e => console.error('[admins] member ' + who.id + ' was not checked: ' + e.message));
      return { ok: true, cookie: [await session.begin(who.id, site), await session.known(who.id)] };
    }
    // someone new has shown the address is theirs: they are handed a pass, good for half an hour, to finish the account with
    const until = Date.now() + 1800000, pass = (email ? EMAIL : PHONE) + '.' + Buffer.from(key).toString('base64url') + '.' + until;
    return { ok: true, fresh: true, ticket: pass + '.' + await sign('signup:' + pass), suggest: email ? key.split('@')[0].replace(/[._-]+/g, ' ').replace(/\d+$/, '').trim().slice(0, 60) : '' };
  }
  // Signed out of this site on every device, this one too, once they said so twice. Their other sites, keys and agents go on
  async function leaveEverywhere(site, me, body) {
    if (body.confirmed !== true) throw new pub.Say(Sx('SaySigningOutEverywhereIsConfirmedFirst', "Signing out everywhere is confirmed first"));
    if (!(await session.everywhere(site, me))) throw new pub.Say(Sx('SayThatIsNotSetUpOnThisMenchYet2m05', "That is not set up on this {Mench} yet"));
    beat.at = 0; log('[sign-in] member ' + me.id + ' signed out everywhere on site ' + site.id);
    return { ok: true };
  }
  // Signing in again ends "Unsubscribe (until I log back in)": the member is placed back under @ActiveMembers, by themselves.
  async function backAgain(id) {
    const rows = await mench.links(q, { entity_out: id, entity_in: UNTIL_BACK, entity_type: pub.INCLUDE, alone: true }, 'id');
    if (!rows.length) return;
    await together(pool, async run => {
      for (const r of rows) await mench.takeBack(run, HOME.id, id, r.id);
      if (!(await mench.links(run, { entity_out: id, entity_in: ACTIVE, entity_type: pub.INCLUDE, alone: true }, '1')).length)
        await mench.write(run, HOME.id, id, pub.INCLUDE, { entity_in: ACTIVE, entity_out: id });
    }).then(() => { beat.at = 0; console.log('[sign-in] member ' + id + ' is back: notifications on again'); }, e => console.error('[sign-in] ' + e.message));
  }
  const joined = often();
  function mayJoin(ip) {                                     // 5 new accounts an hour from one address, 120 in all
    return joined.did(ip).length < MAY.joinsHere && joined.did('everyone').length < MAY.joins && joined(ip) && joined('everyone');
  }
  /* An account: the entity, with a picture drawn from @AnimalIcons and a handle nobody has; each way it signs in (`contacts`: [[field, text]]), one account to an email and one to a phone number;
     and its place under @ActiveMembers. `by` is whoever makes it for somebody else, in a space they run (apps/5734145.js), and what is written is theirs then. Who signs up has none: @Guest
     writes the entity, and the links are their own. `run`: nothing is written between what is looked up here and what that allows. Answers { id, handle } */
  async function account(run, site, { name, handle: asked = '', bio = '', contacts, by = 0, is = 0 }) {
    const add = async (creator, type, c) => await mench.write(run, site.id, creator, type, c);
    // one account to an email, one to a phone number: said by what it is, with what to do
    for (const [field, text] of contacts) if (await memberBy(run, field, text)) throw new pub.Say(field === PHONE ? Sx('SayThatPhoneNumberIsAlreadyRegisteredSignInWith84ur', "That phone number is already registered. Sign in with it instead") : Sx('SayThatEmailAddressIsAlreadyRegisteredSignInWit7upz', "That email address is already registered. Sign in with it instead"));
    if (asked && (await mench.entities(run, { named: asked }, '1')).length) throw new pub.Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", asked));
    const handle = asked || await freeHandle(run, name);
    if (born.kept(handle)) throw new pub.Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", handle));
    const [pick] = await mench.links(run, { with: { u: 'entity_out' }, entity_in: ANIMALS, entity_type: pub.INCLUDE, alone: true, 'u.cover': { match: '^fa' } }, 'u.cover', 'random()', 1);
    const [was] = is ? await mench.entities(run, { id: is }, 'version') : [], id = await add(by || GUEST, ENTITY_KIND, { ...(was ? { entity_in: is, replaces: was.version } : {}), value: '@' + handle + '\n' + (pick ? pick.cover : picture('PictureOfAPerson')) + '\n' + name + (bio ? '\n' + bio : '') }).then(n => (was ? Number(is) : n));
    for (const [field, text] of contacts) await add(by || id, pub.INCLUDE, { entity_in: field, entity_out: id, value: text });
    await add(by || id, pub.INCLUDE, { entity_in: ACTIVE, entity_out: id });
    return { id, handle };
  }
  /* What is typed of somebody who is to be given an account: their name, and an email address, a phone number or both, each in the form a sign-in knows it by. Answers { name, contacts } for `account`,
     and `has`, whoever has one of the two already, each once: then no account is made */
  async function newcomer({ name, email, phone } = {}) {
    const set = await legend(), called = oneLine(name, MAY.name), typed = [[EMAIL, oneLine(email, 254), siteKey.email], [PHONE, oneLine(phone, 60), siteKey.phone]].filter(([, text]) => text), contacts = [];
    if (called.length < (set.nameMin || 2)) throw new pub.Say(Sx('SayEnterTheirName', "Enter their name"));
    for (const [field, text, tidy] of typed) { const plain = tidy(text); if (plain) contacts.push([field, plain]); else throw new pub.Say(field === PHONE ? Sx('SayIsNotAPhoneNumberOutsideCanadaAndTheUnitedSt78m9', "{} is not a phone number. Outside Canada and the United States, begin with + and the number of the country", text) : Sx('SayIsNotAnEmailAddress9g36', "{} is not an email address", text)); }
    if (!contacts.length) throw new pub.Say(Sx('SayEnterAnEmailAddressOrAPhoneNumberItIsWhatThe8xc6', "Enter an email address or a phone number. It is what they sign in with"));
    const has = []; for (const [field, text] of contacts) { const id = Number(await memberBy(q, field, text)); if (id && !has.some(x => x.id === id)) has.push({ id, field, text }); }
    return { name: called, contacts, has };
  }
  async function signup(site, body, ip) {
    const say = error => ({ ok: false, error });
    const m = /^(\d+)\.([A-Za-z0-9_-]+)\.(\d+)\.([A-Za-z0-9_-]+)$/.exec(String(body.ticket || ''));
    if (!m || Number(m[3]) < Date.now()) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
    const want = Buffer.from(await sign('signup:' + m[1] + '.' + m[2] + '.' + m[3])), got = Buffer.from(m[4]);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
    const field = Number(m[1]), typed = Buffer.from(m[2], 'base64url').toString('utf8'), text = field === EMAIL ? siteKey.email(typed) : field === PHONE ? siteKey.phone(typed) : null;
    if (!text) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
    const set = await legend(), name = oneLine(body.name, MAY.name), bio = String(body.bio ?? '').replace(/\r/g, '').trim().slice(0, MAY.about);
    if (name.length < (set.nameMin || 2)) return say(Sx('SayEnterYourName', "Enter your name"));
    const asked = String(body.handle || '').trim().replace(/^@/, '');
    if (asked && (!/^[A-Za-z0-9]{1,55}$/.test(asked) || !/[A-Za-z]/.test(asked))) return say(Sx('SayAHandleIsLettersAndDigitsOnlyWithAtLeastOneL2crp', "{A handle} is letters and digits only, with at least one letter, 55 at most"));
    if (!mayJoin(ip)) return say(Sx('SayTooManyNewAccountsFromHereJustNowTryAgainALi4wxw', "Too many new accounts from here just now. Try again a little later"));
    const { id, handle, invitedBy, no } = await together(pool, async run => {      // nothing is written between the checks below and what they allow
      const add = async (creator, type, c) => await mench.write(run, site.id, creator, type, { entity_in: c.entity_in, entity_out: c.entity_out, num: c.num, value: c.value });
      const { id, handle } = await account(run, site, { name, handle: asked, bio, contacts: [[field, text]] });
      if (!(await mench.links(run, { entity_in: site.id, entity_out: id, entity_type: pub.INCLUDE, alone: true }, '1')).length) await add(id, pub.INCLUDE, { entity_in: site.id, entity_out: id });
      // a new Mench: the first member to join a Mench that has no other member and no administrator is given the superpower
      // of Ideation by the site, so it has its administrator. A Mench with members never does this.
      const power = await born.idOf(q, 'SuperpowerOfIdeation');
      if (power && !(await adminsOnMench()).length && Number((await mench.links(run, { entity_in: ACTIVE, entity_type: pub.INCLUDE, alone: true }, 'count(*) AS n'))[0].n) === 1) {
        await add(site.id, pub.INCLUDE, { entity_in: power, entity_out: id }); await first.joins(run, id, site);
        console.log('[admins] member ' + id + ' is the first to join this Mench: given the superpower of Ideation by the site');
      }
      // an invitation: whoever joins through a member's invite link follows them from the start, the value of that Follow being @Invited
      // (listed.js), and is followed back. The inviter's follow is written as the inviter: sharing the link asked for it.
      const inv = String(body.invite || '').trim().replace(/^@/, ''), invited = /^[A-Za-z0-9]{1,55}$/.test(inv) ? await born.idOf(q, 'Invited').catch(() => 0) : 0;
      let invitedBy = '';
      if (invited) {
        const [host] = await mench.entities(run, { named: inv, if: 'EXISTS (SELECT 1 FROM mench.active_links a WHERE a.entity_in = ANY(:x::bigint[]) AND a.entity_out = u.id AND a.entity_type = :include AND a.intent_in IS NULL AND a.intent_out IS NULL)', given: { x: await members(), include: pub.INCLUDE } }, 'u.id, u.handle');
        if (host) {
          await add(id, social.TYPE.follow, { entity_in: Number(host.id), entity_out: id, num: await social.nextNum(run, Number(host.id)), value: '@' + invited });
          await add(Number(host.id), social.TYPE.follow, { entity_in: id, entity_out: Number(host.id), num: 0 });
          invitedBy = host.handle;
        }
      }
      return { id, handle, invitedBy };
    }).catch(e => {
      if (e instanceof pub.Say) return { no: e.message };
      if (e.code === '23505') return { no: Sx('SayThatHandleWasJustTakenChooseAnother0yju', "That {handle} was just taken. Choose another") };
      throw e;
    });
    if (no) return say(no);
    beat.at = 0;
    log('[sign-up] member ' + id + ' joined on site ' + site.id + ' by ' + (field === PHONE ? 'text' : 'email') + (invitedBy ? ', invited by @' + invitedBy : ''));
    await checkAdmin(id).catch(e => console.error('[admins] member ' + id + ' was not checked: ' + e.message));
    return { ok: true, handle, cookie: [await session.begin(id, site), await session.known(id)] };
  }
  /* The app a site takes somebody to as they sign in, where they were on their way to no page of it: a field of its Website Settings with one choice. The apps to choose from stand under @OpensAfterSignIn, and the site stands
     under the one it chose, as every choice of a profile does (apps/42145.js). By the handle that app was born with, in lower case; '' where the site chose none. A page is told it with the site (siteSaid, server.js) */
  const opensOn = site => made('what opens after signing in on ' + Number(site.id), async () => {
    const field = Number(await born.idOf(q, 'OpensAfterSignIn').catch(() => 0)) || 0, PLACED = [INCLUDE, PIN], apps = field ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: field, entity_type: PLACED, alone: true }, `u.id, ${born.BORN('u')} AS born`, UNDER('l')) : [];
    const chose = apps.length ? await mench.links(q, { entity_out: Number(site.id), entity_in: apps.map(a => Number(a.id)), entity_type: PLACED, alone: true }, 'l.entity_in AS id') : [], app = apps.find(a => chose.some(r => Number(r.id) === Number(a.id)));
    return app ? String(app.born).toLowerCase() : '';
  });
  return { loginStart, loginVerify, signup, account, newcomer, leaveEverywhere, opensOn };
};
