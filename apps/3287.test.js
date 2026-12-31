// Which language a text is written in, told here with no service asked (apps/3287.js). Run: node apps/3287.test.js. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), lang = require('./3287'), skills = require('../skills'), said = require('../theirwords.test.json').TellALanguageByItsSmallWords;
// the code each language is listed with on Mench: those the standard calls by the same name, and Farsi, which it calls Persian
const names = new Intl.DisplayNames(['en'], { type: 'language' }), AZ = [...'abcdefghijklmnopqrstuvwxyz'], CODE = new Map([['Farsi', 'fa'], ...AZ.flatMap(a => AZ.map(b => [names.of(a + b), a + b]))].reverse());
const codes = new Map([...Object.entries(said.refs).map(([h, [id]]) => [id, CODE.get(h)]), [3630, 'vi']]), detect = text => lang.detect(text, codes);
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

test('a text in Latin letters is told by its small words', () => {
  for (const [code, text] of Object.entries({
    en: 'The keys are in the box by the door, and you can check in at any time after four.',
    fr: 'Les clés sont dans la boîte près de la porte, et vous pouvez arriver quand vous voulez après seize heures.',
    es: 'Las llaves están en la caja junto a la puerta, y ustedes pueden llegar cuando quieran después de las cuatro.',
    de: 'Die Schlüssel sind in der Box neben der Tür, und ihr könnt nach vier Uhr kommen, wann ihr möchtet, aber nicht früher.',
    it: 'Le chiavi sono nella scatola accanto alla porta, e potete arrivare quando volete dopo le quattro, ma non prima.',
    pt: 'As chaves estão na caixa ao lado da porta, e vocês podem chegar quando quiserem depois das quatro, mas não antes.',
    nl: 'De sleutels liggen in het kastje naast de deur, en je kunt na vier uur komen, maar niet eerder, omdat er nog wordt schoongemaakt.',
    sv: 'Nycklarna ligger i skåpet vid dörren, och ni kan komma när ni vill efter klockan fyra, men inte innan det är städat.',
    fi: 'Avaimet ovat laatikossa oven vieressä, ja voitte tulla milloin vain kello neljän jälkeen, mutta ei ennen, koska siellä vielä siivotaan.',
    pl: 'Klucze są w skrzynce obok drzwi i możecie przyjechać kiedy chcecie po czwartej, ale nie wcześniej, bo jest tam jeszcze sprzątanie, które już trwa.',
    tr: 'Anahtarlar kapının yanındaki kutuda ve saat dörtten sonra gelebilirsiniz, ama daha önce değil, çünkü temizlik için biraz zaman gerekiyor.',
    id: 'Kunci ada di dalam kotak di samping pintu, dan Anda bisa datang setelah jam empat, tetapi tidak sebelum itu karena rumah sudah harus dibersihkan.',
    hu: 'A kulcsok az ajtó melletti dobozban vannak, és négy óra után jöhettek, de nem korábban, mert még takarítanak, és az eltart egy óráig is.'
  })) assert.strictEqual(detect(text), code, code + ': ' + detect(text));
});
test('a text in other letters is told by those', () => {
  assert.deepStrictEqual(['کلیدها در جعبه کنار در است و می‌توانید بعد از ساعت چهار بیایید', 'المفاتيح في الصندوق بجانب الباب', 'Ключи лежат в коробке у двери, приходите после четырёх', '鍵はドアの横の箱に入っています', '钥匙在门边的盒子里', '열쇠는 문 옆 상자에 있습니다', 'Τα κλειδιά είναι στο κουτί'].map(detect),
    ['fa', 'ar', 'ru', 'ja', 'zh', 'ko', 'el']);
});
test('of languages that share their letters, one with letters of its own is told by those, and the first line of the kind is what a text is taken to be in when nothing else tells', () => {
  assert.deepStrictEqual(['یہ گھر بہت اچھا ہے اور چابی دروازے کے پاس ہے', 'これはとても良い家です。鍵は箱の中にあります', '钥匙在门旁边的盒子里，您可以在四点以后到达', 'המפתחות נמצאים בקופסה ליד הדלת', 'चाबियाँ दरवाज़े के पास डिब्बे में हैं', 'กุญแจอยู่ในกล่องข้างประตู'].map(detect), ['ur', 'ja', 'zh', 'he', 'hi', 'th']);
  assert.strictEqual(lang.detect('المفاتيح في الصندوق بجانب الباب', new Map()), null, 'a language Mench does not list has no code, and is not told');
});
test('it is careful: too little of a text, code, addresses and names tell nothing, and an English one with foreign names in it is English', () => {
  for (const t of ['Bonjour', 'OK', '', null, 'https://example.com/le/la/les/des/une', '```\nles des une est dans pour\n```', '@Claude\n@MENCH']) assert.strictEqual(detect(t), null, String(t));
  assert.strictEqual(detect('We are going to the Café de la Paix and then to the Place des Vosges, if it is not too late.'), 'en');
});
test('a language is told from the day its line is written on Mench, and no longer once it is taken off', () => {
  const vi = 'Chìa khóa ở trong hộp cạnh cửa và bạn có thể đến sau bốn giờ, nhưng không được sớm hơn vì nhà chưa được dọn xong.', refs = said.refs;
  assert.strictEqual(detect(vi), null);
  skills.put('TellALanguageByItsSmallWords', said.words + '\na text is in @Vietnamese: và, của, là, không, được, có, thể, trong, nhưng, vì, chưa, ở', { ...refs, Vietnamese: [3630, 'Vietnamese'] }); assert.strictEqual(detect(vi), 'vi');
  skills.put('TellALanguageByItsSmallWords', 'a text is in @English: the, and, is, are, to, of\nthe letters are those of @Greek: Greek', { English: [3504, 'English'], Greek: [3542, 'Greek'] }); assert.deepStrictEqual([detect(vi), detect('Les clés sont dans la boîte près de la porte, et vous pouvez arriver quand vous voulez.'), detect('The keys are in the box and the door is open to all of you.')], [null, null, 'en']);
});
console.log(process.exitCode ? 'lang: some tests failed' : 'lang: ' + passed + ' tests passed');
