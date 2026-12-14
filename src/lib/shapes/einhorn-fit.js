// Lumi as einhorn: corrections per thing, merged over the thing's own fields
// when this shape wears it ({ [id]: { size, at, dx, dy, rot, sy, pose: { sleep: {…} }, hide } }).
// `hide: true`: the thing is not drawn on this shape.
import WORN from './einhorn-worn.js'
import { wornFit, offFace } from '../wardrobe.js'

const FIT = {
  // the unicorn headband's horn stood on top of the unicorn's own: the own
  // horn and ears go under it (cat and bunny ears keep the own ears and horn:
  // hiding them left a gap above the headband)
  // (the cut-away ears left flat-topped stumps beside the band's ends, both
  // drooping ears under it when sad: the band a little bigger covers them)
  einhornreif: { tuft: 'hide', pose: { idle: { size: 1.09 }, happy: { size: 1.09 }, sad: { size: 1.16, dy: 6 }, hmm: { size: 1.09 }, think: { size: 1.09 }, sleep: { size: 1.09 }, wave: { size: 1.09 } } },
  // cat and bunny ears: the band's ears lie over the unicorn's own ears
  // (one pair of ears; drawn again in front, its own ears stood beside them)
  // and the horn stands in front of the band. Asleep the cat ears were 1.15
  // times bigger still (the chick's sleeping head): the band's left end hung
  // beside the face, its ear far out to the left. Their own size there, a
  // little to the right, on the middle of the head
  katzenohren: { tuft: null, size: 1.2, dy: 0.06, pose: { sleep: { size: 1, dx: 10 } } },
  hasenohren: { tuft: null, size: 1.4, dy: 0.04 },
  // the antennae's band over the mane, its ends on the head, not hanging
  // beside the face (narrower and higher; the horn stands in front)
  antennen: { size: 1.3, dy: -0.06 },
  // a diadem lets the horn come through, like a crown
  diadem: { tuft: 'front' },
  // white things on the white unicorn: a thin dark outline (the white ruff
  // was lost on the white neck in the game bar)
  schlittschuhe: { edge: true },
  astronautenstiefel: { edge: true },
  halskrause: { edge: true },
  // thinking, the hats were made 5 to 13% smaller (the chick's thinking head
  // is smaller; the unicorn's is not): the hat shrank when it thinks. Their
  // own size there; the bobble hat, the cap and the chef's hat also upright,
  // as the head is (leant, the bobble stuck out of the square)
  muetze: { pose: { hmm: { size: 1, rot: 0 }, think: { size: 1, rot: 0 } } },
  cowboyhut: { pose: { hmm: { size: 1 }, think: { size: 1 } } },
  zauberhut: { pose: { hmm: { size: 1 }, think: { size: 1 } } },
  matrosenmuetze: { pose: { hmm: { size: 1 }, think: { size: 1 } } },
  basecap: { pose: { hmm: { size: 1, rot: 0 }, think: { size: 1, rot: 0 } } },
  kochmuetze: { pose: { hmm: { size: 1, rot: 0 }, think: { size: 1, rot: 0 } } },
  // the cape's collar (drawn in front) had its top edge on the mouth: it cut
  // off the tongue, and asleep the lower half of the mouth. A little lower
  umhang: { pose: { idle: { dy: 4 }, happy: { dy: 5 }, wave: { dy: 5 }, sleep: { dy: 16 } } },
  // the rockets' flames reached below the square when the unicorn cheers
  rakete: { pose: { happy: { dy: -6 } } },
  // the clown nose lay on the mouth (only the tongue showed under it): its
  // nose is the two nostrils just under the eyes, the mouth right below them.
  // Smaller, on the nostrils, the mouth free under it
  clownsnase: { size: 0.4, dy: 0.09, pose: { happy: { dx: -3, dy: -4 }, sad: { dx: -3, dy: 3 }, hmm: { dx: -4, dy: 1 }, think: { dx: -4, dy: 1 }, wave: { dy: -4 } } },
  // the moustache covered the whole mouth (placed for the chick's beak, far
  // under the eyes): smaller, under the nostrils, over the upper lip only,
  // turning about its own middle
  schnurrbart: { at: [0.5, 0.5], size: 0.68, dy: 0.2, pose: { happy: { dy: -3 }, wave: { dy: -3 }, hmm: { dx: -7, dy: 0 }, think: { dx: -7, dy: 0 }, sad: { size: 0.9, dy: -1 } } },
}

// Off the eyes and the mouth (offFace in ../wardrobe.js; checked by
// tests/unit/wardrobe-eyes.test.js): per thing and pose the pixels a hat goes
// up, or a held thing's turn. Its eyes sit high and big under the mane: the tall hats and,
// thinking, the cocked hats over the eye that looks up, a little higher.
// (Thinking, the hats went up by 6 to 12 and the cap was made smaller while
// the head anchor leant the wrong way (-3°, einhorn-poses.js); lifted, the
// unicorn headband stood off the mane and showed where its own horn is cut
// away. With the head upright the headband and the bunny ears need no lift,
// the others only as much as keeps the eyes free.)
// Cheering, the hoof holds things up beside the eye: they lean outward.
const OFF_FACE = {
  muetze: { wave: 5 },
  piratenhut: { wave: 6 },
  basecap: { wave: 7 },
  propellermuetze: { hmm: 2, think: 2, wave: 7 },
  kochmuetze: { idle: 6, sad: 6, hmm: 4, think: 4, wave: 13 },
  eierschale: { wave: 4 },
  zauberhut: { idle: 5, sad: 5, wave: 12 },
  zylinder: { idle: 6, sad: 7, hmm: { up: 8, size: 0.98 }, think: { up: 8, size: 0.98 }, wave: 13 },
  weihnachtsmuetze: { idle: 5, sad: 4, wave: 5 },
  krone: { hmm: 7, think: 7, wave: 2 },
  lolli: { happy: { rot: 17 } },
  zuckerwatte: { happy: { rot: 32 } },
  eis: { happy: { rot: 32 } },
  ukulele: { happy: { rot: 32 } },
  windrad: { happy: { dx: 6 } },
  ballon: { sad: { rot: 7 } },
  zauberstab: { sad: { dx: 6 } },
}

// Things Tripo painted onto the einhorn (scripts/art/worn-from-sheet.mjs): drawn
// from their own picture per pose over the pose picture, not placed by anchors
export default wornFit('einhorn', WORN, offFace(FIT, OFF_FACE))
