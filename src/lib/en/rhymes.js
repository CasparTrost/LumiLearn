/**
 * Rhyme Theater in English (games/buchstaben/rhymes.js): the rhyming words,
 * the scenes, the verses. Plain data, no imports.
 *
 * English rhymes are heard, not spelled ("bear" and "chair"), so the part
 * that rhymes is written down here for every word (the third entry: it is
 * coloured in the word's label). All pairs rhyme in American English.
 * `v` is the rhyming vowel; groups with the same one are kept apart until the
 * "near" levels. `true` at the end: a picture a child may name differently
 * (see rhymes.js).
 */
export const GROUPS = [
  { v: 'ow',  words: [['Mouse', '🐭', 'ouse'], ['House', '🏠', 'ouse']] },
  { v: 'a',   words: [['Cat', '🐱', 'at'], ['Hat', '🎩', 'at'], ['Bat', '🦇', 'at']] },
  { v: 'o',   words: [['Dog', '🐕', 'og'], ['Frog', '🐸', 'og'], ['Log', '🪵', 'og', true]] },
  { v: 'air', words: [['Bear', '🐻', 'ear'], ['Chair', '🪑', 'air'], ['Pear', '🍐', 'ear']] },
  { v: 'oo',  words: [['Moon', '🌙', 'oon'], ['Balloon', '🎈', 'oon']] },
  { v: 'ar',  words: [['Star', '⭐', 'ar'], ['Car', '🚗', 'ar']] },
  { v: 'ee',  words: [['Bee', '🐝', 'ee'], ['Tree', '🌳', 'ee'], ['Key', '🔑', 'ey']] },
  { v: 'ay',  words: [['Snake', '🐍', 'ake'], ['Cake', '🎂', 'ake']] },
  { v: 'oh',  words: [['Goat', '🐐', 'oat'], ['Boat', '⛵', 'oat'], ['Coat', '🧥', 'oat', true]] },
  { v: 'o',   words: [['Fox', '🦊', 'ox'], ['Box', '📦', 'ox']] },
  { v: 'i',   words: [['Ring', '💍', 'ing'], ['Swing', ':px-schaukel:', 'ing']] },
  { v: 'ay',  words: [['Whale', '🐋', 'ale'], ['Snail', '🐌', 'ail']] },
  { v: 'oh',  words: [['Nose', '👃', 'ose'], ['Rose', '🌹', 'ose', true]] },
  { v: 'e',   words: [['Bed', '🛏️', 'ed'], ['Bread', '🍞', 'ead']] },
  { v: 'o',   words: [['Clock', '🕐', 'ock'], ['Rock', '🪨', 'ock']] },
  { v: 'u',   words: [['Bunny', '🐰', 'unny', true], ['Honey', '🍯', 'oney']] },
  { v: 'air', words: [['Parrot', '🦜', 'arrot', true], ['Carrot', '🥕', 'arrot']] },
  { v: 'ow',  words: [['Clown', '🤡', 'own'], ['Crown', '👑', 'own']] },
  { v: 'ow',  words: [['Flower', '🌸', 'ower'], ['Tower', '🗼', 'ower', true]] },
  { v: 'ay',  words: [['Train', '🚂', 'ain'], ['Rain', '🌧️', 'ain'], ['Plane', '✈️', 'ane', true]] },
  { v: 'e',   words: [['Leg', '🦵', 'eg'], ['Egg', '🥚', 'egg']] },
  { v: 'a',   words: [['Can', '🥫', 'an'], ['Pan', ':px-pfanne:', 'an']] },
]

// [first, second, line, mover, place (a name in rhymes.js P or P_EN)]
export const SCENES = [
  ['Mouse', 'House', 'The mouse in the house!', 'Mouse', 'mausHaus'],
  ['Cat', 'Hat', 'The cat with a hat!', 'Hat', 'hatOn'],
  ['Bat', 'Hat', 'The bat on the hat!', 'Bat', 'onTop'],
  ['Bat', 'Cat', 'The bat on the cat!', 'Bat', 'onHead'],
  ['Frog', 'Dog', 'The frog on the dog!', 'Frog', 'onHead'],
  ['Dog', 'Log', 'The dog on the log!', 'Dog', 'onLow'],
  ['Frog', 'Log', 'The frog on the log!', 'Frog', 'onLow'],
  ['Bear', 'Chair', 'The bear on the chair!', 'Bear', 'onSeat'],
  ['Bear', 'Pear', 'The bear with a pear!', 'Pear', 'holds'],
  ['Pear', 'Chair', 'The pear on the chair!', 'Pear', 'onSeat'],
  ['Balloon', 'Moon', 'The balloon on the moon!', 'Balloon', 'onMoon'],
  ['Star', 'Car', 'The star on the car!', 'Star', 'onTop'],
  ['Bee', 'Tree', 'The bee in the tree!', 'Bee', 'inTree'],
  ['Bee', 'Key', 'The bee on the key!', 'Bee', 'onTop'],
  ['Key', 'Tree', 'The key in the tree!', 'Key', 'inTree'],
  ['Snake', 'Cake', 'The snake on the cake!', 'Snake', 'onLow'],
  ['Goat', 'Boat', 'The goat in the boat!', 'Goat', 'inBoat'],
  ['Goat', 'Coat', 'The goat in a coat!', 'Coat', 'wearsCoat'],
  ['Coat', 'Boat', 'The coat in the boat!', 'Coat', 'inBoat'],
  ['Fox', 'Box', 'The fox on the box!', 'Fox', 'onTop'],
  ['Ring', 'Swing', 'The ring on the swing!', 'Ring', 'onSwing'],
  ['Whale', 'Snail', 'The whale on the snail!', 'Whale', 'onTop'],
  ['Rose', 'Nose', 'The rose on the nose!', 'Rose', 'vaseAufNase'],
  ['Bread', 'Bed', 'The bread in the bed!', 'Bread', 'inBed'],
  ['Clock', 'Rock', 'The clock on the rock!', 'Clock', 'onLow'],
  ['Bunny', 'Honey', 'The bunny in the honey!', 'Bunny', 'inPot'],
  ['Parrot', 'Carrot', 'The parrot with a carrot!', 'Carrot', 'holds'],
  ['Clown', 'Crown', 'The clown with a crown!', 'Crown', 'kroneAuf'],
  ['Flower', 'Tower', 'The flower on the tower!', 'Flower', 'wurmTurm'],
  ['Train', 'Rain', 'The train in the rain!', 'Rain', 'rainOver'],
  ['Train', 'Plane', 'The train on the plane!', 'Train', 'onTop'],
  ['Plane', 'Rain', 'The plane in the rain!', 'Rain', 'rainOver'],
  ['Egg', 'Leg', 'The egg on the leg!', 'Egg', 'onTop'],
  ['Can', 'Pan', 'The can in the pan!', 'Can', 'kanneInPfanne'],
]

// [base, line up to the gap, answer, mover, place, words that would finish
// the sentence well without rhyming: never offered for it]
export const VERSES = [
  ['Mouse', 'The mouse lives in a …', 'House', 'Mouse', 'mausHaus', ['Box', 'Tree', 'Boat', 'Hat', 'Coat', 'Log', 'Can', 'Pan', 'Car', 'Train', 'Tower', 'Bed', 'Clock']],
  ['Bear', 'The bear sits on a …', 'Chair', 'Bear', 'onSeat', ['Log', 'Rock', 'Box', 'Bed', 'Swing', 'Boat', 'Train', 'Car', 'Tree', 'Plane', 'House', 'Tower', 'Whale']],
  ['Goat', 'The goat sails in a …', 'Boat', 'Goat', 'inBoat', ['Box', 'Balloon', 'Pan', 'Hat', 'Car', 'Plane', 'Train', 'Can', 'Bed']],
  ['Fox', 'The fox hides in a …', 'Box', 'Fox', 'inBox', ['House', 'Tree', 'Boat', 'Coat', 'Bed', 'Hat', 'Can', 'Pan', 'Log', 'Tower', 'Car', 'Train', 'Plane']],
  ['Snake', 'The snake wants to bake a …', 'Cake', 'Snake', 'onLow', ['Bread', 'Egg', 'Pear', 'Carrot']],
  ['Clown', 'The clown wears a …', 'Crown', 'Crown', 'kroneAuf', ['Hat', 'Coat', 'Ring', 'Flower', 'Rose', 'Star']],
  ['Frog', 'The frog sits on a …', 'Log', 'Frog', 'onLow', ['Chair', 'Rock', 'Box', 'Bed', 'Swing', 'Boat', 'House', 'Tree', 'Car', 'Flower', 'Train', 'Plane', 'Tower', 'Snail', 'Whale']],
  ['Bee', 'The bee flies to the …', 'Tree', 'Bee', 'inTree', ['Flower', 'Rose', 'House', 'Honey', 'Moon', 'Tower', 'Star', 'Clown', 'Bed', 'Chair', 'Swing', 'Box', 'Bear']],
  ['Cat', 'The cat wears a funny …', 'Hat', 'Hat', 'hatOn', ['Coat', 'Crown', 'Ring', 'Flower', 'Rose', 'Nose', 'Star']],
  ['Parrot', 'The parrot eats a …', 'Carrot', 'Carrot', 'holds', ['Cake', 'Egg', 'Pear', 'Bread', 'Honey', 'Flower', 'Snail']],
  ['Star', 'The star drives a little …', 'Car', 'Star', 'onTop', ['Train', 'Boat', 'Plane']],
  ['Moon', 'Tolubi flies to the moon with a …', 'Balloon', 'Balloon', 'onMoon', ['Plane', 'Bee', 'Bat', 'Parrot', 'Star', 'Train', 'Boat', 'Car']],
  ['Bunny', 'The hungry bunny eats sweet …', 'Honey', 'Bunny', 'inPot', ['Cake', 'Bread', 'Carrot', 'Pear', 'Egg']],
  ['Nose', 'With his nose, Tolubi smells a …', 'Rose', 'Rose', 'vaseAufNase', ['Flower', 'Cake', 'Bread', 'Honey', 'Egg', 'Pear', 'Carrot', 'Fox']],
  ['Train', 'The train goes through the …', 'Rain', 'Rain', 'rainOver', ['House', 'Tower', 'Tree', 'Honey', 'Box', 'Log', 'Bread', 'Cake', 'Moon']],
  ['Rock', 'Up on the rock stands an old …', 'Clock', 'Clock', 'onLow', ['House', 'Tower', 'Tree', 'Chair', 'Goat', 'Bear', 'Car', 'Fox', 'Clown', 'Box', 'Bed', 'Boat', 'Dog', 'Cat', 'Train', 'Frog', 'Plane', 'Swing', 'Whale', 'Snail']],
]
