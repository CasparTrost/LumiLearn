// Lumis Kleiderschrank: corrections per thing for the chick itself, merged over
// the thing's own fields ({ [id]: { size, at, dx, dy, rot, sy, pose: { sleep: {…} }, hide } }),
// the same form as a shape's corrections in ../shapes/<id>-fit.js. A thing's own
// numbers in wardrobe/<slot>.js are what every figure starts from; what only the
// chick needs goes here, so a correction for the chick moves nothing on the others.
// Per pose dx and dy are pixels of the 384 square (along the anchor's tilt).
export default {
  // the hero mask sat low: its band lay over the whole beak (sad, the frown
  // was gone) and over the lower half of each eye. A little higher, the eyes
  // look out of the holes and the beak shows under the band; thinking, about
  // as wide as at rest (it was smaller there, the holes beside the eyes),
  // its tip still clear of the "?"
  heldenmaske: { pose: { idle: { dy: -10 }, happy: { dy: -6 }, sad: { dy: -10 }, wave: { dy: -8 }, hmm: { size: 0.97, dx: -2, dy: -12 }, think: { size: 0.97, dx: -2, dy: -12 } } },
  // thinking, the feathers stood on the "?" beside the head (a face thing is
  // not drawn under the sign as a hat is): the mask a little smaller, more to
  // the left and turned a little further with the head. At rest and sad it
  // lay over the whole beak: a little higher (at rest a little smaller, so
  // the feathers stay in the square and Lumi keeps its size)
  federmaske: { pose: { idle: { size: 0.97, dy: -6 }, sad: { dy: -12 }, hmm: { size: 0.83, dx: -10, dy: -2, rot: -5 }, think: { size: 0.83, dx: -10, dy: -2, rot: -5 } } },
  // the lower wings stood out under the belly beside the legs as two dark
  // points: drawn down to 0.58 of the picture (was 0.66), they end behind the body
  schmetterling: { spread: [30, 0.58] },
  // the fairy's lower wings peeped out between the legs: drawn down to 0.62
  // (was 0.75). Sitting, only the right wing showed beside the wide body: a
  // little bigger and 8 px to the left, one stands out at each side
  fee: { spread: [25, 0.62], pose: { sleep: { size: 0.85, dx: -8, dy: 4 } } },
  // sitting, the big feet stuck up out of the low shoes: the elf shoes and
  // the monster paws a little bigger and a few px higher, so the toes are in
  // them, not over the rim
  elfenschuhe: { pose: { sleep: { size: 1.3, dy: 10 } } },
  monsterpfoten: { pose: { sleep: { size: 1.2, dy: 12 } } },
  // sitting, the foot showed under the boot between the blade's posts: the
  // skates 8 px lower, the boot over the heel (the blade still in the square)
  schlittschuhe: { pose: { sleep: { dy: 22 } } },
  // the lantern hung from the wing at the hip down onto the right foot and
  // read as lying on the floor (at 44 px a ball at the feet): as when
  // thinking, a little smaller and 16 px up, the stick end still under the
  // wing tip, it hangs beside the leg above the foot
  // with hmm and think the lantern still hung from the wing tip down to the
  // floor beside the left foot: a little smaller, 8 px in and 28 px up, it
  // ends at the height of the other poses, the stick end still under the wing
  laterne: { pose: { idle: { size: 0.85, dy: -16 }, sad: { size: 0.85, dy: -16 }, wave: { size: 0.85, dy: -16 }, hmm: { size: 0.8, dx: 8, dy: -28 }, think: { size: 0.8, dx: 8, dy: -28 } } },
  // sitting, the wide body hid the whole pack but the two red nose cones at
  // the top corners of the head, which read as red ears at 44 px: a little
  // bigger and 11 px lower, the silver bodies and red fins show beside the
  // body as when standing
  rakete: { pose: { sleep: { size: 1.0, dy: -8 } } },
  // the dark nose notch of the goggles lay over the whole beak, the chick
  // showed a black triangle instead: a little smaller and a little higher,
  // the frame still over both eyes, the beak tip shows under the notch
  skibrille: { size: 2.0, dy: -0.06 },
}
