// MIDNIGHT AT THE CLOCKMAKER'S — tuning + data tables.
// Every number the game runs on lives here. The probes froze the time
// parameters (brief section 15 / probes 2026-12-07): budget 120 min,
// travel 5, PRESS 10, clock part 5, Study candle 30, Cellar water 40,
// clue #7 after 40 min cumulative Study search with the lantern.
// Clock oil is TUNED to +10 min (not +30): at +30 it strictly dominated
// oiling the door, a fake choice; at +10 the 10-min key detour makes
// door-use optimal when time is tight. If the built game cannot make
// that trade-off bite, the oil claim is CUT from the dossier.

export const VIEW = { width: 768, height: 480 };

export const TIME = {
  budget: 120,          // minutes to midnight
  travel: 5,            // minutes between rooms
  press: 10,            // minutes to PRESS a suspect
  part: 5,              // minutes to collect one clock part
  candle: 30,           // Study candle burns out after 30 min in the Study
  water: 40,            // Cellar floods after 40 min in the Cellar
  clue7Search: 40,      // clue #7 needs 40 min cumulative Study search
  search: 5,            // minutes per Study search action
  examine: 5,           // minutes per clue-yielding examine
  lanternTake: 5,       // minutes to fetch the lantern off its high shelf
  loot: 15,             // minutes to crack the Cellar strongbox
  clockCheck: 2,        // minutes to read the tower clock face closely
  wait: 5,              // minutes per PONDER
  oilClockBonus: 10,    // minutes bought back by oiling the clock
};

export const SEED = 1;
export const RUN_ID = 'seed1-runA';

// The five rooms, in the fixed path. Each room changes how you win it:
// Workshop base, Study timed, Parlour deduction, Cellar count-win,
// Tower evidence-only accusation.
export const ROOMS = [
  {
    id: 'workshop', name: 'The Workshop', short: 'WORKSHOP',
    rule: 'Base — gather your tools. Lantern, brass key, clock oil.',
    mood: 'warm brass and lamplight',
    palette: { sky: '#2b1d12', wall: '#4a2f1a', floor: '#241608', accent: '#e8a33d', glow: '#ffd98a', text: '#f5e6c8' },
  },
  {
    id: 'study', name: 'The Study', short: 'STUDY',
    rule: 'TIMED — candle dies at 30 min. The torn letter hides at 40 min — lantern only.',
    mood: 'deep green, candle smoke',
    palette: { sky: '#0f1f16', wall: '#1d3325', floor: '#0c150e', accent: '#7fb069', glow: '#ffe9a8', text: '#dcefd2' },
  },
  {
    id: 'parlour', name: 'The Parlour', short: 'PARLOUR',
    rule: 'DEDUCTION — 3 suspects, one alibi each. PRESS 10 min; letter breaks Marlowe\u2019s alibi.',
    mood: 'burgundy, coal fire',
    palette: { sky: '#230f14', wall: '#3d1620', floor: '#180a0e', accent: '#d96a6a', glow: '#ffb37a', text: '#f6dcd2' },
  },
  {
    id: 'cellar', name: 'The Cellar', short: 'CELLAR',
    rule: 'COUNT-WIN — 6 clock parts before the water rises at 40 min. Loot first, lose the sixth.',
    mood: 'cold blue-grey, rising water',
    palette: { sky: '#0c1620', wall: '#16242f', floor: '#0a1016', accent: '#6aa8c9', glow: '#9fd4e8', text: '#d2e6ef' },
  },
  {
    id: 'tower', name: 'The Tower', short: 'TOWER',
    rule: 'EVIDENCE ONLY — full chain opens the door: Marlowe cleared AND the Cellar cleared.',
    mood: 'midnight blue, gold clock',
    palette: { sky: '#0a0e26', wall: '#141a3d', floor: '#070a1c', accent: '#e8c33d', glow: '#fff3b0', text: '#e6e2f5' },
  },
];

// Hotspots: 25, at least 3 per room. x/y are in the 768x480 view.
// kind: examine | take | travel | suspect | part | loot | action
export const HOTSPOTS = [
  // Workshop (6)
  { id: 'ws-bench', room: 'workshop', x: 150, y: 300, label: 'Workbench', kind: 'examine', clue: 1, text: 'A broken gear, still warm. The master was working on it when he vanished.' },
  { id: 'ws-desk', room: 'workshop', x: 330, y: 280, label: 'Desk drawer', kind: 'examine', clue: 2, text: 'The master\u2019s note: \u201cThe Heart ticks wrong. Someone has been inside the clock.\u201d' },
  { id: 'ws-lantern', room: 'workshop', x: 520, y: 180, label: 'Lantern shelf', kind: 'take', item: 'lantern', text: 'The storm lantern. Five minutes up the ladder — but the Study is dark without it.' },
  { id: 'ws-key', room: 'workshop', x: 620, y: 250, label: 'Key hook', kind: 'take', item: 'brass-key', text: 'The brass key to the Cellar door. Free for the taking — if you think to look.' },
  { id: 'ws-clock', room: 'workshop', x: 384, y: 186, label: 'Tower clock face', kind: 'action', action: 'check-clock', text: 'You read the great clock. Midnight is coming, and it will not wait.' },
  { id: 'ws-window', room: 'workshop', x: 90, y: 150, label: 'Rainy window', kind: 'look', text: 'Rain on the glass. Somewhere out there, the town sleeps through the theft.' },
  // Study (6)
  { id: 'st-desk', room: 'study', x: 180, y: 290, label: 'Writing desk', kind: 'search', text: 'Papers, ink, and a ledger of every clock the master ever mended.' },
  { id: 'st-shelf', room: 'study', x: 360, y: 240, label: 'Bookshelf', kind: 'search', text: 'Horology, lock-picking, and one book pulled half out — as if someone left in a hurry.' },
  { id: 'st-portrait', room: 'study', x: 540, y: 190, label: 'Portrait', kind: 'search', text: 'Master Aldous, painted young. His eyes follow the clock, never the painter.' },
  { id: 'st-fire', room: 'study', x: 640, y: 320, label: 'Fireplace', kind: 'search', text: 'Cold ash. Someone burned papers here tonight — but not all of them.' },
  { id: 'st-globe', room: 'study', x: 90, y: 330, label: 'Brass globe', kind: 'search', text: 'The globe spins on its axis. A city is circled in pencil: the chandler\u2019s quarter.' },
  { id: 'st-cabinet', room: 'study', x: 460, y: 320, label: 'Locked cabinet', kind: 'search', text: 'The cabinet is locked. The key is not here — but the drawer beneath it is not.' },
  // Parlour (5)
  { id: 'pa-marlowe', room: 'parlour', x: 170, y: 260, label: 'Marlowe, the rival', kind: 'suspect', suspect: 'marlowe', text: 'Marlowe the rival clockmaker, polishing his cuffs. He claims he was at the chandler\u2019s all evening.' },
  { id: 'pa-beatrix', room: 'parlour', x: 384, y: 250, label: 'Beatrix, the housekeeper', kind: 'suspect', suspect: 'beatrix', text: 'Beatrix, hands folded, eyes down. She says she was at market until the bells.' },
  { id: 'pa-fenwick', room: 'parlour', x: 600, y: 260, label: 'Fenwick, the watchman', kind: 'suspect', suspect: 'fenwick', text: 'Old Fenwick, the night watchman, leaning on his stick. He holds the tower key — or says he does.' },
  { id: 'pa-fire', room: 'parlour', x: 90, y: 330, label: 'Coal fire', kind: 'look', text: 'The fire eats a coal. Someone has been feeding it all night to stay awake.' },
  { id: 'pa-tea', room: 'parlour', x: 690, y: 330, label: 'Tea table', kind: 'take', item: 'chalk', text: 'A stick of chalk by the cold tea. You take it — suspects are easier to mark than to remember.' },
  // Cellar (5)
  { id: 'ce-gears', room: 'cellar', x: 300, y: 290, label: 'Gear pile', kind: 'part', text: 'The clock\u2019s scattered parts, six of them, in the rising water. Take them all before it floods.' },
  { id: 'ce-box', room: 'cellar', x: 560, y: 290, label: 'Brass strongbox', kind: 'loot', text: 'A brass strongbox, locked. The key for it lies somewhere in the gears. Fifteen minutes to crack — while the water rises.' },
  { id: 'ce-gauge', room: 'cellar', x: 120, y: 180, label: 'Water gauge', kind: 'look', text: 'The gauge climbs. Forty minutes in this cellar and the water takes the floor.' },
  { id: 'ce-bellows', room: 'cellar', x: 680, y: 200, label: 'Old bellows', kind: 'look', text: 'Bellows for the forge, long dry. Someone oiled them recently — the smell is fresh.' },
  { id: 'ce-barrel', room: 'cellar', x: 430, y: 350, label: 'Barrel', kind: 'look', text: 'A barrel of clock oil, near empty. One flask was taken tonight. The thief oils what he steals.' },
  // Tower (3)
  { id: 'tw-chain', room: 'tower', x: 200, y: 300, label: 'The Heart\u2019s chain', kind: 'take', item: 'heart-chain', text: 'The empty chain where the Heart of the Clock hung. Whoever took it knew the clock by heart.' },
  { id: 'tw-clock', room: 'tower', x: 384, y: 150, label: 'The great clock', kind: 'look', text: 'The great clock, its heart gone, ticking on habit. Midnight is minutes away.' },
  { id: 'tw-dais', room: 'tower', x: 560, y: 320, label: 'Accusation dais', kind: 'accuse', text: 'The dais. Name the culprit here, before the clock strikes twelve — and be right.' },
];

// The 12 clues of the Case Book. source: where the clue is found.
export const CLUES = [
  { id: 1, name: 'The broken gear', source: 'Workshop — workbench', text: 'A gear sheared clean, still warm. The clock was forced, not broken by age.' },
  { id: 2, name: 'The master\u2019s note', source: 'Workshop — desk drawer', text: '\u201cThe Heart ticks wrong. Someone has been inside the clock.\u201d — Aldous, tonight.' },
  { id: 3, name: 'The inkwell ledger', source: 'Study — writing desk', text: 'Every clock Aldous ever mended, and one entry crossed out: the tower clock, tonight.' },
  { id: 4, name: 'The torn page', source: 'Study — bookshelf', text: 'A page torn from a horology manual — the chapter on stopping a clock without breaking it.' },
  { id: 5, name: 'The appointment book', source: 'Study — portrait', text: 'Beatrix was booked at market until the bells. Her alibi holds — if the book is true.' },
  { id: 6, name: 'The cog diagram', source: 'Study — fireplace', text: 'A diagram of the Heart\u2019s setting, half-burned. Someone tried to destroy the plans.' },
  { id: 7, name: 'The torn letter', source: 'Study — deep search, lantern only', text: 'Marlowe\u2019s letter, torn in two: \u201cMeet me at the chandler\u2019s at nine — M.\u201d His alibi is a lie.' },
  { id: 8, name: 'Fenwick\u2019s glove', source: 'Cellar — gear pile', text: 'A watchman\u2019s glove, caught in the gears. Fenwick was down here tonight.' },
  { id: 9, name: 'The empty setting', source: 'Cellar — sixth part', text: 'The Heart\u2019s setting, empty and clean. The thief lifted it out with care, not force.' },
  { id: 10, name: 'Marlowe\u2019s statement', source: 'Parlour — ask Marlowe', text: '\u201cI was at the chandler\u2019s all evening.\u201d He will not say which chandler.' },
  { id: 11, name: 'Beatrix\u2019s statement', source: 'Parlour — ask Beatrix', text: '\u201cI was at market until the bells, sir. Ask the fishwife.\u201d She does not flinch.' },
  { id: 12, name: 'Fenwick\u2019s slip', source: 'Parlour — ask Fenwick', text: '\u201cI never left the tower door — except to oil the bellows.\u201d The bellows were oiled tonight.' },
];

// The 3 suspects. clearClue: the clue that clears them under PRESS.
export const SUSPECTS = [
  { id: 'marlowe', name: 'Marlowe', role: 'the rival clockmaker', clearClue: 7, clearText: 'The torn letter breaks his alibi — but the lie was about a debt, not a theft. Marlowe is CLEARED.' },
  { id: 'beatrix', name: 'Beatrix', role: 'the housekeeper', clearClue: 5, clearText: 'The appointment book holds. Beatrix was at market until the bells. Beatrix is CLEARED.' },
  { id: 'fenwick', name: 'Fenwick', role: 'the night watchman', clearClue: null, clearText: 'Fenwick deflects every question. The glove and the bellows point at him — he is the culprit.' },
];
export const CULPRIT = 'fenwick';

// The 8 inventory items.
export const ITEMS = [
  { id: 'lantern', name: 'Storm lantern', short: 'LA', use: 'Lights the dark Study. Without it the candle burns out at 30 min and the torn letter stays hidden.' },
  { id: 'brass-key', name: 'Brass key', short: 'BK', use: 'Opens the Cellar door. Free in the Workshop — if you think to look.' },
  { id: 'clock-oil', name: 'Clock oil', short: 'CO', use: 'DUAL-USE: oil the clock (+10 min) OR oil the Cellar door (opens it). The clock OR the door. Not both.' },
  { id: 'magnifier', name: 'Magnifying glass', short: 'MG', use: 'On the workbench. Use on any clue to read its fine print — the small print is where thieves sign.' },
  { id: 'pocket-watch', name: 'Pocket watch', short: 'PW', use: 'Found in the Study. Use it to read the exact minutes left to midnight.' },
  { id: 'chalk', name: 'Chalk', short: 'CH', use: 'From the Parlour tea table. Use on a suspect to mark them in the Case Book.' },
  { id: 'strongbox-key', name: 'Strongbox key', short: 'SK', use: 'Found in the Cellar gears. Opens the brass strongbox — fifteen minutes, while the water rises.' },
  { id: 'heart-chain', name: 'The Heart\u2019s chain', short: 'HC', use: 'In the Tower. The empty chain where the Heart hung — the last piece of the case.' },
];

// The 12 feats.
export const FEATS = [
  { id: 'first-clue', name: 'FIRST CLUE', text: 'Find your first clue.' },
  { id: 'lantern-bearer', name: 'LANTERN BEARER', text: 'Take the storm lantern.' },
  { id: 'deep-reader', name: 'DEEP READER', text: 'Find the torn letter (clue #7).' },
  { id: 'alibi-breaker', name: 'ALIBI BREAKER', text: 'Break Marlowe\u2019s alibi with the torn letter.' },
  { id: 'housekeepers-truth', name: 'HOUSEKEEPER\u2019S TRUTH', text: 'Clear Beatrix with the appointment book.' },
  { id: 'six-of-six', name: 'SIX OF SIX', text: 'Collect all 6 clock parts before the water rises.' },
  { id: 'oil-wise', name: 'OIL WISE', text: 'Oil the clock and buy back 10 minutes.' },
  { id: 'door-wise', name: 'DOOR WISE', text: 'Oil the Cellar door open.' },
  { id: 'silent-witness', name: 'SILENT WITNESS', text: 'Clear a suspect with no blind press against them.' },
  { id: 'full-case', name: 'FULL CASE', text: 'Collect all 12 clues.' },
  { id: 'night-owl', name: 'NIGHT OWL', text: 'Win with 10 minutes or fewer to spare.' },
  { id: 'case-closed', name: 'CASE CLOSED', text: 'Name the culprit at midnight and be right.' },
];

// The 5 puzzle steps — the gates of the case.
export const PUZZLE_STEPS = [
  { id: 'light', name: 'Light the Study', text: 'Take the lantern, or the dark keeps the letter.' },
  { id: 'letter', name: 'Find the torn letter', text: 'Search the Study 40 minutes, lantern in hand.' },
  { id: 'alibi', name: 'Break the alibi', text: 'Press Marlowe with the torn letter.' },
  { id: 'parts', name: 'Clear the Cellar', text: 'Six clock parts before the water rises at 40 min.' },
  { id: 'accuse', name: 'Name the culprit', text: 'Accuse Fenwick at midnight — with the full chain.' },
];

// Dialogue: 30 lines. Each line: speaker, text, cost printed with it.
export const DIALOGUE = [
  // Marlowe (5)
  { id: 'm-ask', who: 'marlowe', kind: 'ask', cost: 0, text: '\u201cI was at the chandler\u2019s all evening,\u201d Marlowe says, polishing his cuffs. \u201cAsk anyone. Well — ask the chandler.\u201d' },
  { id: 'm-press-blind', who: 'marlowe', kind: 'press-blind', cost: 10, text: 'You press him. He smiles. \u201cThe chandler\u2019s, I said. You have no letter, no proof — only a clock that keeps ticking.\u201d The alibi stands. \u221210 min.' },
  { id: 'm-press-letter', who: 'marlowe', kind: 'press-clue', cost: 10, text: 'You lay the torn letter down. His smile dies. \u201cThe chandler\u2019s at nine — I wrote it, yes. I owed him money, not a murder.\u201d Marlowe is CLEARED. \u221210 min.' },
  { id: 'm-cleared', who: 'marlowe', kind: 'cleared', cost: 0, text: 'Marlowe, cleared, pours himself a drink. \u201cThe thief knew the clock. That is not me — I build them, I do not steal their hearts.\u201d' },
  { id: 'm-follow', who: 'marlowe', kind: 'follow', cost: 0, text: '\u201cFenwick oils the bellows every night,\u201d Marlowe mutters. \u201cAsk him when he last oiled them.\u201d' },
  // Beatrix (5)
  { id: 'b-ask', who: 'beatrix', kind: 'ask', cost: 0, text: '\u201cI was at market until the bells, sir. Ask the fishwife.\u201d Beatrix does not flinch. Her hands are flour-white, not oil-black.' },
  { id: 'b-press-blind', who: 'beatrix', kind: 'press-blind', cost: 10, text: 'You press her. She weeps once, quietly, and says nothing new. The market, the bells, the fishwife. The alibi stands. \u221210 min.' },
  { id: 'b-press-book', who: 'beatrix', kind: 'press-clue', cost: 10, text: 'You show her the appointment book — her own hand, market until the bells. She sags with relief. \u201cThank you, sir.\u201d Beatrix is CLEARED. \u221210 min.' },
  { id: 'b-cleared', who: 'beatrix', kind: 'cleared', cost: 0, text: 'Beatrix, cleared, wrings her apron. \u201cThe master argued with someone tonight. A man\u2019s voice — low, by the tower door.\u201d' },
  { id: 'b-follow', who: 'beatrix', kind: 'follow', cost: 0, text: '\u201cFenwick came in wet tonight,\u201d Beatrix whispers. \u201cWet — and the cellar was dry until the rain.\u201d' },
  // Fenwick (5)
  { id: 'f-ask', who: 'fenwick', kind: 'ask', cost: 0, text: '\u201cI never left the tower door,\u201d Fenwick says, leaning on his stick. \u201cExcept to oil the bellows. A watchman oils what he watches.\u201d' },
  { id: 'f-press', who: 'fenwick', kind: 'press', cost: 10, text: 'You press him. He looks at the floor. \u201cThe bellows needed oil. That is all I will say.\u201d He says nothing more. \u221210 min.' },
  { id: 'f-deflect', who: 'fenwick', kind: 'deflect', cost: 0, text: 'Fenwick taps his stick twice. \u201cA watchman\u2019s word is his watch. You will find no lie in me — only silence.\u201d' },
  { id: 'f-slip', who: 'fenwick', kind: 'slip', cost: 0, text: 'Asked about the glove, he goes still. \u201cGloves tear,\u201d he says at last. \u201cGears catch what they catch.\u201d' },
  { id: 'f-follow', who: 'fenwick', kind: 'follow', cost: 0, text: '\u201cThe Heart is worth more than my pension,\u201d he says, too quickly. Then: \u201cI mean — so I am told.\u201d' },
  // Wren narration (15)
  { id: 'n-workshop', who: 'wren', kind: 'room', cost: 0, text: 'The Workshop. Master Aldous is gone, the clock ticks wrong, and midnight is 120 minutes away.' },
  { id: 'n-study', who: 'wren', kind: 'room', cost: 0, text: 'The Study. The candle is lit — it burns out after 30 minutes here. Search deep, and bring light.' },
  { id: 'n-parlour', who: 'wren', kind: 'room', cost: 0, text: 'The Parlour. Three suspects, one alibi each. Pressing costs 10 minutes — spend them where they break something.' },
  { id: 'n-cellar', who: 'wren', kind: 'room', cost: 0, text: 'The Cellar. Six clock parts in the rising water — 40 minutes until the floor is gone.' },
  { id: 'n-tower', who: 'wren', kind: 'room', cost: 0, text: 'The Tower. The chain is empty, the clock is dying. Name the culprit — and be right.' },
  { id: 'n-dark', who: 'wren', kind: 'dark', cost: 0, text: 'The candle is out. The Study is dark — without a lantern, the deep search finds nothing.' },
  { id: 'n-letter', who: 'wren', kind: 'found', cost: 0, text: 'Behind the cabinet, forty minutes deep: the torn letter. Marlowe\u2019s alibi is a lie.' },
  { id: 'n-water', who: 'wren', kind: 'water', cost: 0, text: 'The water is too high. The last parts are under it now — the Cellar will not be cleared tonight.' },
  { id: 'n-oil-clock', who: 'wren', kind: 'oil', cost: 0, text: 'You oil the clock\u2019s movement. It drinks the oil and ticks truer. +10 minutes. The door will need the key.' },
  { id: 'n-oil-door', who: 'wren', kind: 'oil', cost: 0, text: 'You oil the Cellar door. It swings open, silent. The clock gets no oil tonight — its ten minutes are gone.' },
  { id: 'n-win', who: 'wren', kind: 'win', cost: 0, text: 'Fenwick. The glove, the bellows, the empty setting — the chain is complete. The clock strikes twelve as you name him.' },
  { id: 'n-lose-wrong', who: 'wren', kind: 'lose', cost: 0, text: 'Wrong. The name falls flat in the dark, and the real thief slips away with the Heart. The case goes cold.' },
  { id: 'n-lose-midnight', who: 'wren', kind: 'lose', cost: 0, text: 'Midnight. The clock strikes twelve with the case unsolved. Master Aldous is still gone. The case goes cold.' },
  { id: 'n-wait', who: 'wren', kind: 'wait', cost: 5, text: 'You stand and think. The clock does not. \u22125 min.' },
  { id: 'n-map', who: 'wren', kind: 'map', cost: 0, text: 'Five rooms, five rules. The Case Book remembers everything the clock tries to make you forget.' },
];

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// Counted elements, verified from these tables at build time (probe suite).
export function countedElements() {
  return {
    rooms: ROOMS.length,
    hotspots: HOTSPOTS.length,
    items: ITEMS.length,
    dialogue: DIALOGUE.length,
    clues: CLUES.length,
    puzzleSteps: PUZZLE_STEPS.length,
    feats: FEATS.length,
    total:
      ROOMS.length + HOTSPOTS.length + ITEMS.length + DIALOGUE.length +
      CLUES.length + PUZZLE_STEPS.length + FEATS.length,
  };
}
