/**
 * The two pages about Tolubi for parents, for search engines and for links
 * from outside:
 *   public/lern-app-fuer-kinder.html      German
 *   public/en/learning-app-for-kids.html  English
 * Same structure, two languages, written by
 *   node scripts/info-pages.mjs
 * after a change here. tests/unit/infoPages.test.js checks that the written
 * files are up to date, that the games are named as in the app and that all
 * links and pictures exist.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { bar, questions, esc } from './print/pages.mjs'

const PLAY = 'https://play.google.com/store/apps/details?id=de.brozilla.tolubi'
const SITE = 'https://tolubi.com/'
export const FILES = { de: 'lern-app-fuer-kinder.html', en: 'en/learning-app-for-kids.html' }

export const TEXT = {
  de: {
    title: 'Tolubi: Lern-App für Kinder bis 8, ohne Werbung und ohne Abo',
    description: '24 Übungen für Vorschule und Grundschule: Zahlen, Buchstaben, Formen, Gefühle und Malen. Ohne Werbung, ohne Konto, ohne Abo. Fünf davon sind kostenlos.',
    h1: 'Tolubi, die Lern-App für Kinder bis 8 Jahre',
    lead: 'Tolubi ist ein kleines Küken, mit dem Kinder zählen, Buchstaben entdecken, knobeln, malen und Gefühle erkennen. Es gibt 24 Übungen in fünf Bereichen. Wir sind zwei Väter und haben die App zuerst für unsere eigenen Kinder gebaut.',
    start: 'Im Browser starten', startHref: '../?lang=de', store: 'Bei Google Play laden',
    startNote: 'Fünf Spiele sind kostenlos. Ihr braucht dafür kein Konto.',
    learn: 'Was Kinder mit Tolubi üben',
    areas: [
      ['Zahlen und Rechnen', [
        ['number-intro', 'Zahlen entdecken', 'Mengen bis 10 sehen, zählen und genau so viele fangen'],
        ['numbers', 'Zahlenland', 'Sterne in der richtigen Reihenfolge verbinden, bis ein Bild erscheint'],
        ['bubbles', 'Blasen-Blitz', 'Punkte und Ziffern einander zuordnen'],
        ['weight', 'Waage-Welt', 'Schwer und leicht vergleichen, Gewichte zusammenzählen'],
        ['clock', 'Kuckucksuhr', 'Die Uhr stellen und ablesen'],
        ['rocket-math', 'Rechen-Rakete', 'Plus und Minus als Hüpfer von Planet zu Planet']]],
      ['Buchstaben und Laute', [
        ['letter-intro', 'ABC-Abenteuer', 'Hören, womit ein Wort anfängt, und das passende Monster füttern'],
        ['initial-sound', 'Anlaut-Angeln', 'Den ersten Laut eines Wortes heraushören'],
        ['rhyme', 'Reim-Theater', 'Reime erkennen und Verse zu Ende bringen'],
        ['words2', 'Silben-Spaß', 'Wörter in Silben klatschen und wieder zusammensetzen'],
        ['listen', 'Hörabenteuer', 'Genau zuhören und sich merken, wo etwas steckt'],
        ['letters', 'Buchstabenwald', 'Buchstaben der Reihe nach tippen, bis ein Wort entsteht'],
        ['trace', 'Buchstaben-Spuren', 'Buchstaben und Zahlen mit dem Finger nachfahren']]],
      ['Formen und Knobeln', [
        ['shapes-land', 'Formen-Land', 'Kreise, Dreiecke und Quadrate in Bildern wiederfinden'],
        ['shape-build', 'Formen-Werkstatt', 'Bilder aus Formen bauen und Teile drehen'],
        ['patterns', 'Musterpark', 'Muster hören und fortsetzen'],
        ['sort', 'Sortier-Spaß', 'Dinge nach Gruppen ordnen'],
        ['shadows', 'Schattenrätsel', 'Gegenstände an ihrem Umriss erkennen'],
        ['words', 'Memo-Welt', 'Paare finden, allein oder abwechselnd mit Tolubi'],
        ['maze', 'Tolubi-Labyrinth', 'Einen Weg planen und dem Drachen ausweichen']]],
      ['Gefühle', [
        ['emotions', 'Gefühlswelt', 'Gefühle in Gesichtern erkennen und benennen'],
        ['empathy', 'Gefühlsdetektiv', 'Überlegen, was passiert ist und was jetzt guttut']]],
      ['Malen und Farben', [
        ['coloring', 'Mal-Atelier', 'Bilder ausmalen, aufhängen, speichern oder drucken'],
        ['shapes', 'Farbenreich', 'Farben mischen']]],
    ],
    how: 'So ist Tolubi aufgebaut',
    howList: [
      ['Kinder tun etwas, statt anzukreuzen.', 'Auf dem Schild steht eine Drei, also fängt dein Kind drei Äpfel für den Bären. Jede Aufgabe gehört zu einer kleinen Geschichte.'],
      ['Die Aufgaben passen sich an.', 'Die Level werden nach und nach schwerer. Klappt eines noch nicht, schlägt Tolubi ein leichteres vor.'],
      ['Gelerntes kommt wieder.', 'Was dein Kind schon kann, taucht nach ein paar Tagen noch einmal auf, damit es sitzt.'],
      ['Fehler sind nicht schlimm.', 'Meistens passiert dann etwas Lustiges, und dein Kind probiert es einfach noch einmal.'],
      ['Irgendwann ist Pause.', 'Tolubi schlägt zwischendurch eine Bewegungspause vor. Im Elternbereich könnt ihr außerdem eine tägliche Spielzeit einstellen.'],
    ],
    parents: 'Gut zu wissen für Eltern',
    parentsList: [
      'Es gibt keine Werbung, kein Tracking und kein Konto.',
      'Was Tolubi über dein Kind speichert, bleibt auf eurem Gerät.',
      'Mehrere Kinder können auf einem Gerät spielen, jedes mit eigenem Fortschritt.',
      'Der Elternbereich zeigt, was dein Kind übt, und gibt Ideen für zu Hause. Er öffnet sich erst nach einer Aufgabe für Erwachsene.',
      'Kinder sehen in den Spielen keine Preise und keine Kaufknöpfe.',
    ],
    print: 'Zum Ausdrucken', printText: 'Für die Zeit ohne Bildschirm haben wir Blätter zum Nachspuren, Gefühlskarten, Ausmalbilder und eine Checkliste für die Vorschule gemacht. Sie sind kostenlos.', printLink: ['druckvorlagen.html', 'Zu den Druckvorlagen'],
    price: 'Was kostet Tolubi?',
    priceText: ['Fünf Spiele sind dauerhaft kostenlos, eines aus jedem Bereich. Die Vollversion mit allen 24 Spielen kostet einmalig 9,99 €. Ein Abo gibt es nicht.',
      'Kaufen könnt ihr sie im Elternbereich, im Browser oder in der Android-App. Der Freischaltcode gilt für bis zu drei Geräte.'],
    faq: 'Häufige Fragen',
    faqList: [
      ['Für welches Alter ist Tolubi gedacht?', 'Für Kinder von etwa 4 bis 8 Jahren, also von der Vorschule bis in die ersten Schuljahre. Beim ersten Start gebt ihr das Alter an, und Tolubi schlägt passende Spiele vor.'],
      ['Muss mein Kind schon lesen können?', 'Nein. Tolubi ist so gebaut, dass Kinder auch ohne Lesen allein zurechtkommen.'],
      ['Läuft Tolubi auf iPhone und iPad?', 'Ja, im Browser unter tolubi.com. Über „Zum Home-Bildschirm“ startet es dort wie eine App. Im App Store gibt es Tolubi noch nicht.'],
      ['Geht es ohne Internet?', 'Die Android-App bringt alles mit und läuft ohne Internet.'],
      ['Gibt es Tolubi auch auf Englisch?', 'Ja. Die Sprache lässt sich auf dem Startbildschirm und im Elternbereich umstellen.'],
      ['Wer steckt hinter Tolubi?', 'Caspar Trost und Tim Josse, zwei Väter aus Nürnberg. Fragen und Ideen erreichen uns unter hallo@tolubi.com.'],
    ],
    shotAlt: ['Startseite mit den Bereichen Zahlen und Buchstaben', 'Zahlen entdecken: Ein Bär fängt Äpfel', 'Gefühlswelt: Tiere zeigen Gefühle'],
    end: 'Probiert es einfach aus', other: 'This page in English', legal: [['impressum.html', 'Impressum'], ['datenschutz.html', 'Datenschutz'], ['agb.html', 'AGB']],
  },
  en: {
    title: 'Tolubi: learning app for kids up to 8, no ads, no subscription',
    description: '24 activities for preschool and early grade school: numbers, letters, shapes, feelings, and art. No ads, no account, no subscription. Five of them are free.',
    h1: 'Tolubi, the learning app for kids up to age 8',
    lead: 'Tolubi is a little chick who counts, explores letters, solves puzzles, paints, and talks about feelings with your child. There are 24 activities in five areas. We are two dads, and we built the app for our own kids first.',
    start: 'Play in your browser', startHref: '../?lang=en', store: 'Get it on Google Play',
    startNote: 'Five games are free. You don’t need an account.',
    learn: 'What kids practice with Tolubi',
    areas: [
      ['Numbers and math', [
        ['number-intro', 'Count and Catch', 'See amounts up to 10, count, and catch exactly that many'],
        ['numbers', 'Star Pictures', 'Connect stars in the right order until a picture appears'],
        ['bubbles', 'Bubble Pop', 'Match dots and numerals'],
        ['weight', 'Seesaw World', 'Compare heavy and light, and add up weights'],
        ['clock', 'Cuckoo Clock', 'Set the clock and tell the time'],
        ['rocket-math', 'Math Rocket', 'Add and subtract by hopping from planet to planet']]],
      ['Letters and sounds', [
        ['letter-intro', 'ABC Adventure', 'Hear what a word starts with and feed the right monster'],
        ['initial-sound', 'First Sound Fishing', 'Pick out the first sound of a word'],
        ['rhyme', 'Rhyme Theater', 'Spot rhymes and finish little verses'],
        ['words2', 'Syllable Hop', 'Clap words into syllables and put them back together'],
        ['listen', 'Hide and Listen', 'Listen closely and remember where things are hiding'],
        ['letters', 'Letter Forest', 'Tap letters in order until they make a word'],
        ['trace', 'Letter Trails', 'Trace letters and numbers with a finger']]],
      ['Shapes and thinking', [
        ['shapes-land', 'Shape Land', 'Find circles, triangles, and squares in pictures'],
        ['shape-build', 'Shape Workshop', 'Build pictures out of shapes and turn the pieces'],
        ['patterns', 'Pattern Band', 'Hear patterns and continue them'],
        ['sort', 'Sorting Fun', 'Sort things into groups'],
        ['shadows', 'Shadow Hunt', 'Recognize things by their outline'],
        ['words', 'Memory Match', 'Find pairs, alone or taking turns with Tolubi'],
        ['maze', 'Tolubi’s Maze', 'Plan a path and stay clear of the dragon']]],
      ['Feelings', [
        ['emotions', 'House of Feelings', 'Read and name feelings in faces'],
        ['empathy', 'Feelings Detective', 'Work out what happened and what would help now']]],
      ['Art and colors', [
        ['coloring', 'Art Studio', 'Color pictures, then hang them up, save them, or print them'],
        ['shapes', 'Color Mixer', 'Mix colors']]],
    ],
    how: 'How Tolubi works',
    howList: [
      ['Kids do things instead of ticking boxes.', 'The sign says three, so your child catches three apples for the bear. Every task is part of a little story.'],
      ['The tasks adjust.', 'Levels get harder step by step. If one doesn’t work out yet, Tolubi suggests an easier one.'],
      ['What they learned comes back.', 'Things your child can already do show up again a few days later, so they stick.'],
      ['Mistakes are okay.', 'Most of the time something funny happens, and your child simply tries again.'],
      ['There are breaks.', 'Tolubi suggests a movement break now and then. In the parent area you can also set a daily play time.'],
    ],
    parents: 'Good to know for parents',
    parentsList: [
      'There are no ads, no tracking, and no account.',
      'Whatever Tolubi saves about your child stays on your device.',
      'Several children can play on one device, each with their own progress.',
      'The parent area shows what your child is practicing and has ideas for home. It only opens after a task for adults.',
      'Kids never see prices or buy buttons in the games.',
    ],
    print: 'Printables', printText: 'For time away from the screen we made tracing sheets, feelings cards, coloring pages, and a kindergarten readiness checklist. They are free.', printLink: ['printables.html', 'See the printables'],
    price: 'How much is Tolubi?',
    priceText: ['Five games are free for good, one from each area. The full version with all 24 games is a one-time purchase of €9.99. There is no subscription.',
      'You buy it in the parent area of the Android app. Google Play shows the price in your currency. The code you get there also opens all the games in the browser, on up to three devices in total. In the United States, there is no code, and the full version works in the Android app only.'],
    faq: 'Questions parents ask',
    faqList: [
      ['What age is Tolubi for?', 'For children from about 4 to 8, so from preschool to the first years of school. You enter your child’s age at the first start, and Tolubi suggests games that fit.'],
      ['Does my child need to know how to read?', 'No. Tolubi is built so that kids can manage on their own before they can read.'],
      ['Does Tolubi run on iPhone and iPad?', 'Yes, in the browser at tolubi.com. With “Add to Home Screen” it starts like an app there. Tolubi isn’t in the App Store yet.'],
      ['Does it work offline?', 'The Android app contains everything and works without the internet.'],
      ['Which languages are there?', 'English and German. You can change the language on the start screen and in the parent area.'],
      ['Who makes Tolubi?', 'Caspar Trost and Tim Josse, two dads from Nuremberg, Germany. Send questions and ideas to hallo@tolubi.com.'],
    ],
    shotAlt: ['Home screen with the areas Numbers and Letters', 'Count and Catch: a bear catches apples', 'House of Feelings: animals show feelings'],
    end: 'Just give it a try', other: 'Diese Seite auf Deutsch', legal: [['legal-notice.html', 'Legal notice'], ['privacy.html', 'Privacy'], ['terms.html', 'Terms']],
  },
}
export const SHOTS = ['start', 'zahlen', 'gefuehle']

export function html(lang) {
  const t = TEXT[lang], other = lang === 'de' ? 'en' : 'de'
  const up = lang === 'en' ? '../' : ''
  const start = up + t.startHref.replace('../', lang === 'en' ? '' : './')
  const store = PLAY + (lang === 'en' ? '&hl=en' : '')
  const data = {
    '@context': 'https://schema.org', '@type': 'MobileApplication', name: 'Tolubi', url: SITE + FILES[lang], inLanguage: ['de', 'en'],
    description: t.description, applicationCategory: 'EducationalApplication', operatingSystem: 'Android, Web', installUrl: PLAY,
    image: `${SITE}icons/icon-512.png`, audience: { '@type': 'PeopleAudience', suggestedMinAge: 4, suggestedMaxAge: 8 },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    author: { '@type': 'Organization', name: 'Caspar Trost & Tim Josse GbR – Brozilla', url: SITE },
  }
  const buttons = `      <p class="knoepfe">
        <a class="back" href="${start}">${esc(t.start)}</a>
        <a class="back weiss" href="${esc(store)}" rel="noopener">${esc(t.store)}</a>
      </p>`
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; script-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#8A4F22" />
  <title>${esc(t.title)}</title>
  <meta name="description" content="${esc(t.description)}" />
  <link rel="canonical" href="${SITE}${FILES[lang]}" />
  <link rel="alternate" hreflang="de" href="${SITE}${FILES.de}" />
  <link rel="alternate" hreflang="en" href="${SITE}${FILES.en}" />
  <link rel="alternate" hreflang="x-default" href="${SITE}${FILES.en}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Tolubi" />
  <meta property="og:title" content="${esc(t.title)}" />
  <meta property="og:description" content="${esc(t.description)}" />
  <meta property="og:url" content="${SITE}${FILES[lang]}" />
  <meta property="og:image" content="${SITE}images/info/teilen-${lang}.jpg" />
  <meta property="og:locale" content="${lang === 'de' ? 'de_DE' : 'en_US'}" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" type="image/png" href="${up}favicon.png" />
  <link rel="stylesheet" href="${up}fonts/fonts.css" />
  <link rel="stylesheet" href="${up}rechtliches.css" />
  <link rel="stylesheet" href="${up}eltern.css" />
  <script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</head>
<body>
<!-- written by scripts/info-pages.mjs: change the texts there -->
${bar(lang, FILES[lang])}
<main>
<section class="band himmel">
  <div class="innen kopf">
    <div>
      <h1>${esc(t.h1)}</h1>
      <p class="lead">${esc(t.lead)}</p>
${buttons}
      <p class="stand">${esc(t.startNote)}</p>
    </div>
    <div class="schirme">
${SHOTS.map((s, i) => `      <img src="${up}images/info/${s}-${lang}.webp" width="480" height="936" alt="${esc(t.shotAlt[i])}" />`).join('\n')}
    </div>
  </div>
</section>
<section class="band">
  <div class="innen">
    <h2>${esc(t.learn)}</h2>
    <div class="raster drei">
${t.areas.map(([name, games]) => `      <section class="card">
        <h3>${esc(name)}</h3>
        <ul class="spiele">
${games.map(([id, title, what]) => `          <li><img src="${up}sprites/tiles/${id}.png" width="48" height="48" alt="" loading="lazy" /><span><strong>${esc(title)}</strong><br />${esc(what)}</span></li>`).join('\n')}
        </ul>
      </section>`).join('\n')}
      <section class="card">
        <h3>${esc(t.print)}</h3>
        <p>${esc(t.printText)} <a href="${t.printLink[0]}">${esc(t.printLink[1])}</a></p>
      </section>
    </div>
  </div>
</section>
<section class="band hell">
  <div class="innen">
    <h2>${esc(t.how)}</h2>
    <div class="fragen drei">
${t.howList.map(([a, b]) => `      <div>\n        <h3>${esc(a)}</h3>\n        <p>${esc(b)}</p>\n      </div>`).join('\n')}
    </div>
  </div>
</section>
<section class="band">
  <div class="innen">
    <div class="raster zwei">
      <section class="card">
        <h2>${esc(t.parents)}</h2>
        <ul>
${t.parentsList.map(s => `          <li>${esc(s)}</li>`).join('\n')}
        </ul>
      </section>
      <section class="card">
        <h2>${esc(t.price)}</h2>
${t.priceText.map(s => `        <p>${esc(s)}</p>`).join('\n')}
      </section>
    </div>
  </div>
</section>
${questions(t.faq, t.faqList)}
<section class="wiese">
  <div class="innen">
    <div class="card">
      <h2>${esc(t.end)}</h2>
${buttons}
    </div>
  </div>
</section>
</main>
<footer class="innen fuss">
  <p class="stand"><a href="${lang === 'en' ? '../' + FILES.de : FILES.en}" hreflang="${other}" lang="${other}">${esc(t.other)}</a> · ${t.legal.map(([f, n]) => `<a href="${f}">${esc(n)}</a>`).join(' · ')}</p>
</footer>
</body>
</html>
`
}

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url))
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const lang of ['de', 'en']) {
    mkdirSync(dirname(join(PUBLIC, FILES[lang])), { recursive: true })
    writeFileSync(join(PUBLIC, FILES[lang]), html(lang))
  }
}
