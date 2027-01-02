'use strict';
// Photos and videos. A member sends a file; it is checked for what it really is, stripped of what a camera wrote into it,
// named by the SHA-256 of its bytes, and kept in an S3 bucket. The server then writes an entity on Mench that stands for
// the file (server.js, fileEntity), and intents reference that entity. The name is the file's own hash, so the same bytes are
// always the same file and the same entity, and anyone can check that a file is the one its entity says it is.
//
// Credentials, bucket and region come from the AWS connection the home site uses (server.js hands them in): nothing is
// read from the server's settings, and nothing here logs a key.
//   MEDIA_PREFIX   the folder inside it (default "m/")
//   MEDIA_DIR      development only: keep files in this local folder instead, served at the address of the app @Media
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), { pipeline } = require('stream/promises');

const MB = 1024 * 1024;
const LIMIT = require('../numbers')({ photo: ['LargestPhotoInMB', MB], video: ['LargestVideoInMB', MB], audio: ['LargestSoundInMB', MB], data: ['LargestFileInMB', MB] });
const KINDS = { jpg: ['photo', 'image/jpeg'], png: ['photo', 'image/png'], gif: ['photo', 'image/gif'], webp: ['photo', 'image/webp'], mp4: ['video', 'video/mp4'], mov: ['video', 'video/quicktime'], webm: ['video', 'video/webm'],
  weba: ['audio', 'audio/webm'], m4a: ['audio', 'audio/mp4'], ogg: ['audio', 'audio/ogg'] };      // a voice note: what a browser records (WebM or Ogg with Opus, MP4 with AAC)
// A recording arrives in the same containers as a video, so the sender says that it is a voice note; it is then kept and
// served as sound.
const VOICE = { webm: 'weba', mp4: 'm4a', mov: 'm4a' };
// The file of an import (apps/7663199.js): what another AI service exported for its member, a .zip or a .json. Taken only
// where the sender says that is what it is (takeData), kept only sealed, and never shown in an intent: nothing that takes a
// photo or a video takes one of these.
const DATA = { zip: ['data', 'application/zip'], json: ['data', 'application/json'] };
// A document: the receipt of an expense, as a PDF. Taken only where the sender says that it may be one (takeSealed), and kept only sealed. Nothing here opens it or draws it: the browser of whoever may read it does.
const PAPER = { pdf: ['document', 'application/pdf'] };
const kindOf = ext => KINDS[ext] || DATA[ext] || PAPER[ext], limitOf = ext => LIMIT[PAPER[ext] ? 'photo' : KINDS[ext][0]];
/** Whether a file that says this of itself may be one this site keeps: by its type, or by how its name ends. Asked before a file is fetched from somewhere else; what it is, is read from its bytes once they are here (sniff)
    @param {string} type @param {string} ext @param {boolean} [paper] a PDF as well */
const saysKept = (type, ext, paper = false) => { const t = String(type || '').split(';')[0].trim().toLowerCase(), e = String(ext || '').toLowerCase().replace(/^jpeg$/, 'jpg'), all = { ...KINDS, ...(paper ? PAPER : {}) }; return !!all[e] || Object.values(all).some(k => k[1] === t); };
// what such a file is, by its first bytes: a .zip opens with PK and a .json with a bracket or a brace
const sniffData = b => (b.length >= 4 && b.readUInt32BE(0) === 0x504B0304 ? 'zip' : /^[\[{]/.test(b.toString('utf8', 0, Math.min(b.length, 64)).replace(/^\ufeff/, '').trimStart()) ? 'json' : null);
const NAME = /^[0-9a-f]{64}\.(jpg|png|gif|webp|mp4|mov|webm|weba|m4a|ogg)$/;
const SEALED_NAME = /^s([0-9a-f]{64})\.(jpg|png|gif|webp|mp4|mov|webm|weba|m4a|ogg|zip|json|pdf)$/;          // a sealed file: "s", a keyed fingerprint of its hash, its kind
// The names of the files kept here that a text shows: the address of a photo, of a video, of an import
const namesIn = text => [...new Set([...String(text || '').matchAll(/(?<![0-9a-z])s?[0-9a-f]{64}\.(?:jpg|png|gif|webp|mp4|mov|webm|weba|m4a|ogg|zip|json|pdf)(?![0-9a-z])/g)].map(m => m[0]))];

class Refuse extends Error { constructor(say, status = 400) { super(say); this.say = say; this.status = status; } }

// What a file is, by its first bytes: never by its name or by what the sender says it is.
function sniff(b) {
  if (b.length < 12) return null;
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'jpg';
  if (b.readUInt32BE(0) === 0x89504E47 && b.readUInt32BE(4) === 0x0D0A1A0A) return 'png';
  const head = b.toString('latin1', 0, 12);
  if (head.startsWith('GIF87a') || head.startsWith('GIF89a')) return 'gif';
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return 'webp';
  if (b.readUInt32BE(0) === 0x1A45DFA3) return 'webm';
  if (head.startsWith('OggS')) return 'ogg';
  if (head.slice(4, 8) === 'ftyp') {
    const brand = head.slice(8, 12);
    if (/^(heic|heix|hevc|hevx|mif1|msf1|avif|avis)$/.test(brand)) return 'heic';
    return brand === 'qt  ' ? 'mov' : /^M4A/.test(brand) ? 'm4a' : 'mp4';
  }
  return null;
}

// A JPEG without what the camera wrote into it: where it was taken, on which device, when. The one thing kept is which
// way up the picture is, written back as an Exif block that says nothing else. Colour profiles stay.
function cleanJpeg(buf) {
  const out = [buf.subarray(0, 2)];
  let i = 2, turn = 0;
  while (i + 4 <= buf.length && buf[i] === 0xFF) {
    const m = buf[i + 1];
    if (m === 0xDA) break;                                                       // the picture itself starts here
    if (m === 0xFF) { i++; continue; }
    if (m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { out.push(buf.subarray(i, i + 2)); i += 2; continue; }
    const len = buf.readUInt16BE(i + 2), seg = buf.subarray(i, i + 2 + len);
    if (len < 2 || i + 2 + len > buf.length) throw new Refuse(Sx('SayThatPictureCouldNotBeRead', "That picture could not be read"));
    if (m === 0xE1 && seg.toString('latin1', 4, 10) === 'Exif\0\0' && !turn) turn = orientationOf(seg.subarray(10));
    const drop = m === 0xE1 || m === 0xFE || (m >= 0xE3 && m <= 0xED) || m === 0xEF;      // Exif and XMP, comments, makers' blocks; JFIF, the colour profile and Adobe's stay
    if (!drop) out.push(seg);
    i += 2 + len;
  }
  if (turn >= 2 && turn <= 8) {
    const tiff = Buffer.from([0x4D, 0x4D, 0, 0x2A, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0]);
    const exif = Buffer.concat([Buffer.from([0xFF, 0xE1, 0, 0]), Buffer.from('Exif\0\0', 'latin1'), tiff]);
    exif.writeUInt16BE(exif.length - 2, 2);
    out.splice(1, 0, exif);
  }
  out.push(buf.subarray(i));
  return Buffer.concat(out);
}
function orientationOf(t) {
  try {
    const le = t.toString('latin1', 0, 2) === 'II', u16 = o => le ? t.readUInt16LE(o) : t.readUInt16BE(o), u32 = o => le ? t.readUInt32LE(o) : t.readUInt32BE(o);
    const at = u32(4), n = u16(at);
    for (let k = 0; k < n && k < 200; k++) { const e = at + 2 + k * 12; if (u16(e) === 0x0112) return u16(e + 8); }
  } catch (e) { /* a broken block says nothing */ }
  return 0;
}
// A PNG without its text and Exif chunks.
function cleanPng(buf) {
  const out = [buf.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= buf.length) {
    const len = buf.readUInt32BE(i), type = buf.toString('latin1', i + 4, i + 8), end = i + 12 + len;
    if (end > buf.length) throw new Refuse(Sx('SayThatPictureCouldNotBeRead', "That picture could not be read"));
    if (!/^(tEXt|zTXt|iTXt|eXIf|tIME)$/.test(type)) out.push(buf.subarray(i, end));
    i = end;
    if (type === 'IEND') break;
  }
  return Buffer.concat(out);
}
// A WebP without its Exif and XMP chunks; the flags in its header that announced them are cleared.
function cleanWebp(buf) {
  if (buf.toString('latin1', 12, 16) !== 'VP8X') return buf;                     // the simple forms carry no such chunks
  const out = [];
  let i = 12;
  while (i + 8 <= buf.length) {
    const type = buf.toString('latin1', i, i + 4), len = buf.readUInt32LE(i + 4), end = Math.min(buf.length, i + 8 + len + (len & 1));
    if (type !== 'EXIF' && type !== 'XMP ') { const c = Buffer.from(buf.subarray(i, end)); if (type === 'VP8X') c[8] &= ~0x0C; out.push(c); }
    i = end;
  }
  const body = Buffer.concat(out), head = Buffer.alloc(12);
  head.write('RIFF', 0, 'latin1'); head.writeUInt32LE(body.length + 4, 4); head.write('WEBP', 8, 'latin1');
  return Buffer.concat([head, body]);
}
const CLEAN = { jpg: cleanJpeg, png: cleanPng, webp: cleanWebp };
// How wide and high a picture is, read from its own header. [0, 0] when it does not say.
function sizeOf(b, ext) {
  try {
    if (ext === 'png') return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (ext === 'gif') return [b.readUInt16LE(6), b.readUInt16LE(8)];
    if (ext === 'webp') {
      const form = b.toString('latin1', 12, 16);
      if (form === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (form === 'VP8 ') return [b.readUInt16LE(26) & 0x3FFF, b.readUInt16LE(28) & 0x3FFF];
      if (form === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3FFF), 1 + ((v >>> 14) & 0x3FFF)]; }
    }
    if (ext === 'jpg') {
      let i = 2;
      while (i + 9 < b.length && b[i] === 0xFF) {
        const m = b[i + 1];
        if (m === 0xFF) { i++; continue; }
        if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { const turned = orientedSideways(b); const w = b.readUInt16BE(i + 7), h = b.readUInt16BE(i + 5); return turned ? [h, w] : [w, h]; }
        if (m === 0xDA) break;
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch (e) { /* a header cut short says nothing */ }
  return [0, 0];
}
function orientedSideways(b) { const at = b.indexOf(Buffer.from('Exif\0\0', 'latin1')); const t = at > 0 && at < 64 ? orientationOf(b.subarray(at + 6)) : 0; return t >= 5 && t <= 8; }

/** Where a recording is quiet, in seconds, as ffmpeg says it (silencedetect): [{ from, to }] @param {string} said */
const quietIn = said => [...String(said || '').matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map(m => ({ from: Math.max(0, Number(m[1])), to: Number(m[2]) }));
/** The seconds its pieces begin at, none of them longer than `most`: cut in the middle of the longest quiet in the second half of what one may be, or at its end where nobody pauses @param {number} length @param {{ from: number, to: number }[]} quiet @param {number} most */
function cutsOf(length, quiet, most) {
  const at = [0]; for (let from = 0; length - from > most;) { const near = quiet.map(x => ({ mid: (x.from + x.to) / 2, long: x.to - x.from })).filter(x => x.mid > from + most / 2 && x.mid <= from + most).sort((a, b) => b.long - a.long)[0]; from = near ? near.mid : from + most; at.push(from); }
  return at;
}

module.exports = ({ env = process.env, log = () => {}, store: given = null } = {}) => {
  const prefix = env.MEDIA_PREFIX === undefined ? 'm/' : env.MEDIA_PREFIX, dir = env.MEDIA_DIR || '';
  // Where files are kept (the AWS key is a connection, not a setting): the bucket of the AWS connection the home site
  // uses, which server.js reads from Mench and hands in as `store`, a function answering { bucket, region,
  // credentials: { accessKeyId, secretAccessKey }, via: the connection's handle } or null. Without one, nothing is kept:
  // no key or bucket is read from the server's settings. Asked each time, so a site set to use another connection keeps
  // its files there from the next upload on. The files already kept stay in the bucket they are in: a connection should
  // name the same bucket.
  const at = () => { if (dir) return null; const s = given ? given() : null; return s && s.bucket && s.region && s.credentials ? s : null; };
  const cloud = () => !!at(), isOn = () => !!dir || cloud();
  const idOf = s => s.bucket + '\n' + s.region + '\n' + s.credentials.accessKeyId;
  let s3 = null, s3Of = '', open = null, openOf = '';                             // open: whether the bucket hands its files to anyone who asks (found out once for a bucket)
  const client = () => { const s = at(), id = idOf(s); if (!s3 || s3Of !== id) { const { S3Client } = require('@aws-sdk/client-s3'); s3 = new S3Client({ region: s.region, credentials: s.credentials }); s3Of = id; } return s3; };
  const publicUrl = name => { const s = at(); return 'https://' + s.bucket + '.s3.' + s.region + '.amazonaws.com/' + prefix + name; };
  const opened = () => { const s = at(); return s && openOf === s.bucket + '\n' + s.region ? open : null; };

  // The body of a request, written to a file of its own while it is hashed, and stopped the moment it is too large.
  function receive(req, voice, data, paper, call) {      // call: a recording of a call, which may be as large as a video, since only its sound is kept (spoken)
    return new Promise((resolve, reject) => {
      const tmp = path.join(os.tmpdir(), 'mench-up-' + crypto.randomBytes(12).toString('hex')), file = fs.createWriteStream(tmp, { mode: 0o600 });
      let size = 0, ext = null, limit = data ? LIMIT.data : LIMIT.video, head = Buffer.alloc(0), done = false;
      const fail = e => { if (done) return; done = true; file.once('close', () => fs.unlink(tmp, () => {})); file.destroy(); req.resume(); reject(e); };      // the rest of the body is read and dropped, so the answer still reaches the sender
      req.on('error', fail); file.on('error', fail);
      const said = Number(req.headers['content-length'] || 0);
      if (data && said > LIMIT.data) return fail(new Refuse(Sx('SayThatFileIsTooLargeToKeepUpToMBAreKept83pb', "That file is too large to keep: up to {} MB are kept", (LIMIT.data / MB)), 413));
      if (said > LIMIT.video) return fail(new Refuse(Sx('SayThatFileIsTooLargeAVideoCanBeUpToMB7q2e', "That file is too large: a video can be up to {} MB", (LIMIT.video / MB)), 413));
      req.on('data', d => {
        if (done) return;
        size += d.length;
        if (!ext && head.length < 16) {
          head = Buffer.concat([head, d]);
          if (data && head.length >= 12) {
            ext = sniffData(head);
            if (!ext) return fail(new Refuse(Sx('SayThatIsNotAFileAnAIServiceExportsAZipOrAJson3ep3', "That is not a file an AI service exports: a .zip or a .json")));
          } else if (head.length >= 12) {
            ext = paper && head.toString('latin1', 0, 5) === '%PDF-' ? 'pdf' : sniff(head);
            if (voice) { ext = VOICE[ext] || ext; if (!ext || !KINDS[ext] || KINDS[ext][0] !== 'audio') return fail(new Refuse(Sx('SayThatIsNotAVoiceNoteThisSiteTakes', "That is not a voice note this {site} takes"))); }
            if (ext === 'heic') return fail(new Refuse(Sx('SayThatIsAHEICOrAVIFPictureWhichBrowsersDoNotSh02r9', "That is a HEIC or AVIF picture, which browsers do not show. Send it as a JPEG")));
            if (!ext) return fail(new Refuse(Sx('SayThatIsNotAPhotoOrAVideoThisSiteTakesJPEGPNGG4ff2', "That is not a photo or a video this {site} takes: JPEG, PNG, GIF, WebP, MP4, MOV or WebM")));
            limit = call ? LIMIT.video : limitOf(ext);
          }
        }
        if (size > limit) return fail(new Refuse(data ? Sx('SayThatFileIsTooLargeToKeepUpToMBAreKept83pb', "That file is too large to keep: up to {} MB are kept", (limit / MB)) : Sx('SayThatFileIsTooLargeACanBeUpToMB09tj', "That file is too large: a {} can be up to {} MB", (kindOf(ext || 'mp4')[0]), (limit / MB)), 413));
        if (!file.write(d)) { req.pause(); file.once('drain', () => req.resume()); }
      });
      req.on('aborted', () => fail(new Refuse(Sx('SayTheUploadWasInterrupted', "The upload was interrupted"))));
      req.on('end', () => { if (done) return; if (!ext) return fail(new Refuse(Sx('SayThatFileIsEmpty', "That file is empty"))); file.end(() => { if (done) return; done = true; resolve({ tmp, ext, size }); }); });
    });
  }
  const hashOf = file => new Promise((resolve, reject) => { const h = crypto.createHash('sha256'); fs.createReadStream(file).on('data', d => h.update(d)).on('error', reject).on('end', () => resolve(h.digest('hex'))); });

  async function keep(tmp, name, type, size) {
    if (dir) { await fs.promises.mkdir(dir, { recursive: true }); await fs.promises.copyFile(tmp, path.join(dir, name)); return; }
    const { PutObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3'), Key = prefix + name;
    try { await client().send(new HeadObjectCommand({ Bucket: at().bucket, Key })); return; } catch (e) { if (!e.$metadata || (e.$metadata.httpStatusCode !== 404 && e.$metadata.httpStatusCode !== 403)) throw e; }      // the same bytes are kept once
    const put = acl => client().send(new PutObjectCommand({ Bucket: at().bucket, Key, Body: fs.createReadStream(tmp), ContentLength: size, ContentType: type, CacheControl: 'public, max-age=31536000, immutable', ...(acl ? { ACL: 'public-read' } : {}) }));
    try { await put(true); } catch (e) { if (!/AccessControlListNotSupported|InvalidBucketAclWithObjectOwnership|AccessDenied/.test(e.name + ' ' + e.Code)) throw e; await put(false); }      // a bucket that has switched its ACLs off opens its files by its policy, or not at all
  }
  // Does the bucket hand this file to anyone who asks? If it does, the intent holds the bucket's own address. If not, the
  // intent holds an address on the site, which sends each reader on to the file with a pass good for an hour.
  async function isOpen(name) {
    if (dir) return false;
    if (opened() !== null) return opened();
    const now = at();
    try { const r = await fetch(publicUrl(name), { method: 'HEAD' }); open = r.status === 200; openOf = now.bucket + '\n' + now.region; } catch (e) { return false; }
    log('[media] the bucket ' + (open ? 'hands its files to everyone: intents hold its addresses' : 'keeps its files closed: intents hold addresses on the site, which pass each reader on'));
    return open;
  }

  // POST /api/media: one file as the body of the request. Answers its address.
  async function take(req, base, voice) {                           // base: where this site reads its files from when the bucket is closed, e.g. https://mench.com/media
    if (!isOn()) throw new Refuse(Sx('SayUploadsAreNotSetUpOnThisServer', "Uploads are not set up on this server"), 503);
    return store(await receive(req, voice), base);
  }
  // A file the server holds already, as bytes: a picture an AI made. Kept the same way as one a member sends.
  async function takeBytes(bytes, base, sealing, paper = false) {      // paper: it may be a PDF as well, which is kept sealed or not at all
    if (!isOn()) throw new Refuse(Sx('SayUploadsAreNotSetUpOnThisServer', "Uploads are not set up on this server"), 503);
    const ext = paper && sealing && bytes.toString('latin1', 0, 5) === '%PDF-' ? 'pdf' : sniff(bytes.subarray(0, 16));
    if (!ext || ext === 'heic') throw new Refuse(Sx('SayThatIsNotAPhotoOrAVideoThisSiteTakes', "That is not a photo or a video this {site} takes"));
    if (bytes.length > limitOf(ext)) throw new Refuse(Sx('SayThatFileIsTooLarge', "That file is too large"), 413);
    const tmp = path.join(os.tmpdir(), 'mench-up-' + crypto.randomBytes(12).toString('hex'));
    await fs.promises.writeFile(tmp, bytes, { mode: 0o600 });
    return store({ tmp, ext, size: bytes.length }, base, sealing);
  }
  // A file sent sealed (a photo or a video in a message): cleaned the same way, then sealed before it is kept, and named by a
  // fingerprint that says nothing about it (seal.js, fileName and fileKey). Only the server opens it, for a member who may
  // read an intent that shows it. `paper`: it may be a PDF as well. Kept sealed or not at all.
  async function takeSealed(req, base, sealing, voice, paper, data, call) {
    if (!isOn()) throw new Refuse(Sx('SayUploadsAreNotSetUpOnThisServer', "Uploads are not set up on this server"), 503);
    if (!sealing) throw new Refuse(Sx('SayTheFileCouldNotBeKeptTryAgain61r9', "The file could not be kept. Try again"), 500);
    const got = await receive(req, voice, data, paper, call); return store(call ? await spoken(got) : got, base, sealing);
  }
  // The file of an import, sent as the body of a request: kept the same way, and named by a fingerprint that says
  // nothing about it. Only the server opens it, for the member whose import it is (apps/7663199.js, fileMay).
  const takeData = (req, base, sealing) => takeSealed(req, base, sealing, false, false, true);
  const ivAt = block => { const iv = Buffer.alloc(16); iv.writeBigUInt64BE(BigInt(block), 8); return iv; };      // AES-CTR's counter at a 16-byte block
  // A voice note as sound alone, with its length written in (a recording made in a page carries none, so a player cannot
  // show how long it is) and nothing else the recorder wrote into it. Where the server has no ffmpeg it is kept as it came.
  const SOUND_AS = { weba: 'webm', m4a: 'ipod', ogg: 'ogg' };
  async function soundOnly(tmp, ext, size) {
    if (!(await hasFfmpeg())) return { tmp, size };
    const out = tmp + '.snd', r = await run(['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-vn', '-map_metadata', '-1', '-c:a', 'copy', '-f', SOUND_AS[ext], out], 60000);
    const st = r.ok ? await fs.promises.stat(out).catch(() => null) : null;
    if (!st || !st.size) { fs.unlink(out, () => {}); return { tmp, size }; }
    fs.unlink(tmp, () => {});
    return { tmp: out, size: st.size };
  }
  // A recording of a call, from a film or a sound: what was said, in one channel, as small as it can still be understood. An hour of it is about 14 MB
  const sayOnly = (src, out, part = []) => ['-hide_banner', '-loglevel', 'error', '-y', ...part, '-i', src, '-vn', '-map_metadata', '-1', '-ac', '1', '-ar', '16000', '-c:a', 'aac', '-b:a', '32k', '-f', 'ipod', out];
  async function spoken({ tmp, ext, size }) {
    if (!(await hasFfmpeg())) { fs.unlink(tmp, () => {}); throw new Refuse(Sx('SayThisServerCannotReadRecordings', "This server cannot read recordings"), 503); }
    const out = tmp + '.say', r = await run(sayOnly(tmp, out), 900000), st = r.ok ? await fs.promises.stat(out).catch(() => null) : null; fs.unlink(tmp, () => {});
    if (!st || !st.size) { fs.unlink(out, () => {}); throw new Refuse(Sx('SayThereIsNoSoundInThatFile', "There is no sound in that file")); } if (st.size > LIMIT.audio) { fs.unlink(out, () => {}); throw new Refuse(Sx('SayThatRecordingIsTooLong', "That recording is too long"), 413); }
    return { tmp: out, ext: 'm4a', size: st.size };
  }
  // Remove camera metadata before hashing, whether the picture is kept openly or sealed.
  async function cleanPhoto(tmp, ext) {
    const raw = await fs.promises.readFile(tmp), clean = CLEAN[ext] ? CLEAN[ext](raw) : raw;
    if (clean !== raw) await fs.promises.writeFile(tmp, clean);
    return clean;
  }
  async function store(got, base, sealing) {
    let { tmp, ext, size } = got;
    if (kindOf(ext)[0] === 'audio') ({ tmp, size } = await soundOnly(tmp, ext, size));
    if (sealing) {
      let sealedTmp = '';
      try {
        const [kind, type] = kindOf(ext);
        if (kind === 'photo') size = (await cleanPhoto(tmp, ext)).length;
        const sha = await hashOf(tmp), blind = sealing.name(sha), name = 's' + blind + '.' + ext;
        sealedTmp = tmp + '.sealed';
        await pipeline(fs.createReadStream(tmp), crypto.createCipheriv('aes-256-ctr', sealing.key(blind), ivAt(0)), fs.createWriteStream(sealedTmp, { mode: 0o600 }));      // (one that breaks off anywhere is refused, and nobody waits for it)
        await keep(sealedTmp, name, 'application/octet-stream', size);
        return { ok: true, url: base + '/' + name, kind, type, bytes: size, name, sha: blind, sealed: true, wide: 0, high: 0 };
      } catch (e) {
        if (e instanceof Refuse) throw e;
        log('[media] a sealed file was not kept: ' + (e.name || 'Error'));
        throw new Refuse(Sx('SayTheFileCouldNotBeKeptTryAgain61r9', "The file could not be kept. Try again"), 502);
      } finally { fs.unlink(tmp, () => {}); if (sealedTmp) fs.unlink(sealedTmp, () => {}); }
    }
    try {
      const [kind, type] = KINDS[ext];
      let wide = 0, high = 0, length = 0;
      if (kind === 'photo') { const clean = await cleanPhoto(tmp, ext); size = clean.length; [wide, high] = sizeOf(clean, ext); }
      else ({ wide, high, length } = await measure(tmp));
      const sha = await hashOf(tmp), name = sha + '.' + ext;
      await keep(tmp, name, type, size);
      const url = await isOpen(name) ? publicUrl(name) : base + '/' + name;
      return { ok: true, url, kind, type, bytes: size, name, sha, wide, high, length };
    } catch (e) {
      if (e instanceof Refuse) throw e;
      log('[media] not kept: ' + (e.name || 'Error') + (e.$metadata ? ' (' + e.$metadata.httpStatusCode + ')' : ''));
      throw new Refuse(/AccessDenied|Forbidden/.test(e.name) ? Sx('SayTheFileStoreRefusedTheUploadTheServersAWSKey0owk', "The file store refused the upload. The server's AWS key is not allowed to write to the bucket") : Sx('SayTheFileCouldNotBeKeptTryAgain61r9', "The file could not be kept. Try again"), 502);
    } finally { fs.unlink(tmp, () => {}); }
  }

  // GET /media/s<name>: a sealed file, opened for a reader the server has already let through. A part of it may be asked for
  // (a player reads a video in pieces): it is read from the store as it is kept and opened from that point on.
  // { size, type, start, end, stream } or null.
  async function openSealedFile(name, range, key) {
    const m = SEALED_NAME.exec(name || '');
    if (!isOn() || !m) return null;
    const type = kindOf(m[2])[1];
    let size;
    if (dir) { const st = await fs.promises.stat(path.join(dir, name)).catch(() => null); if (!st) return null; size = st.size; }
    else {
      const { HeadObjectCommand } = require('@aws-sdk/client-s3');
      try { size = Number((await client().send(new HeadObjectCommand({ Bucket: at().bucket, Key: prefix + name }))).ContentLength); } catch (e) { return null; }
    }
    let start = 0, end = size - 1;
    const r = /^bytes=(\d*)-(\d*)$/.exec(range || '');
    if (r && (r[1] || r[2])) { if (r[1]) { start = Number(r[1]); if (r[2]) end = Math.min(Number(r[2]), size - 1); } else { start = Math.max(0, size - Number(r[2])); } }
    if (start > end || start >= size) return { size, type, bad: true };
    const from = start - (start % 16), skip = start - from;      // the store is read from the start of the 16-byte block the part begins in
    let raw;
    if (dir) raw = fs.createReadStream(path.join(dir, name), { start: from, end });
    else { const { GetObjectCommand } = require('@aws-sdk/client-s3'); raw = (await client().send(new GetObjectCommand({ Bucket: at().bucket, Key: prefix + name, Range: 'bytes=' + from + '-' + end }))).Body; }
    const decipher = crypto.createDecipheriv('aes-256-ctr', key(m[1]), ivAt(from / 16));
    let dropped = 0;
    const { Transform } = require('stream');
    const cut = new Transform({ transform(chunk, enc, done) { if (dropped < skip) { const n = Math.min(skip - dropped, chunk.length); dropped += n; chunk = chunk.subarray(n); } done(null, chunk); } });
    raw.on('error', e => cut.destroy(e));
    return { size, type, start, end, stream: raw.pipe(decipher).pipe(cut), ranged: !!r };
  }

  // GET /media/<name>: where a file kept in a closed bucket (or, in development, a local folder) is read from.
  async function where(name) {
    if (!isOn() || !NAME.test(name)) return null;
    if (dir) { const file = path.join(dir, name); return fs.existsSync(file) ? { file, type: KINDS[name.split('.')[1]][1] } : null; }
    if (opened()) return { to: publicUrl(name), age: 86400 };
    const { GetObjectCommand } = require('@aws-sdk/client-s3'), { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
    return { to: await getSignedUrl(client(), new GetObjectCommand({ Bucket: at().bucket, Key: prefix + name }), { expiresIn: 3600 }), age: 3000 };
  }

  // Files that are no intent's: the locked copies of Mench (apps/7880109.js). They lie in the same bucket, outside the folder whose files are handed to
  // everyone; where the key may write only inside that folder, they go there, locked as they are and under a name nobody can guess.
  let room = '';
  const gone = e => !!(e && e.$metadata && (e.$metadata.httpStatusCode === 404 || e.$metadata.httpStatusCode === 403));
  const inRooms = async work => { try { return await work(room); } catch (e) { if (!gone(e)) throw e; const other = room ? '' : prefix; if (other === room) throw e; const r = await work(other); room = other; return r; } };
  const apart = {
    on: isOn,
    async put(name, bytes) {
      if (dir) { const to = path.join(dir, name); await fs.promises.mkdir(path.dirname(to), { recursive: true }); return fs.promises.writeFile(to, bytes, { mode: 0o600 }); }
      const { PutObjectCommand } = require('@aws-sdk/client-s3'); await inRooms(at$ => client().send(new PutObjectCommand({ Bucket: at().bucket, Key: at$ + name, Body: bytes, ContentType: 'application/octet-stream' })));
    },
    async get(name) {
      if (dir) return fs.promises.readFile(path.join(dir, name)).catch(() => null);
      const { GetObjectCommand } = require('@aws-sdk/client-s3');
      try { return await inRooms(async at$ => Buffer.from(await (await client().send(new GetObjectCommand({ Bucket: at().bucket, Key: at$ + name }))).Body.transformToByteArray())); } catch (e) { if (gone(e)) return null; throw e; }
    },
    async size(name) {
      if (dir) return ((await fs.promises.stat(path.join(dir, name)).catch(() => null)) || { size: -1 }).size;
      const { HeadObjectCommand } = require('@aws-sdk/client-s3');
      try { return await inRooms(async at$ => Number((await client().send(new HeadObjectCommand({ Bucket: at().bucket, Key: at$ + name }))).ContentLength)); } catch (e) { if (gone(e)) return -1; throw e; }
    },
    async drop(name) { await (dir ? fs.promises.rm(path.join(dir, name), { force: true }) : inRooms(at$ => away(at$ + name)).catch(shut)); },
    // is this file handed to anybody who asks for its address? (null: that could not be asked)
    async handed(name) { if (dir) return false; const s = at(); try { return (await fetch('https://' + s.bucket + '.s3.' + s.region + '.amazonaws.com/' + room + name, { method: 'HEAD' })).status === 200; } catch (e) { return null; } }
  };

  // A file taken away for good, where whoever sent it is erased (apps/7663199.erase.js). One that is not there any more is as good as gone. The key of the bucket has to be
  // allowed it: where it is not, that is said, and nothing its owner said of it is blanked before it is
  const away = async key => { const { DeleteObjectCommand } = require('@aws-sdk/client-s3'); await client().send(new DeleteObjectCommand({ Bucket: at().bucket, Key: key })); };
  const shut = e => { throw /AccessDenied|Forbidden/.test(e.name + ' ' + e.Code) ? new Error(Sx('SayTheFileStoreLetsNothingBeDeletedGiveTheUserO1ntx', "The file store lets nothing be deleted: give the user of its key s3:DeleteObject on the bucket")) : e; };
  async function drop(name) {
    if (!NAME.test(name) && !SEALED_NAME.test(name)) return;
    if (!isOn()) throw new Error(none());
    await (dir ? fs.promises.rm(path.join(dir, name), { force: true }) : away(prefix + name).catch(shut));
  }
  // Does it take a file away again, as it has to for whoever is erased, and for a copy of Mench that is too old? '' where it does, else why not
  const DOT = Buffer.from('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64'), none = () => Sx('SayNoBucketIsConnectedSoNoFileCanBeDeleted2dcv', "No bucket is connected, so no file can be deleted");
  const undeletable = async () => (isOn() ? apart.put('copies/trial', DOT).then(() => apart.drop('copies/trial')).then(() => '', e => e.message || e.name) : none());

  // The bytes of a file, by the address an entity that stands for it holds: for an AI that is shown what an intent shows. A file
  // kept here is read from where it is kept (a local folder, or the bucket with the server's own key); any other address
  // is read from the web. Nothing larger than `most` bytes is read: such a file answers { big: true } and its size.
  async function read(url, most) {
    url = String(url || '');
    const m = /([0-9a-f]{64}\.(jpg|png|gif|webp|mp4|mov|webm|weba|m4a|ogg))(?:[?#].*)?$/.exec(url), ext = m ? m[2] : (/\.(jpe?g|png|gif|webp|mp4|mov|webm|weba|m4a|ogg)(?:[?#].*)?$/i.exec(url) || [])[1];
    const kind = ext ? KINDS[ext.toLowerCase().replace('jpeg', 'jpg')] : null;
    try {
      if (m && dir) {
        const file = path.join(dir, m[1]), st = await fs.promises.stat(file).catch(() => null);
        if (st) return st.size > most ? { big: true, size: st.size, type: kind[1] } : { bytes: await fs.promises.readFile(file), type: kind[1], ext: m[2] };
      }
      if (m && cloud()) {
        const { GetObjectCommand } = require('@aws-sdk/client-s3');
        const got = await client().send(new GetObjectCommand({ Bucket: at().bucket, Key: prefix + m[1] }));
        if (Number(got.ContentLength || 0) > most) { got.Body.destroy && got.Body.destroy(); return { big: true, size: Number(got.ContentLength), type: kind[1] }; }
        return { bytes: Buffer.from(await got.Body.transformToByteArray()), type: kind[1], ext: m[2] };
      }
      if (!/^https:\/\//.test(url)) return null;
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30000) });
      if (!res.ok) return null;
      const said = Number(res.headers.get('content-length') || 0);
      if (said > most) { res.body && res.body.cancel && res.body.cancel(); return { big: true, size: said, type: kind ? kind[1] : '' }; }
      const parts = []; let size = 0;
      for await (const chunk of res.body) { size += chunk.length; if (size > most) return { big: true, size, type: kind ? kind[1] : '' }; parts.push(chunk); }
      const bytes = Buffer.concat(parts), real = sniff(bytes);
      return real && KINDS[real] ? { bytes, type: KINDS[real][1], ext: real } : null;
    } catch (e) { log('[media] a file could not be read for an AI: ' + (e.name || 'Error')); return null; }
  }

  // ffmpeg, where the server has it: a photo made smaller, and still frames from a video, for an AI that cannot take the
  // file as it is. Where it is missing, both answer null and the AI is told what it is not shown.
  let ffmpeg = null;
  const run = (args, ms) => new Promise(done => require('child_process').execFile('ffmpeg', args, { timeout: ms, maxBuffer: 4 * MB }, (e, out, err) => done({ ok: !e, err: String(err || '') })));
  async function hasFfmpeg() { if (ffmpeg === null) ffmpeg = (await run(['-hide_banner', '-version'], 5000)).ok; return ffmpeg; }
  async function scratch(bytes, ext, work) {
    const base = path.join(os.tmpdir(), 'mench-ai-' + crypto.randomBytes(8).toString('hex')), src = base + '.' + ext;
    await fs.promises.writeFile(src, bytes, { mode: 0o600 });
    try { return await work(src, base); } finally { fs.promises.readdir(os.tmpdir()).then(names => names.filter(n => n.startsWith(path.basename(base))).forEach(n => fs.unlink(path.join(os.tmpdir(), n), () => {}))).catch(() => {}); }
  }
  // How long a film or a sound is, in seconds, and how wide and high a film is as it is shown: what ffmpeg says of the file, where the server has it. Zeros where it has not, or says nothing
  const measured = said => { const d = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(said), v = /Stream #[^\n]*Video:[^\n]*?[ ,](\d{2,5})x(\d{2,5})[ ,\n]/.exec(said), turned = /rotation of -?(?:90|270)(?:\.0+)? degrees|rotate\s*:\s*(?:90|270)\b/.test(said);
    const [w, h] = v ? [Number(v[1]), Number(v[2])] : [0, 0]; return { length: d ? Math.round((Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3])) * 100) / 100 : 0, wide: turned ? h : w, high: turned ? w : h }; };
  async function measure(file) { return (await hasFfmpeg()) ? measured((await run(['-hide_banner', '-i', file], 15000)).err) : { length: 0, wide: 0, high: 0 }; }
  // How many bytes a file that is kept here is, by its name: 0 where it is not there, or cannot be asked
  async function weighs(name) {
    if (!isOn() || !NAME.test(name || '')) return 0;
    if (dir) return ((await fs.promises.stat(path.join(dir, name)).catch(() => null)) || { size: 0 }).size;
    const { HeadObjectCommand } = require('@aws-sdk/client-s3');
    try { return Number((await client().send(new HeadObjectCommand({ Bucket: at().bucket, Key: prefix + name }))).ContentLength) || 0; } catch (e) { return 0; }
  }
  // a photo as a JPEG no wider or taller than `side` pixels
  async function shrink(bytes, ext, side = 1568) {
    if (!(await hasFfmpeg())) return null;
    return scratch(bytes, ext, async (src, base) => {
      const out = base + '.out.jpg', r = await run(['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-frames:v', '1', '-vf', `scale='min(${side},iw)':'min(${side},ih)':force_original_aspect_ratio=decrease`, '-q:v', '4', out], 30000);
      return r.ok ? fs.promises.readFile(out).catch(() => null) : null;
    });
  }
  // up to `count` frames spread over a video, as JPEGs, each with the second it was taken at
  async function frames(bytes, ext, count = 6, side = 768) {
    if (!(await hasFfmpeg())) return null;
    return scratch(bytes, ext, async (src, base) => {
      const probe = await run(['-hide_banner', '-i', src], 15000), d = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(probe.err);
      const length = d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : 0, out = [];
      const at = length > 0 ? [...Array(count).keys()].map(i => Math.min(length - 0.05, (length * (i + 0.5)) / count)) : [0];
      for (const [i, t] of at.entries()) {
        const file = base + '.f' + i + '.jpg', r = await run(['-hide_banner', '-loglevel', 'error', '-y', '-ss', t.toFixed(2), '-i', src, '-frames:v', '1', '-vf', `scale='min(${side},iw)':-2`, '-q:v', '5', file], 30000);
        const jpg = r.ok ? await fs.promises.readFile(file).catch(() => null) : null;
        if (jpg && jpg.length) out.push({ at: t, bytes: jpg });
      }
      return out.length ? { length, frames: out } : null;
    });
  }

  // A recording in pieces no longer than `most` seconds, for an AI that puts sound into words: { length, pieces: [{ at: the second it begins at, bytes, type }] }, cut where nobody speaks. null where there is no ffmpeg, or nothing to hear
  async function pieces(bytes, ext, most) {
    if (!(await hasFfmpeg())) return null;
    return scratch(bytes, ext, async (src, base) => {
      const { length } = measured((await run(['-hide_banner', '-i', src], 15000)).err); if (!length) return null;
      const quiet = length > most ? quietIn((await run(['-hide_banner', '-nostats', '-i', src, '-vn', '-af', 'silencedetect=noise=-32dB:d=0.35', '-f', 'null', '-'], 600000)).err) : [], at = cutsOf(length, quiet, most), out = [];
      for (const [i, from] of at.entries()) { const file = base + '.p' + i + '.m4a', r = await run(sayOnly(src, file, ['-ss', from.toFixed(2), '-t', ((at[i + 1] || length) - from).toFixed(2)]), 300000), b = r.ok ? await fs.promises.readFile(file).catch(() => null) : null; if (!b || !b.length) return null; out.push({ at: from, bytes: b, type: 'audio/mp4' }); }
      return { length, pieces: out };
    });
  }

  // At start: can this server write to the bucket, and does the bucket hand files out? Said once in the log, so whoever
  // runs the site knows before a member finds out. The file it writes is a one-pixel picture, kept like any other.
  // What that try came to, for whoever asks afterwards (Mench Tests): { ok: true | false | null (not tried yet), at, where, why, off, keeps: why nothing can be deleted }.
  const tried = { ok: null, at: null, where: '', why: '', off: '', keeps: '' };
  async function check() {
    hasFfmpeg().then(yes => log('[media] ffmpeg ' + (yes ? 'is here: an AI that cannot watch a video is shown frames of it' : 'is not on this server: an AI that cannot watch a video is told it is there')));
    Object.assign(tried, { ok: null, at: null, where: '', why: '', off: '', keeps: '' });
    if (!cloud()) { if (dir) Object.assign(tried, { ok: true, at: new Date().toISOString(), where: Sx('SayALocalFolder1z0y', "a local folder") }); else tried.off = Sx('SayNoAmazonWebServicesConnectionWithAFileBucket44f7', "no {Amazon Web Services} {connection} with a file bucket serves this {site}"); return void log('[media] ' + (dir ? 'development: files are kept in a local folder' : 'uploads are off: no AWS connection with a bucket serves the site')); }
    const { bucket, region, via } = at();
    tried.where = bucket + ' (' + region + '), through @' + via;
    const dot = DOT, name = crypto.createHash('sha256').update(dot).digest('hex') + '.gif';
    const tmp = path.join(os.tmpdir(), 'mench-up-check-' + process.pid);
    try {
      await fs.promises.writeFile(tmp, dot);
      await keep(tmp, name, 'image/gif', dot.length);
      await isOpen(name);
      Object.assign(tried, { ok: true, at: new Date().toISOString(), why: '' });
      log('[media] uploads are ready: ' + bucket + ' (' + region + '), folder ' + (prefix || '/') + ', through the connection @' + via);
    } catch (e) { Object.assign(tried, { ok: false, at: new Date().toISOString(), why: (e.name || 'Error') + (e.$metadata ? ' (' + e.$metadata.httpStatusCode + ')' : '') });
      log('[media] uploads will fail: ' + (e.name || 'Error') + (e.$metadata ? ' (' + e.$metadata.httpStatusCode + ')' : '') + ' writing to ' + bucket + ' in ' + region); }
    finally { fs.unlink(tmp, () => {}); }
    if (tried.ok) tried.keeps = await undeletable(); if (tried.keeps) log('[media] ' + tried.keeps);
  }

  // where the bucket's files are read from ('' where there is none): an address in an intent that begins so is Mench's own
  const home = () => (at() ? publicUrl('') : '');
  return { get on() { return isOn(); }, apart, drop, undeletable, namesIn, home, take, takeBytes, takeSealed, takeData, DATA, saysKept, openSealedFile, SEALED_NAME, where, check, tried: () => ({ ...tried }), read, shrink, frames, pieces, hasFfmpeg, measured, weighs, Refuse, LIMIT, KINDS, sniff, sizeOf, cleanJpeg, cleanPng, cleanWebp, NAME };
};
Object.assign(module.exports, { quietIn, cutsOf });
