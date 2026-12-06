// Click handling: a click lands in a region the renderer computed;
// the region names a command; the command runs in the world.
import { HOTSPOTS, SUSPECTS, ITEMS, DIALOGUE } from './config.js';
import {
  doTravel, doExamine, doAsk, doPress, doWait, doOil, doAccuse,
  accuseForecast, openCellarDoor,
} from './world.js';
import { computeRegions } from './render.js';

export function makeUi() {
  return { view: 'scene', selectedItem: null, forecast: null, towerAccuse: false };
}

function describeItem(state, itemId) {
  const item = ITEMS.find((i) => i.id === itemId);
  if (!item) return;
  if (!state.inventory.includes(itemId)) {
    state.message = `${item.name}: not found yet.`;
    return;
  }
  state.message = `${item.name} — ${item.use}`;
  if (itemId === 'pocket-watch') {
    state.message += ` Right now it reads ${state.minutesLeft} minutes to midnight.`;
  }
}

export function handleClick(state, ui, x, y) {
  const regions = computeRegions(state, ui);
  const hit = regions.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  if (!hit) return false;
  // A click anywhere else dismisses the forecast / oil choice first.
  if (ui.forecast && hit.action !== 'accuse-confirm' && hit.action !== 'accuse-cancel') {
    ui.forecast = null;
    return true;
  }
  switch (hit.action) {
    case 'hotspot': {
      const hs = HOTSPOTS.find((h) => h.id === hit.arg);
      if (!hs) return false;
      if (hs.kind === 'suspect') {
        state.selectedSuspect = hs.suspect;
        doAsk(state, hs.suspect);
      } else if (hs.kind === 'accuse') {
        // The Tower dais: open the suspect picker for the midnight accusation.
        ui.towerAccuse = true;
        state.message = 'The dais waits. Name the culprit — the forecast will show the cost before you commit.';
      } else {
        doExamine(state, hs.id);
      }
      return true;
    }
    case 'item': {
      const itemId = hit.arg;
      ui.selectedItem = ui.selectedItem === itemId ? null : itemId;
      if (ui.selectedItem) describeItem(state, itemId);
      return true;
    }
    case 'map': {
      ui.view = ui.view === 'map' ? 'scene' : 'map';
      ui.forecast = null;
      if (ui.view === 'map') state.message = 'Five rooms, five rules. Click a card to travel there (5 min).';
      return true;
    }
    case 'casebook': {
      ui.view = ui.view === 'casebook' ? 'scene' : 'casebook';
      ui.forecast = null;
      return true;
    }
    case 'wait': {
      doWait(state);
      return true;
    }
    case 'travel': {
      const target = hit.arg;
      if (target === 'cellar' && !state.cellarDoorOpen) {
        // Offer the key or the oil right here.
        if (state.inventory.includes('brass-key')) {
          openCellarDoor(state, 'key');
        } else if (state.inventory.includes('clock-oil') && !state.oilUsed) {
          state.message = 'The Cellar door is locked. You have clock oil — select it in the inventory to oil the door, or find the brass key.';
          return true;
        } else {
          state.message = 'The Cellar door is locked. It opens with the brass key (Workshop hook) — or with clock oil.';
          return true;
        }
        if (!state.cellarDoorOpen) return true;
      }
      ui.view = 'scene';
      ui.forecast = null;
      doTravel(state, target);
      return true;
    }
    case 'dialogue': {
      const sus = state.selectedSuspect;
      if (!sus) return false;
      if (hit.arg === 'ask') doAsk(state, sus);
      else if (hit.arg === 'press') doPress(state, sus);
      else if (hit.arg === 'follow') {
        const lineId = { marlowe: 'm-follow', beatrix: 'b-follow', fenwick: 'f-follow' }[sus];
        state.dialogueId = lineId;
        state.message = dialogueText(lineId);
      } else if (hit.arg === 'accuse') {
        ui.forecast = accuseForecast(state, sus);
      }
      return true;
    }
    case 'tower-accuse-pick': {
      ui.towerAccuse = false;
      ui.forecast = accuseForecast(state, hit.arg);
      return true;
    }
    case 'accuse-confirm': {
      const suspectId = hit.arg;
      ui.forecast = null;
      doAccuse(state, suspectId);
      return true;
    }
    case 'accuse-cancel': {
      ui.forecast = null;
      state.message = 'You hold the accusation. The clock does not hold its strike.';
      return true;
    }
    case 'oil': {
      ui.selectedItem = null;
      doOil(state, hit.arg);
      return true;
    }
    default:
      return false;
  }
}

// Dialogue follow-up lines live in the DIALOGUE table; look one up.
function dialogueText(lineId) {
  const line = DIALOGUE.find((d) => d.id === lineId);
  return line ? line.text : '';
}
