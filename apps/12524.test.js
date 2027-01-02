'use strict';
// node apps/12524.test.js: what a file is, and what is taken out of it before it is kept.
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), { Readable } = require('stream');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mench-media-test-'));
const lines = [], media = require('./12524.js')({ env: { MEDIA_DIR: dir }, log: l => lines.push(l) });
let n = 0; const ok = (name, cond) => { assert.ok(cond, name); n++; };
const seg = (m, body) => { const b = Buffer.alloc(4 + body.length); b[0] = 0xFF; b[1] = m; b.writeUInt16BE(body.length + 2, 2); body.copy(b, 4); return b; };
// a JPEG as a phone writes one: JFIF, Exif with the way up (6) and a place, XMP, a comment, then the picture
const tiff = Buffer.concat([Buffer.from('II*\0', 'latin1'), Buffer.from([8, 0, 0, 0, 2, 0, 0x12, 0x01, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0x25, 0x88, 4, 0, 1, 0, 0, 0, 99, 0, 0, 0, 0, 0, 0, 0]), Buffer.from('GPS 49.2827N 123.1207W', 'latin1')]);
const picture = Buffer.from([0xFF, 0xDA, 0, 2, 1, 2, 3, 4, 0xFF, 0xD9]);
const jpeg = Buffer.concat([Buffer.from([0xFF, 0xD8]), seg(0xE0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1')), seg(0xE1, Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff])),
  seg(0xE1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>Shot on a phone</x:xmpmeta>', 'latin1')), seg(0xE2, Buffer.from('ICC_PROFILE\0\x01\x01colours', 'latin1')), seg(0xFE, Buffer.from('a comment')), picture]);
const req = (body, headers = {}) => Object.assign(Readable.from([body]), { headers: { 'content-length': String(body.length), ...headers } });

(async () => {
  ok('a file is known by its first bytes', media.sniff(jpeg) === 'jpg' && media.sniff(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')) === 'png' && media.sniff(Buffer.from('GIF89a......', 'latin1')) === 'gif'
    && media.sniff(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')) === 'webp' && media.sniff(Buffer.from('\0\0\0\x18ftypmp42\0\0\0\0', 'latin1')) === 'mp4' && media.sniff(Buffer.from('\0\0\0\x14ftypqt  \0\0\0\0', 'latin1')) === 'mov'
    && media.sniff(Buffer.from('1a45dfa3010000000000001f', 'hex')) === 'webm' && media.sniff(Buffer.from('\0\0\0\x18ftypheic\0\0\0\0', 'latin1')) === 'heic');
  ok('a file that says what it is, by its type or by how its name ends, is known to be of a kind that is kept or not, before it is fetched: a PDF only where one may be',
    [['image/jpeg', ''], ['IMAGE/PNG; name="a.png"', ''], ['application/octet-stream', 'JPEG'], ['video/quicktime', 'mov'], ['', 'webp']].every(([t, e]) => media.saysKept(t, e))
    && [['application/msword', 'doc'], ['text/calendar', 'ics'], ['application/zip', 'zip'], ['image/heic', 'heic'], ['', ''], ['application/pdf', 'pdf']].every(([t, e]) => !media.saysKept(t, e)) && media.saysKept('application/pdf', '', true) && media.saysKept('', 'pdf', true) && !media.saysKept('application/zip', 'zip', true));
  ok('and nothing else is taken for one: a page, a script, a drawing that can run code', [Buffer.from('<!doctype html><html>'), Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">'), Buffer.from('#!/bin/sh\nrm -rf /tmp/x'), Buffer.from('%PDF-1.7 ......')].every(b => media.sniff(b) === null));
  const clean = media.cleanJpeg(jpeg), text = clean.toString('latin1');
  ok('a JPEG is kept without where it was taken, what took it, or anything written beside it', !/GPS|49\.2827|xmpmeta|Shot on|a comment/.test(text));
  ok('the picture itself is untouched, and so are its colours', clean.subarray(clean.length - picture.length).equals(picture) && /JFIF/.test(text) && /ICC_PROFILE/.test(text));
  const exif = clean.indexOf(Buffer.from('Exif\0\0', 'latin1'));
  ok('which way up it is stays, in a block that says nothing else', exif > 0 && clean.readUInt16BE(exif - 2) === 34 && clean[exif + 6 + 19] === 6 && clean.readUInt16BE(exif + 6 + 8) === 1);
  ok('a JPEG with nothing to say about its way up gets no such block', !media.cleanJpeg(Buffer.concat([Buffer.from([0xFF, 0xD8]), seg(0xE0, Buffer.from('JFIF\0')), picture])).includes(Buffer.from('Exif')));
  ok('cleaning twice changes nothing more', media.cleanJpeg(clean).equals(clean));
  const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); return b; };
  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', Buffer.alloc(13)), chunk('tEXt', Buffer.from('Author\0Somebody')), chunk('eXIf', Buffer.from('place')), chunk('IDAT', Buffer.from([1, 2, 3])), chunk('IEND', Buffer.alloc(0))]);
  const cp = media.cleanPng(png).toString('latin1');
  ok('a PNG loses its text and Exif chunks and keeps the rest', !/Somebody|eXIf|tEXt/.test(cp) && /IHDR/.test(cp) && /IDAT/.test(cp) && /IEND/.test(cp));
  const rc = (type, data) => { const b = Buffer.alloc(8 + data.length + (data.length & 1)); b.write(type, 0, 'latin1'); b.writeUInt32LE(data.length, 4); data.copy(b, 8); return b; };
  const wbody = Buffer.concat([rc('VP8X', Buffer.from([0x0C, 0, 0, 0, 0, 0, 0, 0, 0, 0])), rc('VP8 ', Buffer.from([9, 9, 9, 9])), rc('EXIF', Buffer.from('where')), rc('XMP ', Buffer.from('who!'))]);
  const whead = Buffer.alloc(12); whead.write('RIFF', 0, 'latin1'); whead.writeUInt32LE(wbody.length + 4, 4); whead.write('WEBP', 8, 'latin1');
  const cw = media.cleanWebp(Buffer.concat([whead, wbody]));
  ok('a WebP loses its Exif and XMP chunks, and its header no longer announces them', !/where|who!|EXIF|XMP /.test(cw.toString('latin1')) && cw.readUInt32LE(4) === cw.length - 8 && (cw[20] & 0x0C) === 0 && /VP8 /.test(cw.toString('latin1')));

  const kept = await media.take(req(jpeg), 'https://mench.test/media');
  const name = crypto.createHash('sha256').update(clean).digest('hex') + '.jpg';
  ok('a file is kept under the SHA-256 of what is kept, and its address is answered', kept.ok && kept.name === name && kept.url === 'https://mench.test/media/' + name && kept.kind === 'photo' && kept.bytes === clean.length && fs.readFileSync(path.join(dir, name)).equals(clean));
  const sealed = 's' + name.slice(0, 64) + '.zip'; ok('the files a text shows are known by their names, and by nothing else in it', JSON.stringify(media.namesIn('one ' + kept.url + '?a=1, https://x.test/' + sealed + ' and again ' + kept.url + ', not 0' + name + ' nor ' + name + 'x')) === JSON.stringify([name, sealed]));
  ok('the same picture sent again is the same file', (await media.take(req(jpeg), 'https://mench.test/media')).name === name && fs.readdirSync(dir).length === 1);
  ok('a photo is as long as nothing, and the store says what a file it keeps weighs, by its name alone', kept.length === 0 && await media.weighs(name) === clean.length && await media.weighs('a'.repeat(64) + '.jpg') === 0 && await media.weighs('../' + name) === 0 && await media.weighs('') === 0);
  const film = '  Duration: 00:00:14.40, start: 0.000000, bitrate: 1975 kb/s\n  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt470bg/unknown/unknown, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 1971 kb/s, 30 fps\n';
  const turned = '  Duration: 00:01:02.50, start: 0\n  Stream #0:0(und): Video: hevc (Main) (hvc1 / 0x31637668), yuv420p(tv), 1920x1080, 8000 kb/s, 30 fps\n    Side data:\n      displaymatrix: rotation of -90.00 degrees\n  Stream #0:1: Audio: aac\n';
  ok('a film is as long, as wide and as high as ffmpeg says, turned the way it is shown; a sound is only long; and of nothing said, nothing', JSON.stringify([film, turned, '  Duration: 01:00:07.02, start: 0\n  Stream #0:0: Audio: opus, 48000 Hz, mono\n', 'no such file'].map(media.measured))
    === JSON.stringify([{ length: 14.4, wide: 1080, high: 1920 }, { length: 62.5, wide: 1080, high: 1920 }, { length: 3607.02, wide: 0, high: 0 }, { length: 0, wide: 0, high: 0 }]));
  const at = await media.where(name);
  ok('it is read back by that name, and by no other', at && at.file === path.join(dir, name) && at.type === 'image/jpeg' && await media.where('../' + name) === null && await media.where(name.replace('.jpg', '.html')) === null && await media.where('a'.repeat(64) + '.jpg') === null);
  const refused = async (body, headers) => { try { await media.take(req(body, headers), 'https://mench.test/media'); return null; } catch (e) { return e; } };
  let e = await refused(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), { 'content-type': 'image/png' });
  ok('what is not a photo or a video is refused whatever it calls itself', e instanceof media.Refuse && e.status === 400 && /not a photo or a video/.test(e.say));
  e = await refused(Buffer.from('\0\0\0\x18ftypheic\0\0\0\0mif1heic', 'latin1'));
  ok('a HEIC picture is refused with what to do about it', e instanceof media.Refuse && /JPEG/.test(e.say));
  e = await refused(Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(media.LIMIT.photo + 10)]));
  ok('a photo past 25 MB is stopped', e instanceof media.Refuse && e.status === 413 && /25 MB/.test(e.say));
  e = await refused(Buffer.from('\0\0\0\x18ftypmp42\0\0\0\0', 'latin1'), { 'content-length': String(media.LIMIT.video + 1) });
  ok('a video that says it is past 300 MB is refused before it is read', e instanceof media.Refuse && e.status === 413 && /300 MB/.test(e.say));
  ok('an empty file is refused', (await refused(Buffer.alloc(0))) instanceof media.Refuse);
  await new Promise(done => setTimeout(done, 200));
  ok('nothing is left behind in the temporary folder', fs.readdirSync(os.tmpdir()).filter(f => f.startsWith('mench-up-')).length === 0);
  const off = require('./12524.js')({ env: {} });
  ok('with no key in the environment uploads are off, and say so', off.on === false && (await (async () => { try { await off.take(req(jpeg), 'https://x/media'); } catch (x) { return x; } })()).status === 503 && await off.where(name) === null);
  ok('a key in the server\'s settings turns nothing on: only a connection does (Shervin, 13 December 2026)', require('./12524.js')({ env: { AWS_ACCESS_KEY_ID: 'test', AWS_SECRET_ACCESS_KEY: 'test', MEDIA_BUCKET: 'x' } }).on === false);
  // the bucket and key of a connection: handed in by server.js and asked each time
  let conn = null;
  const led = require('./12524.js')({ env: {}, store: () => conn });
  ok('with no connection and no key uploads are off', led.on === false);
  conn = { bucket: 'a-bucket', region: 'eu-central-1', credentials: { accessKeyId: 'AKIATESTTESTTESTTEST', secretAccessKey: 'x'.repeat(40) }, via: 'OurAWS' };
  ok('a connection with a bucket turns uploads on without a restart', led.on === true);
  const signed = await led.where(name);
  ok('a file is read from the connection\'s bucket and region, signed with the connection\'s key', !!signed && /^https:\/\/a-bucket\.s3\.eu-central-1\.amazonaws\.com\/m\//.test(signed.to) && signed.to.includes('AKIATESTTESTTESTTEST') && !signed.to.includes('x'.repeat(40)));
  conn = { ...conn, bucket: 'b-bucket', region: 'us-west-2' };
  ok('a site set to use another connection reads from that one from then on', /^https:\/\/b-bucket\.s3\.us-west-2\.amazonaws\.com\/m\//.test((await led.where(name)).to));
  conn = { bucket: '', region: 'us-west-2', credentials: conn.credentials, via: 'MailOnly' };
  ok('a connection that names no bucket keeps no files', led.on === false);
  const both = require('./12524.js')({ env: { AWS_ACCESS_KEY_ID: 'test', AWS_SECRET_ACCESS_KEY: 'test' }, store: () => conn });
  ok('and a key in the settings does not stand in where no connection keeps files', both.on === false && await both.where(name) === null);
  ok('a store that takes a file away again says so, and one that keeps no files says why it does not', await media.undeletable() === '' && !fs.existsSync(path.join(dir, 'copies', 'trial')) && /no file can be deleted/.test(await both.undeletable()));
  // The file of an import (apps/7663199.js): a .zip or a .json another AI service exported. Taken only where it is sent as one,
  // kept sealed or not at all, and never by what takes a photo or a video.
  {
  const sealing = { name: sha => crypto.createHash('sha256').update('name:' + sha).digest('hex'), key: name => crypto.createHash('sha256').update('key:' + name).digest() };
  const turned = async work => { try { await work(); return false; } catch (e) { return e instanceof media.Refuse; } };
  const zip = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.from('an export made up for this test, ' + 'x'.repeat(4000))]);
  const kept = await media.takeData(req(zip), 'https://site.test/uploads', sealing);
  ok('an export is kept sealed, as data, under a name that says nothing of it', kept.sealed === true && kept.kind === 'data' && kept.type === 'application/zip' && kept.bytes === zip.length && /^s[0-9a-f]{64}\.zip$/.test(kept.name) && kept.url === 'https://site.test/uploads/' + kept.name
    && !kept.name.includes(crypto.createHash('sha256').update(zip).digest('hex')));
  const lying = fs.readFileSync(path.join(dir, kept.name));
  ok('what lies in the store is not what was sent', lying.length === zip.length && !lying.includes('an export made up'));
  const opened = await media.openSealedFile(kept.name, '', sealing.key), back = []; for await (const c of opened.stream) back.push(c);
  ok('and it opens whole again with its key', Buffer.concat(back).equals(zip) && opened.type === 'application/zip' && opened.size === zip.length);
  const j = await media.takeData(req(Buffer.from('﻿  [{"a":1}]' + ' '.repeat(40))), 'https://site.test/uploads', sealing);
  ok('a .json is taken too, by how it opens', /^s[0-9a-f]{64}\.json$/.test(j.name) && j.type === 'application/json');
  ok('a picture, a page or plain words sent as an export are refused', await turned(() => media.takeData(req(Buffer.from('GIF89a' + 'x'.repeat(60))), 'https://site.test/uploads', sealing)) && await turned(() => media.takeData(req(Buffer.from('<!doctype html><html>' + 'x'.repeat(60))), 'https://site.test/uploads', sealing))
    && await turned(() => media.takeData(req(Buffer.from('only some words, nothing that was exported')), 'https://site.test/uploads', sealing)));
  ok('an export is never kept unsealed, nor is a file of a message', await turned(() => media.takeData(req(zip), 'https://site.test/uploads', null)) && await turned(() => media.takeSealed(req(zip), 'https://site.test/uploads', null)));
  ok('and what takes a photo or a video takes no export', await turned(() => media.take(req(zip), 'https://site.test/uploads')) && await turned(() => media.takeSealed(req(zip), 'https://site.test/uploads', sealing)) && await turned(() => media.takeBytes(zip, 'https://site.test/uploads')));
  ok('its name is a sealed file\'s, never an open one\'s', media.SEALED_NAME.test(kept.name) && !media.NAME.test(kept.name.slice(1)) && await media.where(kept.name.slice(1)) === null);
  // A receipt may be a PDF: only where the sender says so, only sealed, and never opened here
  const at = 'https://site.test/uploads', pdf = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.from('a receipt made up for this test, ' + 'x'.repeat(4000))]), paper = await media.takeSealed(req(pdf), at, sealing, false, true);
  ok('a PDF is kept sealed, as a document', paper.kind === 'document' && paper.type === 'application/pdf' && paper.sealed === true && /^s[0-9a-f]{64}\.pdf$/.test(paper.name) && !fs.readFileSync(path.join(dir, paper.name)).includes('a receipt made up'));
  const read = await media.openSealedFile(paper.name, '', sealing.key), all = []; for await (const c of read.stream) all.push(c);
  ok('and it opens as it came', Buffer.concat(all).equals(pdf) && read.type === 'application/pdf');
  ok('nothing else takes one', await turned(() => media.takeSealed(req(pdf), at, sealing)) && await turned(() => media.take(req(pdf), at)) && await turned(() => media.takeBytes(pdf, at)) && await turned(() => media.takeBytes(pdf, at, sealing)) && await turned(() => media.takeData(req(pdf), at, sealing)));
  ok('where one may be sent a photo may be too, and a page or an export may not', (await media.takeSealed(req(jpeg), at, sealing, false, true)).kind === 'photo' && await turned(() => media.takeSealed(req(Buffer.from('<!doctype html><html>' + 'x'.repeat(60))), at, sealing, false, true)) && await turned(() => media.takeSealed(req(zip), at, sealing, false, true)));
  ok('it is found by its name where it is erased, and lies nowhere open', media.namesIn('A receipt\nhttps://site.test/uploads/' + paper.name).includes(paper.name) && !media.NAME.test(paper.name.slice(1)) && await media.where(paper.name.slice(1)) === null);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(n + ' media checks passed');
})().catch(e => { console.error(e); process.exit(1); });
