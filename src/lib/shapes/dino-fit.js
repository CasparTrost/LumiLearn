// Lumi as the dino: corrections per thing, merged over the thing's own fields
// when the dino wears it ({ [id]: { size, at, dx, dy, rot, sy, pose: { sleep: {…} }, hide } }).
// `hide: true`: the thing is not drawn on the dino. `worn`: see wornFit in ../wardrobe.js.
import HEAD from '../wardrobe/head.js'
import SHOES from '../wardrobe/shoes.js'
import FACE from '../wardrobe/face.js'
import WORN from './dino-worn.js'
import { wornFit, offFace } from '../wardrobe.js'

// The dino's head hardly turns when it thinks (the chick's does): every hat
// sits as on the front views, not tilted like the chick's, only lifted off
// the eye that looks up and turned a little with its brow.
const straight = { dx: 0, dy: -14, rot: -4, size: 0.94 }
// waving, its eyes open wide: the hats whose brim comes low a little higher
const LOW = ['zylinder', 'krone', 'kochmuetze', 'weihnachtsmuetze', 'zauberhut', 'eierschale']
const hats = Object.fromEntries(HEAD.map(t => [t.id, { pose: { hmm: straight, think: straight, ...(LOW.includes(t.id) ? { wave: { dy: -5 } } : null) } }]))
// the party hat is tall and sits above the eyes anyway: hardly lifted
hats.partyhut = { pose: { hmm: { ...straight, dy: -2 }, think: { ...straight, dy: -2 } } }
// waving, the doctor's hat turned level: its tassel hangs beside the eye, not on it
hats.doktorhut.pose.wave = { rot: -4, dx: -3 }

// Thinking, its face is hardly turned (the chick's is): glasses and masks a
// little wider than the chick's and on its eyes, which look up, not pushed down.
const level = { size: 0.97, dx: 0, dy: -3 }
const glasses = Object.fromEntries(FACE.filter(t => !['clownsnase', 'schnurrbart'].includes(t.id)).map(t => [t.id, { pose: { hmm: level, think: level } }]))

// Sitting, its feet are big and lie flat in front: the shoes as big as the feet.
const shoes = Object.fromEntries(SHOES.map(t => [t.id, { pose: { sleep: { dy: 2, size: 1 } } }]))

const FIT = {
  ...hats,
  ...glasses,
  ...shoes,
  // the crown and the wreath sit around the head: the big spike stands
  // behind their front, not drawn over it
  krone: { ...hats.krone, tuft: null },
  // the cat ears' band rests on its head behind the crest, not above it
  katzenohren: { ...hats.katzenohren, dy: 0.09 },
  blumenkranz: { ...hats.blumenkranz, tuft: null },
  // its head is big and the hand low: the balloon leans out beside the
  // head on its string, not in front of the face
  ballon: { pose: { idle: { rot: 22 }, sad: { rot: 30 }, hmm: { rot: 22 }, think: { rot: 22 }, wave: { rot: 24 } } },
  // the antennae's band arched over its head with sky between band and
  // head: a little lower, it rests on the head
  antennen: { ...hats.antennen, dy: 0.05 },
  // thinking, the unicorn band was lifted like a hat and floated over the
  // crest: lifted only as far as the eye that looks up needs
  einhornreif: { pose: { hmm: { ...straight, dy: -10 }, think: { ...straight, dy: -10 } } },
  // the halo sat on the tip of the big spike, the tip hidden behind its
  // ring: a little higher, the spike drawn in front, it floats over the head
  heiligenschein: { ...hats.heiligenschein, tuft: 'front', dy: -0.03 },
  // the clown nose on its nostrils and a little smaller: the chick's sat low
  // on its snout, on the top of the mouth (sad and thinking on all of it)
  clownsnase: { size: 0.42, dy: 0.1 },
  // the moustache right under the nostrils, on the upper lip (the chick's
  // goes down laughing and waving: on the dino it hung on the chin)
  // sad, its head hangs low and the moustache lay on the frown: up on the
  // upper lip there too
  schnurrbart: { pose: { idle: { dy: -8 }, happy: { dy: -10 }, sad: { dy: -14 }, hmm: { dy: -8 }, think: { dy: -8 }, wave: { dy: -10 } } },
  // its mouth starts right under the nostrils, level with the bottom of its
  // eyes: the ski goggles' rim and the diving mask's nose lay on the whole
  // mouth. The goggles higher (the eyes stay in the lens); the diving mask
  // higher and a little flatter, the mouth shows under its nose (its frame
  // now touches the bottom of the eyes)
  // Sad and thinking, its small mouth sits higher under the snout: the
  // goggles' nose notch and the mask's nose part still lay on it there,
  // lifted a few pixels more in those poses (the eyes stay in the lens)
  skibrille: { ...glasses.skibrille, dy: -0.15, pose: { hmm: { ...level, dy: -7 }, think: { ...level, dy: -7 } } },
  taucherbrille: { ...glasses.taucherbrille, dy: -0.1, sy: 0.9, pose: { sad: { dy: -8 }, hmm: { ...level, dy: -10 }, think: { ...level, dy: -10 } } },
  // the hero mask and the feather mask lay over the top half of the open
  // mouth, the eyes low in their holes: a little higher, the eyes in the
  // middle of the holes and the mouth below the mask. Thinking, the feather
  // plume hid the "?" beside the head (it is drawn again only over a hat):
  // the mask a little smaller and turned with the head, the plume left of it
  heldenmaske: { ...glasses.heldenmaske, dy: -0.08 },
  federmaske: { ...glasses.federmaske, dy: -0.06, pose: { ...glasses.federmaske.pose, think: { size: 0.9, dx: -6, dy: -2, rot: -12 } } },
  // sad, the chick's ruff goes 6 px down: on the dino it lay under the chin
  // on the chest
  halskrause: { pose: { sad: { dy: 0 } } },
  // sitting, the lower edge of the wings peeped out under its body: higher;
  // the fairy's and the butterfly's lower wings a little shorter (standing,
  // their tips peeped out between its legs and beside its hip)
  engel: { pose: { sleep: { dy: 0 } } },
  fee: { spread: [25, 0.7], pose: { sleep: { dy: -8 } } },
  schmetterling: { spread: [30, 0.62], pose: { sleep: { dy: -10 } } },
  // cheering and sad, the cone's tip stuck out alone under the paw: held
  // nearer the tip (sad a little smaller, the scoops stay off the eye)
  eis: { pose: { happy: { dx: 2, dy: -18 }, sad: { size: 0.85, dy: -10 } } },
  // its body is wide and its legs short: of the rocket's flames only the tips
  // peeped out between its legs, like orange thorns. Drawn down to the nozzles;
  // the tubes, noses and fins beside its body still say rocket
  rakete: { spread: [12, 0.8] },
  // the paw drawn again over the ukulele's wide body cut straight-edged
  // patches into it (cheering a green wedge, thinking a green block): held
  // behind the dino, the paw in front of its neck. Sad, the paws lie on the
  // belly and it would vanish behind it: in front there, a little to the left,
  // its body hanging beside the fingers
  ukulele: { pose: { happy: { behind: true }, hmm: { rot: 0 }, think: { rot: 0 }, sad: { dx: -12 } } },
}

// Off the eyes and the mouth (offFace in ../wardrobe.js; checked by
// tests/unit/wardrobe-eyes.test.js): per thing and pose the pixels a hat goes
// up, or a held thing's turn. Waving, its eyes open wide right under the brim; the tall hats sit low
// on its round head. Cheering, the paw holds things up beside the eye: an ice
// cream, candy floss and the ukulele lean outward, off the eye.
const OFF_FACE = {
  muetze: { wave: 6 },
  piratenhut: { wave: 5 },
  basecap: { idle: 3, hmm: 2, think: 2, wave: 4 },
  propellermuetze: { wave: 5 },
  kochmuetze: { idle: 6, hmm: 4, think: 4, wave: { up: 8, size: 0.98 } },
  cowboyhut: { wave: 2 },
  feuerwehrhelm: { wave: 2 },
  zauberhut: { idle: 5, hmm: 3, think: 3, wave: 8 },
  matrosenmuetze: { wave: 2 },
  zylinder: { idle: 6, hmm: 4, think: 4, wave: 10 },
  weihnachtsmuetze: { idle: 4, hmm: 3, think: 3 },
  lolli: { happy: { rot: 8 } },
  zuckerwatte: { happy: { rot: 22 } },
  eis: { happy: { rot: 22 } },
  ukulele: { happy: { rot: 27 } },
}

// Things Tripo painted onto the dino (scripts/art/worn-from-sheet.mjs): drawn
// from their own picture per pose over the pose picture, not placed by anchors
export default wornFit('dino', WORN, offFace(FIT, OFF_FACE))
