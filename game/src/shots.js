// Screenshot staging: every shot is a scripted prefix of the REAL sim,
// seed 1, run seed1-runA — never a mockup. Each prefix is a list of the
// same commands a player issues; the engine executes them and the
// renderer draws the resulting state.
//
// The four shots:
//   cover  — the hook: lantern + key taken, 107 min pondered away,
//            13 min to midnight, 0 clues (the dawdle prefix).
//   choice — the win run up to the Parlour: 8 clues, Marlowe selected,
//            PRESS (10 min) vs LET IT GO on screen.
//   map    — the win run up to Marlowe cleared: 8 clues, 1/3 cleared.
//   ledger — the full win run: 12/12 clues, 3/3 resolved, CASE CLOSED.
//
// Recorded deviations from the brief's pre-coding captions (the sim's
// real numbers govern): SS3 shows 55 min left (brief said 47); SS4
// shows 5 min left at 11:55 PM (brief said 0:00) and feats 11/12
// (brief said 12/12 — OIL WISE and DOOR WISE are mutually exclusive
// by design, so 12/12 in one run is impossible).
import {
  createWorld, doTravel, doExamine, doTake, doAsk, doPress, doPart,
  doOil, doWait, doAccuse, openCellarDoor, doCheckClock,
} from './world.js';

export const STUDY_SEARCHES = [
  'st-desk', 'st-shelf', 'st-portrait', 'st-fire',
  'st-globe', 'st-cabinet', 'st-desk', 'st-shelf',
];

// The canonical win run, as commands. Net: 120 - 5 - 5 - 5 + 10 - 5 - 40
// - 5 - 10 - 10 - 5 - 30 - 5 = 5 min left at the accusation.
export function playWinRun(world) {
  const log = [];
  const run = (label, fn) => {
    const r = fn();
    log.push({ label, ok: r.ok, minutesLeft: world.minutesLeft, clues: world.clues.length, phase: world.phase });
    return r;
  };
  run('take lantern', () => doTake(world, 'ws-lantern'));
  run('examine workbench', () => doExamine(world, 'ws-bench'));
  run('examine desk drawer', () => doExamine(world, 'ws-desk'));
  run('take brass key', () => doTake(world, 'ws-key'));
  run('oil the clock', () => doOil(world, 'clock'));
  run('travel study', () => doTravel(world, 'study'));
  STUDY_SEARCHES.forEach((hs, i) => run(`study search ${i + 1}`, () => doExamine(world, hs)));
  run('travel parlour', () => doTravel(world, 'parlour'));
  run('ask marlowe', () => doAsk(world, 'marlowe'));
  run('press marlowe', () => doPress(world, 'marlowe'));
  run('ask beatrix', () => doAsk(world, 'beatrix'));
  run('press beatrix', () => doPress(world, 'beatrix'));
  run('ask fenwick', () => doAsk(world, 'fenwick'));
  run('open cellar (key)', () => openCellarDoor(world, 'key'));
  run('travel cellar', () => doTravel(world, 'cellar'));
  for (let i = 0; i < 6; i++) run(`collect part ${i + 1}`, () => doPart(world));
  run('travel tower', () => doTravel(world, 'tower'));
  run('accuse fenwick', () => doAccuse(world, 'fenwick'));
  return log;
}

// The same run, but the oil goes to the Cellar door instead of the clock.
// The full-clear path then spends 125 min against a 120-min budget:
// midnight strikes on the way to the Tower. The trade-off bites.
export function playOilDoorRun(world) {
  const log = [];
  const run = (label, fn) => {
    const r = fn();
    log.push({ label, ok: r.ok, minutesLeft: world.minutesLeft, clues: world.clues.length, phase: world.phase });
    return r;
  };
  run('take lantern', () => doTake(world, 'ws-lantern'));
  run('examine workbench', () => doExamine(world, 'ws-bench'));
  run('examine desk drawer', () => doExamine(world, 'ws-desk'));
  run('take brass key', () => doTake(world, 'ws-key'));
  run('oil the door', () => doOil(world, 'door'));
  run('travel study', () => doTravel(world, 'study'));
  STUDY_SEARCHES.forEach((hs, i) => run(`study search ${i + 1}`, () => doExamine(world, hs)));
  run('travel parlour', () => doTravel(world, 'parlour'));
  run('ask marlowe', () => doAsk(world, 'marlowe'));
  run('press marlowe', () => doPress(world, 'marlowe'));
  run('ask beatrix', () => doAsk(world, 'beatrix'));
  run('press beatrix', () => doPress(world, 'beatrix'));
  run('ask fenwick', () => doAsk(world, 'fenwick'));
  run('travel cellar', () => doTravel(world, 'cellar'));
  for (let i = 0; i < 6; i++) run(`collect part ${i + 1}`, () => doPart(world));
  run('travel tower', () => doTravel(world, 'tower'));
  run('accuse fenwick', () => doAccuse(world, 'fenwick'));
  return log;
}

// Blind accusation: name Marlowe in the Parlour with no evidence.
export function playBlindAccuseRun(world) {
  doTravel(world, 'parlour');
  return doAccuse(world, 'marlowe');
}

// Time-out: ponder until midnight strikes.
export function playTimeoutRun(world) {
  let steps = 0;
  while (world.phase === 'explore' && steps < 40) {
    doWait(world);
    steps += 1;
  }
  return steps;
}

export function stageShot(name, world) {
  const ui = { view: 'scene', selectedItem: null, forecast: null };
  if (name === 'cover') {
    // The hook: tools in hand, time almost gone, no clues yet.
    doTake(world, 'ws-lantern');
    doCheckClock(world);
    doTake(world, 'ws-key');
    for (let i = 0; i < 20; i++) doWait(world);
    return ui;
  }
  if (name === 'choice') {
    doTake(world, 'ws-lantern');
    doExamine(world, 'ws-bench');
    doExamine(world, 'ws-desk');
    doTake(world, 'ws-key');
    doOil(world, 'clock');
    doTravel(world, 'study');
    STUDY_SEARCHES.forEach((hs) => doExamine(world, hs));
    doTravel(world, 'parlour');
    doAsk(world, 'marlowe');
    return ui;
  }
  if (name === 'map') {
    doTake(world, 'ws-lantern');
    doExamine(world, 'ws-bench');
    doExamine(world, 'ws-desk');
    doTake(world, 'ws-key');
    doOil(world, 'clock');
    doTravel(world, 'study');
    STUDY_SEARCHES.forEach((hs) => doExamine(world, hs));
    doTravel(world, 'parlour');
    doAsk(world, 'marlowe');
    doPress(world, 'marlowe');
    ui.view = 'map';
    return ui;
  }
  if (name === 'ledger') {
    playWinRun(world);
    return ui;
  }
  // Unknown shot name: the cover.
  return stageShot('cover', world);
}
