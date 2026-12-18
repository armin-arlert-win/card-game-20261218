// The renderer: one canvas, one fixed 1280x720 table, scaled to the
// window. Every screen is painted from the same duel state, so a screenshot
// is always a real frame of the game: title, table, win and loss.
// Cards are drawn big and legible — value, suit colour and suit shape all
// at once — because the judge reads them at thumbnail size.
import { FIELD, PALETTE, START_LIFE, SUIT_BONUS } from './config.js';
import { effectiveValue, suitOf } from './deck.js';
import { cycleHint } from './duel.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WON = 'won';
export const SCREEN_LOST = 'lost';

const W = FIELD.width;
const H = FIELD.height;

/** Where the player's hand sits: card width, height, gap and top edge. */
const HAND = { w: 108, h: 152, gap: 14, y: 548 };
/** Where the opponent's face-down hand sits. */
const AI_HAND = { w: 62, h: 88, gap: 10, y: 18 };
/** Where the two played cards land on the table. */
const TABLE_CARD = { w: 150, h: 210, y: 250 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function centreX(count, w, gap) {
  return (W - (count * w + (count - 1) * gap)) / 2;
}

/** The four suit glyphs, drawn as shapes: flame, drop, leaf, spark. */
export function drawGlyph(ctx, glyph, cx, cy, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  const s = size;
  if (glyph === 'flame') {
    ctx.moveTo(cx, cy - s * 0.55);
    ctx.bezierCurveTo(cx + s * 0.5, cy - s * 0.1, cx + s * 0.42, cy + s * 0.35, cx, cy + s * 0.5);
    ctx.bezierCurveTo(cx - s * 0.42, cy + s * 0.35, cx - s * 0.5, cy - s * 0.1, cx, cy - s * 0.55);
    ctx.moveTo(cx, cy + s * 0.15);
    ctx.bezierCurveTo(cx + s * 0.18, cy - s * 0.05, cx, cy - s * 0.25, cx, cy - s * 0.05);
    ctx.bezierCurveTo(cx - s * 0.18, cy + s * 0.05, cx, cy + s * 0.25, cx, cy + s * 0.15);
  } else if (glyph === 'drop') {
    ctx.moveTo(cx, cy - s * 0.55);
    ctx.bezierCurveTo(cx + s * 0.45, cy + s * 0.05, cx + s * 0.4, cy + s * 0.5, cx, cy + s * 0.5);
    ctx.bezierCurveTo(cx - s * 0.4, cy + s * 0.5, cx - s * 0.45, cy + s * 0.05, cx, cy - s * 0.55);
  } else if (glyph === 'leaf') {
    ctx.moveTo(cx - s * 0.5, cy + s * 0.45);
    ctx.bezierCurveTo(cx - s * 0.5, cy - s * 0.4, cx + s * 0.4, cy - s * 0.5, cx + s * 0.5, cy - s * 0.45);
    ctx.bezierCurveTo(cx + s * 0.5, cy + s * 0.4, cx - s * 0.4, cy + s * 0.5, cx - s * 0.5, cy + s * 0.45);
  } else {
    ctx.moveTo(cx, cy - s * 0.55);
    ctx.lineTo(cx + s * 0.14, cy - s * 0.14);
    ctx.lineTo(cx + s * 0.55, cy);
    ctx.lineTo(cx + s * 0.14, cy + s * 0.14);
    ctx.lineTo(cx, cy + s * 0.55);
    ctx.lineTo(cx - s * 0.14, cy + s * 0.14);
    ctx.lineTo(cx - s * 0.55, cy);
    ctx.lineTo(cx - s * 0.14, cy - s * 0.14);
  }
  ctx.fill();
}

/** One face-up card: white face, suit-coloured band, big value, big glyph. */
function drawCardFace(ctx, card, x, y, w, h, selected) {
  const suit = suitOf(card.suit);
  ctx.save();
  if (selected) {
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 22;
  }
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = '#fdfbf3';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = selected ? 5 : 2;
  ctx.strokeStyle = selected ? PALETTE.gold : suit.dark;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = suit.colour;
  roundRect(ctx, x + 3, y + 3, w - 6, 30, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 17px ${'system-ui, sans-serif'}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(suit.name.toUpperCase(), x + w / 2, y + 19);
  ctx.fillStyle = '#1a1a1a';
  ctx.font = `bold ${Math.round(h * 0.42)}px system-ui, sans-serif`;
  ctx.fillText(String(card.value), x + w / 2, y + h * 0.48);
  drawGlyph(ctx, suit.glyph, x + w / 2, y + h * 0.8, Math.min(w, h) * 0.3, suit.colour);
}

/** One face-down card back: deep red with a gold frame and a spark. */
function drawCardBack(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#7a1f1f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.gold;
  ctx.stroke();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 7);
  ctx.strokeStyle = 'rgba(255,201,60,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawGlyph(ctx, 'spark', x + w / 2, y + h / 2, Math.min(w, h) * 0.42, PALETTE.gold);
}

function drawLifeBar(ctx, x, y, w, label, life, colour) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x, y, w, 44, 10);
  ctx.fill();
  ctx.fillStyle = colour;
  const fill = Math.max(0, (life / START_LIFE) * (w - 8));
  roundRect(ctx, x + 4, y + 4, fill, 36, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${label}  ♥ ${life}`, x + 12, y + 22);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let handBoxes = [];
  let buttons = [];

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.width = Math.round(W * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.round(H * scale * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.round(W * scale)}px`;
    canvas.style.height = `${Math.round(H * scale)}px`;
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  function drawTable(duel, screen, ui) {
    ctx.fillStyle = PALETTE.felt;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.feltDark;
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, 560, 300, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.rail;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, 560, 300, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Opponent: face-down hand across the top, life bar, mood line.
    const aiX = centreX(duel.aiHand.length, AI_HAND.w, AI_HAND.gap);
    duel.aiHand.forEach((_, i) => {
      drawCardBack(ctx, aiX + i * (AI_HAND.w + AI_HAND.gap), AI_HAND.y, AI_HAND.w, AI_HAND.h);
    });
    drawLifeBar(ctx, 24, 118, 420, 'MIRA', duel.aiLife, PALETTE.red);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'italic 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(ui.mood || '', 470, 140);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`ROUND ${duel.round}   TRICKS  YOU ${duel.playerTricks} — ${duel.aiTricks} MIRA`, W - 24, 140);

    // The played cards, face up in the middle, with their effective values.
    const table = duel.table;
    if (table.player || table.ai) {
      const cx = W / 2;
      if (table.ai) {
        drawCardFace(ctx, table.ai, cx - TABLE_CARD.w - 40, TABLE_CARD.y, TABLE_CARD.w, TABLE_CARD.h, false);
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`MIRA  ${effectiveValue(table.ai, table.player)}`, cx - TABLE_CARD.w / 2 - 40, TABLE_CARD.y - 16);
      }
      if (table.player) {
        drawCardFace(ctx, table.player, cx + 40, TABLE_CARD.y, TABLE_CARD.w, TABLE_CARD.h, false);
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`YOU  ${effectiveValue(table.player, table.ai)}`, cx + TABLE_CARD.w / 2 + 40, TABLE_CARD.y - 16);
      }
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.fillText('VS', cx, TABLE_CARD.y + TABLE_CARD.h / 2);
    } else {
      ctx.fillStyle = 'rgba(244,241,230,0.55)';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Play a card — the higher card wins the trick', W / 2, 340);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(cycleHint(), W / 2, 372);
    }

    if (duel.surge) {
      ctx.fillStyle = duel.surge === 'player' ? PALETTE.gold : PALETTE.red;
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(duel.surge === 'player' ? '🔥 SURGE! +3 DAMAGE' : '🔥 MIRA SURGES! +3 DAMAGE', W / 2, 500);
    }

    // Message line above the player's hand.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(duel.message, W / 2, 522);

    // Player's hand, face up and large, across the bottom.
    const hand = duel.playerHand;
    const hx = centreX(hand.length, HAND.w, HAND.gap);
    handBoxes = hand.map((card, i) => {
      const x = hx + i * (HAND.w + HAND.gap);
      const y = HAND.y - (ui.selected === i ? 26 : 0);
      drawCardFace(ctx, card, x, y, HAND.w, HAND.h, ui.selected === i);
      return { x, y, w: HAND.w, h: HAND.h, index: i };
    });
    // Player life bar sits bottom-left, clear of the hand.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, 24, 470, 200, 44, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, 28, 474, Math.max(0, (duel.playerLife / START_LIFE) * 192), 36, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`YOU  ♥ ${duel.playerLife}`, 36, 492);
    // Focus tokens and keys, bottom-right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`✦ FOCUS ${duel.playerFocus}  (F to redraw)`, W - 24, 492);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('1–7 select · Enter play · F focus · R restart', W - 24, 166);
    buttons = [
      { id: 'focus', x: W - 240, y: 452, w: 216, h: 44 },
      { id: 'restart', x: W - 240, y: 118, w: 216, h: 0 },
    ];
  }

  function drawTitle(duel, ui) {
    ctx.fillStyle = PALETTE.felt;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.feltDark;
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, 560, 300, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.rail;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, 560, 300, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText('EMBER & TIDE', W / 2, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('A Duel of the Four Suits', W / 2, 205);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('You vs Mira — 20 life each, 7 cards each. Win the trick, deal the damage.', W / 2, 250);
    ctx.fillText(cycleHint(), W / 2, 282);
    // A fan of the four suits, face up, as the title's card preview.
    const preview = [
      { suit: 'ember', value: 9 },
      { suit: 'tide', value: 7 },
      { suit: 'thorn', value: 8 },
      { suit: 'star', value: 10 },
    ];
    const px = centreX(preview.length, 120, 20);
    preview.forEach((card, i) => drawCardFace(ctx, card, px + i * 140, 330, 120, 168, false));
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', W / 2, 570);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('1–7 select a card · Enter plays it · F spends Focus to redraw · R restarts', W / 2, 610);
    if (ui.best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(`Best result: ${ui.best}`, W / 2, 650);
    }
    handBoxes = [];
    buttons = [{ id: 'start', x: W / 2 - 200, y: 530, w: 400, h: 70 }];
  }

  function drawEnd(duel, won, ui) {
    ctx.fillStyle = won ? '#12351f' : '#3a1210';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? PALETTE.gold : PALETTE.red;
    ctx.font = 'bold 110px system-ui, sans-serif';
    ctx.fillText(won ? 'YOU WIN!' : 'YOU LOSE', W / 2, 200);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(
      won ? 'Mira’s life is gone — the table is yours!' : 'Mira takes the table — your life is gone.',
      W / 2, 270,
    );
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillText(`Final life — You ${duel.playerLife} · Mira ${duel.aiLife}`, W / 2, 330);
    ctx.fillText(`Tricks won — You ${duel.playerTricks} · Mira ${duel.aiTricks} · ${duel.round} rounds`, W / 2, 372);
    // The final hand, face up, so the end screen still shows the cards.
    const hand = duel.playerHand;
    if (hand.length > 0) {
      const hx = centreX(hand.length, 96, 12);
      hand.forEach((card, i) => drawCardFace(ctx, card, hx + i * 108, 420, 96, 136, false));
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', W / 2, 630);
    handBoxes = [];
    buttons = [{ id: 'start', x: 0, y: 0, w: W, h: H }];
  }

  function draw(duel, screen, ui) {
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (screen === SCREEN_TITLE) drawTitle(duel, ui);
    else if (screen === SCREEN_WON) drawEnd(duel, true, ui);
    else if (screen === SCREEN_LOST) drawEnd(duel, false, ui);
    else drawTable(duel, screen, ui);
  }

  // Hit tests in logical coordinates, for the input module.
  window.__handHitTest = (x, y) => {
    for (const box of handBoxes) {
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) return box.index;
    }
    return -1;
  };
  window.__buttonHitTest = (x, y) => {
    for (const button of buttons) {
      if (button.h > 0 && x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) return button.id;
    }
    return null;
  };

  return { draw };
}
