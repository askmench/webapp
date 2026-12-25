// App 4269 on mench.com: Login / Register (@login).
// Signing in: a code by email or text, then a signed cookie; and somebody new, whose account is made from their first profile.
'use strict';
const often = require('../often');
const together = require('../together');
const crypto = require('crypto');
const born = require('../born'), pub = require('../publish'), siteKey = require('../sitekey');
const Sx = require('../say');

module.exports = ({ ACTIVE, ADMINS, ANIMALS, DEV, EMAIL, GUEST, HOME, LEDGER, PHONE, UNTIL_BACK, ENTITY_CHAIN, beat, contactOf,
  findMember, freeHandle, ledgerAdmins, legend, memberBy, members, oneLine, pool, q, quiet, reach, sendEmail, sendText, sessionCookie,
  sign, social, textsVia, log = line => console.log(line) }) => {
  // one member, as they sign in or join: their session is given what the chain says now
  async function checkAdmin(uid) {
    const yes = (await ledgerAdmins(uid)).includes(Number(uid));
    if (yes) ADMINS.add(Number(uid)); else ADMINS.delete(Number(uid));
    return yes;
  }
  const sha = text => crypto.createHash('sha256').update(text).digest('hex');
  // Pending codes and recent sends are kept in memory. A code asked of one server is taken by the next as well (until then a code
  // asked for just before a deploy was called wrong just after it): whoever asks is handed a slip with it, signed with the site
  // key over the address, the code and when it expires. It says nothing of the code, and is good with it and only with it.
  const codes = new Map(), sends = often();
  const slip = async (key, code, until) => until + '.' + await sign('code:' + key + ':' + code + ':' + until);
  async function slipHolds(text, key, code) {
    const m = /^(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(String(text || '')), now = Date.now(); if (!m || !key || Number(m[1]) < now || Number(m[1]) > now + 3600000) return 0;
    const want = Buffer.from(await sign('code:' + key + ':' + code + ':' + m[1])), got = Buffer.from(m[2]);
    return want.length === got.length && crypto.timingSafeEqual(want, got) ? Number(m[1]) : 0;
  }
  function mayAsk(target, ip, now) {                      // per member: 5 an hour, 45 seconds apart. Per address: 30 an hour. Everyone: 300 an hour.
    const a = sends.did(target), b = sends.did('from ' + ip), c = sends.did('everyone');
    if (a.length >= 5 || (a.length && now - a[a.length - 1] < 45000) || b.length >= 30 || c.length >= 300) return false;
    return [target, 'from ' + ip, 'everyone'].every(k => sends(k));
  }
  // A code goes to whoever asks: to a member at the address on their account, and to someone new at the address they typed,
  // which is how a new account begins. The answer is the same either way, so nobody can test which addresses are members.
  // Codes for people who are not members yet are rationed more tightly. A text goes to a number in any country, but texts
  // to numbers that are not members' are rationed by where they go (see mayText): a sign-up form that texts the whole world
  // is what "SMS pumping" fraud runs up bills through, and it shows as a burst of texts to one country or one range.
  async function codeFor(site, body, ip) {
    const typed = String(body.contact || '').trim().toLowerCase().slice(0, 254), who = await findMember(typed), now = Date.now();
    const fresh = who ? null : siteKey.email(typed) ? { field: EMAIL, text: siteKey.email(typed) } : siteKey.phone(typed) ? { field: PHONE, text: siteKey.phone(typed) } : null;
    if (!mayAsk(who ? 'member ' + who.id : fresh ? fresh.text : typed, ip, now)) return { ok: false, error: Sx('SayPleaseWaitALittleBeforeAskingForAnotherCode', "Please wait a little before asking for another code") };
    const nowhere = async () => ({ ok: true, ticket: await slip(crypto.randomUUID(), '', now + 600000) });      // nothing was sent, and the answer looks like every other
    if (!who && !fresh) return nowhere();                 // not an address at all
    for (const [k, v] of codes) if (v.until < now) codes.delete(k);
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0'), valid = Math.round(((await legend()).codeSeconds || 600) / 60);
    const words = (await legend()).words, called = (words.logincode || {}).name || Sx('SaySignInCode3gs1', "sign-in code");
    // The code's own message is said as the ledger has it, like every text of the server (say.js). Words that lost the code,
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
      codes.set(who.text, { hash: sha(code), entity: who.id, until, tries: 0 });
      if (DEV) console.log('[dev] sign-in code for member ' + who.id + ' by ' + (field === PHONE ? 'text' : 'email') + ': ' + code);
    } else {
      field = fresh.field; to = fresh.text;
      if (field === PHONE && !mayText(to)) { console.log('[sign-in] a text to a new number was held back: too many to its country or range this hour'); return nowhere(); }
      if (!mayInvite(ip, field === PHONE)) return { ok: false, error: Sx('SayPleaseWaitALittleBeforeAskingForAnotherCode', "Please wait a little before asking for another code") };
      codes.set(to, { hash: sha(code), entity: 0, field, until, tries: 0 });
      if (DEV) console.log('[dev] sign-up code by ' + (field === PHONE ? 'text' : 'email') + ': ' + code);
    }
    if (!DEV) (field === PHONE ? sendText(to, line, site) : sendEmail(to, withCode(Sx('SayIsYourFor13ed', "{} is your {} for {}", code, called, site.name), code + ' is your ' + called + ' for ' + site.name), line + '\n\n' + Sx('SayIfYouDidNotAskForItYouCanIgnoreThisMessage29ga', "If you did not ask for it, you can ignore this message."), site))
      .then(() => log('[sign-in] a code went out by ' + (field === PHONE ? 'text' : 'email') + (who ? '' : ' to someone new')), e => console.error('[sign-in] the code was not sent by ' + (field === PHONE ? 'text' : 'email') + ': ' + quiet(e)));
    return { ok: true, ticket: await slip(who ? who.text : to, code, until) };
  }
  // The number a code comes from by text is said to whoever asks for one, member or not, where it is known without asking Twilio:
  // somebody who once answered STOP to it sends it START
  const stopped = async (site, phone) => { const via = await textsVia(site); return !!(via && via.conn) && await reach.textHeld(via.conn.id, phone); };
  async function loginStart(site, body, ip) {
    const r = await codeFor(site, body, ip), via = r.ok && body.by === 'text' ? await textsVia(site) : null, from = via ? via.value || via.from || '' : '';
    return from ? { ...r, from } : r;
  }
  // Texts to numbers that are not members' yet, by where they go. Outside North America: 6 an hour to one country (the
  // first three digits), 3 an hour to one range (the first six). North America: 30 and 6. SMS_COUNTRIES, when set, lists
  // the only calling codes new numbers are texted at ("1,44,61"); SMS_BLOCK lists prefixes that are never texted.
  const texted = often();
  const codesIn = text => String(text || '').split(/[^0-9]+/).filter(Boolean);
  const SMS_ONLY = codesIn(process.env.SMS_COUNTRIES), SMS_BLOCK = codesIn(process.env.SMS_BLOCK);
  function mayText(to) {
    const d = String(to).replace(/\D/g, ''), home = d.startsWith('1');
    if (!/^\+\d{8,15}$/.test(to)) return false;
    if (SMS_ONLY.length && !SMS_ONLY.some(c => d.startsWith(c))) return false;
    if (SMS_BLOCK.some(c => d.startsWith(c))) return false;
    const keys = [['country ' + d.slice(0, home ? 1 : 3), home ? 30 : 6], ['range ' + d.slice(0, home ? 7 : 6), home ? 6 : 3]];
    return !keys.some(([k, most]) => texted.did(k).length >= most) && keys.every(([k]) => texted(k));
  }
  const invited = often();                                   // codes sent to people who are not members: 6 an hour from one address; 200 emails and 40 texts an hour in all
  function mayInvite(ip, byText) {
    const all = byText ? 'texts' : 'emails';
    if (invited.did('from ' + ip).length >= 6 || invited.did(all).length >= (byText ? 40 : 200)) return false;
    return invited('from ' + ip) && invited(all);
  }
  async function loginVerify(body) {
    const email = siteKey.email(body.contact), key = email || siteKey.phone(body.contact) || '', digits = String(body.code || '').replace(/\D/g, ''), now = Date.now();
    const wrong = { ok: false, error: Sx('SayThatCodeIsNotRightOrItHasExpiredYouCanAskFor9o5i', "That code is not right, or it has expired. You can ask for a new one") };
    let c = codes.get(key);
    if (!key) return wrong;
    // Asked of the server before this one: its slip is looked at instead, with the same five tries. The tries are counted for
    // the address, whatever slip comes with them, and one that is used up or was taken once stays so (a code is good once).
    if (!c || c.until < now) {
      if (codes.size > 5000) for (const [k, v] of codes) if (v.until < now) codes.delete(k);
      if (codes.size > 20000 || !body.ticket) return wrong;
      const who = await findMember(key); codes.set(key, c = { slip: true, entity: who ? who.id : 0, field: email ? EMAIL : PHONE, until: now + 600000, tries: 0 });
    }
    if (++c.tries > 5) return wrong;
    if (!(c.slip ? await slipHolds(body.ticket, key, digits) : sha(digits) === c.hash)) return wrong;
    c.tries = 5;
    if (c.entity) { await backAgain(Number(c.entity)).catch(() => {}); await checkAdmin(c.entity).catch(e => console.error('[admins] member ' + c.entity + ' was not checked: ' + e.message)); return { ok: true, cookie: await sessionCookie(c.entity) }; }
    // someone new has shown the address is theirs: they are handed a pass, good for half an hour, to finish the account with
    const until = Date.now() + 1800000, pass = c.field + '.' + Buffer.from(key).toString('base64url') + '.' + until;
    return { ok: true, fresh: true, ticket: pass + '.' + await sign('signup:' + pass), suggest: c.field === EMAIL ? key.split('@')[0].replace(/[._-]+/g, ' ').replace(/\d+$/, '').trim().slice(0, 60) : '' };
  }
  // Signing in again ends "Unsubscribe (until I log back in)": the member is placed back under @ActiveMembers, by themselves.
  async function backAgain(id) {
    const rows = await q(`SELECT id FROM mench.links WHERE entity_out = $1 AND entity_in = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL`, [id, UNTIL_BACK, pub.INCLUDE]);
    if (!rows.length) return;
    await together(pool, async run => {
      for (const r of rows) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [HOME.id, id, LEDGER.voided, r.id]);
      if (!(await run(`SELECT 1 FROM mench.links WHERE entity_out = $1 AND entity_in = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL`, [id, ACTIVE, pub.INCLUDE])).length)
        await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5)`, [HOME.id, id, pub.INCLUDE, ACTIVE, id]);
    }).then(() => { beat.at = 0; console.log('[sign-in] member ' + id + ' is back: notifications on again'); }, e => console.error('[sign-in] ' + e.message));
  }
  const joined = often();
  function mayJoin(ip) {                                     // 5 new accounts an hour from one address, 120 in all
    return joined.did(ip).length < 5 && joined.did('everyone').length < 120 && joined(ip) && joined('everyone');
  }
  async function signup(site, body, ip) {
    const say = error => ({ ok: false, error });
    const m = /^(\d+)\.([A-Za-z0-9_-]+)\.(\d+)\.([A-Za-z0-9_-]+)$/.exec(String(body.ticket || ''));
    if (!m || Number(m[3]) < Date.now()) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
    const want = Buffer.from(await sign('signup:' + m[1] + '.' + m[2] + '.' + m[3])), got = Buffer.from(m[4]);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
    const field = Number(m[1]), typed = Buffer.from(m[2], 'base64url').toString('utf8'), text = field === EMAIL ? siteKey.email(typed) : field === PHONE ? siteKey.phone(typed) : null;
    if (!text) return say(Sx('SayThatTookALittleLongAskForANewCodeToStartAgai14gw', "That took a little long. Ask for a new code to start again"));
    const set = await legend(), name = oneLine(body.name, set.nameMax || 233), bio = String(body.bio ?? '').replace(/\r/g, '').trim().slice(0, 2000);
    if (name.length < (set.nameMin || 2)) return say(Sx('SayEnterYourName', "Enter your name"));
    const asked = String(body.handle || '').trim().replace(/^@/, '');
    if (asked && (!/^[A-Za-z0-9]{1,55}$/.test(asked) || !/[A-Za-z]/.test(asked))) return say(Sx('SayAHandleIsLettersAndDigitsOnlyWithAtLeastOneL2crp', "{A handle} is letters and digits only, with at least one letter, 55 at most"));
    if (!mayJoin(ip)) return say(Sx('SayTooManyNewAccountsFromHereJustNowTryAgainALi4wxw', "Too many new accounts from here just now. Try again a little later"));
    const { id, handle, invitedBy, no } = await together(pool, async run => {      // nothing is written between the checks below and what they allow
      const add = async (creator, type, c) => Number((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7) AS id`,
        [site.id, creator, type, c.entity_in ?? null, c.entity_out ?? null, c.num ?? null, c.value ?? null]))[0].id);
      // one account to an email, one to a phone number: said by what it is, with what to do
      if (await memberBy(run, field, text)) throw new pub.Say(field === PHONE ? Sx('SayThatPhoneNumberIsAlreadyRegisteredSignInWith84ur', "That phone number is already registered. Sign in with it instead") : Sx('SayThatEmailAddressIsAlreadyRegisteredSignInWit7upz', "That email address is already registered. Sign in with it instead"));
      if (asked && (await run(`SELECT 1 FROM mench.entities WHERE lower(handle) = lower($1)`, [asked])).length) throw new pub.Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", asked));
      const handle = asked || await freeHandle(run, name);
      if (born.kept(handle)) throw new pub.Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", handle));
      const [pick] = await run(`SELECT u.cover FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL AND u.cover ~ '^fa' ORDER BY random() LIMIT 1`, [ANIMALS, pub.INCLUDE]);
      const id = await add(GUEST, ENTITY_CHAIN, { value: '@' + handle + '\n' + (pick ? pick.cover : 'far fa-at') + '\n' + name + (bio ? '\n' + bio : '') });
      await add(id, pub.INCLUDE, { entity_in: field, entity_out: id, value: text });
      await add(id, pub.INCLUDE, { entity_in: ACTIVE, entity_out: id });
      if (!(await run(`SELECT 1 FROM mench.links WHERE entity_in = $1 AND entity_out = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL`, [site.id, id, pub.INCLUDE])).length) await add(id, pub.INCLUDE, { entity_in: site.id, entity_out: id });
      // a new Mench: the first member to join a ledger that has no other member and no administrator is given the superpower
      // of Ideation by the site, so it has its administrator. A ledger with members never does this.
      const power = await born.idOf(q, 'SuperpowerOfIdeation');
      if (power && !(await ledgerAdmins()).length && Number((await run(`SELECT count(*) AS n FROM mench.links WHERE entity_in = $1 AND type = $2 AND intent_in IS NULL AND intent_out IS NULL`, [ACTIVE, pub.INCLUDE]))[0].n) === 1) {
        await add(site.id, pub.INCLUDE, { entity_in: power, entity_out: id });
        console.log('[admins] member ' + id + ' is the first to join this Mench: given the superpower of Ideation by the site');
      }
      // an invitation: whoever joins through a member's invite link is linked to them as @Invited, and the two follow each other
      // from the start. The inviter's follow is written as the inviter: sharing the link asked for it.
      const inv = String(body.invite || '').trim().replace(/^@/, ''), invited = /^[A-Za-z0-9]{1,55}$/.test(inv) ? await born.idOf(q, 'Invited').catch(() => 0) : 0;
      let invitedBy = '';
      if (invited) {
        const [host] = await run(`SELECT u.id, u.handle FROM mench.entities u WHERE lower(u.handle) = lower($1) AND EXISTS (SELECT 1 FROM mench.links a WHERE a.entity_in = ANY($2::bigint[]) AND a.entity_out = u.id AND a.type = $3 AND a.intent_in IS NULL AND a.intent_out IS NULL)`, [inv, await members(), pub.INCLUDE]);
        if (host) {
          await add(id, invited, { entity_in: Number(host.id), entity_out: id });
          await add(id, social.TYPE.follow, { entity_in: Number(host.id), entity_out: id, num: await social.nextNum(run, Number(host.id)) });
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
    return { ok: true, handle, cookie: await sessionCookie(id) };
  }
  return { loginStart, loginVerify, signup };
};
