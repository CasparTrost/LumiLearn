/**
 * What the pictures are called: one picture, one name, in German and in
 * English. The data of the games keeps its German names ("der Hund"), and in
 * the English app every one of them goes through enName():
 *
 *   enName('der Hund')      'dog'
 *   enName('Eiswürfel')     'ice cube'
 *   named('Hund')           'Hund' in the German app, 'Dog' in the English one
 *
 * The recording of a name is wort/<slug> (wort/hund, wort/ice-cube). All of
 * them are recorded; a name that is missing here throws in the tests
 * (tests/unit/en).
 */
import { EN } from '../lang.js'

export const slugOf = w => w.toLowerCase()
  .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const NAMES = {
  // animals
  hund: 'dog', katze: 'cat', fisch: 'fish', schmetterling: 'butterfly', frosch: 'frog', kuh: 'cow', schwein: 'pig', schaf: 'sheep', huhn: 'chicken',
  hahn: 'rooster', pinguin: 'penguin', eule: 'owl', biene: 'bee', schildkroete: 'turtle', elefant: 'elephant', loewe: 'lion', tiger: 'tiger', affe: 'monkey',
  hase: 'rabbit', maus: 'mouse', ente: 'duck', kueken: 'chick', schnecke: 'snail', igel: 'hedgehog', pferd: 'horse', giraffe: 'giraffe', fuchs: 'fox',
  panda: 'panda', koala: 'koala', ziege: 'goat', esel: 'donkey', truthahn: 'turkey', gans: 'goose', schwan: 'swan', baer: 'bear', wolf: 'wolf', zebra: 'zebra',
  krokodil: 'crocodile', gorilla: 'gorilla', kaenguru: 'kangaroo', schlange: 'snake', wal: 'whale', hai: 'shark', delfin: 'dolphin', nashorn: 'rhino',
  nilpferd: 'hippo', kamel: 'camel', ameise: 'ant', kaefer: 'ladybug', marienkaefer: 'ladybug', raupe: 'caterpillar', spinne: 'spider', hamster: 'hamster',
  eichhoernchen: 'squirrel', fledermaus: 'bat', einhorn: 'unicorn', drache: 'dragon', dino: 'dinosaur', 'langhals-dino': 'dinosaur', 't-rex': 'T-Rex',
  oktopus: 'octopus', krabbe: 'crab', papagei: 'parrot', pfau: 'peacock', otter: 'otter',
  // food
  apfel: 'apple', banane: 'banana', erdbeere: 'strawberry', traube: 'grapes', birne: 'pear', kirsche: 'cherries', moehre: 'carrot', pizza: 'pizza',
  eis: 'ice cream', keks: 'cookie', brezel: 'pretzel', zitrone: 'lemon', gurke: 'cucumber', tomate: 'tomato', ei: 'egg', brot: 'bread', kuchen: 'cake',
  melone: 'watermelon', kaese: 'cheese', hoernchen: 'croissant', hamburger: 'hamburger', waffel: 'waffle', nudeln: 'spaghetti', orange: 'orange',
  pfirsich: 'peach', ananas: 'pineapple', kiwi: 'kiwi', heidelbeere: 'blueberries', brokkoli: 'broccoli', paprika: 'pepper', kartoffel: 'potato',
  zwiebel: 'onion', salat: 'lettuce', aubergine: 'eggplant', knoblauch: 'garlic', schokolade: 'chocolate', bonbon: 'candy', donut: 'donut',
  toertchen: 'cupcake', lutscher: 'lollipop', lolli: 'lollipop', honig: 'honey', mais: 'corn', pilz: 'mushroom',
  // things that go
  auto: 'car', lok: 'train', zug: 'train', flugzeug: 'airplane', rakete: 'rocket', hubschrauber: 'helicopter', fahrrad: 'bicycle', segelboot: 'boat',
  traktor: 'tractor', bus: 'bus', roller: 'scooter', taxi: 'taxi', schiff: 'ship', feuerwehr: 'fire truck', feuerwehrauto: 'fire truck', krankenwagen: 'ambulance',
  boot: 'boat', ufo: 'UFO',
  // things
  luftballon: 'balloon', ball: 'ball', teddy: 'teddy bear', stern: 'star', mond: 'moon', schirm: 'umbrella', schluessel: 'key', gitarre: 'guitar',
  trommel: 'drum', trompete: 'trumpet', krone: 'crown', haus: 'house', wuerfel: 'dice', 'jo-jo': 'yo-yo', drachen: 'kite', 'drachen-zum-steigen': 'kite', puzzle: 'puzzle',
  puzzleteil: 'puzzle piece', roboter: 'robot', kreis: 'circle', volleyball: 'volleyball', muenze: 'coin', uhr: 'clock', viereck: 'square', paket: 'box',
  ziegelstein: 'brick', bild: 'picture', geschenk: 'present', fernseher: 'TV', eiswuerfel: 'ice cube', tuer: 'door', handy: 'phone', stuhl: 'chair',
  stein: 'rock', magnet: 'magnet', wecker: 'alarm clock', diamant: 'diamond', edelstein: 'diamond', stift: 'pencil', fahne: 'flag', hut: 'hat', 't-shirt': 'T-shirt',
  schloss: 'castle', turm: 'tower', zauberkugel: 'crystal ball', karussell: 'merry-go-round', riesenrad: 'Ferris wheel', pokal: 'trophy',
  schneemann: 'snowman', graete: 'fish bones', papier: 'paper', dose: 'can', scherben: 'broken cup', knochen: 'bone',
  // outside
  baum: 'tree', blume: 'flower', kaktus: 'cactus', tulpe: 'tulip', sonnenblume: 'sunflower', tanne: 'tree', blatt: 'leaf', regenbogen: 'rainbow',
  sonne: 'sun', wolke: 'cloud', blitz: 'lightning', tropfen: 'drop', herz: 'heart', vulkan: 'volcano', insel: 'island',
  // shapes
  quadrat: 'square', dreieck: 'triangle', rechteck: 'rectangle',
}

export function enName(german) {
  const name = NAMES[slugOf(german.replace(/^(der|die|das|ein|eine) /i, ''))]
  if (!name) throw new Error(`names.js: no English name for "${german}"`)
  return name
}
const cap = s => s[0].toUpperCase() + s.slice(1)
/** A picture's name in the app's language: 'Hund' or 'Dog' */
export const named = german => (EN ? cap(enName(german)) : german)
/** With its article: 'ein Hund' or 'a dog', 'an owl', but only 'grapes' */
const PLURAL = /^(grapes|cherries|blueberries|fish bones|bread|corn|lettuce|garlic|broccoli|cheese|spaghetti|chocolate|candy|honey|paper|lightning|dice)$/
export const withArticle = german => {
  if (!EN) return german
  const n = enName(german)
  if (PLURAL.test(n)) return n
  if (n === 'sun' || n === 'moon') return `the ${n}`
  return `${/^[aeio]|^um/i.test(n) ? 'an' : 'a'} ${n}`
}
export const ALL_NAMES = [...new Set(Object.values(NAMES))]

const COLORS = {
  rot: 'red', orange: 'orange', gelb: 'yellow', hellgruen: 'light green', gruen: 'green', hellblau: 'light blue', blau: 'blue', lila: 'purple',
  rosa: 'light pink', pink: 'pink', hellbraun: 'light brown', braun: 'brown', schwarz: 'black', weiss: 'white', grau: 'gray', dunkelrot: 'dark red',
  dunkelblau: 'dark blue', helllila: 'light purple', dunkelgruen: 'dark green', hellgelb: 'light yellow',
}
/** 'Hellblau' → 'Light blue' (German app: unchanged) */
export const colorName = german => {
  if (!EN) return german
  const n = COLORS[slugOf(german)]
  if (!n) return german
  return german[0] === german[0].toUpperCase() ? cap(n) : n
}
export const ALL_COLORS = [...new Set(Object.values(COLORS))]

const FEELINGS = {
  gluecklich: 'happy', traurig: 'sad', wuetend: 'angry', aengstlich: 'scared', aufgeregt: 'excited', muede: 'tired', verlegen: 'embarrassed',
  dankbar: 'thankful', ueberrascht: 'surprised', stolz: 'proud', gelangweilt: 'bored', eifersuechtig: 'jealous', neugierig: 'curious', einsam: 'lonely',
}
/** The games know a feeling by its German word; shown and said is this one. */
export const feelingName = german => {
  if (!EN) return german
  const n = FEELINGS[slugOf(german)]
  if (!n) throw new Error(`names.js: no English word for the feeling "${german}"`)
  return german[0] === german[0].toUpperCase() ? cap(n) : n
}
export const ALL_FEELINGS = Object.values(FEELINGS)
