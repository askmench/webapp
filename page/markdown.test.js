// https://mench.com/@5736771 Intent
// Markdown in the words of an intent (page/markdown.js, and rich in page/intents.js): what is shown of it, what stays as it was typed, and that nothing typed is ever read as HTML.
// Run: node page/markdown.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), src = read('intents.js'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stubs = { esc, ME: null, LEGEND: {}, H: s => s, MEDIA: /^https:\/\/pics\.example\/\S+$/, picOurs: () => true, isVideo: () => false, picWaits: () => '', mediaBlock: g => '<figure>' + g.length + '</figure>', turnedIn() {}, dueLine: () => /^@DueDate\b/i, low: s => String(s).toLowerCase(), n: String,
  Hx: (h, t) => t, icon: k => '<i>' + k + '</i>', limitSay: () => '', opensTo: () => true, plainly: String, fieldOf: (real, name) => name === 'Price' ? {} : null, fieldLine: (at, F, name, v) => '<p class="field">' + at + ' = ' + esc(v) + '</p>',
  embedsIn: (line, real, E, shown) => [...line.matchAll(/(^|\s)#(Inside[A-Za-z]*)/g)].filter(m => !shown.has(m[2])).map(m => (shown.add(m[2]), { hashtag: m[2] })), embedBlock: (e, line) => '<div class="emb">' + (line || '') + '[' + e.hashtag + ']</div>', embAllBar: () => '<nav>all</nav>', embSteps: () => '', embAlone: () => false, embName: () => '' };
const meant = read('meant.js'), code = meant.slice(meant.indexOf('  const MEANT = ')) + read('markdown.js') + cut('  const REF_AT = ', '  /* The words of an intent as a page shows them') + cut('  function webIn(', '  // An intent\'s text, with every reference') + cut('  function rich(', '  const via = ') + ' return { rich, titleOf, shortOf, meantText };';
const { rich, titleOf, shortOf, meantText } = new Function(...Object.keys(stubs), code)(...Object.values(stubs));
const show = (t, mode, known) => rich(t, known, [], mode).html;
let passed = 0; const is = (t, html, mode) => { assert.strictEqual(show(t, mode), html, t); passed++; };
const stays = t => { assert.strictEqual(show(t, undefined, []), '<p>' + esc(t) + '</p>', t); passed++; };

// words
is('**bold**, *slanted*, ~~gone~~ and `code`', '<p><strong>bold</strong>, <em>slanted</em>, <del>gone</del> and <code class="mkc">code</code></p>');
is('***both*** and __bold__ and _slanted_ (**in** brackets), **two** **times**', '<p><strong><em>both</em></strong> and <strong>bold</strong> and <em>slanted</em> (<strong>in</strong> brackets), <strong>two</strong> <strong>times</strong></p>');
is('**bold with *slanted* in it**', '<p><strong>bold with <em>slanted</em> in it</strong></p>');
is('a \\*star\\* and \\# as typed', '<p>a *star* and # as typed</p>');
for (const t of ['5*3*2 is 30', 'my_file_name and _draft_v2', 'a star * alone * here', 'half **open', '* ', 'call *67', '***-***-1234', '2 ** 3 ** 4', 'C:\\new\\folder', 'a ~ b ~ c', '[not a link] (really)', '10% off_ _now']) stays(t);
is('no marks in `**code**` or in https://a.example/x_y_z*1*', '<p>no marks in <code class="mkc">**code**</code> or in <a class="web" href="https://a.example/x_y_z*1*" rel="noopener nofollow" target="_blank">a.example/x_y_z*1*</a></p>');
// links: to the web in a tab of its own, to this site in this one, and to nothing else
is('[the **menu**](https://a.example/m?a=1&b=2) and [about](/about)', '<p><a class="web" href="https://a.example/m?a=1&amp;b=2" rel="noopener nofollow" target="_blank">the <strong>menu</strong></a> and <a class="web" href="/about">about</a></p>');
stays('[press](javascript:alert(1))'); stays('[press](//evil.example)'); stays('[press](data:text/html,x)');
// the two signs keep their meaning
assert.match(show('see **now** #Plan and _@Ann', undefined, ['#Plan', '@Ann']), /<strong>now<\/strong> <a class="tag ref" href="\/Plan">#Plan<\/a> and <a class="at ref" href="\/@Ann">_@Ann<\/a>/); passed++;
const ann = (mark = '') => '<a class="at ref" href="/@Ann">' + mark + '@Ann</a>';
is('**@Ann** and (_said_)', '<p><strong>' + ann() + '</strong> and (<em>said</em>)</p>');
is('_@Ann_, *@Ann and you*, ~~@Ann~~ and _@Ann', '<p><em>' + ann() + '</em>, <em>' + ann() + ' and you</em>, <del>' + ann() + '</del> and ' + ann('_') + '</p>');
stays('@Annë and @Ann名'); assert.strictEqual(show('@Annë and @Ann', undefined, ['@Ann']), '<p>@Annë and ' + ann() + '</p>'); passed++;
// the page draws the names the server found, and no other (engine/mench.js)
{ const M = require('../engine/mench'), known = ['@Ann', '@Bob', '@Cy', '@Crew', '@Zo', '@Slack', '@Slack.ann', '#Parking', '#M'], drawn = t => [...titleOf({ title: t, known }).matchAll(/ ref" href="[^"]*">([^<]*)<\/a>/g)].map(m => m[1]), read = t => M.tokenize(t)[0].segs.filter(s => s.ref).map(s => s.prefix + s.sign + s.name);
  for (const t of ['Ask @Ann about #Parking.', '_@Ann', '_@Ann_', '**@Ann** writes', '__@Ann__ ***#Parking***', '~~@Ann~~ ~@Ann', '*@Ann and *@Bob', '*@Ann* and *@Bob*', '_@Ann and Bob_', '- +#Parking', ';@Crew ,@Ann', '(**@Ann**) [@Bob] {"@Cy"}', "@Ann's _@Slack.ann_ @Slack.ann", 'x @Ann @Bob', '@Annさん and @Bob에게']) { assert.ok(read(t).length, t); assert.deepStrictEqual(drawn(t), read(t), t); passed++; }
  for (const t of ['@Zoë #Müller @Annе', '**;@Ann**', 'ann@mench.com https://x.com/@Ann', '# Heading', '@Ann_b', 'x**@Ann**', '`@Ann`']) { assert.deepStrictEqual([drawn(t), read(t)], [[], []], t); passed++; } }
// nothing typed is HTML
is('**<img src=x onerror=alert(1)>** `<b>` [<i>](https://a.example/"x)', '<p><strong>&lt;img src=x onerror=alert(1)&gt;</strong> <code class="mkc">&lt;b&gt;</code> [&lt;i&gt;](<a class="web" href="https://a.example/&quot;x" rel="noopener nofollow" target="_blank">a.example/&quot;x</a>)</p>');
is('a \u00010\u0002 *b*', '<p>a 0 <em>b</em></p>');
// headings, lines, quotes
is('# Weekly plan\n### Monday ##\nwords\n---\n> said\n> twice', '<h3 class="mkh top">Weekly plan</h3><h4 class="mkh">Monday</h4><p>words</p><hr class="mkr"><blockquote class="mkq"><p>said</p><p>twice</p></blockquote>');
stays('#1 of all'); stays('--'); stays('2026. A year');
// lists: bullets, numbers as they were typed, boxes, one in another, a line that goes on under its entry, and what ends one
is('- one\n- **two**\n\n3. three\n4) four', '<ul class="mkl"><li>one</li><li><strong>two</strong></li></ul><p></p><ol class="mkl"><li value="3">three</li><li value="4">four</li></ol>');
is('- a\n  - b\n    - c\n  - d\n- e', '<ul class="mkl"><li>a<ul class="mkl"><li>b<ul class="mkl"><li>c</li></ul></li><li>d</li></ul></li><li>e</li></ul>');
is('1. a\n   goes on\n   - b\n2. c\nafter', '<ol class="mkl"><li value="1">a<br>goes on<ul class="mkl"><li>b</li></ul></li><li value="2">c</li></ol><p>after</p>');
is('- a\n1. b', '<ul class="mkl"><li>a</li></ul><ol class="mkl"><li value="1">b</li></ol>');
is('- [ ] to do\n- [x] done', '<ul class="mkl"><li class="box"><span class="mkbox" role="img" aria-label="Not ticked"></span>to do</li><li class="box"><span class="mkbox" role="img" aria-label="Ticked"><i>check</i></span>done</li></ul>');
// a table, and code as it was typed; a block that is never closed is none
// a chart: a table in a block of its own, each number with a bar on the scale of its column
const chart = show('Airbnb leaves the most.\n```chart\n| Channel | Left in CAD | Share | Since |\n|---|---|---|---|\n| **Airbnb** | 2650.5 | 60% | 2026-07 |\n| Vrbo | -883.5 | 15% | 2026-08 |\n| Direct |  | 0% | <b> |\n```\nend');
assert.match(chart, /^<p>Airbnb leaves the most.<\/p><figure class="mkchart"><div class="mktable" tabindex="0"><table><thead><tr><th scope="col">Channel<\/th><th scope="col" class="n">Left in CAD<\/th><th scope="col" class="n">Share<\/th><th scope="col">Since<\/th><\/tr><\/thead>/); passed++;
assert.ok(chart.includes('<th scope="row"><strong>Airbnb</strong></th><td class="n"><span><i style="left:25.0%;width:75.0%"></i></span><b>2,650.5</b></td><td class="n"><span><i style="left:0.0%;width:100.0%"></i></span><b>60%</b></td><td>2026-07</td>'), chart); assert.ok(chart.includes('<i class="under" style="left:0.0%;width:25.0%"></i></span><b>-883.5</b>'), 'what is under nothing goes the other way');
assert.ok(chart.includes('<th scope="row">Direct</th><td class="n"></td>') && chart.includes('<td>&lt;b&gt;</td>') && chart.endsWith('</tbody></table></div></figure><p>end</p>'), chart); passed += 2;
for (const t of ['| a | b |\n|---|---|\n| x | words |', 'a line', '| a | b |\n| x | 1 |\n| y | 2 |', '| a | b |\n|---|---|\n| x | 0 |']) is('```chart\n' + t + '\n```', '<pre class="mkcode"><code>' + t + '</code></pre>');
is('```chart.js\n| a | b |\n|---|---|\n| x | 1 |\n```', '<pre class="mkcode"><code>| a | b |\n|---|---|\n| x | 1 |</code></pre>');
is('| a | b |\n|---|--:|\n| **1** | 2 |\nend', '<div class="mktable" tabindex="0"><table><thead><tr><th>a</th><th class="end">b</th></tr></thead><tbody><tr><td><strong>1</strong></td><td class="end">2</td></tr></tbody></table></div><p>end</p>');
is('```js\n**x** @Ann\n- <b>\n```\nend', '<pre class="mkcode"><code>**x** @Ann\n- &lt;b&gt;</code></pre><p>end</p>'); stays('a | b'); assert.strictEqual(show('```\n**x**'), '<p>```</p><p><strong>x</strong></p>'); passed++;
// beside it a field, a photo and an intent inside are what they were, and stand where they were written
assert.strictEqual(show('- a\nhttps://pics.example/1.jpg\n- b\n@Price 5', undefined, ['@Price']), '<ul class="mkl"><li>a</li></ul><figure>1</figure><ul class="mkl"><li>b</li></ul><p class="field"><a class="at ref" href="/@Price">@Price</a> = 5</p>'); passed++;
const inside = rich('Read\n- #InsideA\n- then #InsideB\n#InsideC', undefined, [], undefined, null, { p: {}, how: 'open' });
assert.strictEqual(inside.html.replace(/<a class="tag ref" href="[^"]*">(#\w+)<\/a>/g, '$1'), '<p>Read</p><nav>all</nav><ul class="mkl"><li><div class="emb">#InsideA[InsideA]</div></li><li>then #InsideB<div class="emb">[InsideB]</div></li></ul><div class="emb">#InsideC[InsideC]</div>'); passed++;
// in a chat a line is somebody's own way of writing: words and lists alone
is('# 5 is broken\n> yes\n---\n- *a*', '<p># 5 is broken</p><p>&gt; yes</p><p>---</p><ul class="mkl"><li><em>a</em></li></ul>', 'chat');
// a walk leaves out the lines that only wire an intent: one reference or several, and a marked one with what follows it
is('Hello @Ann\n@Ann\n@Ann @Bob\n+@Ann until noon\n@Ann knows', '<p>Hello ' + ann() + '</p><p>' + ann() + ' knows</p>', true);
// a title typed as a heading is a title, and a preview is never cut inside a pair of marks, nor inside a block of code
assert.strictEqual(titleOf({ title: '# Weekly **plan** #', text: '', hashtag: 'X' }), 'Weekly <strong>plan</strong>'); passed++;
const long = 'word '.repeat(20) + '**these are bold words** and more ' + 'word '.repeat(20); assert.strictEqual(shortOf(long, 110).text, ('word '.repeat(20)).trim() + '…'); passed++;
assert.ok(shortOf('a\n```\n' + 'line\n'.repeat(60) + '```\nend', 100).text.endsWith('…\n```')); passed++;
// in a list a title is one line of plain words (bare in publish.js): the marks go, and nothing else does
{ const { bare } = require('../publish'); for (const [t, says] of [['# Weekly **plan** #', 'Weekly plan'], ['**Urgent:** call _Ann_ about `x`', 'Urgent: call Ann about x'], ['[the menu](https://a.example/x) now', 'the menu now'], ['**bold *in* it**', 'bold in it'], ...['***-***-1234', '5*3*2 a_b_c', '_@Ann runs it', '#Plan first', 'plain'].map(x => [x, x])]) { assert.strictEqual(bare(t), says); passed++; } }
// long lines with many marks are read at once
{ const t = Date.now(); show('*a _b ~~c `d [e '.repeat(4000)); show(('| a '.repeat(400) + '\n').repeat(2)); assert.ok(Date.now() - t < 1500, 'it took ' + (Date.now() - t) + ' ms'); passed++; }
// the words an entity stands for are its link, and the line that says so is not shown (page/meant.js)
const means = (h, w) => '<a class="at ref ownw" href="/@' + h + '">' + w + '</a>';
is('Ask Genie about Booking.com & Genie\n@TalkToGenie "Genie"\n@Bookingcom "Booking.com"', '<p>Ask ' + means('TalkToGenie', 'Genie') + ' about ' + means('Bookingcom', 'Booking.com') + ' &amp; Genie</p>');
is('We sold **R&D Labs** and Labs.\n@RD "R&D Labs"', '<p>We sold <strong>' + means('RD', 'R&amp;D Labs') + '</strong> and Labs.</p>'); is('- On Airbnb\n- Not Airbnbs, @Ann\n@Airbnb "Airbnb"', '<ul class="mkl"><li>On ' + means('Airbnb', 'Airbnb') + '</li><li>Not Airbnbs, ' + ann() + '</li></ul>');
is('Airbnbs only\n@Airbnb "Airbnb"', '<p>Airbnbs only</p><p><a class="at ref" href="/@Airbnb">@Airbnb</a> &quot;Airbnb&quot;</p>'); assert.strictEqual(show('On Airbnb\n@Nobody "Airbnb"', undefined, ['@Airbnb']), '<p>On Airbnb</p><p>@Nobody &quot;Airbnb&quot;</p>', 'a name nobody has is no link'); passed++;
is('Price of it\n@Price "Price"', '<p>' + means('Price', 'Price') + ' of it</p>'); is('see `Airbnb`, https://a.example/Airbnb, @Ann and Airbnb\n\n@Airbnb "Airbnb"', '<p>see <code class="mkc">Airbnb</code>, <a class="web" href="https://a.example/Airbnb" rel="noopener nofollow" target="_blank">a.example/Airbnb</a>, ' + ann() + ' and ' + means('Airbnb', 'Airbnb') + '</p>');
is('_Airbnb_ in Canada, Airbnb Canada\n@AirbnbCanada "Airbnb Canada"\n@Canada "Canada"\n@Airbnb "Airbnb"', '<p><em>' + means('Airbnb', 'Airbnb') + '</em> in ' + means('Canada', 'Canada') + ', ' + means('AirbnbCanada', 'Airbnb Canada') + '</p>');
is('Airbnb only\n@Ann "said it"', '<p>Airbnb only</p>', true);      // (a walk, a form and a home page leave such a line out)
// and a title has its own: they are not said again in the words under it
const p1 = { title: 'Ask Airbnb', text: 'Airbnb in Canada\n@Airbnb "Airbnb"\n@Canada "Canada"', hashtag: 'x' }; assert.strictEqual(titleOf(p1), 'Ask ' + means('Airbnb', 'Airbnb')); assert.strictEqual(rich(meantText(p1)).html, '<p>Airbnb in ' + means('Canada', 'Canada') + '</p>'); assert.strictEqual(meantText({ title: 'Ask Airbnb', text: '@Airbnb "Airbnb"' }), ''); assert.strictEqual(titleOf({ title: 'Ask Airbnb', text: '' }), 'Ask Airbnb'); passed += 4;
console.log('Markdown in an intent: ' + passed + ' checks passed');
