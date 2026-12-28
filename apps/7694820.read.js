// @ts-check
// App 7694820 on mench.com: Knowledge (@Knowledge). A file that lies at a service a member connected, read on the server as their browser reads one they add (apps/7694820.browser.js).
// What Mench is, in full: https://mench.com/about
//
// Taking the words out of a large file is seconds of work, and nobody who opens a page may wait for that: it is done in a thread of its own, one file at a time. A file that takes longer, or
// holds more once it is unpacked, than it may is given up: it is one this does not read, and the server goes on.
'use strict';
const threads = require('worker_threads'), given = threads.workerData;
const MOST = require('../numbers')({ ms: ['SecondsAFileMayTakeToRead', 1000], inflated: ['LargestFileUnpackedInMB', 1048576] });

if (!threads.isMainThread && given && given.knowledge) {      // the thread: one file, and it ends
  const reader = require('./7694820.browser.js'), lib = require('./7663199.browser.js'), tell = r => /** @type {any} */ (threads.parentPort).postMessage(r); reader.MOST.inflated = given.inflated;
  reader.read(Object.assign(new Blob([given.bytes]), { name: given.name }), lib).then(r => tell({ text: r.text, why: r.why }), () => tell({ text: '', why: 'kind' }));
}

let last = Promise.resolve();
/** The words of a file: { text, why }, `why` as the reader says it ('scan', 'locked', 'kind'...), or 'long' for one that was given up @param {string} name @param {Uint8Array} bytes @returns {Promise<{ text: string, why: string }>} */
module.exports = (name, bytes) => {
  const work = last.then(() => new Promise(done => {
    const t = new threads.Worker(__filename, { workerData: { knowledge: true, name, bytes, inflated: MOST.inflated }, resourceLimits: { maxOldGenerationSizeMb: 512 } });
    const end = (/** @type {any} */ r) => { clearTimeout(late); t.removeAllListeners(); t.on('error', () => {}); t.terminate().catch(() => {}); done(r && typeof r.text === 'string' ? r : { text: '', why: 'long' }); }, late = setTimeout(end, MOST.ms);
    t.once('message', end); t.once('error', end); t.once('exit', end);
  }));
  last = work.catch(() => {}); return work;
};
