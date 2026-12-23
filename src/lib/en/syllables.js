/**
 * The words of Syllable Hop in English (games/frosch/words.js), and how each
 * syllable sounds on its own.
 *
 *   'TI-GER 🐯 tie-gur'   what the lily pads show, the picture, what Tolubi says
 *
 * English spelling does not say how a syllable sounds ("ti" in "tiger" is
 * "tie", "a" in "banana" is "uh"), so the third part spells the sound. It is
 * the text of the recording and names its file (silbe/tie, silbe/gur), so
 * the same sound is recorded once. "_" stands for a space ("washing machine").
 *
 * The rules are those of the German list: a picture shows exactly its word,
 * the word a five-year-old says when it sees it, with no second name that
 * has another number of syllables (no bicycle/bike, no hippopotamus/hippo,
 * no crocodile/alligator); one picture, one word.
 */
const NAMES = { 'SANTA CLAUS': 'Santa Claus', MERRYGOROUND: 'Merry-go-round' }
const parse = list => list.map(spec => {
  const [parts, emoji, say] = spec.split(' ')
  const syllables = parts.replace(/_/g, '-').split('-')
  const word = parts.replace(/-/g, '').replace(/_/g, ' ')
  const name = NAMES[word] ?? word[0] + word.slice(1).toLowerCase()
  const sounds = say.split('-')
  if (sounds.length !== syllables.length) throw new Error('syllables: ' + spec)
  return { word, syllables, emoji, name, say: sounds }
})

export const ONE = parse([
  'DOG 🐕 dog', 'CAT 🐱 cat', 'FISH 🐟 fish', 'TREE 🌳 tree', 'COW 🐄 cow', 'STAR ⭐ star', 'BREAD 🍞 bread', 'BOOK 📖 book',
  'TRAIN 🚂 train', 'MOON 🌙 moon', 'HAT 🎩 hat', 'SHEEP 🐑 sheep', 'SHOE 👟 shoe', 'HOUSE 🏠 house', 'BUS 🚌 bus', 'DUCK 🦆 duck',
])
export const TWO_OPEN = parse([
  'TI-GER 🐯 tie-gur', 'SPI-DER 🕷️ spy-dur', 'ZE-BRA 🦓 zee-bruh', 'RO-BOT 🤖 roe-bot', 'LI-ON 🦁 lie-un', 'KI-WI 🥝 kee-wee',
  'LLA-MA 🦙 lah-muh', 'EA-GLE 🦅 ee-gull', 'TUR-TLE 🐢 tur-tull', 'DO-NUT 🍩 doe-nut', 'SNOW-MAN ⛄ snow-man',
  'RAIN-BOW 🌈 rain-bow', 'TA-BLE :px-tisch: tay-bull', 'MON-KEY 🐒 mun-key', 'DON-KEY 🫏 don-key', 'TUR-KEY 🦃 tur-key', 'COOK-IE 🍪 cook-ee',
  'FLOW-ER 🌸 flau-ur', 'TU-LIP 🌷 too-lip', 'HON-EY 🍯 hun-ee',
])
export const TWO_CLOSED = parse([
  'RAB-BIT 🐰 rab-bit', 'PEN-GUIN 🐧 pen-gwin', 'PAN-DA 🐼 pan-duh', 'DOL-PHIN 🐬 doll-fin', 'CAR-ROT 🥕 care-rut', 'PAR-ROT 🦜 pair-rut',
  'ROCK-ET 🚀 rock-et', 'BAS-KET 🧺 bas-ket', 'HAM-STER 🐹 ham-stur', 'PIZ-ZA 🍕 peet-suh', 'WAF-FLE 🧇 wah-full', 'LEM-ON 🍋 lem-un',
  'CUP-CAKE 🧁 cup-cake', 'TRAC-TOR 🚜 track-tur', 'CAN-DLE 🕯️ can-dull', 'PUMP-KIN 🎃 pump-kin', 'GUI-TAR 🎸 gih-tar', 'TRUM-PET 🎺 trum-pet',
  'BAL-LOON 🎈 buh-loon', 'LAD-DER 🪜 lad-dur', 'CAC-TUS 🌵 cack-tus', 'PEN-CIL ✏️ pen-sul', 'MUSH-ROOM 🍄 mush-room', 'CAS-TLE 🏰 kass-ul',
  'AP-PLE 🍎 ap-pull', 'CAM-EL 🐪 cam-ull', 'TOOTH-BRUSH 🪥 tooth-brush', 'MAIL-BOX 📬 mail-box', 'SUIT-CASE 🧳 suit-case', 'DRAG-ON 🐉 drag-un',
  'WIZ-ARD 🧙 wiz-urd',
])
export const THREE = parse([
  'BA-NAN-A 🍌 buh-nan-uh', 'EL-E-PHANT 🐘 el-uh-funt', 'TO-MA-TO 🍅 tuh-may-toe', 'PO-TA-TO 🥔 puh-tay-toe', 'DI-NO-SAUR 🦕 die-nuh-sore',
  'KAN-GA-ROO 🦘 kang-guh-roo', 'OC-TO-PUS 🐙 ock-tuh-puss', 'PINE-AP-PLE 🍍 pine-ap-pull', 'BUT-TER-FLY 🦋 but-tur-fly', 'LA-DY-BUG 🐞 lay-dee-bug',
  'LOL-LI-POP 🍭 loll-ee-pop', 'UM-BREL-LA ☂️ um-brell-uh', 'KO-A-LA 🐨 koe-ah-luh', 'U-NI-CORN 🦄 you-nuh-corn', 'STRAW-BER-RY 🍓 straw-bear-ee',
  'VI-O-LIN 🎻 vie-uh-lin', 'COC-O-NUT 🥥 coe-kuh-nut', 'GO-RIL-LA 🦍 guh-rill-uh',
])
export const THREE_LONG = parse([
  'HAM-BUR-GER 🍔 ham-bur-gur', 'BROC-CO-LI 🥦 brock-uh-lee', 'SUN-FLOW-ER 🌻 sun-flau-ur', 'VOL-LEY-BALL 🏐 vol-ee-ball', 'JEL-LY-FISH 🪼 jell-ee-fish',
  'SPI-DER-WEB 🕸️ spy-dur-web', 'VOL-CA-NO 🌋 vol-kay-noe', 'BLUE-BER-RY 🫐 blue-bear-ee', 'SPA-GHET-TI 🍝 spuh-get-ee', 'TED-DY_BEAR 🧸 ted-ee-bear',
  'SUN-GLASS-ES 🕶️ sun-glass-iz', 'SAN-TA_CLAUS 🎅 san-tuh-claws', 'MI-CRO-PHONE 🎤 my-kruh-fone', 'BAS-KET-BALL 🏀 bas-ket-ball', 'AM-BU-LANCE 🚑 am-byuh-lunss',
  'FER-RIS_WHEEL 🎡 fair-iss-wheel',
])
export const FOUR = parse([
  'HEL-I-COP-TER 🚁 hel-uh-cop-tur', 'WA-TER-MEL-ON 🍉 wah-tur-mel-un', 'CAT-ER-PIL-LAR 🐛 cat-ur-pill-ur', 'AV-O-CA-DO 🥑 av-uh-kah-doe',
  'WASH-ING_MA-CHINE :px-waschmaschine: wash-ing-muh-sheen', 'DAN-DE-LI-ON :px-pusteblume: dan-duh-lie-un', 'EAS-TER_BUN-NY :px-osterhase: ee-stur-bun-ee',
  'PA-PER_AIR-PLANE :px-papierflieger: pay-pur-air-plane', 'AC-COR-DI-ON 🪗 uh-core-dee-un', 'GIN-GER-BREAD_MAN :px-lebkuchenmann: jin-jur-bread-man', 'TOI-LET_PA-PER :px-klopapier: toy-lut-pay-pur',
  'MER-RY-GO-ROUND 🎠 mare-ee-go-round',
])
export const SYLLABLE_WORDS = [...ONE, ...TWO_OPEN, ...TWO_CLOSED, ...THREE, ...THREE_LONG, ...FOUR]
/** Every sound to be recorded, once: ['tie', 'gur', …] */
export const SYLLABLES = [...new Set(SYLLABLE_WORDS.flatMap(w => w.say))]
