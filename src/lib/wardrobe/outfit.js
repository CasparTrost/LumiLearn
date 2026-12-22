// Lumis Kleiderschrank: outfits. Tripo painted every figure in all seven poses
// wearing ONE top together with ONE bottom (docs/kleiderschrank-bilder.md,
// "Die Paare"); a top from one sheet with a bottom from another looked broken
// (bits of the other partner in the garment, a bare belly), so the pair from
// one sheet is one thing to wear: an outfit. Worn, it draws its top
// (wardrobe/top.js) over its bottom (wardrobe/bottom.js) from the painted
// pictures; on the shelf its tile shows the top's picture over the bottom's.
// `name`: for the parents (the child sees the pictures). The stars come from
// ORDER in ../wardrobe.js. The pyjama top was painted alone: no bottom.
import { tr } from '../lang.js'

export default [
  { id: 'outfit-ringelshirt', name: tr('Ringelshirt und Jeans', 'Striped shirt and jeans'), slot: 'outfit', top: 'ringelshirt', bottom: 'jeansshorts' },
  { id: 'outfit-heldenshirt', name: tr('Heldenshirt und Skihose', 'Superhero shirt and snow pants'), slot: 'outfit', top: 'heldenshirt', bottom: 'skihose' },
  { id: 'outfit-fussballtrikot', name: tr('Trikot und Flickenjeans', 'Soccer shirt and patched jeans'), slot: 'outfit', top: 'fussballtrikot', bottom: 'flickenjeans' },
  { id: 'outfit-hawaiihemd', name: tr('Hawaiihemd und Baströckchen', 'Hawaiian shirt and grass skirt'), slot: 'outfit', top: 'hawaiihemd', bottom: 'bastrock' },
  { id: 'outfit-katzenhoodie', name: tr('Katzenpulli und Leggings', 'Cat hoodie and leggings'), slot: 'outfit', top: 'katzenhoodie', bottom: 'regenbogenleggings' },
  { id: 'outfit-regenjacke', name: tr('Regenjacke und Lederhose', 'Raincoat and leather shorts'), slot: 'outfit', top: 'regenjacke', bottom: 'lederhose' },
  { id: 'outfit-bienenkostuem', name: tr('Biene mit Tutu', 'Bee with a tutu'), slot: 'outfit', top: 'bienenkostuem', bottom: 'tutu' },
  { id: 'outfit-ritterruestung', name: tr('Rüstung und Piratenhose', 'Armor and pirate pants'), slot: 'outfit', top: 'ritterruestung', bottom: 'piratenhose' },
  { id: 'outfit-rettungsweste', name: tr('Schwimmweste und Badehose', 'Life jacket and swim trunks'), slot: 'outfit', top: 'rettungsweste', bottom: 'entenbadehose' },
  { id: 'outfit-kochjacke', name: tr('Kochjacke und Schottenrock', 'Chef jacket and kilt'), slot: 'outfit', top: 'kochjacke', bottom: 'schottenrock' },
  { id: 'outfit-arztkittel', name: tr('Arztkittel und Clownshose', 'Doctor coat and clown pants'), slot: 'outfit', top: 'arztkittel', bottom: 'clownshose' },
  { id: 'outfit-astronautenjacke', name: tr('Raumanzug und Prinzessinnenrock', 'Space suit and princess skirt'), slot: 'outfit', top: 'astronautenjacke', bottom: 'prinzessinnenrock' },
  { id: 'outfit-skijacke', name: tr('Meerjungfrau', 'Mermaid'), slot: 'outfit', top: 'skijacke', bottom: 'meerjungfrau' },
  { id: 'outfit-smoking', name: tr('Smoking und Shorts', 'Tuxedo and shorts'), slot: 'outfit', top: 'smoking', bottom: 'fussballshorts' },
  { id: 'outfit-rentierpulli', name: tr('Rentierpulli und Schlafanzughose', 'Reindeer sweater and pajama pants'), slot: 'outfit', top: 'rentierpulli', bottom: 'pyjamahose' },
  { id: 'outfit-sternenpyjama', name: tr('Sternenschlafanzug', 'Star pajamas'), slot: 'outfit', top: 'sternenpyjama' },
]
