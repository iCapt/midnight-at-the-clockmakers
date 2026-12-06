// MIDNIGHT AT THE CLOCKMAKER'S — drawing only. Reads world state, never
// mutates it. Deterministic in shot mode (t is fixed there); in play
// mode t is the wall-clock seconds for the hotspot shimmer.
import { VIEW, FONT, ROOMS, HOTSPOTS, CLUES, SUSPECTS, ITEMS, FEATS, PUZZLE_STEPS } from './config.js';
import { clockText, caseBookLine, towerOpen, weakestLink, puzzleProgress, accuseForecast, roomName, hotspotsIn, candleOut, studyDark, resolvedSuspects } from './world.js';

const W = VIEW.width;
const H = VIEW.height;
const HUD_H = 46;
const BAR_Y = 396;

export function roomPalette(roomId) {
  return ROOMS.find((r) => r.id === roomId).palette;
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrapped(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const lines = wrapText(ctx, text, maxWidth).slice(0, maxLines || 99);
  lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lineHeight));
  return lines.length;
}

// Truncate a single line to fit maxWidth, with an ellipsis.
function truncateTo(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + '…').width > maxWidth) cut = cut.slice(0, -1);
  return cut + '…';
}

function vignette(ctx, color) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, color || 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function clockFace(ctx, cx, cy, r, pal, s) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f7ecd2'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = pal.accent; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 10, 0, Math.PI * 2);
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#8a7a52'; ctx.stroke();
  ctx.fillStyle = '#2b2416';
  ctx.font = `bold ${Math.max(10, r * 0.22)}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(i), cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20));
  }
  // Hands show the game time: hour hand near 12, minute hand at the minutes left.
  const mins = s.minutesLeft;
  const ma = ((60 - (mins % 60)) / 60) * Math.PI * 2 - Math.PI / 2;
  const ha = (((11 + (60 - mins) / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#2b2416'; ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * r * 0.45, cy + Math.sin(ha) * r * 0.45); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * r * 0.68, cy + Math.sin(ma) * r * 0.68); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function wrenFigure(ctx, x, y, pal) {
  // Wren, the apprentice: a small painted figure.
  ctx.save();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.ellipse(x, y + 26, 13, 16, 0, 0, Math.PI * 2); ctx.fill(); // coat
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath(); ctx.arc(x, y - 3, 9, Math.PI, 0); ctx.fill(); // hair
  ctx.fillStyle = pal.glow;
  ctx.beginPath(); ctx.arc(x + 14, y + 8, 4, 0, Math.PI * 2); ctx.fill(); // lantern glow
  ctx.restore();
}

function hotspotDot(ctx, hs, t, s, dim) {
  const pulse = dim ? 0.25 : 0.55 + 0.35 * Math.sin(t * 2 + hs.x * 0.013);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(hs.x, hs.y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#2b2416';
  ctx.beginPath(); ctx.arc(hs.x, hs.y, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Label, alternating above/below to avoid collisions.
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const above = (hs.x + hs.y) % 2 === 0;
  const ly = above ? hs.y - 20 : hs.y + 20;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const tw = ctx.measureText(hs.label).width;
  ctx.fillRect(hs.x - tw / 2 - 4, ly - 9, tw + 8, 18);
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText(hs.label, hs.x, ly);
}

function drawRoomScene(ctx, s, t) {
  const pal = roomPalette(s.room);
  const g = ctx.createLinearGradient(0, HUD_H, 0, BAR_Y);
  g.addColorStop(0, pal.sky);
  g.addColorStop(0.7, pal.wall);
  g.addColorStop(1, pal.floor);
  ctx.fillStyle = g;
  ctx.fillRect(0, HUD_H, W, BAR_Y - HUD_H);
  // Floor line
  ctx.fillStyle = pal.floor;
  ctx.fillRect(0, BAR_Y - 46, W, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, BAR_Y - 46, W, 2);

  if (s.room === 'workshop') {
    clockFace(ctx, 384, 118, 52, pal, s);
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(90, 300, 220, 16); ctx.fillRect(100, 316, 12, 44); ctx.fillRect(288, 316, 12, 44);
    ctx.fillStyle = '#6e4a26';
    ctx.fillRect(300, 262, 120, 70); ctx.fillRect(312, 276, 96, 4);
    ctx.fillStyle = '#2b1d12';
    ctx.fillRect(500, 150, 60, 90); ctx.fillRect(508, 158, 44, 74);
    ctx.fillStyle = pal.glow; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(530, 180, 14, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#1a2b3a';
    ctx.fillRect(64, 120, 64, 90); ctx.fillStyle = '#9fc4d8';
    ctx.fillRect(70, 126, 52, 78);
    ctx.fillStyle = '#7a5a34'; ctx.fillRect(600, 230, 46, 60);
    wrenFigure(ctx, 430, 330, pal);
  } else if (s.room === 'study') {
    const dark = studyDark(s);
    ctx.fillStyle = '#2c1f14';
    ctx.fillRect(320, 130, 130, 200);
    ctx.fillStyle = '#4a3a22';
    for (let i = 0; i < 4; i++) ctx.fillRect(328, 150 + i * 46, 114, 30);
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(120, 280, 170, 16); ctx.fillRect(130, 296, 12, 40); ctx.fillRect(268, 296, 12, 40);
    ctx.fillStyle = '#6e5a2a';
    ctx.fillRect(510, 140, 60, 80); ctx.strokeStyle = '#e8c33d'; ctx.lineWidth = 3;
    ctx.strokeRect(510, 140, 60, 80);
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(610, 280, 90, 70); ctx.fillStyle = '#c96a2a';
    ctx.beginPath(); ctx.moveTo(625, 340); ctx.lineTo(645, 295); ctx.lineTo(665, 340); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9a33d';
    ctx.beginPath(); ctx.arc(90, 330, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8c33d'; ctx.beginPath(); ctx.arc(90, 330, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#4a3a22';
    ctx.fillRect(430, 300, 70, 60);
    if (dark) {
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(0, HUD_H, W, BAR_Y - HUD_H);
      ctx.fillStyle = '#f5e6c8';
      ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('THE CANDLE IS OUT — THE STUDY IS DARK', W / 2, 200);
      ctx.font = `13px ${FONT}`;
      ctx.fillText('Without the lantern, the deep search finds nothing.', W / 2, 224);
    } else if (candleOut(s)) {
      ctx.fillStyle = pal.glow; ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(200, 270, 26, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
    wrenFigure(ctx, 250, 330, pal);
  } else if (s.room === 'parlour') {
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(60, 290, 90, 70); ctx.fillStyle = '#c96a2a';
    ctx.beginPath(); ctx.moveTo(75, 350); ctx.lineTo(95, 305); ctx.lineTo(115, 350); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a2a1e';
    ctx.beginPath(); ctx.ellipse(690, 340, 46, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a26'; ctx.fillRect(676, 330, 28, 14);
    // The three suspects, distinct colours.
    const cols = { marlowe: '#4a6a8a', beatrix: '#7a5a7a', fenwick: '#5a6a4a' };
    SUSPECTS.forEach((sus, i) => {
      const x = [170, 384, 600][i];
      const cleared = s.suspects[sus.id] === 'cleared';
      const selected = s.selectedSuspect === sus.id;
      ctx.fillStyle = cols[sus.id];
      ctx.beginPath(); ctx.ellipse(x, 300, 34, 44, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8b98a';
      ctx.beginPath(); ctx.arc(x, 238, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b2416';
      ctx.beginPath(); ctx.arc(x, 232, 18, Math.PI, 0); ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(x, 300, 40, 50, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillStyle = cleared ? '#8ae08a' : '#f5e6c8';
      ctx.fillText(cleared ? `${sus.name.toUpperCase()} — CLEARED` : sus.name.toUpperCase(), x, 366);
    });
    wrenFigure(ctx, 60, 330, pal);
  } else if (s.room === 'cellar') {
    // Rising water, by cellar minutes.
    const wl = Math.min(1, s.cellarMin / 40);
    const waterY = BAR_Y - 46 - wl * 150;
    ctx.fillStyle = '#1a2e3a';
    ctx.fillRect(0, waterY, W, BAR_Y - waterY);
    ctx.fillStyle = 'rgba(160,210,235,0.35)';
    ctx.fillRect(0, waterY, W, 4);
    ctx.fillStyle = '#4a4a3a';
    ctx.beginPath(); ctx.arc(300, 300, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a7a4a';
    ctx.beginPath(); ctx.arc(300, 300, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e5a2a';
    ctx.fillRect(520, 270, 80, 50); ctx.fillRect(540, 258, 40, 14);
    ctx.fillStyle = '#2b3a4a';
    ctx.fillRect(100, 150, 50, 90); ctx.fillStyle = '#9fd4e8';
    ctx.fillRect(108, 158 + (1 - wl) * 70, 34, wl * 70 + 6);
    ctx.fillStyle = '#5a4a3a';
    ctx.beginPath(); ctx.ellipse(680, 210, 26, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6e4a26';
    ctx.beginPath(); ctx.ellipse(430, 350, 30, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5e6c8'; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(`WATER ${s.cellarMin}/40 MIN — PARTS ${s.cellarParts}/6`, 16, waterY - 10);
    wrenFigure(ctx, 150, 330, pal);
  } else if (s.room === 'tower') {
    clockFace(ctx, 384, 170, 84, pal, s);
    ctx.fillStyle = '#8a7a4a';
    ctx.beginPath(); ctx.ellipse(200, 310, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8c33d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(200, 310, 40, 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3a2e5a';
    ctx.fillRect(520, 300, 90, 40); ctx.fillRect(540, 280, 50, 22);
    wrenFigure(ctx, 330, 330, pal);
  }
  vignette(ctx);
}

function drawHUD(ctx, s) {
  const pal = roomPalette(s.room);
  ctx.fillStyle = '#120d08';
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, HUD_H - 2, W, 2);
  ctx.textBaseline = 'middle';
  // Dominant number: minutes to midnight.
  ctx.textAlign = 'left';
  ctx.fillStyle = s.minutesLeft <= 15 ? '#ff8a6a' : '#ffe9a8';
  ctx.font = `bold 21px ${FONT}`;
  ctx.fillText(`${s.minutesLeft} MIN TO MIDNIGHT`, 12, 18);
  ctx.fillStyle = pal.text;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(clockText(s), 12, 37);
  // Case Book strip, centred (short: the minutes are already dominant left).
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `bold 13px ${FONT}`;
  const cleared = Object.values(s.suspects).filter((v) => v === 'cleared').length;
  ctx.fillText(`CLUES ${s.clues.length}/12 \u00b7 SUSPECTS ${cleared}/3 CLEARED`, W / 2, 18);
  ctx.fillStyle = pal.text;
  ctx.font = `11px ${FONT}`;
  const room = ROOMS.find((r) => r.id === s.room);
  ctx.fillText(truncateTo(ctx, room.rule, 460), W / 2, 37);
  // Room name, right.
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.accent;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(room.short, W - 12, 18);
  ctx.fillStyle = pal.text;
  ctx.font = `11px ${FONT}`;
  ctx.fillText(`FEATS ${s.feats.length}/12`, W - 12, 37);
}

function drawBottomBar(ctx, s, ui) {
  ctx.fillStyle = '#120d08';
  ctx.fillRect(0, BAR_Y, W, H - BAR_Y);
  ctx.fillStyle = '#3a2e1a';
  ctx.fillRect(0, BAR_Y, W, 2);
  // Inventory strip: 8 slots.
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8b93a3'; ctx.font = `10px ${FONT}`;
  ctx.fillText('INVENTORY', 12, BAR_Y + 12);
  ITEMS.forEach((item, i) => {
    const x = 12 + i * 46;
    const y = BAR_Y + 22;
    const got = s.inventory.includes(item.id);
    const sel = ui.selectedItem === item.id;
    ctx.fillStyle = got ? '#2a3040' : '#181a20';
    ctx.fillRect(x, y, 40, 40);
    ctx.strokeStyle = sel ? '#ffe9a8' : '#4a4a5a';
    ctx.lineWidth = sel ? 2.5 : 1;
    ctx.strokeRect(x, y, 40, 40);
    if (got) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(item.short, x + 20, y + 20);
    } else {
      ctx.fillStyle = '#3a3a44';
      ctx.font = `13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('?', x + 20, y + 20);
    }
  });
  // Buttons: MAP / CASE BOOK / PONDER.
  const btns = [
    { id: 'map', label: 'MAP', x: 396, w: 70 },
    { id: 'casebook', label: 'CASE BOOK', x: 472, w: 96 },
    { id: 'wait', label: 'PONDER −5', x: 574, w: 92 },
  ];
  btns.forEach((b) => {
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(b.x, BAR_Y + 22, b.w, 40);
    ctx.strokeStyle = '#6a6a7a'; ctx.lineWidth = 1;
    ctx.strokeRect(b.x, BAR_Y + 22, b.w, 40);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, BAR_Y + 42);
  });
  // Travel buttons (doors), right side.
  const rooms = ROOMS.filter((r) => r.id !== s.room);
  rooms.forEach((r, i) => {
    const x = 672;
    const y = BAR_Y + 8 + i * 19;
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(x, y, 84, 16);
    ctx.fillStyle = '#c9c9d8';
    ctx.font = `10px ${FONT}`;
    ctx.textAlign = 'left';
    const locked = (r.id === 'cellar' && !s.cellarDoorOpen) || (r.id === 'tower' && !towerOpen(s));
    ctx.fillText((locked ? '🔒 ' : '→ ') + r.short, x + 4, y + 8);
  });
  // Message line (truncated so it never runs under the travel buttons).
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  drawWrapped(ctx, truncateTo(ctx, s.message, 640), 12, BAR_Y + 68, 640, 14, 1);
}

function drawDialoguePanel(ctx, s, ui) {
  if (!s.selectedSuspect || s.room !== 'parlour') return;
  const sus = SUSPECTS.find((x) => x.id === s.selectedSuspect);
  const cleared = s.suspects[sus.id] === 'cleared';
  const px = 60, py = 96, pw = W - 120, ph = 210;
  ctx.fillStyle = 'rgba(10,6,4,0.92)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`${sus.name.toUpperCase()} — ${sus.role}${cleared ? ' · CLEARED' : ''}`, px + 14, py + 20);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `13px ${FONT}`;
  drawWrapped(ctx, s.message, px + 14, py + 44, pw - 28, 17, 4);
  // Choice buttons with printed benefit AND cost.
  const opts = cleared
    ? [{ id: 'follow', label: 'ASK MORE — free, they may slip', cost: 0 }]
    : [
        { id: 'ask', label: 'ASK — free, a statement for the Case Book', cost: 0 },
        { id: 'press', label: `PRESS ${sus.name.toUpperCase()} — costs 10 min, may break the alibi`, cost: 10 },
        { id: 'accuse', label: `ACCUSE ${sus.name.toUpperCase()} — forecast first, wrong loses`, cost: 0 },
      ];
  opts.forEach((o, i) => {
    const y = py + 128 + i * 24;
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(px + 14, y, pw - 28, 20);
    ctx.strokeStyle = '#6a6a7a'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 14, y, pw - 28, 20);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(o.label, px + 22, y + 10);
  });
}

function drawTowerAccuse(ctx, s, ui) {
  if (!ui.towerAccuse || s.room !== 'tower') return;
  const px = 120, py = 130, pw = W - 240, ph = 150;
  ctx.fillStyle = 'rgba(10,6,4,0.95)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#e8c33d'; ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('MIDNIGHT — NAME THE CULPRIT', px + 14, py + 22);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('The forecast shows the cost before you commit. A wrong name loses.', px + 14, py + 46);
  SUSPECTS.forEach((sus, i) => {
    const y = py + 66 + i * 26;
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(px + 14, y, pw - 28, 22);
    ctx.strokeStyle = '#6a6a7a'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 14, y, pw - 28, 22);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`ACCUSE ${sus.name.toUpperCase()} — ${sus.role}`, px + 22, y + 11);
  });
}

function drawForecast(ctx, s, ui) {
  if (!ui.forecast) return;
  const f = ui.forecast;
  const px = 120, py = 130, pw = W - 240, ph = 150;
  ctx.fillStyle = 'rgba(10,6,4,0.95)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = f.wins ? '#8ae08a' : '#ff8a6a'; ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`FORECAST — ACCUSE ${f.suspect.toUpperCase()}`, px + 14, py + 22);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `13px ${FONT}`;
  drawWrapped(ctx, `Cost: ${f.cost} min · Time left after: ${f.timeLeft} min · Evidence chain: ${f.chain ? 'COMPLETE' : 'INCOMPLETE'}`, px + 14, py + 48, pw - 28, 17, 2);
  ctx.fillStyle = f.wins ? '#8ae08a' : '#ff8a6a';
  drawWrapped(ctx, f.warning, px + 14, py + 82, pw - 28, 17, 2);
  ['CONFIRM — NAME THEM', 'CANCEL'].forEach((label, i) => {
    const bx = px + 14 + i * 220;
    ctx.fillStyle = i === 0 ? (f.wins ? '#2a5a2a' : '#5a2a2a') : '#2a3040';
    ctx.fillRect(bx, py + 118, 200, 22);
    ctx.strokeStyle = '#6a6a7a'; ctx.strokeRect(bx, py + 118, 200, 22);
    ctx.fillStyle = '#f5e6c8'; ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(label, bx + 100, py + 129);
  });
}

function drawOilChoice(ctx, s, ui) {
  if (ui.selectedItem !== 'clock-oil' || s.room !== 'workshop' || s.oilUsed) return;
  const px = 120, py = 130, pw = W - 240, ph = 130;
  ctx.fillStyle = 'rgba(10,6,4,0.95)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('CLOCK OIL — ONE USE', px + 14, py + 22);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `13px ${FONT}`;
  drawWrapped(ctx, 'The clock OR the door. Not both.', px + 14, py + 48, pw - 28, 17, 1);
  const opts = [
    { id: 'oil-clock', label: 'OIL THE CLOCK — +10 min, the door needs the key' },
    { id: 'oil-door', label: 'OIL THE CELLAR DOOR — opens it, no +10 min' },
  ];
  opts.forEach((o, i) => {
    const y = py + 70 + i * 26;
    ctx.fillStyle = '#2a3040';
    ctx.fillRect(px + 14, y, pw - 28, 22);
    ctx.strokeStyle = '#6a6a7a'; ctx.strokeRect(px + 14, y, pw - 28, 22);
    ctx.fillStyle = '#f5e6c8'; ctx.font = `12px ${FONT}`;
    ctx.fillText(o.label, px + 22, y + 11);
  });
}

function drawMapView(ctx, s) {
  ctx.fillStyle = '#0a0705';
  ctx.fillRect(0, HUD_H, W, BAR_Y - HUD_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('FIVE ROOMS, FIVE RULES', W / 2, HUD_H + 22);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(caseBookLine(s), W / 2, HUD_H + 46);
  const cw = 138, ch = 210, gap = 10, x0 = (W - (cw * 5 + gap * 4)) / 2;
  ROOMS.forEach((room, i) => {
    const x = x0 + i * (cw + gap);
    const y = HUD_H + 66;
    const pal = room.palette;
    const prog = puzzleProgress(s);
    let state = 'LOCKED';
    let stateCol = '#8b93a3';
    if (room.id === 'workshop' && s.inventory.includes('lantern') && s.inventory.includes('brass-key')) { state = 'CLEARED'; stateCol = '#8ae08a'; }
    else if (room.id === 'study' && prog.letter) { state = 'CLEARED'; stateCol = '#8ae08a'; }
    else if (room.id === 'parlour' && prog.alibi) { state = 'CLEARED'; stateCol = '#8ae08a'; }
    else if (room.id === 'cellar' && prog.parts) { state = 'CLEARED'; stateCol = '#8ae08a'; }
    else if (room.id === 'tower' && prog.accuse) { state = 'CLEARED'; stateCol = '#8ae08a'; }
    else if (room.id === s.room) { state = 'IN PROGRESS'; stateCol = '#ffe9a8'; }
    else if (room.id === 'cellar' && !s.cellarDoorOpen) { state = 'LOCKED'; }
    else if (room.id === 'tower' && !towerOpen(s)) { state = 'LOCKED'; }
    else if (room.id === 'workshop') { state = 'OPEN'; stateCol = '#9fd4e8'; }
    else if (['study', 'parlour', 'cellar'].includes(room.id)) { state = 'OPEN'; stateCol = '#9fd4e8'; }
    ctx.fillStyle = pal.wall;
    ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cw, ch);
    ctx.fillStyle = pal.accent;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(room.short, x + cw / 2, y + 18);
    ctx.fillStyle = stateCol;
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillText(state, x + cw / 2, y + 38);
    ctx.fillStyle = pal.text;
    ctx.font = `11px ${FONT}`;
    const lines = wrapText(ctx, room.rule, cw - 16);
    lines.forEach((ln, j) => ctx.fillText(ln, x + cw / 2, y + 62 + j * 14));
    ctx.fillStyle = '#8b93a3';
    ctx.font = `10px ${FONT}`;
    ctx.fillText(room.mood, x + cw / 2, y + ch - 14);
  });
  ctx.fillStyle = '#8b93a3';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Click a room card to travel there (5 min) — or press MAP again to return.', W / 2, BAR_Y - 14);
}

function drawCaseBook(ctx, s) {
  ctx.fillStyle = '#0a0705';
  ctx.fillRect(0, HUD_H, W, BAR_Y - HUD_H);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('THE CASE BOOK', 20, HUD_H + 20);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText(caseBookLine(s), 20, HUD_H + 42);
  // Clues, two columns.
  ctx.font = `12px ${FONT}`;
  CLUES.forEach((clue, i) => {
    const col = i < 6 ? 0 : 1;
    const row = i % 6;
    const x = 20 + col * 300;
    const y = HUD_H + 66 + row * 34;
    const found = s.clues.includes(clue.id);
    ctx.fillStyle = found ? '#f5e6c8' : '#5a5a66';
    ctx.fillText(found ? `#${clue.id} ${clue.name}` : `#${clue.id} — ???`, x, y);
    if (found) {
      ctx.fillStyle = '#8b93a3';
      ctx.font = `10px ${FONT}`;
      ctx.fillText(clue.source, x, y + 12);
      ctx.font = `12px ${FONT}`;
    }
  });
  // Suspects + feats, right column.
  const x = 620;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('SUSPECTS', x, HUD_H + 66);
  ctx.font = `12px ${FONT}`;
  SUSPECTS.forEach((sus, i) => {
    const st = s.suspects[sus.id];
    ctx.fillStyle = st === 'cleared' ? '#8ae08a' : st === 'accused' ? '#ff8a6a' : '#f5e6c8';
    ctx.fillText(`${sus.name} — ${st.toUpperCase()}`, x, HUD_H + 88 + i * 18);
  });
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText(`FEATS ${s.feats.length}/12`, x, HUD_H + 152);
  ctx.font = `11px ${FONT}`;
  FEATS.forEach((f, i) => {
    ctx.fillStyle = s.feats.includes(f.id) ? '#8ae08a' : '#5a5a66';
    ctx.fillText((s.feats.includes(f.id) ? '✓ ' : '· ') + f.name, x, HUD_H + 172 + i * 15);
  });
  ctx.fillStyle = '#8b93a3';
  ctx.font = `12px ${FONT}`;
  ctx.fillText(weakestLink(s), 20, BAR_Y - 14);
}

function drawLedger(ctx, s) {
  ctx.fillStyle = '#0a0705';
  ctx.fillRect(0, HUD_H, W, BAR_Y - HUD_H);
  const won = s.phase === 'won';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(W / 2, HUD_H + 40);
  ctx.rotate(-0.06);
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillStyle = won ? '#8ae08a' : '#ff8a6a';
  ctx.strokeStyle = won ? '#8ae08a' : '#ff8a6a';
  ctx.lineWidth = 3;
  ctx.strokeRect(-150, -26, 300, 52);
  ctx.fillText(won ? 'CASE CLOSED' : 'CASE WENT COLD', 0, 0);
  ctx.restore();
  ctx.fillStyle = '#f5e6c8';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(
    won
      ? `Fenwick named at ${clockText(s)} — ${s.minutesLeft} min to spare. The Heart is found.`
      : s.loseReason === 'wrong-accusation'
        ? `${(SUSPECTS.find((x) => x.id === s.accused) || {}).name || 'The wrong name'} — the real thief slipped away.`
        : 'Midnight struck with the case unsolved.',
    W / 2, HUD_H + 86,
  );
  // The Case Log table.
  ctx.textAlign = 'left';
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('CASE LOG', 40, HUD_H + 116);
  ctx.font = `12px ${FONT}`;
  const rows = s.log.length ? s.log : [{ room: s.room, clues: s.clues.length, minutes: 0, cleared: 'none', note: 'No rooms logged yet.' }];
  rows.slice(-5).forEach((row, i) => {
    const y = HUD_H + 138 + i * 18;
    ctx.fillStyle = '#f5e6c8';
    ctx.fillText(`${roomName(row.room)} — ${row.clues} clues · ${row.minutes} min · cleared: ${row.cleared}`, 40, y);
  });
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(`CLUES ${s.clues.length}/12 · SUSPECTS ${resolvedSuspects(s)}/3 RESOLVED · FEATS ${s.feats.length}/12 · TIME ${clockText(s)}`, 40, HUD_H + 248);
  ctx.fillStyle = '#8b93a3';
  ctx.font = `12px ${FONT}`;
  ctx.fillText(weakestLink(s), 40, HUD_H + 272);
  ctx.fillStyle = '#5a5a66';
  ctx.font = `11px ${FONT}`;
  ctx.fillText('Seed 1 · Run seed1-runA · MIDNIGHT AT THE CLOCKMAKER\u2019S', 40, HUD_H + 292);
}

export function draw(ctx, s, ui, t) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0c0a08';
  ctx.fillRect(0, 0, W, H);
  drawRoomScene(ctx, s, t);
  drawHUD(ctx, s);
  if (s.phase !== 'explore') {
    drawLedger(ctx, s);
  } else if (ui.view === 'map') {
    drawMapView(ctx, s);
  } else if (ui.view === 'casebook') {
    drawCaseBook(ctx, s);
  } else {
    // Scene view: hotspots + dialogue + forecast + oil choice.
    hotspotsIn(s.room).forEach((hs) => {
      const dim = hs.kind === 'look';
      const done = s.examined.includes(hs.id) || (hs.kind === 'take' && s.inventory.includes(hs.item));
      hotspotDot(ctx, hs, t, s, dim || done);
    });
    drawDialoguePanel(ctx, s, ui);
    drawTowerAccuse(ctx, s, ui);
    drawForecast(ctx, s, ui);
    drawOilChoice(ctx, s, ui);
  }
  drawBottomBar(ctx, s, ui);
}

// Click regions, in the same layout the renderer draws.
// Overlay panels come FIRST: a panel button overlapping a hotspot must
// win the click (the panel is drawn over the scene).
export function computeRegions(s, ui) {
  const regions = [];
  // Inventory slots.
  ITEMS.forEach((item, i) => {
    regions.push({ x: 12 + i * 46, y: BAR_Y + 22, w: 40, h: 40, action: 'item', arg: item.id });
  });
  // Bottom buttons.
  regions.push({ x: 396, y: BAR_Y + 22, w: 70, h: 40, action: 'map', arg: null });
  regions.push({ x: 472, y: BAR_Y + 22, w: 96, h: 40, action: 'casebook', arg: null });
  regions.push({ x: 574, y: BAR_Y + 22, w: 92, h: 40, action: 'wait', arg: null });
  // Travel buttons.
  ROOMS.filter((r) => r.id !== s.room).forEach((r, i) => {
    regions.push({ x: 672, y: BAR_Y + 8 + i * 19, w: 84, h: 16, action: 'travel', arg: r.id });
  });
  // Dialogue panel buttons.
  if (s.phase === 'explore' && s.selectedSuspect && s.room === 'parlour' && ui.view === 'scene') {
    const sus = SUSPECTS.find((x) => x.id === s.selectedSuspect);
    const cleared = s.suspects[sus.id] === 'cleared';
    const px = 60, py = 96, pw = W - 120;
    const opts = cleared
      ? [{ id: 'follow' }]
      : [{ id: 'ask' }, { id: 'press' }, { id: 'accuse' }];
    opts.forEach((o, i) => {
      regions.push({ x: px + 14, y: py + 128 + i * 24, w: pw - 28, h: 20, action: 'dialogue', arg: o.id });
    });
  }
  // Tower accusation panel buttons.
  if (ui.towerAccuse && s.room === 'tower' && s.phase === 'explore') {
    const px = 120, py = 130, pw = W - 240;
    SUSPECTS.forEach((sus, i) => {
      regions.push({ x: px + 14, y: py + 66 + i * 26, w: pw - 28, h: 22, action: 'tower-accuse-pick', arg: sus.id });
    });
  }
  // Forecast buttons.
  if (ui.forecast) {
    const px = 120, py = 130;
    regions.push({ x: px + 14, y: py + 118, w: 200, h: 22, action: 'accuse-confirm', arg: ui.forecast.suspectId });
    regions.push({ x: px + 234, y: py + 118, w: 200, h: 22, action: 'accuse-cancel', arg: null });
  }
  // Oil choice buttons.
  if (ui.selectedItem === 'clock-oil' && s.room === 'workshop' && !s.oilUsed && s.phase === 'explore') {
    const px = 120, py = 130, pw = W - 240;
    regions.push({ x: px + 14, y: py + 70, w: pw - 28, h: 22, action: 'oil', arg: 'clock' });
    regions.push({ x: px + 14, y: py + 96, w: pw - 28, h: 22, action: 'oil', arg: 'door' });
  }
  // Hotspots (scene view only, while exploring) — after the panels,
  // so a panel button overlapping a hotspot wins the click.
  if (s.phase === 'explore' && ui.view === 'scene') {
    hotspotsIn(s.room).forEach((hs) => {
      regions.push({ x: hs.x - 16, y: hs.y - 16, w: 32, h: 32, action: 'hotspot', arg: hs.id });
    });
  }
  // Map cards (travel).
  if (ui.view === 'map') {
    const cw = 138, ch = 210, gap = 10, x0 = (W - (cw * 5 + gap * 4)) / 2;
    ROOMS.forEach((room, i) => {
      regions.push({ x: x0 + i * (cw + gap), y: HUD_H + 66, w: cw, h: ch, action: 'travel', arg: room.id });
    });
  }
  return regions;
}
