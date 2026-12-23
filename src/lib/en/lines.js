import { SYLLABLES } from './syllables.js'
import { WORD_LISTS } from './words.js'
import { NUMBERS, numberName } from './numbers.js'

/**
 * Tolubi's English lines (American English), spoken by the same voice as
 * the German ones (ElevenLabs, voice "Lumi"). The sentences keep the keys of
 * lib/lumiLines.js; words, colours, feelings, syllables and rhymes have the
 * English word in their key (wort/bear, farbe/red, reim/szene-cat-hat). The
 * recording is public/audio/lumi/en/<key>.mp3.
 *
 * A word is recorded once: wort/bear, and woerter/bear is the same file
 * (FILE_EN). The word lists of the games are in words.js; whoever needs a
 * new word adds it there and it has to be recorded.
 */
const cap = s => s[0].toUpperCase() + s.slice(1)
const slug = w => w.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const entries = (dir, list, text = w => `${cap(w)}.`) => Object.fromEntries(list.map(w => [`${dir}/${slug(w)}`, text(w)]))

const SENTENCES = {
  // menu
  'menue/hallo': "Hi, I'm Tolubi! Tap the yellow button, and off we go.",
  'menue/welches-tier': 'Which animal would you like to be? Tap a picture.',
  'menue/wie-alt': 'How old are you? Tap the number. Then tap the green button.',
  'menue/wer-spielt-heute': "Who's playing today? Tap your picture.",
  'menue/wer-spielt': "Who's playing? Tap your picture.",
  'menue/wirklich-aufhoeren': 'Do you really want to stop? Tap the green button to keep playing.',
  'menue/welches-level': 'Which level would you like to play? The green button plays the next one.',
  'menue/alle-spiele': 'All games.',
  'menue/spielzeit-vorbei': "Playtime is over for today. Tolubi is taking a rest now. We'll play again tomorrow!",
  'menue/internet-spiel': 'Oh, Tolubi needs the internet to get this game. Play another game for now, or try again in a moment.',
  'menue/internet-fehler': 'Oh, Tolubi needs the internet to get this game. Try again in a moment.',
  'menue/gestolpert': 'Oops, Tolubi tripped. Try it one more time.',
  'menue/welt-zahlen': 'Number World. This is where you count and do math.',
  'menue/welt-buchstaben': 'Letter World. This is all about sounds, words, and letters.',
  'menue/welt-denken': 'Puzzle World. This is where you solve puzzles.',
  'menue/welt-gefuehle': 'Feelings World. This is all about feelings and friends.',
  'menue/welt-malen': 'Art World. This is where you paint.',
  // names of the games
  'spielnamen/spiel-number-intro': 'Count and Catch. Catch exactly as many as the sign shows.',
  'spielnamen/spiel-letter-intro': 'ABC Adventure. Feed the letter monsters.',
  'spielnamen/spiel-emotions': 'House of Feelings. Find everyone who feels the same way.',
  'spielnamen/spiel-listen': 'Hide and Listen. Watch where they hop, and find them again!',
  'spielnamen/spiel-shadows': 'Shadow Hunt. Catch the shadows with the flashlight.',
  'spielnamen/spiel-shapes': 'Color Mixer. Mix the color the monster wishes for.',
  'spielnamen/spiel-numbers': 'Star Pictures. Connect the stars in order.',
  'spielnamen/spiel-letters': 'Letter Forest. Tap letters and do magic with Tolubi.',
  'spielnamen/spiel-words2': 'Syllable Hop. Hop with the frog from syllable to syllable.',
  'spielnamen/spiel-bubbles': 'Bubble Pop. Pop the right bubbles.',
  'spielnamen/spiel-words': 'Memory Match. Find the pairs.',
  'spielnamen/spiel-patterns': "Pattern Band. Who's missing from the band?",
  'spielnamen/spiel-sort': 'Sorting Fun. Put everything in the right basket.',
  'spielnamen/spiel-weight': 'Seesaw World. Launch the mouse up to the cheese!',
  'spielnamen/spiel-clock': "Cuckoo Clock. Set the clock for Tolubi's day.",
  'spielnamen/spiel-maze': "Tolubi's Maze. Help Tolubi through the maze.",
  'spielnamen/spiel-rocket-math': 'Math Rocket. Hop from planet to planet with the rocket.',
  'spielnamen/spiel-shapes-land': 'Shape Land. Find circles, triangles, and squares.',
  'spielnamen/spiel-rhyme': 'Rhyme Theater. Find the words that rhyme.',
  'spielnamen/spiel-initial-sound': 'First Sound Fishing. What does the word start with?',
  'spielnamen/spiel-empathy': 'Feelings Detective. What happened, and what would help now?',
  'spielnamen/spiel-shape-build': 'Shape Workshop. Build pictures out of shapes.',
  'spielnamen/spiel-trace': 'Letter Trails. Trace letters and numbers with your finger.',
  'spielnamen/spiel-coloring': 'Art Studio. Paint whatever you like.',
  // greetings
  'begruessung/morgen': "Good morning! I'm so glad you're here.",
  'begruessung/tag': "Hello! I'm so glad you're here.",
  'begruessung/abend': "Good evening! I'm so glad you're here.",
  'begruessung/neu': "Hello! I'm Tolubi. I'm so happy we get to play together.",
  'begruessung/wieder-da': "It's so nice to see you again!",
  // moving
  'bewegung/frosch': 'Jump like a frog! Five times. Here we go!',
  'bewegung/baum': 'Stretch up tall, like a big tree! Arms up, as high as you can.',
  'bewegung/vogel': 'Fly like a bird! Spread your arms and flap.',
  'bewegung/klatschen': 'Clap your hands with Tolubi! Six times.',
  'bewegung/drehen': 'Turn around in a circle, nice and slow.',
  'bewegung/elefant': 'Stomp like an elephant! Four times, really hard.',
  'bewegung/atmen': 'And now, nice and calm. Breathe in deep … and slowly out again.',
  'bewegung/fertig': "Great job! Now we're ready to go on.",
  // feedback
  'rueckmeldung/richtig-1': 'Yes, great!',
  'rueckmeldung/richtig-2': "That's right!",
  'rueckmeldung/richtig-3': 'Exactly!',
  'rueckmeldung/richtig-4': 'Awesome!',
  'rueckmeldung/richtig-5': 'Well done!',
  'rueckmeldung/richtig-6': "Yes, that's it!",
  'rueckmeldung/richtig-7': 'Good thinking!',
  'rueckmeldung/richtig-8': 'You paid close attention!',
  'rueckmeldung/richtig-9': 'You looked very closely!',
  'rueckmeldung/drangeblieben-1': "You didn't give up. Great!",
  'rueckmeldung/drangeblieben-2': 'You kept going! Now you have it.',
  'rueckmeldung/drangeblieben-3': 'See? It helps to keep trying!',
  'rueckmeldung/drangeblieben-4': 'You did it! Good thing you kept going.',
  'rueckmeldung/noch-nicht-1': 'Hmm, not yet.',
  'rueckmeldung/noch-nicht-2': 'Almost!',
  'rueckmeldung/noch-nicht-3': 'Not quite.',
  'rueckmeldung/noch-nicht-4': "Hmm, that wasn't it.",
  'rueckmeldung/noch-nicht-5': 'Take a close look.',
  'rueckmeldung/fehler-lernen': "That's okay. Mistakes are part of learning.",
  // results
  'ergebnis/meister': "You finished every level. You're a champion!",
  'ergebnis/alle-level': 'You finished every level! Go and get even more stars.',
  'ergebnis/level-offen': 'A new level is open!',
  'ergebnis/nochmal-leichter': 'Try it one more time, or play the easier level.',
  'ergebnis/nochmal': 'Try it one more time.',
  'ergebnis/ueben': "Practice one more time, and you'll really have it.",
  'ergebnis/leichter': 'Try the easier level. It helps you get stronger, and then we go on.',
  'ergebnis/noch-eine-idee': 'Tolubi has one more idea!',
  'ergebnis/bewegen': 'Tolubi wants to move! Will you join in?',
  'ergebnis/sticker-tag': "Surprise! You played all of today's ideas. Here is a new sticker for your album!",
  // help
  'hilfe/hilfe-number-intro': "Count and Catch. Drag the animal under the fruit with your finger and catch exactly as many as the sign says. When you have enough, press the yellow mouth. Then it's time to eat.",
  'hilfe/hilfe-letter-intro': 'ABC Adventure. The monster only eats things that start with its letter. Tap them as they float by. If there are two monsters, drag each thing to its monster.',
  'hilfe/hilfe-initial-sound': 'First Sound Fishing. Tolubi pulls funny things out of the pond. What does the word start with? Bring the catch to the bucket with the right letter. If you tap a frog, it croaks its letter.',
  'hilfe/hilfe-rhyme': "Rhyme Theater. Tap the balloon that rhymes, and the two of them play a funny scene. On the trapeze, press green if it rhymes and red if it doesn't. Later you tap the one that doesn't rhyme, and the hook takes it off the stage. At the end, Tolubi starts a verse, and you tap the word that rhymes.",
  'hilfe/hilfe-numbers': 'Star Pictures. There are pictures hiding in the sky. Tap the stars in order, or slide your finger from star to star. At the last star, the picture appears.',
  'hilfe/hilfe-letters': 'Letter Forest. Tap the letters hanging on the branch, and Tolubi pulls the thing out of the magic pot. Later, letters fall from the trees. Tap them before the hedgehog gets them. At the end, a raven has stolen the last word. Every letter costs him a feather.',
  'hilfe/hilfe-listen': 'Hide and Listen. The things hop into the bushes, and then the bushes trade places. Tolubi calls one of them, or shows its word on a sign. Tap the bush where it is hiding now!',
  'hilfe/hilfe-words': 'Memory Match. Always turn over two cards. If they match, they are yours. From level three on, you take turns with Tolubi. Whoever has more pairs wins. From level five on, there is a magic card with eyes. Whoever turns it over gets a quick look at all the cards.',
  'hilfe/hilfe-patterns': "Pattern Band. The animals play one after another, and one stool is empty. Listen closely. Who's missing? Put the right animal on the stool.",
  'hilfe/hilfe-shapes': "Color Mixer. The monster's thought bubble shows the color it would like. Tap the paint bottles until the tank has that color, and then pull the lever. The wheel on the tank lets the paint out again.",
  'hilfe/hilfe-emotions': 'House of Feelings. Tolubi shows you a face and says the feeling. Find the animal that feels the same way and tap it. Then all the windows close, and you look for the next one. If you tap the sign, Tolubi says the feeling again.',
  'hilfe/hilfe-empathy': 'Feelings Detective. Tap the magnifying glass and watch what happens. Then tap the face that fits, and choose what would help the animal now. You will see right away if it helps.',
  'hilfe/hilfe-maze': "Tolubi's Maze. Collect all the magic potions, and the gate opens. The dragon guards its path. Don't run into it, or it costs you a heart. From level three on, three coins are hidden. If you find them all, the treasure chest at the gate opens.",
  'hilfe/hilfe-shadows': 'Shadow Hunt. Shine the flashlight into the dark room. A shadow in the light stands still. Drag the matching picture onto it, or tap it. The light bulb makes everything bright for a moment, and the cat just runs away.',
  'hilfe/hilfe-bubbles': 'Bubble Pop. The octopus wishes for bubbles with a number. Tap all the bubbles that show that many dots, or that number. If a giant bubble floats by and it fits, it rains stars.',
  'hilfe/hilfe-sort': 'Sorting Fun. Things come rolling along on the belt. Drag each one to the basket monster that collects it. Its sign shows what goes in its basket. You can also tap the thing first and then the monster. Later, trash goes in the trash can.',
  'hilfe/hilfe-clock': 'Cuckoo Clock. Turn the hands until the clock shows the time on the card. If there are two hands, press the check mark when you are done. If there are three times to choose from, tap the one the clock shows.',
  'hilfe/hilfe-words2': 'Syllable Hop. Say the word and clap along. Every clap is a tap on the water, and the frog hops onto a lily pad. When the word is over, tap the thing on the shore, and the frog leaps across. Sometimes you put the syllable pads in order.',
  'hilfe/hilfe-weight': 'Seesaw World. Throw something onto the seesaw. The heavier it is, the higher the animal flies. It should go right up to its food. Later you add packages together. Then you compare two things on the seesaw and put them on the stairs from light to heavy. At the end, you make the seesaw level.',
  'hilfe/hilfe-rocket-math': 'Math Rocket. Figure out where the rocket lands. Take it with your finger and fly it to that planet. It lands where you let go. You can also press the flame, and it hops one planet ahead. The second flame takes it back, and the green check mark lands it. Later you tap the right planet straight away, and at the end you show how many hops it takes.',
  'hilfe/hilfe-shapes-land': 'Shape Land. The owl shows you a shape in its magnifying glass. Tap all the shapes in the picture that look like it. Sometimes you line up shapes by size, continue a parade, or put the matching shape on a thing.',
  'hilfe/hilfe-shape-build': 'Shape Workshop. An animal wishes for something. Drag the shapes into place until it is finished. The arrow turns a shape, and sometimes there is one piece too many. At the end, you get to build on your own.',
  'hilfe/hilfe-trace': 'Letter Trails. Put your finger on the green dot and follow the path. The snail rides along and collects the stars. Finished letters and numbers come to life.',
  'hilfe/hilfe-coloring': "Art Studio. Tap a color and paint with your finger, or fill a space with the bucket. Try the rainbow brush, the glitter, and the stamps! When you press Done, your picture goes up on your wall. In the pictures, you and a grown-up can also get a picture of your own to color in. You can save or print your finished pictures.",
  // letters
  'laute/f': 'Fff.', 'laute/m': 'Mmm.', 'laute/s': 'Sss.',
  'abc/a': 'A is for apple.', 'abc/b': 'B is for bear.', 'abc/c': 'C is for cat.', 'abc/d': 'D is for dog.', 'abc/e': 'E is for elephant.',
  'abc/f': 'F is for fish.', 'abc/g': 'G is for goat.', 'abc/h': 'H is for horse.', 'abc/i': 'I is for igloo.', 'abc/j': 'J is for jellyfish.',
  'abc/k': 'K is for kangaroo.', 'abc/l': 'L is for lion.', 'abc/m': 'M is for mouse.', 'abc/n': 'N is for nose.', 'abc/o': 'O is for octopus.',
  'abc/p': 'P is for penguin.', 'abc/q': 'Q is for queen.', 'abc/r': 'R is for rabbit.', 'abc/s': 'S is for sun.', 'abc/t': 'T is for tiger.',
  'abc/u': 'U is for umbrella.', 'abc/v': 'V is for violin.', 'abc/w': 'W is for watermelon.', 'abc/x': 'X is at the end of fox.',
  'abc/y': 'Y is for yo-yo.', 'abc/z': 'Z is for zebra.',
  'abc/mampf-start': 'Feed the monster!', 'abc/mampf-zwei': 'Two monsters! Who eats what?',
  ...Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map(c => [`buchstabe/${c}`, `${c.toUpperCase()}.`])),
  ...Object.fromEntries(NUMBERS.slice(0, 10).map((w, n) => [`ziffer/${n}`, `${cap(w)}!`])),
  ...Object.fromEntries(Array.from({ length: 41 }, (_, n) => [`zahl/${n}`, `${cap(numberName(n))}.`])),
  // rhymes (games/buchstaben/rhymes.en.js holds the scenes and the verses)
  'reim/reimt-sich-das': 'Do they rhyme?', 'reim/was-reimt': 'What rhymes with it?', 'reim/welches-nicht': "Which word doesn't rhyme?",
  'reim/ballonregen': "It's raining balloons! Pop them all!",
  // hide and listen, first sounds
  'hoeren/wer': 'Who is hiding? Listen closely!', 'hoeren/pass-auf': 'Watch closely where they hide!', 'hoeren/lies': "Read who I'm looking for!",
  'anlaut/womit': 'What does it start with?', 'anlaut/stiefel': 'Oh, an old boot!', 'anlaut/schatz': 'A treasure!',
  // Feelings Detective
  'detektiv/eis': "The bunny's ice cream fell on the ground.", 'detektiv/turm': "The bear's tower fell over.",
  'detektiv/gewitter': "There's thunder and lightning at the mouse's house.", 'detektiv/geschenk': 'The cat gets a present.',
  'detektiv/allein': 'The others are playing without the dog.', 'detektiv/bellen': 'A big dog is barking at the pig.',
  'detektiv/stift': "The fox's pencil broke.", 'detektiv/ballon': 'The lion gets a balloon.', 'detektiv/dunkel': "The light went out in the panda's room.",
  'detektiv/platzen': "The pig's balloon popped.", 'detektiv/bild': 'The cat has finished painting a picture.', 'detektiv/hochturm': 'The mouse has built a tall tower.',
  'detektiv/spaet': 'The lion has been playing all day.', 'detektiv/saft': "The dog's juice spilled.", 'detektiv/regen': "It's raining, and the bear can't go outside.",
  'detektiv/geburtstag': "It's the bunny's birthday today.", 'detektiv/busch': 'Something is rustling in the bush next to the fox.',
  'detektiv/wie-fuehlt': 'How does the animal feel?', 'detektiv/was-tut-gut': 'What would help now?',
  'detektiv/hilfe-arm': 'Give a hug.', 'detektiv/hilfe-teilen': 'Share.', 'detektiv/hilfe-bauen': 'Build it again together.', 'detektiv/hilfe-licht': 'Turn on the light.',
  'detektiv/hilfe-spielen': 'Play together.', 'detektiv/hilfe-mitfreuen': 'Be happy together.', 'detektiv/hilfe-klatschen': 'Clap.', 'detektiv/hilfe-zudecken': 'Tuck them in.',
  'detektiv/hilfe-nachschauen': 'Go and look together.', 'detektiv/hilfe-aufwischen': 'Wipe it up together.', 'detektiv/hilfe-auslachen': 'Laugh at them.',
  'detektiv/hilfe-weggehen': 'Walk away.', 'detektiv/hilfe-schimpfen': 'Yell.',
  // sorting
  'fliessband/schilder': 'Look at the signs!', 'fliessband/tonne': 'Trash goes in the trash can!', 'fliessband/korb': 'Into the right basket!',
  'fliessband/gruppe-tiere': 'Animals.', 'fliessband/gruppe-essen': 'Food.', 'fliessband/gruppe-fahrzeuge': 'Things that go.', 'fliessband/gruppe-spielzeug': 'Toys.',
  'fliessband/gruppe-obst': 'Fruit.', 'fliessband/gruppe-gemuese': 'Vegetables.', 'fliessband/gruppe-suesses': 'Sweets.', 'fliessband/gruppe-hof': 'Farm animals.',
  'fliessband/gruppe-wild': 'Wild animals.', 'fliessband/gruppe-rund': 'Round.', 'fliessband/gruppe-eckig': 'With corners.', 'fliessband/gruppe-gross': 'Big.',
  'fliessband/gruppe-klein': 'Small.', 'fliessband/gruppe-lebt': 'Alive.', 'fliessband/gruppe-lebtnicht': 'Not alive.', 'fliessband/gruppe-muell': 'Trash.',
  // Count and Catch, the band, shapes
  'bruno/fang-so-viele': 'Catch as many as the sign shows.', 'bruno/genug-dann-mampf': 'Do you have enough? Then press the mouth.',
  'bruno/nur-vom-schild': "Only catch what's on the sign.", 'bruno/zwei-sorten': 'Now two kinds at once.', 'bruno/zu-wenig': "That's not enough yet.", 'bruno/zu-viel': 'That was too many.',
  'musterpark/wer-fehlt': "Who's missing from the band?", 'musterpark/wie-weiter': 'How does the band go on?',
  'formen/finde-kreise': 'Find all the circles.', 'formen/finde-quadrate': 'Find all the squares.', 'formen/finde-dreiecke': 'Find all the triangles.',
  'formen/finde-rechtecke': 'Find all the rectangles.', 'formen/finde-ovale': 'Find all the ovals.', 'formen/finde-rauten': 'Find all the diamonds.',
  'formen/finde-sterne': 'Find all the stars.', 'formen/finde-herzen': 'Find all the hearts.', 'formen/welche-form': 'Which shape is this?',
  'formen/klein-nach-gross': 'From small to big!', 'formen/gross-nach-klein': 'From big to small!', 'formen/wer-kommt': 'Who comes next?',
  'formen/kreis': 'A circle.', 'formen/quadrat': 'A square.', 'formen/dreieck': 'A triangle.', 'formen/rechteck': 'A rectangle.', 'formen/oval': 'An oval.', 'formen/raute': 'A diamond.',
  // feelings, stars, shadows
  'gefuehlswelt/wer-schaut-so': 'Who looks like this?', 'gefuehlswelt/hoer-genau-hin': 'Listen closely.',
  'sternbilder/der-reihe-nach': 'Connect the stars in order.', 'sternbilder/rueckwaerts': 'Now we count backwards.', 'sternbilder/zweier': 'Count by twos.', 'sternbilder/fuenfer': 'Count by fives.',
  'schatten/leuchte': 'Shine your light on the shadows!', 'schatten/welches-bild': 'Which picture fits the shadow?', 'schatten/licht-an': 'Lights on!',
  // rocket, seesaw, clock
  'rakete/huepf': 'Press the flame, and the rocket hops!', 'rakete/zurueck': 'Minus hops back!', 'rakete/tippen': 'Where does the rocket land? Tap the planet!',
  'rakete/wie-viele': 'How many hops?', 'rakete/zu-weit': 'Too far!', 'rakete/zu-kurz': 'Not far enough yet!', 'rakete/andersrum': 'The other way!',
  'rakete/plus': 'Plus.', 'rakete/minus': 'Minus.', 'rakete/gleich': 'Equals.', 'rakete/fliegen': 'Take the rocket with your finger and fly it to the planet! It lands where you let go.',
  'wippe/schwer-genug': 'What gets the mouse up to the cheese?', 'wippe/zu-leicht': 'Too light!', 'wippe/zu-schwer': 'Too heavy!',
  'wippe/pakete': "Add packages until it's just right.", 'wippe/ordnen': 'What is heavier? Put two things on the seesaw. Then put them in order on the stairs, from light to heavy!',
  'wippe/gerade': 'Make both sides weigh the same!', 'wippe/tauschen': 'The heavy one belongs further up. Swap the two!',
  'lumistag/stell-die-uhr': 'Set the clock like the one on the card.', 'lumistag/haken': 'Set the clock. Then press the check mark.', 'lumistag/welche-zeit': 'What time is it? Tap the time.',
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`lumistag/uhr-${i + 1}`, `${cap(NUMBERS[i + 1])} o'clock.`])),
  // syllable hop, letter forest, memory match (their sentences share the folder of the words)
  'woerter/frosch-huepfen': 'One hop for every syllable!', 'woerter/frosch-bauen': 'Tap the syllables in order.', 'woerter/frosch-allein': 'Now you hop the syllables on your own.',
  'woerter/zauberkessel': 'Tolubi wants to do magic! Tap the letters, and they fly into the pot.',
  'woerter/buchstabenwald-fallen': 'The letters are falling from the trees! Tap them before they reach the ground.',
  'woerter/rabe-duell': "Oh no, the raven took it! Tap the letters, and he'll drop it.",
  'woerter/tierparty': 'Find two cards that match!', 'woerter/memo-gegen-lumi': "Let's play against each other! Remember the cards. I'll keep my eyes closed.",
  'woerter/memo-ich-bin-dran': "Now it's my turn!", 'woerter/memo-du-bist-dran': "It's your turn!",
  'woerter/memo-zauberblick': 'The magic card! Look quickly!', 'woerter/memo-zauberblick-lumi': 'Oh, the magic card! Now I get to look.',
  'woerter/memo-du-gewinnst': 'You have more pairs. You won!', 'woerter/memo-lumi-gewinnt': 'Yay, this time I have more! You played really well.',
  'woerter/memo-gleich-viele': 'The same number! We both won!',
  // sticker album, a game that is still locked
  'album/erklaerung': "Your sticker album! Every time you play all of Tolubi's ideas, you get a new sticker.",
  'album/leer': "Your sticker album is still empty. Play all of Tolubi's ideas, and you get a surprise sticker!",
  'menue/spiel-schlaeft': "This game is still asleep. Come on, let's play another one!",
  // art studio
  'atelier/los': 'Pick a color and start painting!', 'atelier/eimer': 'The paint bucket. Tap a space.', 'atelier/regenbogen': 'The rainbow brush! It paints in every color.',
  'atelier/glitzer': 'Glitter! It sparkles.', 'atelier/an-der-wand': 'Your picture is on the wall now!', 'atelier/wegwischen': 'Wipe it all away?',
  'atelier/wand-voll': 'The wall is full. Should the oldest picture make room?', 'atelier/eigenes-bild': 'Your very own picture! Get a grown-up to help you.',
  'atelier/zeichnet': "I'm drawing the lines. Just a moment!", 'atelier/eigenes-da': 'Done! Now you can color in your picture.',
  'atelier/geht-nicht': "Sorry, I can't turn this one into a coloring page. Try another picture!",
  // wardrobe
  'schrank/willkommen': "This is my closet! Tap something, and I'll put it on. Tap it again, and I'll take it off.",
  'schrank/neu': "Yay, a present for me! Tap the closet, and let's try it on!",
  'schrank/anziehen-1': 'How do I look?', 'schrank/anziehen-2': 'Oh, I like this!', 'schrank/anziehen-3': 'Pretty fancy, right?', 'schrank/anziehen-4': 'It fits just right!',
  'schrank/ausziehen': 'And off it comes!', 'schrank/alles-aus': "Everything off! Now I'm just me again.",
  'schrank/eingepackt': "This one is still wrapped. Collect stars in the games, and we'll unwrap it!",
  'schrank/platz-head': 'For my head!', 'schrank/platz-face': 'For my face!', 'schrank/platz-neck': 'For my neck!', 'schrank/platz-back': 'For my back!',
  'schrank/platz-hold': 'Something to hold!', 'schrank/platz-top': 'For my tummy!', 'schrank/platz-bottom': 'For my legs!', 'schrank/platz-shoes': 'For my feet!', 'schrank/platz-outfit': 'Something to wear!',
  // Tolubi changes
  'gestalt/neu': 'Yay! I can change! Tap the present!', 'gestalt/aussuchen': 'What should I look like? Turn the wheel and tap the green check mark!',
  'gestalt/chick': "I'm a chick again!", 'gestalt/kueken-neu': "Yay, I'm a chick!", 'gestalt/dino': "Look, now I'm a dinosaur!", 'gestalt/einhorn': "Look, now I'm a unicorn!",
  'gestalt/drache': "Look, now I'm a dragon!", 'gestalt/roboter': "Look, now I'm a robot!",
}

const { WORDS, COLORS, FEELINGS, RHYME_SCENES, RHYME_VERSES, HELD_PAIRS } = WORD_LISTS

export const LINES_EN = {
  ...SENTENCES,
  ...entries('wort', WORDS),
  ...entries('woerter', WORDS),
  ...entries('farbe', COLORS),
  ...entries('gefuehl', FEELINGS),
  ...entries('silbe', SYLLABLES),
  // "Mmm. Mouse!": a held sound with a thing that starts with it
  ...Object.fromEntries(HELD_PAIRS.map(w => [`laut/${w[0]}-wie-${slug(w)}`, `${w[0].toUpperCase()}${w[0]}${w[0]}. ${cap(w)}!`])),
  ...Object.fromEntries(RHYME_SCENES.map(([a, b, text]) => [`reim/szene-${slug(a)}-${slug(b)}`, text])),
  ...Object.fromEntries(RHYME_VERSES.flatMap(([base, text, answer]) => [
    [`reim/vers-${slug(base)}`, text], [`reim/vers-${slug(base)}-ganz`, text.replace(' …', ` ${answer.toLowerCase()}!`)],
  ])),
}

/** The file of a key: a word is recorded once, under wort/ */
export const FILE_EN = key => key.replace(/^woerter\//, 'wort/')
