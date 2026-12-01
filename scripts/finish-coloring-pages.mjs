#!/usr/bin/env node
// Finishes drawn coloring pages for the Mal-Atelier: the same steps as
// `scripts/generate-coloring-pages.py finish`, without Python (ImageMagick
// reads, scales and writes the pictures; the rest is plain JS):
//
//   1. 1000 x 1500, black where darker than mid grey, everything else white;
//   2. lines a little thicker (3 x 3 minimum: a child's tap near a thin line
//      hits the line);
//   3. white specks too small to tap and fill (< 250 px) become line.
//
// A few pages have a gap in a line through which the paint bucket would run
// from one big area into another; FIXES closes those with a short stroke
// (drawn before step 3, about as thick as the lines).
//
// Usage:
//   node scripts/finish-coloring-pages.mjs <in-dir> [name ...] [--regions <dir>]
// reads <in-dir>/<name>.png (any size, 2:3), writes
// public/images/coloring/bild-<name>.png (1-bit). --regions also writes each
// page with every fillable area in its own colour, to check by eye that sky,
// ground and figures are separate areas.
// Look at every page before committing. Page ids stay stable once shipped.
import { execFileSync } from 'node:child_process'
import { readdirSync, mkdirSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'images', 'coloring')
const W = 1000, H = 1500
const THRESHOLD = 140   // grey value below which a pixel is line
const MIN_AREA = 250    // white areas smaller than this (px) can't be tapped and filled

// Short strokes [x1, y1, x2, y2] (in 1000 x 1500 page pixels) that close a
// gap in a line, per page.
const FIXES = {
  // the unicorn's head was open to the sky between the ear and the forelock
  // and its mane between the curls: closed at the top (by the ear) and at the bottom
  einhorn: [[637, 227, 621, 240], [575, 236, 589, 245], [446, 466, 452, 504], [430, 450, 441, 452]],
  // the bushes on the horizon were open to the sky between two bumps
  herbst: [[493, 646, 496, 665]],
  // the tiger cub's body was open to the sky below its cheek (a line too faint to keep)
  dschungel: [[361, 1018, 356, 1034]],
}

const args = process.argv.slice(2)
let regionsDir = null
const ri = args.indexOf('--regions')
if (ri >= 0) { regionsDir = args[ri + 1]; args.splice(ri, 2) }
const [inDir, ...only] = args
if (!inDir) { console.error('usage: node scripts/finish-coloring-pages.mjs <in-dir> [name ...] [--regions <dir>]'); process.exit(1) }
const names = only.length ? only : readdirSync(inDir).filter(f => f.endsWith('.png')).map(f => basename(f, '.png')).sort()

function readGray(file) {
  const buf = execFileSync('convert', [file, '-grayscale', 'Rec601Luma', '-filter', 'Lanczos', '-resize', `${W}x${H}!`, '-depth', '8', 'gray:-'], { maxBuffer: W * H * 2 })
  if (buf.length !== W * H) throw new Error(`${file}: expected ${W * H} bytes, got ${buf.length}`)
  return buf
}

// black (1) where darker than THRESHOLD, then the 3 x 3 minimum of the grey picture
function toLine(gray) {
  const dark = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) dark[i] = gray[i] < THRESHOLD ? 1 : 0
  const line = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0
    for (let dy = -1; dy <= 1 && !v; dy++) {
      const yy = y + dy; if (yy < 0 || yy >= H) continue
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx; if (xx < 0 || xx >= W) continue
        if (dark[yy * W + xx]) { v = 1; break }
      }
    }
    line[y * W + x] = v
  }
  return line
}

// a round-ended stroke about as thick as the page's lines (7 px)
function stroke(line, [x1, y1, x2, y2]) {
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) * 2 + 1
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x1 + (x2 - x1) * i / n), y = Math.round(y1 + (y2 - y1) * i / n)
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      if (dx * dx + dy * dy > 10) continue
      const xx = x + dx, yy = y + dy
      if (xx >= 0 && xx < W && yy >= 0 && yy < H) line[yy * W + xx] = 1
    }
  }
}

// white areas, 4-connected (as the paint bucket fills): label per pixel, size per label
function label(line) {
  const lab = new Int32Array(W * H), sizes = [0]
  const stack = new Int32Array(W * H)
  let n = 0
  for (let s = 0; s < W * H; s++) {
    if (line[s] || lab[s]) continue
    n++; let size = 0, top = 0
    stack[top++] = s; lab[s] = n
    while (top) {
      const p = stack[--top]; size++
      const x = p % W
      if (x > 0 && !line[p - 1] && !lab[p - 1]) { lab[p - 1] = n; stack[top++] = p - 1 }
      if (x < W - 1 && !line[p + 1] && !lab[p + 1]) { lab[p + 1] = n; stack[top++] = p + 1 }
      if (p >= W && !line[p - W] && !lab[p - W]) { lab[p - W] = n; stack[top++] = p - W }
      if (p < W * (H - 1) && !line[p + W] && !lab[p + W]) { lab[p + W] = n; stack[top++] = p + W }
    }
    sizes.push(size)
  }
  return { lab, sizes, n }
}

function writePng(file, pixels, channels) {
  const header = Buffer.from(`P${channels === 1 ? 5 : 6}\n${W} ${H}\n255\n`)
  const opts = channels === 1 ? ['-type', 'bilevel', '-define', 'png:bit-depth=1', '-define', 'png:color-type=0', '-quality', '90'] : []
  execFileSync('convert', [channels === 1 ? 'pgm:-' : 'ppm:-', ...opts, '-strip', file], { input: Buffer.concat([header, pixels]) })
}

for (const name of names) {
  const line = toLine(readGray(join(inDir, name + '.png')))
  for (const s of FIXES[name] ?? []) stroke(line, s)
  const { lab, sizes, n } = label(line)
  let big = 0
  for (let i = 0; i < W * H; i++) if (!line[i] && sizes[lab[i]] < MIN_AREA) line[i] = 1
  for (let k = 1; k <= n; k++) if (sizes[k] >= MIN_AREA) big++
  const out = Buffer.alloc(W * H)
  for (let i = 0; i < W * H; i++) out[i] = line[i] ? 0 : 255
  writePng(join(OUT, `bild-${name}.png`), out, 1)
  if (regionsDir) {
    mkdirSync(regionsDir, { recursive: true })
    const rgb = Buffer.alloc(W * H * 3)
    // the five largest areas in strong colours (a leak shows as one of them
    // running into a figure), the others pale
    const strong = [[230, 40, 40], [40, 90, 230], [40, 170, 60], [240, 190, 0], [170, 60, 200]]
    const rank = new Map(sizes.map((s, k) => [k, s]).slice(1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k], i) => [k, i]))
    const colour = k => rank.has(k) ? strong[rank.get(k)] : [(k * 97) % 80 + 170, (k * 57) % 80 + 170, (k * 151) % 80 + 170]
    for (let i = 0; i < W * H; i++) {
      const c = line[i] ? [0, 0, 0] : colour(lab[i])
      rgb[i * 3] = c[0]; rgb[i * 3 + 1] = c[1]; rgb[i * 3 + 2] = c[2]
    }
    writePng(join(regionsDir, `${name}.png`), rgb, 3)
  }
  const largest = sizes.slice(1).sort((a, b) => b - a).slice(0, 4).map(s => (s / (W * H) * 100).toFixed(1) + '%')
  console.log(`${name}: ${n} areas, ${big} big enough; largest ${largest.join(' ')}`)
}
