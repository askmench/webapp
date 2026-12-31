// App 20144 on mench.com: Google Drive. The documents in one folder of it, for Knowledge (apps/7694820.step.js), which keeps them in step. What Mench is: https://mench.com/about
//
//   which         the folder whose address its member gave, and the folders in it. What lies in no folder of these is never asked for
//   a document    what somebody wrote to be read. A document of Google's comes as Markdown, a presentation as its words, a spreadsheet as the file Excel reads; a PDF, a file of Word, Excel or
//                 PowerPoint, a page and a text as they are, and their words are taken out as Knowledge does (apps/7694820.read.js)
//   its path      the names of the folders it lies in, and its own. Of two with one path, the later one says besides how its ID ends
//   its mark      another one when its words may be others: from what its bytes come to, or from when it was changed last
//   where it stands   what all paths and marks come to. Google says of a whole Drive that something in it changed, and never of one folder, so the list is asked for each time: a request for each few
//                 folders
//
// Read from Google's reference (developers.google.com/workspace/drive/api/reference/rest/v3):
//   GET /files?q=('a' in parents or 'b' in parents) and trashed = false     { nextPageToken, files: [{ id, name, mimeType, modifiedTime, md5Checksum, size, parents, capabilities: { canDownload } }] }
//   GET /files/{id}?fields=id,name,mimeType,trashed,driveId                 a shared drive's own folder has the drive's ID: GET /drives/{id} says its name
//   GET /files/{id}/export?mimeType=                                        a document, a presentation or a spreadsheet of Google's as another kind of file, of 10 MB at the most
//   GET /files/{id}?alt=media                                               any other file, as it is
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const crypto = require('crypto'), { PmsError } = require('./43017'), readFile = require('./7694820.read');
const MOST = require('../numbers')({ folders: 'FoldersOfADriveLookedIn', file: ['LargestFileOfAFolderInMB', 1048576], every: ['MinutesBetweenLooksAtAFolder', 60000] });
const BASE = 'https://www.googleapis.com/drive/v3', SCOPE = 'https://www.googleapis.com/auth/drive.readonly', AT_ONCE = 25, N = Number;
const GOOGLES = 'application/vnd.google-apps.', OFFICE = 'application/vnd.openxmlformats-officedocument.', EXCEL = OFFICE + 'spreadsheetml.sheet', FOLDER = GOOGLES + 'folder', OPEN = 'application/octet-stream';
const AS = { [GOOGLES + 'document']: 'text/markdown', [GOOGLES + 'presentation']: 'text/plain', [GOOGLES + 'spreadsheet']: EXCEL }, FILES = ['application/pdf', OFFICE + 'wordprocessingml.document', EXCEL, OFFICE + 'presentationml.presentation'], WRITTEN = /\.(md|markdown|mdown|txt|rst|adoc|org|csv|tsv|html?|pdf|docx|xlsx|pptx)$/i;

const KINDS = [FOLDER, ...Object.keys(AS), ...FILES, OPEN].map(k => "mimeType = '" + k + "'").join(' or ');

// the folder an address leads to, or an ID typed alone. The whole of a Drive is its own first folder
const folderOf = v => { const s = String(v || '').trim(), m = /^https:\/\/drive\.google\.com\/(?:drive\/(?:mobile\/)?(?:u\/\d+\/)?(?:mobile\/)?folders\/([A-Za-z0-9_-]{10,})|drive\/(?:u\/\d+\/)?(my-drive)\b|(?:open|folderview)\?(?:[^#]*&)?id=([A-Za-z0-9_-]{10,}))/.exec(s) || /^()()([A-Za-z0-9_-]{15,})$/.exec(s); return m ? (m[2] ? 'root' : m[1] || m[3]) : ''; };
const nameOf = v => String(v || '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\//g, '-').replace(/\s+/g, ' ').trim().slice(0, 150) || '-';
const isDocument = f => !!AS[f.mimeType] || (N(f.size) > 0 && N(f.size) <= MOST.file && (f.capabilities || {}).canDownload !== false && (FILES.includes(f.mimeType) || ((/^text\//.test(f.mimeType) || f.mimeType === OPEN) && WRITTEN.test(f.name))));
const print = (...words) => crypto.createHash('sha256').update(words.join('\n')).digest('hex'), markOf = f => print(f.id, f.md5Checksum || f.modifiedTime).slice(0, 16);
/** What Google's Markdown holds besides the words: the pictures, written out whole at its end, and a stroke before each sign that could mean something @param {any} text */
const cleaned = text => String(text || '').replace(/^\uFEFF/, '').replace(/^\[[^\]\n]+\]:[ \t]*<?data:[^\n]*$/gm, '').replace(/!\[([^\]\n]*)\](?:\[[^\]\n]*\]|\(<?data:[^)\n]*\))/g, '$1').replace(/\\([\\`*_{}[\]()+\-.!~>|=<&$#])/g, (m, c, at, all) => (c === '#' && (!at || all[at - 1] === '\n') ? m : c));

/** The way to one folder of a member's: `line` is how Google is asked for them (apps/12193.js), `id` the folder. Each is asked for once while this one is held @param {{ ask: any, bytes: any }} line @param {string} id */
module.exports = (line, id) => {
  const both = { supportsAllDrives: true }; let itself = null, held = null;
  const folder = () => itself = itself || (async () => {
    let f; try { f = await line.ask('/files/' + encodeURIComponent(id), { fields: 'id,name,mimeType,trashed,driveId', ...both }); } catch (e) { if (e instanceof PmsError && e.kind === 'missing') f = null; else throw e; }
    if (!f || f.trashed || f.mimeType !== FOLDER) throw new PmsError(Sx('SayGoogleFoundNoFolderAtThatAddressForTheAccoun2zio', "{Google} found no folder at that address for the account you signed in with"), { kind: 'missing' });
    const drive = f.driveId && f.driveId === f.id ? await line.ask('/drives/' + encodeURIComponent(f.id), { fields: 'name' }).catch(() => null) : null; return { id: String(f.id), title: nameOf((drive && drive.name) || f.name), drive: f.driveId ? String(f.driveId) : '' };
  })().catch(e => { itself = null; throw e; });
  // every document in it: { files: [{ path, mark, id, as, size }], cut, at }. `cut`: it holds more folders than are looked in
  const docs = () => held = held || (async () => {
    const top = await folder(), under = new Map([[top.id, '']]), found = []; let level = [top.id], cut = false;
    while (level.length) {
      const next = [];
      for (let i = 0; i < level.length; i += AT_ONCE) for (let page = ''; ;) {
        const r = await line.ask('/files', { q: '(' + level.slice(i, i + AT_ONCE).map(x => "'" + x + "' in parents").join(' or ') + ') and trashed = false and (' + KINDS + " or mimeType contains 'text/')", fields: 'nextPageToken,files(id,name,mimeType,modifiedTime,md5Checksum,size,parents,capabilities/canDownload)', pageSize: 1000, pageToken: page, includeItemsFromAllDrives: true, ...both, ...(top.drive ? { corpora: 'drive', driveId: top.drive } : {}) });
        for (const f of (r && r.files) || []) { const at = (f.parents || []).find(p => under.has(p)); if (at === undefined || under.has(f.id)) continue; const path = under.get(at) + nameOf(f.name);
          if (f.mimeType === FOLDER) { if (under.size >= MOST.folders) cut = true; else { under.set(f.id, path + '/'); next.push(f.id); } } else if (isDocument(f)) found.push({ path, id: String(f.id), as: f.mimeType, mark: markOf(f), size: 0 }); }
        page = (r && r.nextPageToken) || ''; if (!page) break;
      }
      level = next;
    }
    const seen = new Set(), files = found.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.id < b.id ? -1 : 1)).map(f => { const path = seen.has(f.path) ? f.path + ' (' + f.id.slice(-6) + ')' : f.path; seen.add(path); return { ...f, path }; });
    return { files, cut, at: print(top.title, ...files.map(f => f.path + '\n' + f.mark)) };
  })().catch(e => { held = null; throw e; });
  // the words of one, or null for one that holds none this reads: a scan, a file that is locked or too large, one that is gone or that its owner lets nobody download
  async function words(f) {
    const get = (how, query) => line.bytes('/files/' + encodeURIComponent(f.id) + how, query, MOST.file).catch(e => { if (e instanceof PmsError && (e.kind === 'large' || e.kind === 'missing' || e.status === 403)) return null; throw e; });
    const as = AS[f.as], file = as ? (await get('/export', { mimeType: as })) || (as === 'text/markdown' ? await get('/export', { mimeType: 'text/plain' }) : null) : await get('', { alt: 'media', ...both });      // (a document whose pictures make it too large to be handed over still has its words)
    if (!file) return null; if (as && as !== EXCEL) return cleaned(file.toString('utf8'));
    const name = f.path.split('/').pop() || '', got = await readFile(as === EXCEL ? name + '.xlsx' : name, file); return got.why ? null : got.text;
  }
  return { folder, docs, words };
};
/* What Knowledge asks of a connection that holds documents (apps/7694820.step.js). A folder is one whole: it has no branches */
module.exports.documents = { kind: 'PMSFolders', whole: true, every: () => MOST.every, at: async c => (await c.docs()).at, list: c => c.docs(), read: (c, t, f) => c.words(f) };
Object.assign(module.exports, { BASE, SCOPE, folderOf, nameOf, isDocument, markOf, cleaned });
