// The faces of the House of Feelings as SVG text, for the printed cards
// (bundled with esbuild by scripts/print/pdf.mjs).
import { renderToStaticMarkup } from 'react-dom/server'
import { Friend, CAST, HEADS } from '../../src/games/gefuehle/faces.jsx'

const INK = '#3d2314'
export const friend = (animal, feeling, variant) =>
  renderToStaticMarkup(<Friend animal={animal} feeling={feeling} variant={variant} size={100} paws={false} still />)
export const blank = animal => {
  const who = CAST[animal]
  return renderToStaticMarkup(
    <svg viewBox="-6 -16 112 132" width="100" height="118">
      {who.back(who.fur)}
      <g fill={who.fur} stroke={INK} strokeWidth="3.5" strokeLinejoin="round">{HEADS[who.head]}</g>
    </svg>)
}
