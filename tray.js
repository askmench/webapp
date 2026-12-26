// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names an entity, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     entities   { handle, name, cover, bio, under: [[the handle of the entity it stands under, its place there, what that link says]], named }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other
     links     [the entity it stands under, the entity, its place, what the link says]: two entities the ledger holds already
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by what it names.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
  ],
  /** @type {any[][]} */ links: [
    ['AIUsage', 'AnswerCutShort']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'TellALanguageByItsSmallWords', title: "Tell which language a text is in by its small words, so it is found by whoever reads that language", when: "When {an intent} is published that names no language, and when a guest writes a message.", refs: ['Languages'], words: `Each line stands for one language that is written in Latin letters, and has the words a sentence of it cannot do without, with a comma between them. A word that English has too is left out of the others, so that an English text is never taken for another language. A language with no line here is not told by its words, and what is written in it is left as it is: a line of its own is enough for it to be told.

A text in other letters (Persian, Chinese, Russian) is told by those, and needs no line.

a text is in @@English: the, and, is, are, was, were, be, been, being, of, to, in, for, on, with, at, by, from, as, that, this, it, its, an, or, but, not, have, has, had, do, does, did, will, would, can, could, should, you, your, we, our, they, their, he, she, his, her, my, me, so, if, when, what, which, who, how, there, here, about, into, than, then, them, these, those
a text is in @@French: le, la, les, des, et, une, un, du, de, que, qui, pas, dans, ce, il, elle, nous, vous, je, ne, sur, avec, au, aux, se, sont, mais, ou, où, très, être, avoir, cette, ces, comme, fait, pour, est, suis, nos, votre, notre, leur, leurs, chez, aussi, alors, donc, quand
a text is in @@Spanish: el, la, los, las, y, una, un, del, mi, mis, tu, le, les, de, que, por, para, se, su, al, como, más, pero, ya, este, porque, esta, cuando, muy, sobre, también, hasta, hay, donde, desde, nos, eso, ellos, esto, qué, yo, él, nada, está, están, son, ser, tiene, somos, nuestro, nuestra, usted, ustedes
a text is in @@German: der, das, und, ist, nicht, ein, eine, ich, zu, von, sich, auf, für, dem, sie, auch, als, wie, nach, bei, aus, wir, oder, aber, wenn, noch, nur, sind, kann, zum, zur, über, sehr, wird, werden, haben, einen, einer, dass, mir, mich, unser, unsere, euch
a text is in @@Italian: il, la, le, gli, di, da, per, tra, un, una, nel, al, ed, ci, mi, ti, è, non, che, si, se, più, anche, questo, questa, sono, ho, hanno, essere, fatto, molto, tutti, dove, quando, perché, della, del, nella, alla, sul, degli, delle, nostro, nostra, siamo
a text is in @@Portuguese: os, um, uma, da, das, na, nas, por, para, não, que, se, é, mais, mas, como, foi, ao, ele, ela, seu, sua, ou, quando, muito, já, eu, também, só, pelo, pela, até, isso, entre, depois, sem, mesmo, você, essa, meu, minha, são, está, nosso, nossa
a text is in @@Dutch: het, een, ik, dat, zijn, je, niet, aan, voor, maar, wat, mijn, dit, ze, zich, bij, ook, mij, uit, naar, heb, heeft, hebben, deze, nog, zal, zij, geen, omdat, iets, worden, veel, meer, moet, kan, dus, alles, onder, hier, altijd, wordt, kunnen, ons, zelf, tegen, niets, andere, onze
a text is in @@Swedish: och, att, det, som, på, är, av, för, med, till, inte, ett, han, jag, sig, från, när, säger, hon, också, efter, eller, där, vid, mot, ska, skulle, kommer, får, finns, vara, hade, alla, andra, mycket, här, sedan, över, bara, blir, även, vad, vill, våra
a text is in @@Danish: og, jeg, det, ikke, til, er, som, på, med, han, af, der, mig, sig, et, havde, hun, fra, dem, hvor, eller, hvad, skal, selv, alle, vil, bliver, noget, når, efter, skulle, denne, dette, også, dig, anden, hende, meget, mod, disse, hvis, nogle, blev, mange, vores
a text is in @@Norwegian: og, jeg, det, ikke, til, er, som, på, med, han, av, der, meg, seg, et, hadde, hun, fra, dem, hvor, eller, hva, skal, selv, alle, vil, blir, noe, når, etter, skulle, denne, dette, også, deg, annen, henne, mye, mot, disse, hvis, noen, ble, mange, våre
a text is in @@Finnish: ja, on, ei, se, että, oli, hän, mutta, ovat, kun, olen, niin, tämä, minä, sinä, mitä, kuin, myös, jos, vain, nyt, sitten, vielä, tai, joka, kanssa, mukaan, olla, ole, olisi, hänen, sen, sitä, siitä, tässä, hyvin, kaikki, koska
a text is in @@Polish: nie, się, że, jest, jak, ale, tak, już, był, czy, tylko, przez, są, jego, jej, tym, może, być, dla, ten, tego, bardzo, kiedy, mnie, który, która, gdzie, też, oraz, albo
a text is in @@Turkish: ve, bir, bu, için, ile, çok, ama, ben, sen, biz, var, yok, gibi, daha, kadar, sonra, değil, her, şey, olan, olarak, veya, çünkü, nasıl, neden
a text is in @@Indonesian: yang, ini, itu, dengan, untuk, tidak, dari, dalam, akan, pada, juga, saya, karena, ada, mereka, sudah, atau, kami, kita, bisa, oleh, lebih, telah, anda, dia, seperti, hanya, banyak, harus, sangat, apa, bagi, saat
a text is in @@Romanian: și, în, care, să, este, mai, din, pentru, că, se, ce, sau, dar, lui, sunt, prin, după, fost, dacă, acest, această, foarte, când, unde, cum
a text is in @@Czech: že, jako, ale, už, tak, jsem, jsou, nebo, jeho, jen, být, když, byl, pro, při, aby, ještě, který, která, které, jejich, také, může, není
a text is in @@Hungarian: az, és, hogy, nem, egy, ez, én, meg, volt, már, csak, ha, mint, van, még, vagy, azt, lesz, nagyon, itt, ott, mert, akkor, minden, amikor, amely, kell` },
    { key: 'SuggestAnIconForAName', title: "Suggest an icon for a thing by its name, so nobody starts without a picture", when: "When somebody types the name of {a new entity}, of a new {space} or their own, and no emoji is called that.", refs: ['NewSource'], words: `Each line is one icon, by the name Font Awesome has for it, and the words of a name that ask for it. The first word of a name that stands on a line decides. An icon that is missing is added as a line of its own.

The words are said with a comma between them: a/b stands for either word, [a] for a word that may be missing, a* for every word that begins so. The first line has the words that say nothing of how a thing looks: they are passed over while the name has any other.

no picture: the, and, for, with, our, your, my, of, a, an, to, in, on, at, by, team, space, inc, ltd, llc, co, club

house: house/houses, home/homes, host/hosts
building: building/buildings, property/properties, apartment/apartments, condo/condos
city: city/cities, town/towns
campground: campground/campgrounds, camp/camps, festival/festivals
tent: tent/tents
tree: tree/trees
leaf: leaf/leaves
seedling: seedling/seedlings, garden/gardens, plant/plants
sun: sun
moon: moon
star: star/stars
fire: fire/fires
water: water
bolt: bolt
snowflake: snowflake/snowflakes, snow
mountain: mountain/mountains
umbrella-beach: beach/beaches, umbrella/umbrellas
music: music
guitar: guitar/guitars
headphones: headphones
microphone: microphone/microphones
film: film/films, video/videos, movie/movies
camera: camera/cameras, photo/photos
image: image/images, picture/pictures
palette: palette, art
paintbrush: paintbrush, design
book: book/books
graduation-cap: graduation, learn/learning, cap
school: school/schools, class/classes
pen: pen/pens
code: code, dev, software
laptop: laptop/laptops
robot: robot/robots, ai
microchip: microchip/microchips, tech
server: server/servers
database: database/databases
briefcase: briefcase/briefcases
chart-line: chart/charts, line, finance, sales
money-bill: money, bill/bills
coins: coin/coins
wallet: wallet/wallets
credit-card: credit, card/cards
store: store/stores, shop/shops
cart-shopping: cart/carts, shopping
gift: gift/gifts
tag: tag/tags
truck: truck/trucks
car: car/cars
bicycle: bicycle/bicycles, bike/bikes
plane: plane/planes, travel, trip/trips
ship: ship/ships
train: train/trains
rocket: rocket/rockets
globe: globe
map: map/maps
compass: compass
utensils: utensils, food, kitchen/kitchens, restaurant/restaurants
mug-hot: mug/mugs, hot, cafe/cafes, coffee
pizza-slice: pizza, slice
burger: burger/burgers
wine-glass: wine/wines, glass/glasses
cake-candles: cake/cakes, candles, party/parties
heart: heart/hearts
hand-holding-heart: hand/hands, holding
users: users, crew, friends, team
user: user
people-group: people, group/groups, community, family/families
child: child/children/kids
baby: baby/babies
paw: paw/paws, pet/pets
dog: dog/dogs
cat: cat/cats
horse: horse/horses
fish: fish
dove: dove/doves
hospital: hospital/hospitals
stethoscope: stethoscope, health, doctor/doctors
pills: pill/pills
dumbbell: dumbbell/dumbbells, gym/gyms, fitness
futbol: futbol, soccer, sport/sports
basketball: basketball
gamepad: gamepad, game/games
dice: dice
trophy: trophy/trophies
medal: medal/medals
flag: flag/flags
calendar: calendar/calendars
clock: clock/clocks
bell: bell/bells
envelope: envelope/envelopes, mail
phone: phone/phones
comments: comments, chat/chats
bullhorn: bullhorn
newspaper: newspaper/newspapers, news
scale-balanced: scale, balanced, law
gavel: gavel, legal
shield: shield/shields, security
lock: lock/locks
key: key/keys, rental/rentals
wrench: wrench/wrenches
hammer: hammer/hammers
screwdriver-wrench: screwdriver, repair/repairs, maintenance
broom: broom, clean/cleaning/cleaner/cleaners
soap: soap
bed: bed/beds, hotel/hotels
couch: couch/couches
church: church/churches
mosque: mosque/mosques
synagogue: synagogue/synagogues
landmark: landmark/landmarks
flask: flask, science, research
atom: atom/atoms
dna: dna
brain: brain/brains
lightbulb: lightbulb/lightbulbs, idea/ideas
puzzle-piece: puzzle/puzzles, piece/pieces
list-check: list/lists, check, tasks, todo
folder: folder/folders
box: box/boxes
warehouse: warehouse/warehouses
industry: industry
tractor: tractor/tractors, farm/farms
recycle: recycle` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
