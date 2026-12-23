/**
 * The pages with the printable sheets, for parents, preschools and search
 * engines, German in public/ and English in public/en/:
 *   node scripts/print/pages.mjs
 * writes them after a change here. The sheets themselves come from
 * scripts/print/pdf.mjs. tests/unit/printPages.test.js checks that the
 * written files are up to date and that every link and picture exists.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { PRINT, PDFS } from './words.mjs'
import { LETTERS, DIGITS } from '../../src/games/traceStrokes.js'

const PLAY = 'https://play.google.com/store/apps/details?id=de.brozilla.tolubi'
const SITE = 'https://tolubi.com/'
export const PAGES = {
  overview: { de: 'druckvorlagen.html', en: 'en/printables.html' },
  letters: { de: 'buchstaben-nachspuren.html', en: 'en/letter-tracing-worksheets.html' },
  cards: { de: 'gefuehlskarten.html', en: 'en/feelings-cards.html' },
  coloring: { de: 'ausmalbilder.html', en: 'en/coloring-pages.html' },
  check: { de: 'vorschule-checkliste.html', en: 'en/preschool-checklist.html' },
}

/** The bar at the top of every page for parents (also scripts/info-pages.mjs). */
const NAV = {
  de: [['letters', 'Buchstaben'], ['cards', 'Gefühlskarten'], ['coloring', 'Ausmalbilder'], ['check', 'Checkliste']],
  en: [['letters', 'Letters'], ['cards', 'Feelings cards'], ['coloring', 'Coloring pages'], ['check', 'Checklist']],
}
const ABOUT = { de: ['lern-app-fuer-kinder.html', 'Die App'], en: ['learning-app-for-kids.html', 'The app'] }

const RIGHTS = {
  de: ['Dürfen wir die Blätter in der Kita oder Schule benutzen?', 'Ja, gern. Ihr dürft sie ausdrucken und kopieren, so oft ihr wollt. Bitte verkauft sie nicht und stellt die Datei nicht selbst online. Verlinkt dafür lieber diese Seite.'],
  en: ['May we use the sheets at preschool or in class?', 'Yes, please do. Print and copy them as often as you like. Please don’t sell them, and don’t put the file online yourself. Link to this page instead.'],
}
export const COMMON = {
  de: {
    print: 'Zum Ausdrucken', faq: 'Häufige Fragen', more: 'Mehr zum Ausdrucken', menu: 'Seiten für Eltern', one: 'Direkt zu einem Blatt', oneNote: 'Auf dem Handy öffnet sich oft die ganze Datei. Dann blättert ihr einfach zum passenden Blatt.', note: 'Kostenlos und ohne Anmeldung. Format A4.',
    app: 'Und wenn es mal Bildschirmzeit ist',
    appText: 'Tolubi ist unsere Lern-App für Kinder bis 8 Jahre, mit 24 Übungen zu Zahlen, Buchstaben, Formen, Gefühlen und Farben. Sie hat keine Werbung und kein Abo. Fünf Übungen sind dauerhaft kostenlos und laufen direkt im Browser.',
    start: 'Tolubi ausprobieren', startHref: './?lang=de', store: 'Bei Google Play laden', about: ['lern-app-fuer-kinder.html', 'Mehr über Tolubi'],
    from: 'Gemacht von Caspar und Tim, zwei Vätern aus Nürnberg. Fehlt euch eine Vorlage? Schreibt uns an hallo@tolubi.com.',
    other: 'This page in English', legal: [['impressum.html', 'Impressum'], ['datenschutz.html', 'Datenschutz']],
  },
  en: {
    print: 'Print it', faq: 'Questions', more: 'More to print', menu: 'Pages for parents', one: 'Go straight to one sheet', oneNote: 'On a phone the whole file often opens. Then just scroll to the sheet you want.', note: 'Free, no sign-up. US Letter size.',
    app: 'And when it’s screen time',
    appText: 'Tolubi is our learning app for kids up to age 8, with 24 activities about numbers, letters, shapes, feelings, and colors. It has no ads and no subscription. Five activities are free for good and run right in your browser.',
    start: 'Try Tolubi', startHref: '../?lang=en', store: 'Get it on Google Play', about: ['learning-app-for-kids.html', 'More about Tolubi'],
    from: 'Made by Caspar and Tim, two dads from Nuremberg, Germany. Is there a sheet you are missing? Write to hallo@tolubi.com.',
    other: 'Diese Seite auf Deutsch', legal: [['legal-notice.html', 'Legal notice'], ['privacy.html', 'Privacy']],
  },
}
const cap = s => s[0].toUpperCase() + s.slice(1)
const count = (n, de) => (de ? `PDF, ${n} Seite${n === 1 ? '' : 'n'}` : `PDF, ${n} page${n === 1 ? '' : 's'}`)

export const TEXT = {
  de: {
    overview: {
      title: 'Druckvorlagen für Kinder: Buchstaben, Gefühle, Ausmalbilder', nav: 'Druckvorlagen',
      description: 'Kostenlose PDFs für Vorschule und erste Klasse: Buchstaben und Zahlen nachspuren, Gefühlskarten, Ausmalbilder und eine Checkliste. Ohne Anmeldung.',
      h1: 'Druckvorlagen für Vorschule und erste Klasse',
      lead: 'Nicht alles muss am Bildschirm passieren. Hier findet ihr Blätter zum Nachspuren, Ausschneiden und Anmalen, mit denselben Tieren und Buchstaben wie in unserer Lern-App. Alles ist kostenlos.',
      pictures: [], files: [], sections: [], faq: [
        ['Muss ich mich anmelden?', 'Nein. Ihr tippt auf die Datei, und sie öffnet sich. Wir fragen nicht nach einer E-Mail-Adresse.'], RIGHTS.de,
        ['Wie drucke ich die Blätter am besten?', 'Alle Dateien haben das Format A4. Wählt beim Drucken „Tatsächliche Größe“ oder 100 Prozent. Die Ausmalbilder und die Checkliste sehen auch in Schwarz-Weiß gut aus.']],
    },
    letters: {
      title: 'Buchstaben nachspuren: A bis Z kostenlos ausdrucken (PDF)', nav: 'Buchstaben und Zahlen nachspuren', teaser: 'Ein Blatt für jeden Buchstaben von A bis Z und für die Zahlen 0 bis 9.',
      description: '26 Blätter mit Großbuchstaben und 10 mit Zahlen, mit Startpunkt, Schreibrichtung und einem Bild zu jedem Buchstaben. Kostenloses PDF, ohne Anmeldung.',
      h1: 'Buchstaben und Zahlen nachspuren',
      lead: 'Für jeden Großbuchstaben von A bis Z gibt es ein eigenes Blatt, dazu zehn Blätter mit den Zahlen von 0 bis 9. Dein Kind fährt den Weg erst mit dem Finger nach und nimmt dann den Stift.',
      pictures: [['letters', 1, 'Blatt zum Buchstaben A mit einem Affen'], ['letters', 2, 'Blatt zum Buchstaben B mit einem Bären'], ['digits', 1, 'Blatt zur Zahl 3 mit drei Äpfeln'], ['letters', 3, 'Blatt zum Buchstaben M mit einer Maus']],
      files: [['letters', 'Buchstaben A bis Z', 26], ['digits', 'Zahlen 0 bis 9', 10]],
      sections: [
        ['So sind die Blätter aufgebaut', [
          'Oben steht der Buchstabe groß als Weg. Die Punkte mit den Nummern zeigen, wo jeder Strich anfängt, und die Pfeile zeigen, wo es langgeht.',
          'Daneben ist ein Bild, das zum Buchstaben passt, beim B zum Beispiel ein Bär. Darunter steht der Buchstabe noch einmal zum Anmalen.',
          'Unten werden die Buchstaben kleiner und blasser. In der letzten Reihe schreibt dein Kind allein.']],
        ['Tipps zum Üben', [
          'Fangt mit dem Anfangsbuchstaben vom Namen eures Kindes an. Der ist am spannendsten.',
          'Ein oder zwei Blätter am Tag reichen. Hört auf, solange es noch Spaß macht.',
          'Steckt ein Blatt in eine Klarsichthülle. Mit einem abwischbaren Stift könnt ihr es dann immer wieder benutzen.',
          'Sucht zusammen Dinge im Zimmer, die mit dem Buchstaben anfangen.',
          'Buchstaben gehen auch ohne Papier: mit dem Finger im Sand, aus Knete oder mit Kreide auf dem Gehweg.']]],
      faq: [
        ['Ab welchem Alter sind die Blätter etwas?', 'Viele Kinder interessieren sich mit vier oder fünf Jahren für Buchstaben, andere erst in der Schule. Wenn dein Kind noch keine Lust hat, legt die Blätter weg und probiert es ein paar Monate später noch einmal.'],
        ['Warum nur Großbuchstaben?', 'Sie bestehen aus wenigen geraden und runden Strichen und sind deshalb am Anfang leichter. Die Kleinbuchstaben kommen spätestens in der Schule dazu.'],
        ['Schreibt man das in der Schule genauso?', 'Die Striche laufen meistens von oben nach unten und von links nach rechts. Manche Schulen beginnen einzelne Buchstaben an einer anderen Stelle. Dann gilt natürlich, was die Schule zeigt.'], RIGHTS.de],
    },
    cards: {
      title: 'Gefühlskarten für Kinder kostenlos ausdrucken (PDF)', nav: 'Gefühlskarten', teaser: 'Elf Gefühle auf Tiergesichtern, zum Ausschneiden, mit fünf Spielideen.',
      description: '21 Karten mit elf Gefühlen, sechs Karten zum Selbermalen und fünf Spielideen für zu Hause und die Kita. Kostenloses PDF, ohne Anmeldung.',
      h1: 'Gefühlskarten zum Ausschneiden',
      lead: 'Bär, Hase, Fuchs und die anderen zeigen, wie es ihnen geht. Mit den Karten könnt ihr Paare suchen, Gesichter nachmachen oder abends erzählen, wie der Tag war.',
      pictures: [['cards', 1, 'Neun Karten: glücklich, traurig, wütend, ängstlich, überrascht, müde, stolz, verlegen und gelangweilt'], ['cards', 2, 'Neun weitere Karten mit denselben Gefühlen auf anderen Tieren']],
      files: [['cards', 'Gefühlskarten mit Spielideen', 4]],
      sections: [
        ['Das ist drin', [
          'Zehn Gefühle gibt es zweimal, jeweils bei zwei verschiedenen Tieren: glücklich, traurig, wütend, ängstlich, überrascht, müde, stolz, verlegen, gelangweilt und aufgeregt. Dazu kommt eine Karte für neugierig.',
          'Auf sechs Karten fehlt das Gesicht. Dort malt ihr ein Gefühl hinein, das euch noch fehlt.',
          'Auf der letzten Seite stehen fünf Ideen, wie ihr mit den Karten spielen könnt.']],
        ['Fünf Spielideen', PRINT.de.ideas],
        ['Warum dieselben Gefühle auf verschiedenen Tieren?', [
          'Wer nur gleiche Bilder sucht, achtet auf die Ohren oder die Farbe. Wenn der Hase und der Hund beide traurig sind, muss dein Kind auf die Augenbrauen, die Augen und den Mund schauen. Genau darum geht es.']]],
      faq: [
        ['Ab welchem Alter passen die Karten?', 'Glücklich, traurig und wütend erkennen viele Kinder schon mit drei oder vier Jahren. Verlegen oder stolz sind schwerer und werden oft erst später klar. Nehmt am Anfang einfach weniger Karten.'],
        ['Was mache ich, wenn mein Kind ein anderes Gefühl sieht?', 'Fragt nach, woran es das erkennt. Ein offener Mund kann Schreck oder Freude sein. Es gibt oft mehr als eine gute Antwort.'],
        ['Welches Papier ist am besten?', 'Etwas festeres Papier hält länger. Laminieren geht auch, dann bitte die Ecken rund schneiden.'], RIGHTS.de],
    },
    coloring: {
      title: 'Ausmalbilder für Kinder: 10 Bilder kostenlos ausdrucken', nav: 'Ausmalbilder', teaser: 'Zehn Bilder, zum Beispiel Dinos, Einhorn, Feuerwehr und Tolubi im Weltraum.',
      description: 'Dinos, Einhorn, Feuerwehr, Baustelle, Piratenschiff und mehr: zehn Ausmalbilder mit großen Flächen als kostenloses PDF, ohne Anmeldung.',
      h1: 'Zehn Ausmalbilder zum Ausdrucken',
      lead: 'Große Flächen, kräftige Linien und nicht zu viel Kleinkram: So kommen auch jüngere Kinder gut zurecht. Alle zehn Bilder sind in einer Datei, ihr könnt aber auch nur einzelne Seiten drucken.',
      pictures: [['coloring', 1, 'Ausmalbild mit zwei Dinos, einer Palme und einem Vulkan'], ['coloring', 2, 'Ausmalbild mit einem Einhorn über dem Regenbogen'], ['coloring', 3, 'Ausmalbild: Tolubi fliegt mit einer Rakete durch den Weltraum']],
      files: [['coloring', 'Zehn Ausmalbilder', 10]],
      sections: [
        ['Ideen für mehr als nur Ausmalen', [
          'Erzählt euch beim Malen, was auf dem Bild gerade passiert und was als Nächstes kommt.',
          'Malt nach Ansage: Der Dino bekommt drei grüne Punkte, die Wolke wird rosa.',
          'Schneidet die fertigen Figuren aus und spielt mit ihnen ein kleines Theater.',
          'Mischt Farben mit Wasserfarbe und ratet vorher, was herauskommt.']],
        ['Noch mehr Bilder', ['Im Mal-Atelier von Tolubi gibt es 24 Bilder, auch diese zehn. Dort kann dein Kind sie mit dem Finger ausmalen, mit Regenbogenpinsel und Glitzer, und ihr könnt das fertige Bild ausdrucken. Das Mal-Atelier ist kostenlos.']]],
      faq: [
        ['Kann ich nur ein einzelnes Bild drucken?', 'Ja. Gebt beim Drucken einfach die Seitenzahl an.'],
        ['Welche Stifte passen?', 'Die Linien sind schwarz und kräftig, deshalb gehen Buntstifte, Wachsmaler und Filzstifte. Für Wasserfarbe nehmt ihr am besten dickeres Papier.'], RIGHTS.de],
    },
    check: {
      title: 'Was muss ein Vorschulkind können? Checkliste zum Drucken', nav: 'Checkliste für die Vorschule', teaser: '25 Dinge, die viele Kinder im Jahr vor der Schule üben, auf einer Seite.',
      description: '25 Dinge, die viele Kinder im Jahr vor der Schule üben, mit Ideen für den Alltag und einer Checkliste zum Ausdrucken. Ohne Druck, ohne Anmeldung.',
      h1: 'Was muss ein Vorschulkind können?',
      lead: 'Eine Liste, die jedes Kind vor dem ersten Schultag abhaken muss, gibt es nicht. Kinder sind verschieden weit, und die Schule fängt bei allen von vorn an. Trotzdem fragen sich viele Eltern, was man im letzten Kita-Jahr gut üben kann. Dafür haben wir diese Seite gemacht.',
      pictures: [['check', 1, 'Checkliste mit 25 Punkten in fünf Bereichen']],
      files: [['check', 'Checkliste', 1]],
      sections: [
        ...PRINT.de.check.map(([area, items], i) => [area, items.map(cap), [
          'So übt ihr es nebenbei: Zählt beim Tischdecken die Teller, spielt Würfelspiele und lasst dein Kind beim Einkaufen fünf Äpfel in die Tüte legen.',
          'So übt ihr es nebenbei: Klatscht die Namen von Freunden in Silben, erfindet Quatschreime und lest vor, so oft ihr mögt. Fragt danach, was in der Geschichte passiert ist.',
          'So übt ihr es nebenbei: Sucht unterwegs Kreise und Dreiecke, sortiert Socken und legt Muster aus Bausteinen oder Knöpfen.',
          'So übt ihr es nebenbei: Erzählt auch selbst, wie es euch geht. Spielt Spiele, bei denen man warten und auch mal verlieren muss.',
          'So übt ihr es nebenbei: Plant morgens fünf Minuten mehr ein, damit dein Kind sich allein anziehen kann. Bastelt, knetet und lasst es beim Kochen mithelfen.'][i]]),
        ['Wer schaut vor der Schule auf mein Kind?', [
          'Vor der Einschulung gibt es eine Schuleingangsuntersuchung, meistens beim Gesundheitsamt. Wie sie abläuft, regelt jedes Bundesland selbst.',
          'In der Kita sehen die Fachkräfte dein Kind jeden Tag. Ein Gespräch dort hilft oft mehr als jede Liste.',
          'Wenn euch etwas Sorgen macht, sprecht es in der Kinderarztpraxis an, zum Beispiel bei der U9.']]],
      faq: [
        ['Muss mein Kind schon lesen oder rechnen können?', 'Nein. Lesen, Schreiben und Rechnen lernen Kinder in der Schule. Es hilft, wenn sie neugierig auf Buchstaben und Zahlen sind.'],
        ['Mein Kind kann vieles auf der Liste noch nicht. Ist das schlimm?', 'Nein. Sucht euch eine Sache aus, die deinem Kind Spaß macht, und fangt damit an. Die Liste ist kein Test und sagt nichts darüber, ob ein Kind schulreif ist.'], RIGHTS.de],
    },
  },
  en: {
    overview: {
      title: 'Free printables for kids: letters, feelings, coloring pages', nav: 'Printables',
      description: 'Free PDFs for preschool and kindergarten: letter and number tracing, feelings cards, coloring pages, and a readiness checklist. No sign-up.',
      h1: 'Printables for preschool and kindergarten',
      lead: 'Not everything has to happen on a screen. Here are sheets to trace, cut out, and color, with the same animals and letters as in our learning app. All of it is free.',
      pictures: [], files: [], sections: [], faq: [
        ['Do I have to sign up?', 'No. Tap the file and it opens. We don’t ask for your email address.'], RIGHTS.en,
        ['What is the best way to print the sheets?', 'All files are US Letter size. Choose “Actual size” or 100 percent when printing. The coloring pages and the checklist also look good in black and white.'],
        ['Is there an A4 version?', 'The German pages have the sheets in A4 with German words. The coloring pages work just as well there.']],
    },
    letters: {
      title: 'Letter tracing worksheets A to Z, free printable PDF', nav: 'Letter and number tracing', teaser: 'One sheet for every letter from A to Z and for the numbers 0 to 9.',
      description: '26 sheets with capital letters and 10 with numbers, with start dots, arrows, and a picture for every letter. Free PDF, no sign-up.',
      h1: 'Letter and number tracing worksheets',
      lead: 'There is one sheet for every capital letter from A to Z, plus ten sheets with the numbers 0 to 9. Your child follows the path with a finger first and then picks up the pencil.',
      pictures: [['letters', 1, 'Worksheet for the letter A with an apple'], ['letters', 2, 'Worksheet for the letter B with a bear'], ['digits', 1, 'Worksheet for the number 3 with three apples'], ['letters', 3, 'Worksheet for the letter M with a mouse']],
      files: [['letters', 'Letters A to Z', 26], ['digits', 'Numbers 0 to 9', 10]],
      sections: [
        ['How the sheets work', [
          'At the top the letter is a big path. The numbered dots show where each stroke starts, and the arrows show which way to go.',
          'Next to it is a picture that fits the letter, a bear for B, for example. Below that is the letter again, to color in.',
          'At the bottom the letters get smaller and paler. In the last row your child writes alone.']],
        ['Tips for practicing', [
          'Start with the first letter of your child’s name. That is the most exciting one.',
          'One or two sheets a day are enough. Stop while it is still fun.',
          'Put a sheet in a clear sleeve. With a dry-erase marker you can use it again and again.',
          'Look for things in the room that start with the letter.',
          'Letters work without paper, too: with a finger in the sand, out of play dough, or with chalk on the sidewalk.']]],
      faq: [
        ['What age are the sheets for?', 'Many children get curious about letters when they are four or five, others not until school. If your child isn’t interested yet, put the sheets away and try again a few months later.'],
        ['Why only capital letters?', 'They are made of a few straight and round strokes, which makes them easier to start with. Lowercase letters come later.'],
        ['Is this how letters are written at school?', 'The strokes mostly run from top to bottom and from left to right. Some schools start a few letters in a different place. If yours does, go with what the school shows.'], RIGHTS.en],
    },
    cards: {
      title: 'Feelings cards for kids, free printable PDF', nav: 'Feelings cards', teaser: 'Eleven feelings on animal faces, to cut out, with five ways to play.',
      description: '21 cards with eleven feelings, six blank cards to draw on, and five ways to play at home or at preschool. Free PDF, no sign-up.',
      h1: 'Feelings cards to cut out',
      lead: 'Bear, rabbit, fox, and their friends show how they feel. Use the cards to find pairs, copy faces, or tell each other in the evening how your day was.',
      pictures: [['cards', 1, 'Nine cards: happy, sad, angry, scared, surprised, tired, proud, embarrassed, and bored'], ['cards', 2, 'Nine more cards with the same feelings on other animals']],
      files: [['cards', 'Feelings cards with ways to play', 4]],
      sections: [
        ['What is inside', [
          'Ten feelings are there twice, on two different animals: happy, sad, angry, scared, surprised, tired, proud, embarrassed, bored, and excited. There is also one card for curious.',
          'Six cards have no face. Draw a feeling you are still missing.',
          'The last page has five ways to play with the cards.']],
        ['Five ways to play', PRINT.en.ideas],
        ['Why the same feelings on different animals?', [
          'If the pictures were identical, a child could go by the ears or the color. When the rabbit and the dog are both sad, your child has to look at the eyebrows, the eyes, and the mouth. That is the whole point.']]],
      faq: [
        ['What age are the cards for?', 'Many children recognize happy, sad, and angry at three or four. Embarrassed or proud are harder and often come later. Just start with fewer cards.'],
        ['What if my child sees a different feeling?', 'Ask what they noticed. An open mouth can be fright or joy. There is often more than one good answer.'],
        ['What paper is best?', 'Heavier paper lasts longer. Laminating works too, just round off the corners.'], RIGHTS.en],
    },
    coloring: {
      title: 'Free coloring pages for kids: 10 pictures to print (PDF)', nav: 'Coloring pages', teaser: 'Ten pictures, like dinosaurs, a unicorn, a fire truck, and Tolubi in space.',
      description: 'Dinosaurs, unicorn, fire truck, construction site, pirate ship, and more: ten coloring pages with big areas as a free PDF, no sign-up.',
      h1: 'Ten coloring pages to print',
      lead: 'Big areas, bold lines, and not too many tiny details, so younger kids can manage them too. All ten pictures are in one file, and you can print single pages.',
      pictures: [['coloring', 1, 'Coloring page with two dinosaurs, a palm tree, and a volcano'], ['coloring', 2, 'Coloring page with a unicorn above a rainbow'], ['coloring', 3, 'Coloring page: Tolubi flies through space in a rocket']],
      files: [['coloring', 'Ten coloring pages', 10]],
      sections: [
        ['Ideas beyond coloring', [
          'While you color, tell each other what is happening in the picture and what comes next.',
          'Color by instruction: the dinosaur gets three green spots, the cloud turns pink.',
          'Cut out the finished characters and put on a little show.',
          'Mix watercolors and guess the result first.']],
        ['More pictures', ['Tolubi’s Art Studio has 24 pictures, including these ten. Your child can color them with a finger, with a rainbow brush and glitter, and you can print the result. The Art Studio is free.']]],
      faq: [
        ['Can I print just one picture?', 'Yes. Enter the page number when you print.'],
        ['Which pens work?', 'The lines are black and bold, so colored pencils, crayons, and markers all work. For watercolors, use heavier paper.'], RIGHTS.en],
    },
    check: {
      title: 'Kindergarten readiness checklist, free printable (PDF)', nav: 'Kindergarten readiness checklist', teaser: '25 things many children practice in the year before kindergarten, on one page.',
      description: '25 things many children practice in the year before kindergarten, with everyday ideas and a printable checklist. No pressure, no sign-up.',
      h1: 'Is my child ready for kindergarten?',
      lead: 'There is no list that every child has to complete before the first day. Children develop at their own pace, and states and school districts describe readiness in their own ways. Still, many parents wonder what they can practice in the year before. That is what this page is for.',
      pictures: [['check', 1, 'Checklist with 25 points in five areas']],
      files: [['check', 'Checklist', 1]],
      sections: [
        ...PRINT.en.check.map(([area, items], i) => [area, items.map(cap), [
          'Practice along the way: count plates when you set the table, play dice games, and let your child put five apples in the bag at the store.',
          'Practice along the way: clap the names of friends in syllables, make up silly rhymes, and read aloud as often as you like. Then ask what happened in the story.',
          'Practice along the way: look for circles and triangles on a walk, sort socks, and lay patterns with blocks or buttons.',
          'Practice along the way: say how you are feeling, too. Play games where you have to wait and sometimes lose.',
          'Practice along the way: plan five extra minutes in the morning so your child can get dressed alone. Do crafts, use play dough, and let them help in the kitchen.'][i]]),
        ['Who can tell me more?', [
          'Ask your school or district what they expect. Many have their own short checklist or a visiting day.',
          'Preschool teachers see your child every day. A talk with them often helps more than any list.',
          'If something worries you, bring it up with your pediatrician.']]],
      faq: [
        ['Does my child need to read or do math already?', 'No. Children learn that at school. It helps if they are curious about letters and numbers.'],
        ['My child can’t do many of these yet. Is that bad?', 'No. Pick one thing your child enjoys and start there. The list is not a test and doesn’t say whether a child is ready for school.'], RIGHTS.en],
    },
  },
}

export const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const mail = s => esc(s).replace('hallo@tolubi.com', '<a href="mailto:hallo@tolubi.com">hallo@tolubi.com</a>')
const here = f => f.replace(/^en\//, '')
const DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg>'

export function bar(lang, file) {
  const up = lang === 'en' ? '../' : ''
  const links = [[here(PAGES.overview[lang]), TEXT[lang].overview.nav], ...NAV[lang].map(([k, name]) => [here(PAGES[k][lang]), name]), ABOUT[lang]]
  return `<header class="leiste">
  <div class="innen">
    <a class="marke" href="${ABOUT[lang][0]}"><img src="${up}icons/icon-192.png" width="44" height="44" alt="" />Tolubi</a>
    <nav aria-label="${esc(COMMON[lang].menu)}">
${links.map(([to, name]) => `      <a href="${to}"${to === here(file) ? ' aria-current="page"' : ''}>${esc(name)}</a>`).join('\n')}
    </nav>
  </div>
</header>`
}
/** Side by side: two, three or two rows, so that no row ends with a gap. */
const side = n => (n % 3 === 0 ? 'drei' : 'zwei')
export const questions = (title, list) => `<section class="band hell">
  <div class="innen">
    <h2>${esc(title)}</h2>
    <div class="fragen ${side(list.length)}">
${list.map(([q, a]) => `      <div>\n        <h3>${esc(q)}</h3>\n        <p>${mail(a)}</p>\n      </div>`).join('\n')}
    </div>
  </div>
</section>`
/** Links to the single sheets of a file: PDF viewers open at #page. */
const SHEETS = {
  letters: lang => [['letters', LETTERS], ['digits', DIGITS]].map(([f, list]) => [f, TEXT[lang].letters.files.find(([k]) => k === f)[1], list]),
  coloring: lang => [['coloring', null, Object.values(PRINT[lang].coloring)]],
}

export function html(kind, lang) {
  const t = TEXT[lang][kind], c = COMMON[lang], other = lang === 'de' ? 'en' : 'de', up = lang === 'en' ? '../' : ''
  const file = PAGES[kind][lang], height = lang === 'de' ? 792 : 725
  const store = PLAY + (lang === 'en' ? '&hl=en' : '')
  const kinds = Object.keys(PAGES).filter(k => k !== 'overview' && k !== kind)
  const picture = ([f, n, alt]) => `<img src="${up}druck/bilder/${f}-${n}-${lang}.webp" width="560" height="${height}" alt="${esc(alt)}" />`
  const data = {
    '@context': 'https://schema.org', '@type': kind === 'overview' ? 'CollectionPage' : 'LearningResource', name: t.h1, description: t.description, url: SITE + file, inLanguage: lang,
    ...(kind === 'overview' ? {} : { learningResourceType: kind === 'check' ? 'checklist' : 'worksheet', image: `${SITE}druck/bilder/teilen-${kind}-${lang}.jpg`, associatedMedia: t.files.map(([f, name]) => ({ '@type': 'MediaObject', name, encodingFormat: 'application/pdf', contentUrl: `${SITE}druck/${PDFS[lang][f]}` })) }),
    isAccessibleForFree: true, author: { '@type': 'Organization', name: 'Caspar Trost & Tim Josse GbR – Brozilla', url: SITE },
  }
  const cards = `    <div class="raster ${side(kinds.length)}">
${kinds.map(k => `      <a class="card vorlage" href="${here(PAGES[k][lang])}"><img src="${up}druck/bilder/${k}-1-${lang}.webp" width="560" height="${height}" alt="" loading="lazy" /><span><strong>${esc(TEXT[lang][k].nav)}</strong><br />${esc(TEXT[lang][k].teaser)}</span></a>`).join('\n')}
    </div>`
  const text = `    <div>
      <h1>${esc(t.h1)}</h1>
      <p class="lead">${esc(t.lead)}</p>`
  const top = t.files.length ? `<section class="band himmel">
  <div class="innen kopf">
${text}
      <div class="dateien">
${t.files.map(([f, name, n]) => `        <a class="back datei" href="${up}druck/${PDFS[lang][f]}" type="application/pdf"><span>${esc(name)}<small>${count(n, lang === 'de')}</small></span>${DOWN}</a>`).join('\n')}
      </div>
      <p class="stand">${esc(c.note)}</p>
    </div>
    <div class="blaetter n${t.pictures.length}">
      ${t.pictures.length > 2 ? `${picture(t.pictures[0])}\n      <div class="rest">\n${t.pictures.slice(1).map(p => `        ${picture(p)}`).join('\n')}\n      </div>` : t.pictures.map(picture).join('\n      ')}
    </div>
  </div>
</section>` : `<section class="band himmel">
  <div class="innen">
${text}
    </div>
${cards}
  </div>
</section>`
  const sheets = SHEETS[kind]?.(lang)
  const one = sheets ? `
<section class="band">
  <div class="innen">
    <h2>${esc(c.one)}</h2>
    <div class="wahl${sheets.length > 1 ? ' zwei' : ''}">
${sheets.map(([f, name, list]) => `      <div>
${name ? `        <h3>${esc(name)}</h3>\n` : ''}        <ul class="felder${name ? '' : ' worte'}">
${list.map((g, i) => `          <li><a href="${up}druck/${PDFS[lang][f]}#page=${i + 1}" type="application/pdf">${esc(String(g))}</a></li>`).join('\n')}
        </ul>
      </div>`).join('\n')}
    </div>
    <p class="stand">${esc(c.oneNote)}</p>
  </div>
</section>` : ''
  // a list with a heading for each point goes across the whole width, below the others
  const titled = ([, items]) => Array.isArray(items[0])
  const sections = [...t.sections.filter(s => !titled(s)), ...t.sections.filter(titled)]
  const parts = sections.length ? `
<section class="band">
  <div class="innen">
    <div class="raster ${side(sections.filter(s => !titled(s)).length)}">
${sections.map(([h, items, idea]) => `      <section class="card${titled([h, items]) ? ' ganz' : ''}">
        <h2>${esc(h)}</h2>
${titled([h, items]) ? `        <div class="fragen drei">\n${items.map(([a, b]) => `          <div>\n            <h3>${esc(a)}</h3>\n            <p>${esc(b)}</p>\n          </div>`).join('\n')}\n        </div>`
      : items.length > 1 ? `        <ul>\n${items.map(s => `          <li>${esc(s)}</li>`).join('\n')}\n        </ul>` : `        <p>${esc(items[0])}</p>`}${idea ? `\n        <p class="idee">${esc(idea)}</p>` : ''}
      </section>`).join('\n')}
    </div>
  </div>
</section>` : ''
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; script-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#8A4F22" />
  <title>${esc(t.title)}</title>
  <meta name="description" content="${esc(t.description)}" />
  <link rel="canonical" href="${SITE}${file}" />
  <link rel="alternate" hreflang="de" href="${SITE}${PAGES[kind].de}" />
  <link rel="alternate" hreflang="en" href="${SITE}${PAGES[kind].en}" />
  <link rel="alternate" hreflang="x-default" href="${SITE}${PAGES[kind].en}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Tolubi" />
  <meta property="og:title" content="${esc(t.title)}" />
  <meta property="og:description" content="${esc(t.description)}" />
  <meta property="og:url" content="${SITE}${file}" />
  <meta property="og:image" content="${SITE}druck/bilder/teilen-${kind}-${lang}.jpg" />
  <meta property="og:locale" content="${lang === 'de' ? 'de_DE' : 'en_US'}" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" type="image/png" href="${up}favicon.png" />
  <link rel="stylesheet" href="${up}fonts/fonts.css" />
  <link rel="stylesheet" href="${up}rechtliches.css" />
  <link rel="stylesheet" href="${up}eltern.css" />
  <script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</head>
<body>
<!-- written by scripts/print/pages.mjs: change the texts there -->
${bar(lang, file)}
<main>
${top}${one}${parts}
${questions(c.faq, t.faq)}
${t.files.length ? `<section class="band">
  <div class="innen">
    <h2>${esc(c.more)}</h2>
${cards}
  </div>
</section>
` : ''}<section class="wiese">
  <div class="innen">
    <div class="card">
      <h2>${esc(c.app)}</h2>
      <p>${esc(c.appText)} <a href="${c.about[0]}">${esc(c.about[1])}</a></p>
      <p class="knoepfe">
        <a class="back" href="${c.startHref}">${esc(c.start)}</a>
        <a class="back weiss" href="${esc(store)}" rel="noopener">${esc(c.store)}</a>
      </p>
    </div>
  </div>
</section>
</main>
<footer class="innen fuss">
  <p>${mail(c.from)}</p>
  <p class="stand"><a href="${lang === 'en' ? '../' + PAGES[kind].de : PAGES[kind].en}" hreflang="${other}" lang="${other}">${esc(c.other)}</a> · ${c.legal.map(([f, n]) => `<a href="${f}">${esc(n)}</a>`).join(' · ')}</p>
</footer>
</body>
</html>
`
}

/**
 * Short addresses to type, as printed on pictures: tolubi.com/druckvorlagen.
 * Each is a folder with a page that leads on (the server shows the app for
 * any other address it does not know). public/sw.js has the same list.
 */
export const SHORT = {
  druckvorlagen: ['de', '../druckvorlagen.html', 'Zu den Druckvorlagen'],
  printables: ['en', '../en/printables.html', 'To the printables'],
  'en/printables': ['en', '../printables.html', 'To the printables'],
  en: ['en', '../?lang=en', 'Start Tolubi in English'],
}
export const shortPage = path => {
  const [lang, to, words] = SHORT[path], full = new URL(to, `${SITE}${path}/`).href
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tolubi</title>
  <link rel="canonical" href="${full}" />
  <meta http-equiv="refresh" content="0; url=${to}" />
</head>
<body><p><a href="${to}">${words}</a></p></body>
</html>
`
}

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url))
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const kind of Object.keys(PAGES)) for (const lang of ['de', 'en']) writeFileSync(join(PUBLIC, PAGES[kind][lang]), html(kind, lang))
  for (const path of Object.keys(SHORT)) {
    mkdirSync(join(PUBLIC, path), { recursive: true })
    writeFileSync(join(PUBLIC, path, 'index.html'), shortPage(path))
  }
}
