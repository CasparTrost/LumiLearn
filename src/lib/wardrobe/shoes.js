// Lumis Kleiderschrank: shoes. The pair picture is cut in two, one shoe on each
// foot; anchor: a foot (`at` is a point of the LEFT shoe), width a foot's.
// The fields are explained in ../wardrobe.js; the stars come from ORDER there.
// Picture: public/sprites/wardrobe/<id>.webp, made with Tripo (scripts/art/png-to-webp.mjs).
import { tr } from '../lang.js'

export default [
  { id: 'turnschuhe', name: tr('Turnschuhe', 'Sneakers'),                slot: 'shoes', src: 'sprites/wardrobe/turnschuhe.webp', at: [0.27, 0.78], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.2, 0.95, 0.8] },
  { id: 'gummistiefel', name: tr('Gummistiefel', 'Rain boots'),            slot: 'shoes', src: 'sprites/wardrobe/gummistiefel.webp', at: [0.27, 0.84], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.14, 0.95, 0.86] },
  { id: 'hasenpantoffeln', name: tr('Hasenpantoffeln', 'Bunny slippers'),     slot: 'shoes', src: 'sprites/wardrobe/hasenpantoffeln.webp', at: [0.27, 0.79], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.19, 0.95, 0.81] },
  { id: 'ballettschuhe', name: tr('Ballettschuhe', 'Ballet shoes'),         slot: 'shoes', src: 'sprites/wardrobe/ballettschuhe.webp', at: [0.27, 0.83], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.14, 0.95, 0.85] },
  { id: 'flipflops', name: tr('Flip-Flops', 'Flip-flops'),              slot: 'shoes', src: 'sprites/wardrobe/flipflops.webp', at: [0.27, 0.79], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.19, 0.95, 0.81] },
  { id: 'cowboystiefel', name: tr('Cowboystiefel', 'Cowboy boots'),         slot: 'shoes', src: 'sprites/wardrobe/cowboystiefel.webp', at: [0.27, 0.87], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.11, 0.95, 0.89] },
  { id: 'rollschuhe', name: tr('Rollschuhe', 'Roller skates'),           slot: 'shoes', src: 'sprites/wardrobe/rollschuhe.webp', at: [0.27, 0.81], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.17, 0.95, 0.83] },
  { id: 'clownsschuhe', name: tr('Clownsschuhe', 'Clown shoes'),           slot: 'shoes', src: 'sprites/wardrobe/clownsschuhe.webp', at: [0.27, 0.80], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.17, 0.95, 0.82] },
  { id: 'monsterpfoten', name: tr('Monsterpfoten', 'Monster feet'),         slot: 'shoes', src: 'sprites/wardrobe/monsterpfoten.webp', at: [0.27, 0.74], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.24, 0.95, 0.76] },
  { id: 'holzschuhe', name: tr('Holzschuhe', 'Wooden shoes'),            slot: 'shoes', src: 'sprites/wardrobe/holzschuhe.webp', at: [0.27, 0.81], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.17, 0.95, 0.83] },
  { id: 'flossen', name: tr('Taucherflossen', 'Swim fins'),           slot: 'shoes', src: 'sprites/wardrobe/flossen.webp', at: [0.27, 0.85], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.13, 0.95, 0.87] },
  { id: 'wanderstiefel', name: tr('Wanderstiefel', 'Hiking boots'),         slot: 'shoes', src: 'sprites/wardrobe/wanderstiefel.webp', at: [0.27, 0.82], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.16, 0.95, 0.84] },
  { id: 'schlittschuhe', name: tr('Schlittschuhe', 'Ice skates'),           slot: 'shoes', src: 'sprites/wardrobe/schlittschuhe.webp', at: [0.27, 0.87], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.11, 0.95, 0.89] },
  { id: 'elfenschuhe', name: tr('Elfenschuhe', 'Elf shoes'),              slot: 'shoes', src: 'sprites/wardrobe/elfenschuhe.webp', at: [0.27, 0.74], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.24, 0.95, 0.76] },
  { id: 'astronautenstiefel', name: tr('Astronautenstiefel', 'Astronaut boots'), slot: 'shoes', src: 'sprites/wardrobe/astronautenstiefel.webp', at: [0.27, 0.83], size: 3.0, sy: 0.5, dy: 0.25, pose: { sleep: { dy: 14, size: 1.12 } }, box: [0.05, 0.15, 0.95, 0.85] },
]
