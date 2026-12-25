// Which language a text is written in, worked out here, with no service asked: the two-letter code ("fr", "fa"), or
// null when it cannot be told. It is careful rather than keen: an intent is given a language other than English only when
// there is enough of it to tell and the reading is clear, since a wrong language on an intent is worse than none.
//
// A text in another script (Persian, Chinese, Russian) is told by its letters. A text in Latin letters is told by its
// small words (le, und, que), and needs a few of them, with the detector agreeing. Lines that open with a reference, addresses, code and names after @ or # are not
// read: they say what an intent is wired to, not what language it speaks.
'use strict';

let tiny = null;
try { tiny = require('tinyld'); } catch (e) { /* the detector is not installed: only scripts are told apart */ }

const SCRIPTS = [['arab', /\p{Script=Arabic}/gu], ['han', /\p{Script=Han}/gu], ['kana', /[\p{Script=Hiragana}\p{Script=Katakana}]/gu], ['hang', /\p{Script=Hangul}/gu], ['cyrl', /\p{Script=Cyrillic}/gu],
  ['hebr', /\p{Script=Hebrew}/gu], ['grek', /\p{Script=Greek}/gu], ['thai', /\p{Script=Thai}/gu], ['deva', /\p{Script=Devanagari}/gu], ['latn', /\p{Script=Latin}/gu]];
// the languages each script is used for (the detector's answer is taken only if it is one of them), and the one assumed when the detector has none
const OF = { arab: ['fa', 'ar', 'ur', 'ps', 'ku', 'sd', 'ug'], han: ['zh', 'ja'], kana: ['ja'], hang: ['ko'], cyrl: ['ru', 'uk', 'bg', 'sr', 'be', 'mk', 'kk', 'ky', 'mn', 'tg', 'tt'],
  hebr: ['he', 'yi'], grek: ['el'], thai: ['th'], deva: ['hi', 'mr', 'ne', 'sa'] };
const ELSE = { arab: 'ar', han: 'zh', kana: 'ja', hang: 'ko', cyrl: 'ru', hebr: 'he', grek: 'el', thai: 'th', deva: 'hi' };

// what of a text is read: not code, not a line that opens with a reference, not addresses or names
function prose(text) {
  let fence = false;
  return String(text || '').split('\n').filter(l => { if (/^\s*(```|~~~)/.test(l)) { fence = !fence; return false; } return !fence && !/^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/.test(l); })
    .join('\n').replace(/https?:\/\/\S+/g, ' ').replace(/\S+@\S+\.\S+/g, ' ').replace(/(^|[^\p{L}\p{N}])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+/gu, '$1 ').replace(/`[^`]*`/g, ' ').slice(0, 4000);
}

// The small words of each language written in Latin letters that this can tell: the ones a sentence cannot do without.
// Words that English also uses (die, was, sin, come, men, door) are left out, so an English text never counts as another
// language by accident. A language not listed here is not told from its words, and its intents are left as they are.
const SMALL = {
  en: 'the and is are was were be been being of to in for on with at by from as that this it its an or but not have has had do does did will would can could should you your we our they their he she his her my me so if when what which who how there here about into than then them these those',
  fr: 'le la les des et une un du de que qui pas dans ce il elle nous vous je ne sur avec au aux se sont mais ou où très être avoir cette ces comme fait pour est suis nos votre notre leur leurs chez aussi alors donc quand',
  es: 'el la los las y una un del mi mis tu le les de que por para se su al como más pero ya este porque esta cuando muy sobre también hasta hay donde desde nos eso ellos esto qué yo él nada está están son ser tiene somos nuestro nuestra usted ustedes',
  de: 'der das und ist nicht ein eine ich zu von sich auf für dem sie auch als wie nach bei aus wir oder aber wenn noch nur sind kann zum zur über sehr wird werden haben einen einer dass mir mich unser unsere euch',
  it: 'il la le gli di da per tra un una nel al ed ci mi ti è non che si se più anche questo questa sono ho hanno essere fatto molto tutti dove quando perché della del nella alla sul degli delle nostro nostra siamo',
  pt: 'os um uma da das na nas por para não que se é mais mas como foi ao ele ela seu sua ou quando muito já eu também só pelo pela até isso entre depois sem mesmo você essa meu minha são está nosso nossa',
  nl: 'het een ik dat zijn je niet aan voor maar wat mijn dit ze zich bij ook mij uit naar heb heeft hebben deze nog zal zij geen omdat iets worden veel meer moet kan dus alles onder hier altijd wordt kunnen ons zelf tegen niets andere onze',
  sv: 'och att det som på är av för med till inte ett han jag sig från när säger hon också efter eller där vid mot ska skulle kommer får finns vara hade alla andra mycket här sedan över bara blir även vad vill våra',
  da: 'og jeg det ikke til er som på med han af der mig sig et havde hun fra dem hvor eller hvad skal selv alle vil bliver noget når efter skulle denne dette også dig anden hende meget mod disse hvis nogle blev mange vores',
  no: 'og jeg det ikke til er som på med han av der meg seg et hadde hun fra dem hvor eller hva skal selv alle vil blir noe når etter skulle denne dette også deg annen henne mye mot disse hvis noen ble mange våre',
  fi: 'ja on ei se että oli hän mutta ovat kun olen niin tämä minä sinä mitä kuin myös jos vain nyt sitten vielä tai joka kanssa mukaan olla ole olisi hänen sen sitä siitä tässä hyvin kaikki koska',
  pl: 'nie się że jest jak ale tak już był czy tylko przez są jego jej tym może być dla ten tego bardzo kiedy mnie który która gdzie też oraz albo',
  tr: 've bir bu için ile çok ama ben sen biz var yok gibi daha kadar sonra değil her şey olan olarak veya çünkü nasıl neden',
  id: 'yang ini itu dengan untuk tidak dari dalam akan pada juga saya karena ada mereka sudah atau kami kita bisa oleh lebih telah anda dia seperti hanya banyak harus sangat apa bagi saat',
  ro: 'și în care să este mai din pentru că se ce sau dar lui sunt prin după fost dacă acest această foarte când unde cum',
  cs: 'že jako ale už tak jsem jsou nebo jeho jen být když byl pro při aby ještě který která které jejich také může není',
  hu: 'az és hogy nem egy ez én meg volt már csak ha mint van még vagy azt lesz nagyon itt ott mert akkor minden amikor amely kell'
};
const WORDS = Object.fromEntries(Object.entries(SMALL).map(([k, v]) => [k, new Set(v.split(' '))]));

function detect(text) {
  const t = prose(text), count = {};
  let letters = 0;
  for (const [name, re] of SCRIPTS) { count[name] = (t.match(re) || []).length; letters += count[name]; }
  if (letters < 4) return null;
  const [top] = Object.entries(count).sort((a, b) => b[1] - a[1]);
  let guess = []; try { guess = tiny ? tiny.detectAll(t) : []; } catch (e) { /* read without it */ }
  if (top[0] !== 'latn') {
    if (top[1] < letters * 0.5 || top[1] < 4) return null;                               // a few foreign words inside another script: not told
    if (top[0] === 'han' && count.kana >= 2) return 'ja';                                 // Japanese writes with both
    if (top[0] === 'arab') { if (/[ٹڈڑںے]/.test(t)) return 'ur'; if (/[پچژگکی]/.test(t)) return 'fa'; }      // letters Urdu has and Arabic lacks; then those Persian has
    const fit = guess.find(g => OF[top[0]].includes(g.lang));
    return fit ? fit.lang : ELSE[top[0]];
  }
  if (count.latn < letters * 0.7) return null;
  const words = (t.toLowerCase().match(/\p{L}+/gu) || []);
  if (words.length < 5 || count.latn < 24) return null;                                  // too little to tell one Latin-letter language from another
  const hits = Object.entries(WORDS).map(([lang, set]) => [lang, words.filter(w => set.has(w)).length]).sort((a, b) => b[1] - a[1]);
  const en = hits.find(h => h[0] === 'en')[1], [best, next] = hits.filter(h => h[0] !== 'en');
  if (en >= best[1]) return en >= 2 ? 'en' : null;
  // clearly not English: enough of another language's small words, and at least twice English's
  if (best[1] < 3 || best[1] < words.length * 0.12 || best[1] < en * 2 + 1) return null;
  // which one: languages that share small words (Spanish and French, Danish and Norwegian) come close, and the detector
  // settles it. Without it, only a language that is alone at the top is told.
  const close = hits.filter(h => h[0] !== 'en' && h[1] >= best[1] * 0.7).map(h => h[0]), named = g => g.lang === 'nb' ? 'no' : g.lang;
  const by = guess.slice(0, 3).map(named).find(l => close.includes(l));
  return by || (!guess.length && best[1] > next[1] ? best[0] : null);
}

module.exports = { detect, prose };
