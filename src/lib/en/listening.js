/**
 * The English words of Hide and Listen (games/huetchen/plan.js).
 * Plain data, no imports. [word, picture, kind]
 */
export const BANK_EN = [
  // animals
  ['Dog', '🐕', 'tier'], ['Cat', '🐱', 'tier'], ['Horse', '🐴', 'tier'], ['Cow', '🐄', 'tier'], ['Sheep', '🐑', 'tier'], ['Pig', '🐖', 'tier'],
  ['Lion', '🦁', 'tier'], ['Tiger', '🐯', 'tier'], ['Bear', '🐻', 'tier'], ['Fox', '🦊', 'tier'], ['Elephant', '🐘', 'tier'], ['Giraffe', '🦒', 'tier'],
  ['Monkey', '🐒', 'tier'], ['Penguin', '🐧', 'tier'], ['Owl', '🦉', 'tier'], ['Frog', '🐸', 'tier'], ['Turtle', '🐢', 'tier'], ['Bee', '🐝', 'tier'],
  ['Butterfly', '🦋', 'tier'], ['Snail', '🐌', 'tier'], ['Hedgehog', '🦔', 'tier'], ['Mouse', '🐭', 'tier'], ['Rabbit', '🐰', 'tier'], ['Duck', '🦆', 'tier'],
  ['Rooster', '🐓', 'tier'], ['Zebra', '🦓', 'tier'], ['Panda', '🐼', 'tier'], ['Koala', '🐨', 'tier'], ['Llama', '🦙', 'tier'], ['Parrot', '🦜', 'tier'],
  ['Dinosaur', '🦕', 'tier'], ['Fish', '🐟', 'tier'], ['Whale', '🐋', 'tier'], ['Shark', '🦈', 'tier'], ['Goat', '🐐', 'tier'], ['Snake', '🐍', 'tier'],
  ['Bat', '🦇', 'tier'], ['Kangaroo', '🦘', 'tier'], ['Crab', '🦀', 'tier'],
  // food
  ['Apple', '🍎', 'essen'], ['Banana', '🍌', 'essen'], ['Strawberry', '🍓', 'essen'], ['Pizza', '🍕', 'essen'], ['Cake', '🎂', 'essen'], ['Ice cream', '🍦', 'essen'],
  ['Bread', '🍞', 'essen'], ['Cookie', '🍪', 'essen'], ['Carrot', '🥕', 'essen'], ['Cheese', '🧀', 'essen'], ['Pineapple', '🍍', 'essen'], ['Lemon', '🍋', 'essen'],
  ['Corn', '🌽', 'essen'], ['Tomato', '🍅', 'essen'], ['Pear', '🍐', 'essen'], ['Egg', '🥚', 'essen'],
  // things
  ['Ball', '⚽', 'ding'], ['Book', '📖', 'ding'], ['Scissors', '✂️', 'ding'], ['Crown', '👑', 'ding'], ['Present', '🎁', 'ding'], ['Glasses', '👓', 'ding'],
  ['Guitar', '🎸', 'ding'], ['Suitcase', '🧳', 'ding'], ['Candle', '🕯️', 'ding'], ['Key', '🔑', 'ding'], ['Drum', '🥁', 'ding'], ['Anchor', '⚓', 'ding'],
  ['Hat', '🎩', 'ding'], ['Shoe', '👟', 'ding'], ['Robot', '🤖', 'ding'], ['Scarf', '🧣', 'ding'], ['Rock', '🪨', 'ding'], ['Feather', '🪶', 'ding'],
  ['Chair', '🪑', 'ding'], ['Box', '📦', 'ding'], ['Bed', '🛏️', 'ding'], ['Balloon', '🎈', 'ding'], ['Umbrella', '☂️', 'ding'], ['Kite', '🪁', 'ding'],
  // things that go
  ['Rocket', '🚀', 'fahrt'], ['Car', '🚗', 'fahrt'], ['Airplane', '✈️', 'fahrt'], ['Tractor', '🚜', 'fahrt'], ['Helicopter', '🚁', 'fahrt'],
  ['Bus', '🚌', 'fahrt'], ['Boat', '⛵', 'fahrt'], ['Train', '🚂', 'fahrt'],
  // outside
  ['Sun', '☀️', 'natur'], ['Moon', '🌙', 'natur'], ['Star', '⭐', 'natur'], ['Rainbow', '🌈', 'natur'], ['Flower', '🌸', 'natur'], ['Mushroom', '🍄', 'natur'],
  ['Cloud', '☁️', 'natur'], ['House', '🏠', 'natur'], ['Tree', '🌳', 'natur'],
]
export const EASY_EN = ['Dog', 'Cat', 'Cow', 'Pig', 'Lion', 'Bear', 'Elephant', 'Monkey', 'Frog', 'Mouse', 'Duck', 'Fish', 'Rabbit',
  'Apple', 'Banana', 'Ice cream', 'Cake', 'Pizza', 'Carrot', 'Ball', 'Book', 'Car', 'Shoe', 'Hat', 'Present', 'Crown',
  'Sun', 'Moon', 'Star', 'Flower', 'Rocket', 'Bus', 'Boat', 'Drum', 'Glasses', 'Tiger', 'Giraffe', 'Penguin', 'Tree', 'Balloon']

// one sound apart
export const SOUND_SETS_EN = [
  ['Mouse', 'House'], ['Cat', 'Hat', 'Bat'], ['Bear', 'Chair', 'Pear'], ['Goat', 'Boat'], ['Fox', 'Box'], ['Star', 'Car'], ['Snake', 'Cake'],
  ['Bee', 'Tree', 'Key'], ['Dog', 'Frog'], ['Whale', 'Snail'],
]
// Short words that are read the way they are written: one letter, one sound
export const READ_SHORT_EN = ['Cat', 'Dog', 'Sun', 'Bus', 'Hat', 'Pig', 'Bed', 'Fox', 'Box', 'Bat', 'Egg', 'Frog', 'Drum', 'Crab', 'Duck', 'Fish', 'Car', 'Star', 'Corn', 'Rock']
export const READ_MID_EN = [...READ_SHORT_EN, 'Moon', 'Tree', 'Cake', 'Snake', 'Boat', 'Goat', 'Sheep', 'Bear', 'Lion', 'Tiger', 'Robot', 'Zebra', 'Panda', 'Pizza',
  'Apple', 'Lemon', 'Banana', 'House', 'Mouse', 'Train', 'Book', 'Kite', 'Rabbit', 'Rocket', 'Carrot', 'Tomato', 'Cow', 'Bee', 'Snail', 'Flower']
// one letter decides
export const LOOK_SETS_EN = [
  ['Cat', 'Car'], ['Cat', 'Hat', 'Bat'], ['Mouse', 'House'], ['Goat', 'Boat'], ['Fox', 'Box'], ['Bear', 'Pear'], ['Clown', 'Crown'], ['Book', 'Boat'], ['Bed', 'Bee'],
]
export const EXTRA_EN = [['Clown', '🤡', 'ding']]
// never together by chance: alike in meaning or in sound
export const CLOSE_EN = [['Fish', 'Shark', 'Whale', 'Dolphin'], ['Cake', 'Cookie'], ['Mouse', 'Rabbit', 'Hamster'], ['Lion', 'Tiger'], ['Dog', 'Fox'], ['Sheep', 'Llama', 'Goat'],
  ['Moon', 'Star', 'Sun'], ['Hat', 'Crown'], ['Bus', 'Book'], ['Ball', 'Balloon'], ['Sheep', 'Shoe'], ['Parrot', 'Carrot'], ['Rock', 'Rocket'], ['Horse', 'House'], ['Cow', 'Car'],
  ['Moon', 'Mouse'], ['Bee', 'Bear'], ['Cat', 'Car'], ['Crab', 'Crown'], ['Kite', 'Key'], ['Train', 'Tree'], ['Bread', 'Bed'], ['Snake', 'Snail']]
