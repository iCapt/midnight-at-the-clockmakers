// MIDNIGHT AT THE CLOCKMAKER'S — state + rules (the sim).
// Pure and deterministic: every transition is a function of the command
// and the state. No wall clock, no Math.random. The render layer reads
// this state; it never mutates it.
import {
  TIME, ROOMS, HOTSPOTS, CLUES, SUSPECTS, CULPRIT, ITEMS, FEATS,
  PUZZLE_STEPS, DIALOGUE, SEED, RUN_ID,
} from './config.js';

export { TIME, ROOMS, HOTSPOTS, CLUES, SUSPECTS, CULPRIT, ITEMS, FEATS, PUZZLE_STEPS, DIALOGUE };

export function createWorld(seed = SEED) {
  return {
    seed,
    runId: RUN_ID,
    phase: 'explore',           // explore | won | lost
    loseReason: null,           // wrong-accusation | midnight
    room: 'workshop',
    minutesLeft: TIME.budget,
    clues: [],                  // clue ids, in find order
    suspects: { marlowe: 'unknown', beatrix: 'unknown', fenwick: 'unknown' },
    inventory: [],              // item ids
    oilUsed: null,              // null | 'clock' | 'door'
    cellarDoorOpen: false,
    studySearches: 0,           // successful Study search actions
    studySearchMin: 0,
    studyExamined: [],          // Study hotspot ids examined
    cellarMin: 0,
    cellarParts: 0,
    cellarCleared: false,
    lootTaken: false,
    feats: [],
    blindPresses: [],           // suspects pressed without their clue
    selectedSuspect: null,
    dialogueId: null,           // dialogue line currently shown
    message: DIALOGUE.find((d) => d.id === 'n-workshop').text,
    log: [],                    // Case Log entries
    examined: [],               // hotspot ids examined (once-only yields)
    waitCount: 0,
    timeSpent: { workshop: 0, study: 0, parlour: 0, cellar: 0, tower: 0 },
    accused: null,
  };
}

export function hasClue(s, id) { return s.clues.includes(id); }
export function hasItem(s, id) { return s.inventory.includes(id); }
export function towerOpen(s) {
  return s.suspects.marlowe === 'cleared' && s.cellarCleared;
}
export function candleOut(s) { return s.studySearchMin >= TIME.candle; }
export function studyDark(s) { return candleOut(s) && !hasItem(s, 'lantern'); }

// Game-time clock: the case starts at 10:00 PM, midnight in 120 min.
export function clockText(s) {
  const elapsed = TIME.budget - s.minutesLeft;
  const total = 22 * 60 + elapsed; // 22:00 + elapsed
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const ampm = h24 < 12 ? 'AM' : 'PM';
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}
export function clockLine(s) {
  return `${clockText(s)} \u00b7 ${s.minutesLeft} MIN TO MIDNIGHT`;
}
export function caseBookLine(s) {
  const cleared = Object.values(s.suspects).filter((v) => v === 'cleared').length;
  return `CLUES ${s.clues.length}/12 \u00b7 SUSPECTS ${cleared}/3 CLEARED \u00b7 ${s.minutesLeft} MIN TO MIDNIGHT`;
}
export function resolvedSuspects(s) {
  // Cleared + accused = resolved, for the final ledger.
  return Object.values(s.suspects).filter((v) => v === 'cleared' || v === 'accused').length;
}

function awardFeat(s, id) {
  if (!s.feats.includes(id)) s.feats.push(id);
}
function addClue(s, id) {
  if (hasClue(s, id)) return false;
  s.clues.push(id);
  if (s.clues.length === 1) awardFeat(s, 'first-clue');
  if (s.clues.length === 12) awardFeat(s, 'full-case');
  return true;
}
function addItem(s, id) {
  if (hasItem(s, id)) return false;
  s.inventory.push(id);
  return true;
}
function dialogue(s, id) {
  const line = DIALOGUE.find((d) => d.id === id);
  s.dialogueId = id;
  s.message = line ? line.text : '';
  return line;
}

// Spend minutes. Refuses when the cost exceeds the time left; landing
// exactly on zero is midnight (lose) unless the phase already ended.
function spend(s, cost) {
  if (s.phase !== 'explore') return false;
  if (cost > s.minutesLeft) return false;
  s.minutesLeft -= cost;
  s.timeSpent[s.room] += cost;
  if (s.minutesLeft <= 0) {
    s.phase = 'lost';
    s.loseReason = 'midnight';
    dialogue(s, 'n-lose-midnight');
    closeLog(s, 'The clock struck twelve with the case unsolved.');
  }
  return true;
}

function closeLog(s, note) {
  const spent = s.timeSpent[s.room] || 0;
  s.log.push({
    room: s.room,
    clues: s.clues.length,
    minutes: spent,
    cleared: Object.entries(s.suspects).filter(([, v]) => v === 'cleared').map(([k]) => k).join(', ') || 'none',
    note,
  });
}

export function weakestLink(s) {
  if (s.phase === 'won') return 'Case closed — Fenwick named at midnight. The Heart is found.';
  if (s.phase === 'lost') return 'The case went cold. What you still lacked is written in the Case Log.';
  if (!hasItem(s, 'lantern')) return 'Still missing: the storm lantern (Workshop shelf).';
  if (!hasClue(s, 7)) return 'Still missing: the torn letter (clue #7) — search the Study deep, lantern in hand.';
  if (s.suspects.marlowe !== 'cleared') return 'Still missing: Marlowe\u2019s alibi, broken — press him with the torn letter.';
  if (!s.cellarCleared) return 'Still missing: the Cellar cleared — 6 clock parts before the water rises.';
  if (!towerOpen(s)) return 'Still missing: the Tower door — the chain is almost complete.';
  return 'The chain is complete. Name Fenwick in the Tower.';
}

export function puzzleProgress(s) {
  return {
    light: hasItem(s, 'lantern'),
    letter: hasClue(s, 7),
    alibi: s.suspects.marlowe === 'cleared',
    parts: s.cellarCleared,
    accuse: s.phase === 'won',
  };
}

// ---- commands (each returns { ok, text, cost }) ----

export function doTravel(s, roomId) {
  if (s.phase !== 'explore') return { ok: false, text: 'The case is over.', cost: 0 };
  if (roomId === s.room) return { ok: false, text: 'You are already here.', cost: 0 };
  if (roomId === 'cellar' && !s.cellarDoorOpen) {
    s.message = 'The Cellar door is locked. It opens with the brass key — or with clock oil.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (roomId === 'tower' && !towerOpen(s)) {
    s.message = 'The Tower door will not open. It needs the full chain: Marlowe cleared AND the Cellar cleared. ' + weakestLink(s);
    return { ok: false, text: s.message, cost: 0 };
  }
  if (!spend(s, TIME.travel)) {
    s.message = 'Not enough time left to travel. Midnight is here.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (s.phase !== 'explore') return { ok: false, text: s.message, cost: TIME.travel };
  closeLog(s, `Left the ${roomName(s.room)}.`);
  s.room = roomId;
  s.selectedSuspect = null;
  const intro = { study: 'n-study', parlour: 'n-parlour', cellar: 'n-cellar', tower: 'n-tower', workshop: 'n-workshop' }[roomId];
  dialogue(s, intro);
  return { ok: true, text: s.message, cost: TIME.travel };
}

export function openCellarDoor(s, method) {
  if (s.cellarDoorOpen) return { ok: false, text: 'The Cellar door is already open.', cost: 0 };
  if (method === 'key') {
    if (!hasItem(s, 'brass-key')) return { ok: false, text: 'You have no brass key.', cost: 0 };
    s.cellarDoorOpen = true;
    s.message = 'The brass key turns. The Cellar door swings open — no oil spent, no time lost.';
    return { ok: true, text: s.message, cost: 0 };
  }
  if (method === 'oil') return doOil(s, 'door');
  return { ok: false, text: 'No way to open it.', cost: 0 };
}

export function doOil(s, target) {
  if (!hasItem(s, 'clock-oil')) return { ok: false, text: 'You have no clock oil.', cost: 0 };
  if (s.oilUsed) return { ok: false, text: 'The oil is spent. The clock OR the door — not both.', cost: 0 };
  if (target === 'clock') {
    s.oilUsed = 'clock';
    s.minutesLeft += TIME.oilClockBonus;
    awardFeat(s, 'oil-wise');
    dialogue(s, 'n-oil-clock');
    return { ok: true, text: s.message, cost: 0 };
  }
  if (target === 'door') {
    s.oilUsed = 'door';
    s.cellarDoorOpen = true;
    awardFeat(s, 'door-wise');
    dialogue(s, 'n-oil-door');
    return { ok: true, text: s.message, cost: 0 };
  }
  return { ok: false, text: 'Oil what?', cost: 0 };
}

export function doTake(s, hotspotId) {
  const hs = HOTSPOTS.find((h) => h.id === hotspotId);
  if (!hs || hs.kind !== 'take') return { ok: false, text: 'Nothing to take here.', cost: 0 };
  if (hasItem(s, hs.item)) return { ok: false, text: 'You already have it.', cost: 0 };
  const cost = hs.item === 'lantern' ? TIME.lanternTake : 0;
  if (!spend(s, cost)) {
    s.message = 'Not enough time left.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (s.phase !== 'explore') return { ok: false, text: s.message, cost };
  addItem(s, hs.item);
  if (hs.item === 'lantern') awardFeat(s, 'lantern-bearer');
  s.message = hs.text;
  return { ok: true, text: s.message, cost };
}

export function doExamine(s, hotspotId) {
  const hs = HOTSPOTS.find((h) => h.id === hotspotId);
  if (!hs) return { ok: false, text: 'Nothing there.', cost: 0 };
  if (hs.room !== s.room) return { ok: false, text: 'That is in another room.', cost: 0 };
  if (hs.kind === 'search') return doSearch(s, hotspotId);
  if (hs.kind === 'take') return doTake(s, hotspotId);
  if (hs.kind === 'suspect') return doAsk(s, hs.suspect);
  if (hs.kind === 'part') return doPart(s);
  if (hs.kind === 'loot') return doLoot(s);
  if (hs.kind === 'accuse') return { ok: false, text: 'The dais waits. Choose a suspect to accuse — the forecast will show the cost.', cost: 0 };
  if (hs.kind === 'action' && hs.action === 'check-clock') return doCheckClock(s);
  if (hs.kind === 'examine' && hs.clue) {
    // A clue-yielding examine: 5 min, once only. The workbench also
    // holds the magnifying glass and the flask of clock oil.
    if (s.examined.includes(hotspotId)) {
      s.message = hs.text;
      return { ok: true, text: hs.text, cost: 0 };
    }
    if (!spend(s, TIME.examine)) {
      s.message = 'Not enough time left.';
      return { ok: false, text: s.message, cost: 0 };
    }
    if (s.phase !== 'explore') return { ok: false, text: s.message, cost: TIME.examine };
    s.examined.push(hotspotId);
    addClue(s, hs.clue);
    if (hotspotId === 'ws-bench') {
      addItem(s, 'magnifier');
      addItem(s, 'clock-oil');
    }
    s.message = `${hs.text} — CLUE #${hs.clue}: ${CLUES.find((c) => c.id === hs.clue).name}.` +
      (hotspotId === 'ws-bench' ? ' You pocket the magnifying glass and the flask of clock oil.' : '');
    return { ok: true, text: s.message, cost: TIME.examine };
  }
  // look: free glance
  s.message = hs.text;
  return { ok: true, text: hs.text, cost: 0 };
}

export function doCheckClock(s) {
  if (!spend(s, TIME.clockCheck)) {
    s.message = 'Not enough time left.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (s.phase !== 'explore') return { ok: false, text: s.message, cost: TIME.clockCheck };
  s.message = `${hsText('ws-clock')} ${clockLine(s)}.`;
  return { ok: true, text: s.message, cost: TIME.clockCheck };
}
function hsText(id) {
  const hs = HOTSPOTS.find((h) => h.id === id);
  return hs ? hs.text : '';
}

// Study search: each costs 5 min; the 1st-4th distinct hotspots yield
// clues #3-#6; the 8th cumulative search (40 min) yields clue #7 —
// but only with the lantern, and the candle dies at 30 min.
export function doSearch(s, hotspotId) {
  if (s.room !== 'study') return { ok: false, text: 'Search the Study, not here.', cost: 0 };
  if (studyDark(s)) {
    dialogue(s, 'n-dark');
    return { ok: false, text: s.message, cost: 0 };
  }
  if (!spend(s, TIME.search)) {
    s.message = 'Not enough time left to search.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (s.phase !== 'explore') return { ok: false, text: s.message, cost: TIME.search };
  s.studySearches += 1;
  s.studySearchMin += TIME.search;
  const firstTime = !s.studyExamined.includes(hotspotId);
  if (firstTime) s.studyExamined.push(hotspotId);
  const hs = HOTSPOTS.find((h) => h.id === hotspotId);
  // Clue yields on first examine of the four clue hotspots.
  const clueMap = { 'st-desk': 3, 'st-shelf': 4, 'st-portrait': 5, 'st-fire': 6 };
  if (firstTime && clueMap[hotspotId]) {
    const cid = clueMap[hotspotId];
    addClue(s, cid);
    if (hotspotId === 'st-desk') addItem(s, 'pocket-watch');
    s.message = `${hs.text} — CLUE #${cid}: ${CLUES.find((c) => c.id === cid).name}.`;
    return { ok: true, text: s.message, cost: TIME.search };
  }
  // Clue #7: the 8th cumulative search, lantern in hand.
  if (s.studySearches >= 8 && hasItem(s, 'lantern') && !hasClue(s, 7)) {
    addClue(s, 7);
    awardFeat(s, 'deep-reader');
    dialogue(s, 'n-letter');
    return { ok: true, text: s.message, cost: TIME.search };
  }
  const deep = [
    'You search deeper. Dust, old oil, nothing that speaks — yet.',
    'You search deeper. The shelves give up nothing but dust.',
    'You search deeper. A floorboard creaks. Nothing beneath it — yet.',
  ];
  s.message = firstTime ? hs.text : deep[(s.studySearches - 1) % deep.length];
  if (s.studySearches === 6 && !hasItem(s, 'lantern')) {
    s.message += ' The candle gutters — it is going out.';
  }
  return { ok: true, text: s.message, cost: TIME.search };
}

export function doAsk(s, suspectId) {
  const sus = SUSPECTS.find((x) => x.id === suspectId);
  if (!sus) return { ok: false, text: 'No such suspect.', cost: 0 };
  if (s.room !== 'parlour') return { ok: false, text: 'The suspects are in the Parlour.', cost: 0 };
  s.selectedSuspect = suspectId;
  const clueMap = { marlowe: 10, beatrix: 11, fenwick: 12 };
  const cid = clueMap[suspectId];
  if (cid && !hasClue(s, cid)) addClue(s, cid);
  const lineId = { marlowe: 'm-ask', beatrix: 'b-ask', fenwick: 'f-ask' }[suspectId];
  dialogue(s, lineId);
  return { ok: true, text: s.message, cost: 0 };
}

export function doPress(s, suspectId) {
  const sus = SUSPECTS.find((x) => x.id === suspectId);
  if (!sus) return { ok: false, text: 'No such suspect.', cost: 0 };
  if (s.room !== 'parlour') return { ok: false, text: 'The suspects are in the Parlour.', cost: 0 };
  if (s.suspects[suspectId] === 'cleared') {
    const lineId = { marlowe: 'm-cleared', beatrix: 'b-cleared' }[suspectId];
    if (lineId) dialogue(s, lineId);
    return { ok: false, text: s.message, cost: 0 };
  }
  if (!spend(s, TIME.press)) {
    s.message = 'Not enough time left to press anyone.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (s.phase !== 'explore') return { ok: false, text: s.message, cost: TIME.press };
  s.selectedSuspect = suspectId;
  if (sus.clearClue && hasClue(s, sus.clearClue)) {
    s.suspects[suspectId] = 'cleared';
    if (suspectId === 'marlowe') awardFeat(s, 'alibi-breaker');
    if (suspectId === 'beatrix') awardFeat(s, 'housekeepers-truth');
    if (!s.blindPresses.includes(suspectId)) awardFeat(s, 'silent-witness');
    const lineId = suspectId === 'marlowe' ? 'm-press-letter' : 'b-press-book';
    dialogue(s, lineId);
    return { ok: true, text: s.message, cost: TIME.press };
  }
  // Blind press: the alibi stands, the minutes are gone.
  if (!s.blindPresses.includes(suspectId)) s.blindPresses.push(suspectId);
  const lineId = suspectId === 'marlowe' ? 'm-press-blind' : suspectId === 'beatrix' ? 'b-press-blind' : 'f-press';
  dialogue(s, lineId);
  return { ok: true, text: s.message, cost: TIME.press };
}

// Cellar: one part per action, 5 min each; blocked past 40 min in the Cellar.
export function doPart(s) {
  if (s.room !== 'cellar') return { ok: false, text: 'The clock parts are in the Cellar.', cost: 0 };
  if (s.cellarParts >= 6) return { ok: false, text: 'All six parts are yours.', cost: 0 };
  if (s.cellarMin + TIME.part > TIME.water) {
    dialogue(s, 'n-water');
    return { ok: false, text: s.message, cost: 0 };
  }
  if (!spend(s, TIME.part)) {
    s.message = 'Not enough time left.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (s.phase !== 'explore') return { ok: false, text: s.message, cost: TIME.part };
  s.cellarMin += TIME.part;
  s.cellarParts += 1;
  if (s.cellarParts === 2) addItem(s, 'strongbox-key');
  if (s.cellarParts === 3) addClue(s, 8);
  if (s.cellarParts === 6) {
    addClue(s, 9);
    s.cellarCleared = true;
    awardFeat(s, 'six-of-six');
    s.message = `Part 6 of 6 — the Cellar is CLEARED. CLUE #9: ${CLUES.find((c) => c.id === 9).name}. The water is still rising, but the clock is whole.`;
    return { ok: true, text: s.message, cost: TIME.part };
  }
  s.message = `Clock part ${s.cellarParts} of 6 — ${s.cellarMin} min in the water, ${TIME.water - s.cellarMin} min before it floods.${s.cellarParts === 2 ? ' A small key was caught in the gears: the strongbox key.' : ''}${s.cellarParts === 3 ? ' CLUE #8: Fenwick\u2019s glove, caught in the gears.' : ''}`;
  return { ok: true, text: s.message, cost: TIME.part };
}

export function doLoot(s) {
  if (s.room !== 'cellar') return { ok: false, text: 'The strongbox is in the Cellar.', cost: 0 };
  if (s.lootTaken) return { ok: false, text: 'The strongbox is empty.', cost: 0 };
  if (!hasItem(s, 'strongbox-key')) return { ok: false, text: 'The strongbox is locked. Its key lies somewhere in the gears.', cost: 0 };
  if (s.cellarMin + TIME.loot > TIME.water) {
    dialogue(s, 'n-water');
    return { ok: false, text: s.message, cost: 0 };
  }
  if (!spend(s, TIME.loot)) {
    s.message = 'Not enough time left.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (s.phase !== 'explore') return { ok: false, text: s.message, cost: TIME.loot };
  s.cellarMin += TIME.loot;
  s.lootTaken = true;
  s.message = 'Inside the strongbox: a gilded cog, worthless without the Heart. Fifteen minutes, spent on a dead end — while the water rises.';
  return { ok: true, text: s.message, cost: TIME.loot };
}

export function doWait(s) {
  if (!spend(s, TIME.wait)) {
    s.message = 'Not enough time left to wait.';
    return { ok: false, text: s.message, cost: 0 };
  }
  if (s.phase !== 'explore') return { ok: false, text: s.message, cost: TIME.wait };
  s.waitCount += 1;
  dialogue(s, 'n-wait');
  return { ok: true, text: s.message, cost: TIME.wait };
}

// The accusation. Wins ONLY with the full chain (Marlowe cleared via
// clue #7 AND the Cellar cleared) naming the culprit. Anything else loses.
export function accuseForecast(s, suspectId) {
  const sus = SUSPECTS.find((x) => x.id === suspectId);
  if (!sus) return null;
  const chain = s.suspects.marlowe === 'cleared' && s.cellarCleared;
  const wins = suspectId === CULPRIT && chain;
  return {
    suspect: sus.name,
    suspectId,
    cost: 0,
    timeLeft: s.minutesLeft,
    chain,
    wins,
    warning: wins
      ? 'The chain is complete: Marlowe cleared, Cellar cleared, the glove and the bellows point at Fenwick.'
      : !chain
        ? 'WARNING: the evidence chain is INCOMPLETE — Marlowe ' + (s.suspects.marlowe === 'cleared' ? 'cleared' : 'NOT cleared') + ', Cellar ' + (s.cellarCleared ? 'cleared' : 'NOT cleared') + '. An accusation now LOSES.'
        : 'WARNING: the evidence points at Fenwick, not ' + sus.name + '. An accusation now LOSES.',
  };
}

export function doAccuse(s, suspectId) {
  if (s.phase !== 'explore') return { ok: false, text: 'The case is over.', cost: 0 };
  if (s.room !== 'parlour' && s.room !== 'tower') return { ok: false, text: 'Accuse in the Parlour or the Tower.', cost: 0 };
  const fc = accuseForecast(s, suspectId);
  if (!fc) return { ok: false, text: 'No such suspect.', cost: 0 };
  s.accused = suspectId;
  s.suspects[suspectId] = 'accused';
  if (fc.wins) {
    s.phase = 'won';
    awardFeat(s, 'case-closed');
    if (s.minutesLeft <= 10) awardFeat(s, 'night-owl');
    closeLog(s, `CASE CLOSED — ${SUSPECTS.find((x) => x.id === suspectId).name} named at ${clockText(s)}.`);
    dialogue(s, 'n-win');
    return { ok: true, text: s.message, cost: 0, won: true };
  }
  s.phase = 'lost';
  s.loseReason = 'wrong-accusation';
  closeLog(s, `Wrong accusation: ${SUSPECTS.find((x) => x.id === suspectId).name}. The case went cold.`);
  dialogue(s, 'n-lose-wrong');
  return { ok: true, text: s.message, cost: 0, won: false };
}

export function roomName(roomId) {
  const r = ROOMS.find((x) => x.id === roomId);
  return r ? r.name : roomId;
}

export function hotspotsIn(roomId) {
  return HOTSPOTS.filter((h) => h.room === roomId);
}
