/**
 * The English words Tolubi conjures in Letter Forest (games/kessel/words.js).
 * Plain data, no imports.
 *
 * As in German, a word is here only if a five-year-old names its picture
 * with exactly this word. Left out for that reason: CUP (coffee or tea?),
 * BAG (a purse), PEN and PENCIL side by side, SOCK (drawn as a pair), RUG,
 * CHICK next to HEN, PLANE (AIRPLANE), CLOCK (the alarm clock), LEAF (two of
 * them), CANDY, PLATE, SOUP, BUNNY next to RABBIT, SHELL, GOOSE and SWAN
 * (a duck to most), CROCODILE (an alligator to half the children).
 */
export const SPELLING = {
  // 3 letters
  CAT:'🐱', DOG:'🐕', SUN:'☀️', BUS:'🚌', HAT:'🎩', BEE:'🐝', COW:'🐄', ANT:'🐜', FOX:'🦊', OWL:'🦉', PIG:'🐷', EGG:'🥚', CAR:'🚗',
  KEY:'🔑', BAT:'🦇', BOX:'📦', BED:'🛏️', EAR:'👂', UFO:'🛸',
  // 4 letters
  FISH:'🐟', DUCK:'🦆', FROG:'🐸', MOON:'🌙', STAR:'⭐', TREE:'🌳', BEAR:'🐻', LION:'🦁', BOOK:'📖', CAKE:'🎂', MILK:'🥛', NOSE:'👃', HAND:'✋',
  FOOT:'🦶', RING:'💍', CORN:'🌽', CRAB:'🦀', GOAT:'🐐', WOLF:'🐺', DOOR:'🚪', SHOE:'👟', NEST:'🪺', KIWI:'🥝', KITE:'🪁', DRUM:'🥁', TENT:'⛺',
  WORM:'🪱', BALL:'⚽', BIRD:'🐦', SOAP:'🧼', BOAT:'⛵', PEAR:'🍐', ROCK:'🪨', TAXI:'🚕', ROSE:'🌹',
  // 5 letters
  HOUSE:'🏠', MOUSE:'🐭', HORSE:'🐴', SHEEP:'🐑', SNAKE:'🐍', TIGER:'🐯', ZEBRA:'🦓', PANDA:'🐼', KOALA:'🐨', APPLE:'🍎', LEMON:'🍋', PIZZA:'🍕',
  BREAD:'🍞', CHAIR:'🪑', TABLE:':px-tisch:', TRAIN:'🚂', ROBOT:'🤖', CLOUD:'☁️', HEART:'❤️', WHALE:'🐋', SHARK:'🦈', SNAIL:'🐌', GHOST:'👻',
  CLOWN:'🤡', CROWN:'👑', HONEY:'🍯', PEACH:'🍑', TULIP:'🌷', EAGLE:'🦅', CAMEL:'🐪', LLAMA:'🦙', HIPPO:'🦛', RHINO:'🦏', DONUT:'🍩',
  TOOTH:'🦷', SCARF:'🧣', ONION:'🧅',
  // 6 letters
  MONKEY:'🐒', RABBIT:'🐰', TURTLE:'🐢', SPIDER:'🕷️', PARROT:'🦜', ROCKET:'🚀', CARROT:'🥕', BANANA:'🍌', TOMATO:'🍅', POTATO:'🥔', COOKIE:'🍪',
  ORANGE:'🍊', CASTLE:'🏰', CANDLE:'🕯️', GUITAR:'🎸', VIOLIN:'🎻', CAMERA:'📷', CACTUS:'🌵', PENCIL:'✏️', LADDER:'🪜', FLOWER:'🌸', DRAGON:'🐉',
  WIZARD:'🧙', DONKEY:'🫏', WAFFLE:'🧇', BASKET:'🧺', WINDOW:'🪟', MIRROR:'🪞', CHEESE:'🧀', TURKEY:'🦃', ANCHOR:'⚓',
  // 7 letters
  PENGUIN:'🐧', DOLPHIN:'🐬', HAMSTER:'🐹', GIRAFFE:'🦒', TRACTOR:'🚜', UNICORN:'🦄', OCTOPUS:'🐙', PUMPKIN:'🎃', TRUMPET:'🎺', BALLOON:'🎈',
  DIAMOND:'💎', VOLCANO:'🌋', RAINBOW:'🌈', COCONUT:'🥥', SNOWMAN:'⛄', PEACOCK:'🦚', GORILLA:'🦍', FEATHER:'🪶', ROOSTER:'🐓', GLASSES:'👓',
  PRETZEL:'🥨', SCOOTER:'🛴', LADYBUG:'🐞',
  // 8 letters
  ELEPHANT:'🐘', DINOSAUR:'🦕', KANGAROO:'🦘', MUSHROOM:'🍄', SCISSORS:'✂️', UMBRELLA:'☂️', AIRPLANE:'✈️', BROCCOLI:'🥦', HEDGEHOG:'🦔',
  SUITCASE:'🧳', LOLLIPOP:'🍭', BACKPACK:'🎒',
}

export const SPELLING_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
]

// the picture on each key: the thing of the letter's sentence (abc/<letter>);
// X shows only its letter ("fox" would be the F's picture)
export const SPELLING_KEYS = {
  A:['Apple','🍎'], B:['Bear','🐻'], C:['Cat','🐱'], D:['Dog','🐕'], E:['Elephant','🐘'], F:['Fish','🐟'], G:['Goat','🐐'], H:['Horse','🐴'],
  I:['Igloo',':px-iglu:'], J:['Jellyfish','🪼'], K:['Kangaroo','🦘'], L:['Lion','🦁'], M:['Mouse','🐭'], N:['Nose','👃'], O:['Octopus','🐙'],
  P:['Penguin','🐧'], Q:['Queen','👸'], R:['Rabbit','🐰'], S:['Sun','☀️'], T:['Tiger','🐯'], U:['Umbrella','☂️'], V:['Violin','🎻'],
  W:['Watermelon','🍉'], Y:['Yo-yo','🪀'], Z:['Zebra','🦓'],
}

export const SPELLING_MOVES = [
  ['drive', 'CAR BUS TAXI TRAIN TRACTOR SCOOTER'],
  ['fly',   'BIRD EAGLE OWL BEE BAT ROCKET AIRPLANE BALLOON DRAGON PARROT FEATHER CLOUD WIZARD UFO GHOST KITE LADYBUG'],
  ['swim',  'FISH SHARK DOLPHIN OCTOPUS DUCK BOAT WHALE'],
  ['crawl', 'SNAIL SNAKE ANT SPIDER WORM CRAB TURTLE'],
  ['spin',  'BALL STAR SUN CROWN RING PIZZA COOKIE MOON PRETZEL WAFFLE DIAMOND ORANGE DONUT'],
  ['grow',  'HOUSE TREE TENT CASTLE CACTUS FLOWER ROSE TULIP MUSHROOM WINDOW MIRROR BED NEST DOOR CHAIR TABLE LADDER VOLCANO CORN'],
  ['hop',   'CAT DOG COW FOX PIG FROG BEAR LION GOAT WOLF MOUSE HORSE SHEEP TIGER ZEBRA PANDA KOALA ROBOT CLOWN CAMEL LLAMA HIPPO RHINO MONKEY RABBIT DONKEY TURKEY PENGUIN HAMSTER GIRAFFE UNICORN SNOWMAN PEACOCK GORILLA ROOSTER ELEPHANT DINOSAUR KANGAROO HEDGEHOG'],
]
