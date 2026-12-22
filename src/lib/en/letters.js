/**
 * The English words of the letter games: ABC Adventure (games/buchstaben/
 * mampf.js), First Sound Fishing (angeln.js) and Letter Trails (spuren/
 * words.js). Plain data, no imports: lib/en/words.js reads the words to be
 * recorded from here.
 *
 * The rules, as for the German words: a picture shows exactly its word, the
 * word starts with the sound the letter teaches, and one picture has one
 * name in the whole app. For English that means:
 *   - vowels are short, as in "apple, elephant, igloo, octopus, umbrella":
 *     no ice cream, no unicorn, no owl, no eagle, no acorn;
 *   - C is the k of "cat", G the g of "goat": no cherry, no circle, no
 *     giraffe, no ghost under J;
 *   - no digraphs: no sheep, shoe, shark (sh), no chair, cheese (ch), no
 *     thumb, no phone, no knife;
 *   - no "tr" and "dr" under T and D: "train" sounds like "chrain", "drum"
 *     like "jrum" to a child who spells by ear.
 */

// ABC Adventure: [word, picture, never a wrong thing for these letters]
// (the third entry: a second name a child may see in the picture: "hen" and
// "chicken", "bunny" and "rabbit"; '*' only for its own monster).
// The first word of a letter is the one of Tolubi's sentence ("A is for apple.").
export const MAMPF = {
  A: [['Apple', '🍎'], ['Ant', '🐜', 'B'], ['Astronaut', '👨‍🚀', 'S'], ['Avocado', '🥑'], ['Ambulance', '🚑', 'C'], ['Anchor', '⚓', '*'], ['Ax', '🪓', 'H']],
  B: [['Bear', '🐻'], ['Banana', '🍌'], ['Bee', '🐝'], ['Ball', '⚽', 'FS'], ['Boat', '⛵', 'S'], ['Book', '📖'], ['Bus', '🚌'], ['Bed', '🛏️'], ['Bat', '🦇'], ['Box', '📦'], ['Butterfly', '🦋']],
  C: [['Cat', '🐱', 'K'], ['Car', '🚗', 'A'], ['Cow', '🐄'], ['Cake', '🎂', 'B'], ['Carrot', '🥕'], ['Castle', '🏰'], ['Crab', '🦀'], ['Corn', '🌽'], ['Camel', '🐪'], ['Cookie', '🍪'], ['Candle', '🕯️']],
  D: [['Dog', '🐶', 'P'], ['Duck', '🦆'], ['Dolphin', '🐬', 'F'], ['Donut', '🍩'], ['Dinosaur', '🦕'], ['Donkey', '🫏', 'HM'], ['Door', '🚪']],
  E: [['Elephant', '🐘'], ['Egg', '🥚']],
  F: [['Fish', '🐟'], ['Frog', '🐸', 'T'], ['Fox', '🦊'], ['Feather', '🪶'], ['Foot', '🦶', 'T'], ['Fire', '🔥'], ['Flower', '🌸']],
  G: [['Goat', '🐐'], ['Ghost', '👻', 'B'], ['Guitar', '🎸'], ['Grapes', '🍇', 'P'], ['Gorilla', '🦍', 'MA']],
  H: [['Horse', '🐴', 'P'], ['House', '🏠'], ['Hat', '🎩'], ['Hand', '✋'], ['Helicopter', '🚁', 'C'], ['Heart', '❤️'], ['Hippo', '🦛'], ['Hamster', '🐹', 'MG']],
  I: [['Igloo', ':px-iglu:', 'HS']],
  J: [['Jellyfish', '🪼', 'O'], ['Juice', '🧃', 'BA'], ['Jacket', ':px-jacke:', 'C']],
  K: [['Kangaroo', '🦘'], ['Key', '🔑'], ['Kite', '🪁'], ['Koala', '🐨', 'BP'], ['Kiwi', '🥝']],
  L: [['Lion', '🦁'], ['Lemon', '🍋', 'O'], ['Ladder', '🪜', 'S'], ['Ladybug', '🐞', 'B'], ['Lollipop', '🍭', 'SC'], ['Leg', '🦵', 'FK']],
  M: [['Mouse', '🐭', 'R'], ['Moon', '🌙'], ['Monkey', '🐒'], ['Mushroom', '🍄'], ['Milk', '🥛', 'WG']],
  N: [['Nose', '👃'], ['Nest', '🪺', 'EB']],
  O: [['Octopus', '🐙', 'S'], ['Otter', '🦦', '*']],
  P: [['Penguin', '🐧', 'B'], ['Pig', '🐷'], ['Pizza', '🍕'], ['Panda', '🐼', 'B'], ['Parrot', '🦜', 'BM'], ['Pumpkin', '🎃', 'J'], ['Pineapple', '🍍'], ['Pear', '🍐'], ['Pencil', '✏️']],
  Q: [['Queen', '👸', '*']],
  R: [['Rabbit', '🐰', 'B'], ['Robot', '🤖'], ['Rocket', '🚀', 'S'], ['Rainbow', '🌈'], ['Ring', '💍', 'D'], ['Rose', '🌹', 'F'], ['Rooster', '🐓', 'C']],
  S: [['Sun', '☀️'], ['Socks', '🧦'], ['Snake', '🐍'], ['Spider', '🕷️'], ['Snail', '🐌'], ['Star', '⭐'], ['Snowman', '⛄'], ['Strawberry', '🍓'], ['Soap', '🧼', '*']],
  T: [['Tiger', '🐯', 'C'], ['Turtle', '🐢'], ['Tomato', '🍅'], ['Tent', '⛺'], ['Tooth', '🦷'], ['Table', ':px-tisch:'], ['Taxi', '🚕', 'C'], ['Turkey', '🦃', 'B']],
  U: [['Umbrella', '☂️']],
  V: [['Violin', '🎻', 'F'], ['Volcano', '🌋', 'ML'], ['Vase', '🏺', 'PJ']],
  W: [['Watermelon', '🍉', 'M'], ['Worm', '🪱', 'S'], ['Whale', '🐋', 'F'], ['Window', '🪟'], ['Waffle', '🧇'], ['Wizard', '🧙', 'M']],
  X: [['Fox', '🦊', '*'], ['Box', '📦', '*']],
  Y: [['Yo-yo', '🪀', '*']],
  Z: [['Zebra', '🦓', 'H']],
}

// First Sound Fishing: only words whose picture has one name
export const ANGELN = [
  ['A','Apple','🍎'], ['A','Ant','🐜'], ['A','Astronaut','👨‍🚀'], ['A','Avocado','🥑'], ['A','Ambulance','🚑'],
  ['E','Elephant','🐘'], ['E','Egg','🥚'], ['E','Eggplant','🍆'],
  ['I','Igloo',':px-iglu:'],
  ['O','Octopus','🐙'], ['O','Otter','🦦'],
  ['U','Umbrella','☂️'],
  ['M','Mouse','🐭'], ['M','Moon','🌙'], ['M','Monkey','🐒'], ['M','Mushroom','🍄'], ['M','Milk','🥛'],
  ['S','Sun','☀️'], ['S','Socks','🧦'], ['S','Snake','🐍'], ['S','Spider','🕷️'], ['S','Star','⭐'],
  ['F','Fish','🐟'], ['F','Fox','🦊'], ['F','Feather','🪶'], ['F','Foot','🦶'], ['F','Fire','🔥'],
  ['L','Lion','🦁'], ['L','Lemon','🍋'], ['L','Ladder','🪜'], ['L','Ladybug','🐞'],
  ['N','Nose','👃'], ['N','Nest','🪺'],
  ['R','Rabbit','🐰'], ['R','Robot','🤖'], ['R','Rocket','🚀'], ['R','Rainbow','🌈'], ['R','Ring','💍'],
  ['W','Watermelon','🍉'], ['W','Worm','🪱'], ['W','Window','🪟'], ['W','Whale','🐋'],
  ['H','Horse','🐴'], ['H','House','🏠'], ['H','Hat','🎩'], ['H','Hand','✋'], ['H','Heart','❤️'],
  ['B','Bear','🐻'], ['B','Banana','🍌'], ['B','Bee','🐝'], ['B','Bus','🚌'], ['B','Book','📖'], ['B','Bed','🛏️'],
  ['P','Penguin','🐧'], ['P','Pig','🐷'], ['P','Pizza','🍕'], ['P','Panda','🐼'], ['P','Pumpkin','🎃'], ['P','Pear','🍐'],
  ['D','Dog','🐕'], ['D','Duck','🦆'], ['D','Dolphin','🐬'], ['D','Donut','🍩'], ['D','Door','🚪'],
  ['T','Tiger','🐯'], ['T','Turtle','🐢'], ['T','Tomato','🍅'], ['T','Tent','⛺'], ['T','Tooth','🦷'],
  ['G','Goat','🐐'], ['G','Ghost','👻'], ['G','Guitar','🎸'], ['G','Grapes','🍇'],
  ['C','Cat','🐱'], ['C','Cow','🐄'], ['C','Car','🚗'], ['C','Carrot','🥕'], ['C','Castle','🏰'],
  ['J','Jellyfish','🪼'], ['J','Juice','🧃'], ['J','Jacket',':px-jacke:'],
  ['V','Violin','🎻'], ['V','Volcano','🌋'],
]

// the thing of the letter's sentence, for the hint on the bucket
export const ANGELN_KEY = {
  A: 'Apple', B: 'Bear', C: 'Cat', D: 'Dog', E: 'Elephant', F: 'Fish', G: 'Goat', H: 'Horse', I: 'Igloo', J: 'Jellyfish', L: 'Lion',
  M: 'Mouse', N: 'Nose', O: 'Octopus', P: 'Penguin', R: 'Rabbit', S: 'Sun', T: 'Tiger', U: 'Umbrella', V: 'Violin', W: 'Watermelon',
}

// Letter Trails: the picture that pops out of a finished letter
export const SPUREN = {
  A: ['apple', '🍎'], B: ['bear', '🐻'], C: ['cat', '🐱'], D: ['dog', '🐶'], E: ['elephant', '🐘'], F: ['fish', '🐟'], G: ['goat', '🐐'],
  H: ['horse', '🐴'], I: ['igloo', ':px-iglu:'], J: ['jellyfish', '🪼'], K: ['kangaroo', '🦘'], L: ['lion', '🦁'], M: ['mouse', '🐭'], N: ['nose', '👃'],
  O: ['octopus', '🐙'], P: ['penguin', '🐧'], Q: ['queen', '👸'], R: ['rabbit', '🐰'], S: ['sun', '☀️'], T: ['tiger', '🐯'], U: ['umbrella', '☂️'],
  V: ['violin', '🎻'], W: ['watermelon', '🍉'], X: ['fox', '🦊'], Y: ['yo-yo', '🪀'], Z: ['zebra', '🦓'],
}
