// i18n.js — the short texts of the screens around the games.
//   const t = useT();  t('welcome.cta')
// The texts of the games and the parent area stand where they are used, as
// tr('deutsch', 'english') (lib/lang.js).
import { LANG } from './lib/lang.js'

export const translations = {
  de: {
    'welcome.tagline': 'Lernen mit Spaß',
    'welcome.subtitle': 'Spielen und lernen mit Tolubi – für\u00a0Kinder bis\u00a08\u00a0Jahre',
    'welcome.cta': 'Los geht’s!',


    'profile.who': 'Wer spielt heute?',
    'profile.tapName': 'Tippe auf dein Bild, um loszulegen.',
    'profile.addLearner': 'Neues Kind',
    'profile.create': 'Hallo! Ich bin Tolubi.',
    'profile.ageLabel': 'Jahre',
    'profile.whatsName': 'Name (für Eltern, freiwillig)',
    'profile.namePlaceholder': 'Name eintippen',
    'profile.howOld': 'Wie alt bist du?',
    'profile.almostThere': 'Wie alt bist du?',
    'profile.tellUs': 'Tippe auf die Zahl.',
    'profile.next': 'Weiter',
    'profile.letsGo': 'Los geht’s!',
    'profile.back': 'Anderer Tolubi',
    'profile.cancel': 'Abbrechen',

    'home.new': 'Neu',
    'home.level': 'Level',
    'home.completed': 'Fertig! ⭐',

    'game.level': 'Level',

    'results.amazing': 'Fantastisch!',
    'results.great': 'Super gemacht!',
    'results.good': 'Gut gemacht!',
    'results.tryAgain': 'Nochmal versuchen',
    'results.nextLevel': 'Nächstes Level →',
    'results.home': 'Startseite',
    'results.newRecord': 'Neuer Rekord! 🏆',
    'results.moduleComplete': 'Modul abgeschlossen! 🎉',

    'module.number-intro': 'Zahlen entdecken',
    'module.letter-intro': 'ABC-Abenteuer',
    'module.emotions': 'Gefühlswelt',
    'module.listen': 'Hörabenteuer',
    'module.shadows': 'Schattenrätsel',
    'module.shapes': 'Farbenreich',
    'module.numbers': 'Zahlenland',
    'module.letters': 'Buchstabenwald',
    'module.words2': 'Silben-Spaß',
    'module.bubbles': 'Blasen-Blitz',
    'module.words': 'Memo-Welt',
    'module.patterns': 'Musterpark',
    'module.sort': 'Sortier-Spaß',
    'module.weight': 'Waage-Welt',
    'module.clock': 'Kuckucksuhr',
    'module.maze': 'Tolubi-Labyrinth',
    'module.coloring': 'Mal-Atelier',
    'module.shape-build': 'Formen-Werkstatt',
    'module.empathy': 'Gefühlsdetektiv',
    'module.initial-sound': 'Anlaut-Angeln',
    'module.rhyme': 'Reim-Theater',
    'module.shapes-land': 'Formen-Land',
    'module.rocket-math': 'Rechen-Rakete',
    'module.coloring.sub': 'Ausmalen & Kreativ',

    'mission.play3': '3 Runden spielen',
    'mission.level5': '5 Level schaffen',
    'mission.stars3': '3 Sterne in einem Spiel',
    'mission.play2diff': '2 verschiedene Spiele',
    'mission.level3': '3 Level schaffen',
    'mission.newgame': 'Ein neues Spiel ausprobieren',
    'mission.world-zahlen': 'Ein Spiel aus der Zahlen-Welt',
    'mission.world-buchstaben': 'Ein Spiel aus der Buchstaben-Welt',
    // gesprochen beim Antippen der Aufgabe
    'mission.say.play3': 'Spiel heute drei Runden.',
    'mission.say.level5': 'Schaffe heute fünf Level.',
    'mission.say.stars3': 'Hol drei Sterne in einem Spiel.',
    'mission.say.play2diff': 'Spiel heute zwei verschiedene Spiele.',
    'mission.say.level3': 'Schaffe heute drei Level.',
    'mission.say.newgame': 'Probier ein Spiel aus, das du noch nicht kennst.',
    'mission.say.world-zahlen': 'Spiel etwas aus der Zahlen-Welt.',
    'mission.say.world-buchstaben': 'Spiel etwas aus der Buchstaben-Welt.',

    'home.morning': 'Guten Morgen',
    'home.afternoon': 'Guten Nachmittag',
    'home.evening': 'Guten Abend',
    'home.continue': 'Weiterspielen',

    'results.module_mastered': 'Modul gemeistert!',
    'results.try_again_message': 'Fast geschafft! Versuch es nochmal 💪',

  },

  en: {
    'welcome.tagline': 'Learning is fun',
    'welcome.subtitle': 'Play and learn with Tolubi – for\u00a0kids up to\u00a0age\u00a08',
    'welcome.cta': 'Let’s go!',

    'profile.who': 'Who’s playing today?',
    'profile.tapName': 'Tap your picture to get started.',
    'profile.addLearner': 'New child',
    'profile.create': 'Hi! I’m Tolubi.',
    'profile.ageLabel': 'years old',
    'profile.whatsName': 'Name (for parents, optional)',
    'profile.namePlaceholder': 'Type a name',
    'profile.howOld': 'How old are you?',
    'profile.almostThere': 'How old are you?',
    'profile.tellUs': 'Tap the number.',
    'profile.next': 'Next',
    'profile.letsGo': 'Let’s go!',
    'profile.back': 'Another Tolubi',
    'profile.cancel': 'Cancel',

    'home.new': 'New',
    'home.level': 'Level',
    'home.completed': 'Done! ⭐',

    'game.level': 'Level',

    'results.amazing': 'Fantastic!',
    'results.great': 'Great job!',
    'results.good': 'Well done!',
    'results.tryAgain': 'Try again',
    'results.nextLevel': 'Next level →',
    'results.home': 'Home',
    'results.newRecord': 'New record! 🏆',
    'results.moduleComplete': 'Game complete! 🎉',

    'mission.play3': 'Play 3 rounds',
    'mission.level5': 'Finish 5 levels',
    'mission.stars3': '3 stars in one game',
    'mission.play2diff': '2 different games',
    'mission.level3': 'Finish 3 levels',
    'mission.newgame': 'Try a new game',
    'mission.world-zahlen': 'A game from Number World',
    'mission.world-buchstaben': 'A game from Letter World',
    'mission.say.play3': 'Play three rounds today.',
    'mission.say.level5': 'Finish five levels today.',
    'mission.say.stars3': 'Get three stars in one game.',
    'mission.say.play2diff': 'Play two different games today.',
    'mission.say.level3': 'Finish three levels today.',
    'mission.say.newgame': 'Try a game you don’t know yet.',
    'mission.say.world-zahlen': 'Play something from Number World.',
    'mission.say.world-buchstaben': 'Play something from Letter World.',

    'home.morning': 'Good morning',
    'home.afternoon': 'Good afternoon',
    'home.evening': 'Good evening',
    'home.continue': 'Keep playing',

    'results.module_mastered': 'Game mastered!',
    'results.try_again_message': 'Almost there! Try again 💪',
  },
}

export function useT() {
  const dict = translations[LANG]
  return (key, fallback) => dict[key] ?? fallback ?? key
}
