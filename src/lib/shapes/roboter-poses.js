// Lumi as the robot (lib/shapes.js): the anchors and polygons of each of its
// seven pictures, in the same form and the same 384 × 384 square as the
// chick's POSES in lib/wardrobe.js (the 512 px pictures drawn into it).
// Measured with scripts/art/wardrobe-anchors.mjs FIGURE=roboter.
//
//   head   the top of the helmet; tuft: the antenna (hidden under a
//          covering hat, drawn again over a crown or a headband)
//   wings  the arms and mitten hands, kept in front of a painted outfit
//   grip   the mitten that holds; soles: the boots cut away under shoes
//   feet   sitting: the boots in front of the body
//   front  the mittens that lie in front of the chest: drawn again over
//          what hangs from the neck (a medal, a tie, a scarf's end); the
//          mittens only, an arm drawn again would hide a painted sleeve
const mirror = pts => pts.map(([x, y]) => [384 - x, y])
// the antenna traced (ball, stem, base disc, 2 px around them): a rectangle
// took in a box of helmet that was drawn back over a wreath or a band at the
// antenna's base. ball: [x, y, r]; stem: [left, right]; disc: [left, right, top, bottom]
const antenna = ([bx, by, br], [sl, sr], [dl, dr, dt, db], m = 2) => {
  const pts = [], R = br + m, cx = (dl + dr) / 2, cy = (dt + db) / 2, rx = (dr - dl) / 2 + m, ry = (db - dt) / 2 + m
  const from = 90 + Math.asin(Math.min(1, (bx - sl + m) / R)) * 180 / Math.PI
  for (let a = from; a <= 540 - from + 0.01; a += (540 - 2 * from) / 16) {
    const r = a * Math.PI / 180; pts.push([Math.round(bx + R * Math.cos(r)), Math.round(by + R * Math.sin(r))])
  }
  pts.push([sr + m, dt - m])
  for (let a = -60; a <= 240; a += 20) { const r = a * Math.PI / 180; pts.push([Math.round(cx + rx * Math.cos(r)), Math.round(cy + ry * Math.sin(r))]) }
  pts.push([sl - m, dt - m])
  return pts.map(([x, y]) => [Math.round(x), Math.round(y)])
}

const POSES = {
  idle: {
    head: { x: 192, y: 63, rot: 0, w: 192 },
    face: { x: 192, y: 146, rot: 0, w: 100 },
    neck: { x: 192, y: 214, rot: 0, w: 150 },
    back: { x: 192, y: 220, rot: 0, w: 190 },
    hold: { x: 292, y: 274, rot: 12, w: 95 },
    // the mitten itself: the old polygon took in the white cuff above it (a
    // held stick ended at the wrist, a cone was cut off straight there) and
    // missed the mitten's right side
    grip: [[271, 270], [276, 264], [282, 258], [290, 254], [300, 251], [312, 250], [324, 262], [326, 290], [318, 306], [300, 310], [285, 305], [270, 298], [266, 285], [268, 274]],
    top: { x: 192, y: 216, rot: 0, w: 160 },
    bottom: { x: 192, y: 292, rot: 0, w: 160 },
    shoes: { x: 192, y: 362, rot: 0, w: 70, step: 48 },
    soles: [[94, 336], [294, 336], [294, 384], [94, 384]],
    tuft: antenna([192, 26, 16], [186, 199], [177, 208, 54, 69]),
    wings: [
      [[96, 212], [124, 210], [130, 236], [115, 258], [112, 300], [90, 306], [66, 292], [64, 262], [86, 246]],
      mirror([[96, 212], [124, 210], [130, 236], [115, 258], [112, 300], [90, 306], [66, 292], [64, 262], [86, 246]]),
    ],
  },
  happy: {
    head: { x: 192, y: 63, rot: 0, w: 192 },
    face: { x: 192, y: 150, rot: 0, w: 104 },
    neck: { x: 192, y: 216, rot: 0, w: 150 },
    back: { x: 192, y: 222, rot: 0, w: 190 },
    hold: { x: 308, y: 182, rot: -10, w: 95 },
    grip: [[290, 160], [318, 158], [332, 175], [328, 200], [306, 208], [290, 195]],
    top: { x: 192, y: 220, rot: 0, w: 160 },
    bottom: { x: 192, y: 292, rot: 0, w: 160 },
    shoes: { x: 192, y: 362, rot: 0, w: 70, step: 52 },
    soles: [[86, 336], [304, 336], [304, 384], [86, 384]],
    tuft: antenna([192, 28, 18], [185, 199], [175, 209, 59, 75]),
    wings: [
      [[58, 165], [95, 158], [114, 185], [134, 214], [142, 242], [122, 250], [100, 226], [68, 206]],
      mirror([[58, 165], [95, 158], [114, 185], [134, 214], [142, 242], [122, 250], [100, 226], [68, 206]]),
    ],
  },
  sad: {
    head: { x: 192, y: 63, rot: 0, w: 192 },
    face: { x: 192, y: 166, rot: 0, w: 104 },
    neck: { x: 192, y: 232, rot: 0, w: 140 },
    back: { x: 192, y: 236, rot: 0, w: 180 },
    hold: { x: 218, y: 284, rot: 46, w: 92 },
    // the right mitten itself (the old polygon took in the arm and the belt
    // beside it: they were drawn again over what hangs from the hand)
    grip: [[192, 270], [197, 264], [204, 260], [212, 258], [223, 260], [232, 267], [237, 280], [236, 293], [230, 301], [220, 306], [208, 306], [198, 302], [193, 295], [191, 283]],
    top: { x: 192, y: 236, rot: 0, w: 150 },
    bottom: { x: 192, y: 300, rot: 0, w: 150 },
    shoes: { x: 192, y: 362, rot: 0, w: 66, step: 46 },
    soles: [[98, 336], [290, 336], [290, 384], [98, 384]],
    tuft: antenna([190, 30, 19], [182, 197], [172, 207, 58, 76]),
    // the two mittens clasped in front of the chest: a medal, a tie or a
    // scarf's end hangs behind them, not over them
    front: [[145, 281], [147, 270], [151, 264], [157, 260], [165, 257], [174, 258], [182, 260], [187, 265], [190, 270], [192, 269], [196, 263], [202, 260], [211, 258], [222, 260], [232, 267], [238, 280], [237, 293], [230, 302], [220, 308], [209, 308], [199, 304], [192, 299], [186, 303], [180, 306], [172, 308], [162, 306], [152, 300], [147, 291]],
    wings: [
      [[129, 224], [159, 224], [161, 240], [156, 252], [171, 261], [186, 269], [190, 282], [188, 300], [177, 309], [157, 311], [142, 297], [132, 277], [127, 255]],
      mirror([[129, 224], [159, 224], [161, 240], [156, 252], [171, 261], [186, 269], [190, 282], [188, 300], [177, 309], [157, 311], [142, 297], [132, 277], [127, 255]]),
    ],
  },
  hmm: {
    head: { x: 180, y: 63, rot: -4, w: 192 },
    face: { x: 186, y: 150, rot: -6, w: 96 },
    neck: { x: 182, y: 216, rot: 0, w: 140 },
    back: { x: 182, y: 222, rot: 0, w: 180 },
    hold: { x: 196, y: 272, rot: 52, w: 92 },
    // the mitten of the arm across the chest (the old polygon missed its top
    // and took in the belly under it: a lantern hanging there got a white notch)
    grip: [[158, 256], [162, 247], [170, 241], [182, 239], [194, 240], [202, 246], [207, 256], [207, 268], [201, 278], [191, 284], [178, 285], [167, 281], [160, 273], [157, 264]],
    top: { x: 182, y: 220, rot: 0, w: 148 },
    bottom: { x: 184, y: 292, rot: 0, w: 152 },
    shoes: { x: 188, y: 362, rot: 0, w: 66, step: 50 },
    soles: [[92, 336], [296, 336], [296, 384], [92, 384]],
    tuft: antenna([173, 29, 18], [167, 180], [158, 191, 57, 73]),
    // the two mittens in front of the chest: the one at the chin and the one
    // of the arm across the chest (the chin mitten alone, and not all of it,
    // let a medal or a tie hang over the other). Only the mittens: an arm
    // drawn again here would wipe out a painted sleeve under a neck thing
    front: [[165, 184], [185, 187], [191, 199], [188, 207], [191, 218], [191, 230], [187, 238], [194, 239], [202, 245], [208, 256], [208, 268], [202, 279], [191, 285], [178, 286], [166, 282], [159, 274], [156, 264], [157, 255], [161, 248], [158, 246], [150, 243], [143, 236], [142, 223], [146, 208], [153, 197]],
    wings: [
      [[156, 196], [182, 188], [200, 202], [198, 232], [172, 246], [150, 234]],
      [[126, 222], [147, 232], [167, 240], [190, 242], [205, 252], [208, 267], [195, 274], [168, 274], [155, 266], [138, 256], [129, 245]],
      [[230, 214], [256, 218], [264, 242], [244, 264], [222, 252]],
    ],
  },
  wave: {
    head: { x: 194, y: 62, rot: 0, w: 192 },
    face: { x: 192, y: 150, rot: 0, w: 100 },
    neck: { x: 194, y: 214, rot: 0, w: 150 },
    back: { x: 194, y: 220, rot: 0, w: 185 },
    hold: { x: 92, y: 272, rot: -15, w: 92 },
    grip: [[72, 252], [100, 250], [115, 265], [110, 292], [88, 300], [70, 286]],
    top: { x: 194, y: 220, rot: 0, w: 155 },
    bottom: { x: 194, y: 292, rot: 0, w: 155 },
    shoes: { x: 194, y: 362, rot: 0, w: 66, step: 50 },
    soles: [[96, 336], [296, 336], [296, 384], [96, 384]],
    tuft: antenna([196, 29, 17], [189, 202], [180, 211, 55, 72]),
    wings: [
      [[118, 212], [142, 218], [132, 248], [112, 266], [110, 296], [80, 302], [64, 282], [90, 250]],
      [[260, 215], [278, 205], [290, 175], [310, 164], [332, 180], [322, 210], [300, 226], [280, 242], [262, 240]],
    ],
  },
  sleep: {
    head: { x: 210, y: 112, rot: 3, w: 192 },
    face: { x: 207, y: 210, rot: 0, w: 104 },
    neck: { x: 205, y: 268, rot: 0, w: 140 },
    back: { x: 205, y: 252, rot: 0, w: 180 },
    hold: { x: 330, y: 360, rot: 0, w: 84 },
    top: { x: 205, y: 270, rot: 0, w: 150 },
    bottom: { x: 194, y: 308, rot: 0, w: 196 },
    // the boots lie at 121 and 264: the middle between them and half their distance
    // (it was 205 and 95: the right shoe sat beside the right boot)
    shoes: { x: 193, y: 344, rot: 0, w: 68, step: 71 },
    // (the ball reaches 184 on the left: without the margin a crown left a rim of it showing)
    tuft: antenna([203, 72, 19], [195, 210], [184, 219, 100, 120]),
    sign: [[[288, 82], [292, 78], [300, 74], [309, 71], [314, 71], [318, 74], [327, 97], [324, 103], [310, 109], [299, 111], [296, 109], [288, 85]], [[271, 102], [285, 96], [293, 97], [301, 116], [300, 121], [282, 128], [275, 125], [268, 107]]],
    // only the two mittens in the lap (the arms go under a bottom: it stays one piece)
    wings: [
      [[152, 313], [159, 302], [172, 297], [185, 300], [192, 307], [190, 322], [185, 334], [174, 339], [161, 337], [154, 329]],
      [[194, 307], [201, 299], [214, 295], [225, 298], [232, 307], [232, 321], [227, 334], [214, 339], [201, 336], [195, 325]],
    ],
    feet: [
      [[85, 316], [97, 296], [118, 288], [140, 291], [158, 303], [167, 320], [165, 347], [153, 366], [130, 377], [106, 375], [90, 361], [83, 341]],
      [[225, 325], [235, 305], [253, 293], [274, 293], [291, 303], [300, 320], [299, 347], [289, 366], [269, 377], [246, 375], [230, 359], [224, 341]],
    ],
  },
}
// thinking is the same picture as hmm, with the "?"
POSES.think = { ...POSES.hmm, sign: [[[262, 42], [268, 34], [275, 30], [287, 29], [295, 32], [302, 39], [303, 49], [302, 53], [286, 70], [282, 72], [276, 72], [274, 70], [263, 51]]] }
export default POSES
