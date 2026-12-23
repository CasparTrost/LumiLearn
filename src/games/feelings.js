// Feeling words and their faces, shared by Gefühlswelt, Gefühlsdetektiv and
// Lumis Abenteuer. The audit found the two feeling games using different
// words for the same thing (Glücklich here, fröhlich there) and Stolz drawn
// with nearly the same face as Glücklich; a child who cannot read goes by
// the face, so one feeling has one word and one picture in every game.
export const FEELING_ICON = {
  'Glücklich':    '😄',
  'Traurig':      '😢',
  'Wütend':       '😡',
  'Ängstlich':    '😨',
  'Aufgeregt':    '🤩',
  'Müde':         '😴',
  'Verlegen':     '😳',
  'Dankbar':      '🥰',
  'Überrascht':   '😮',
  'Stolz':        '😊',   // with a medal (FEELING_BADGE): 💪 was an arm, not a face
  'Gelangweilt':  '😑',
  'Eifersüchtig': '😒',
  'Neugierig':    '🤔',
  'Einsam':       '😔',
}

// A little picture on the face where the face alone looks like another
// feeling: proud is glad *about something you did*.
export const FEELING_BADGE = { 'Stolz': '🏅' }

// The feelings that come out bright; the others are the heavy ones. After
// something that helps, a heavy feeling calms down and a bright one stays.
// i18n-ok: ids, shown and said through feelingName() (lib/en/names.js)
export const BRIGHT = new Set(['Glücklich', 'Aufgeregt', 'Dankbar', 'Überrascht', 'Stolz', 'Neugierig'])

export function shuffle(a) {
  const s = [...a]
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]]
  }
  return s
}
