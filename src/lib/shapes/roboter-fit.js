// Lumi as roboter: corrections per thing, merged over the thing's own fields
// when this shape wears it ({ [id]: { size, at, dx, dy, rot, sy, pose: { sleep: {…} }, hide } }).
// `hide: true`: the thing is not drawn on this shape.
import SHOES from '../wardrobe/shoes.js'
import WORN from './roboter-worn.js'
import { wornFit, offFace } from '../wardrobe.js'

// Sitting, its boots are big and face the front: every shoe a little bigger
// and taller, so it covers the boot (the chick's size left the boot's top
// standing out above the shoe like a second shoe)
const shoes = Object.fromEntries(SHOES.map(t => [t.id, { pose: { sleep: { size: 1.2, sy: 0.58, dy: 12 } } }]))

const FIT = {
  ...shoes,
  // crown and diadem cover the antenna (poking up through their middle it
  // looked broken)
  diadem: { tuft: 'hide' },
  krone: { tuft: 'hide' },
  // the cat ears' band rests on the helmet, not above it: its arch is rounder
  // than the flat helmet, so a little bigger and lower, the ends at the ear
  // pieces (with dy 0.07 alone it still arched over a gap); asleep as on the
  // other pictures (the chick's bigger, lower ears floated above the helmet)
  katzenohren: { size: 1.2, dy: 0.14, pose: { sleep: { size: 1, dy: 0 } } },
  // the moustache over the upper lip: the robot has no nose and its mouth sits
  // between its eyes, so smaller and higher (the chick's lay on the mouth, and
  // laughing or waving under it like a beard)
  schnurrbart: { size: 0.72, pose: { idle: { dy: -12 }, happy: { dy: -19 }, sad: { dy: -16 }, hmm: { dx: 4, dy: -17 }, think: { dx: 4, dy: -17 }, wave: { dy: -21 } } },
  // the masks' eye holes on its eyes, the bridge between them higher: at the
  // chick's size the holes sat low and wide and the bridge hid the mouth
  heldenmaske: { size: 2.05, dy: -0.05, pose: { sad: { dy: -3 }, wave: { dy: -2 } } },
  federmaske: { size: 2.4, dy: -0.05 },
  // the ski goggles a little smaller and higher, like the masks: the dark notch
  // over the nose covered the whole mouth (laughing, the mouth shows under it now)
  skibrille: { size: 2.0, dy: -0.09 },
  // the clown's nose between the eyes: the robot has no nose and its mouth
  // sits between its eyes, so the chick's ball lay right on the mouth (the
  // robot looked mouthless); smaller and higher, the mouth shows under it
  clownsnase: { size: 0.4, dy: -0.04 },
  // sad, the clasped mittens are drawn over what hangs from the neck: the
  // camera, the bell and the heart hung right behind them. Lower, they hang
  // whole below the hands, the strap or ribbon running up behind them
  kamera: { pose: { sad: { dy: 30 } } },
  gloeckchen: { pose: { sad: { dy: 22 } } },
  herzkette: { pose: { sad: { dy: 18 } } },
  // the lantern hangs straight down from its stick: with the hands clasped
  // (sad) or the arm across the chest (thinking) the hand is turned far, and
  // the lantern hung sideways over the other hand
  laterne: { pose: { sad: { rot: -46 }, hmm: { rot: -52 }, think: { rot: -52 } } },
  // thinking, the cone a little further into the mitten: its tip stuck out
  // under the hand as a thin line
  eis: { pose: { hmm: { dy: -6 }, think: { dy: -6 } } },
  // the fairy wings' lower ends peeped out between the legs (pink, and their
  // brown edge when sad or asleep): drawn down to 0.68 of the picture, not 0.75
  fee: { spread: [25, 0.68] },
  // white things on the white robot: a thin dark outline
  schlittschuhe: { ...shoes.schlittschuhe, edge: true },
  astronautenstiefel: { ...shoes.astronautenstiefel, edge: true },
  // the rockets' flames reached below the square when the robot cheers or sits
  rakete: { pose: { happy: { dy: -6 }, sleep: { dy: -6 } } },
}

// Off the eyes and the mouth (offFace in ../wardrobe.js; checked by
// tests/unit/wardrobe-eyes.test.js): per thing and pose the pixels a hat goes
// up, or a held thing's turn. The tall hats sit low on its helmet: a little higher, so their
// brims end above the eyes.
const OFF_FACE = {
  kochmuetze: { idle: 7, wave: 5 },
  zauberhut: { idle: 4, wave: 3 },
  zylinder: { idle: 7, wave: 5 },
  weihnachtsmuetze: { idle: 4 },
}

// Things Tripo painted onto the roboter (scripts/art/worn-from-sheet.mjs): drawn
// from their own picture per pose over the pose picture, not placed by anchors
export default wornFit('roboter', WORN, offFace(FIT, OFF_FACE))
