// The two full-screen cards: the title menu (mode select plus both
// players' controls) and the match result (winner, score and stats).
// MENU_ROWS is shared with main.js so mouse clicks land on the same
// rows the player sees.

export const MENU_ROWS = [
  { index: 0, label: '1P — VS CPU', y0: 348, y1: 400 },
  { index: 1, label: '2P — VERSUS', y0: 412, y1: 464 },
];

function panel(ctx, x, y, w, h, alpha = 0.66) {
  ctx.fillStyle = `rgba(7, 5, 18, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawMenu(ctx, match, tick) {
  const shade = ctx.createLinearGradient(0, 0, 0, 720);
  shade.addColorStop(0, 'rgba(4, 2, 12, 0.55)');
  shade.addColorStop(0.6, 'rgba(4, 2, 12, 0.25)');
  shade.addColorStop(1, 'rgba(4, 2, 12, 0.72)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.save();
  ctx.textAlign = 'center';
  // Title with a split neon glow.
  ctx.font = 'italic bold 96px system-ui, sans-serif';
  ctx.fillStyle = '#39d5e8';
  ctx.fillText('SKYLINE CLASH', 646, 196);
  ctx.fillStyle = '#ff5da2';
  ctx.fillText('SKYLINE CLASH', 634, 190);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
  ctx.shadowBlur = 24;
  ctx.fillText('SKYLINE CLASH', 640, 193);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('· NEON ROOFTOP DUEL ·', 640, 240);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.fillText('BLAZE, the Crimson Fist, meets VOLT, the Azure Staff. Best of three rounds.', 640, 276);
  ctx.restore();

  for (const row of MENU_ROWS) {
    const selected = match.menuIndex === row.index;
    const w = 380;
    const x = 640 - w / 2;
    ctx.save();
    if (selected) {
      const pulse = 0.75 + 0.25 * Math.sin(tick * 0.12);
      ctx.fillStyle = `rgba(255, 45, 120, ${0.3 * pulse})`;
      ctx.beginPath();
      ctx.roundRect(x - 8, row.y0 - 4, w + 16, row.y1 - row.y0 + 8, 10);
      ctx.fill();
      ctx.strokeStyle = '#ff5da2';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = selected ? '#ffffff' : 'rgba(255, 255, 255, 0.6)';
    ctx.fillText(`${selected ? '▶ ' : ''}${row.label}`, 640, row.y0 + 37);
    ctx.restore();
  }

  // Controls cards.
  const cards = [
    {
      title: 'P1 · BLAZE', color: '#ff5964', x: 150,
      lines: ['A / D — move', 'W — jump', 'S — guard (or hold away)', 'F — Ember Jab (fast, short)', 'G — Rising Flame Arc (launcher)'],
    },
    {
      title: 'P2 · VOLT', color: '#39d5e8', x: 690,
      lines: ['← / → — move', '↑ — jump', '↓ — guard (or hold away)', 'K — Storm Prod (long reach)', 'L — Thunder Arc Sweep (heavy)'],
    },
  ];
  for (const card of cards) {
    panel(ctx, card.x, 500, 440, 158);
    ctx.save();
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillStyle = card.color;
    ctx.textAlign = 'left';
    ctx.fillText(card.title, card.x + 22, 534);
    ctx.font = '16.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    card.lines.forEach((line, i) => ctx.fillText(line, card.x + 22, 564 + i * 23));
    ctx.restore();
  }

  ctx.save();
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillText('W/S or ↑/↓ to choose · ENTER to start · mouse works too · P pauses a fight', 640, 694);
  ctx.restore();
}

export function drawMatchEnd(ctx, match, tick) {
  ctx.fillStyle = 'rgba(4, 2, 12, 0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  const winnerIndex = match.wins[0] > match.wins[1] ? 0 : 1;
  const winner = match.fighters[winnerIndex];

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'italic bold 84px system-ui, sans-serif';
  ctx.fillStyle = winner.def.trim;
  ctx.shadowColor = winner.def.trim;
  ctx.shadowBlur = 26;
  ctx.fillText(`${winner.def.name} WINS`, 640, 218);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.wins[0]} — ${match.wins[1]}`, 640, 272);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillText(winnerIndex === 0 ? 'The rooftop belongs to the Crimson Fist tonight.' : 'The rooftop belongs to the Azure Staff tonight.', 640, 304);
  ctx.restore();

  panel(ctx, 390, 348, 500, 168);
  ctx.save();
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'center';
  ctx.fillText('MATCH RECORD', 640, 384);
  ctx.font = '17.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  const rows = [
    ['Best combo', `${match.bestCombo[0]} hits`, `${match.bestCombo[1]} hits`],
    ['Damage dealt', `${match.damageDealt[0]}`, `${match.damageDealt[1]}`],
    ['Rounds taken', `${match.wins[0]}`, `${match.wins[1]}`],
  ];
  rows.forEach((row, i) => {
    const y = 420 + i * 30;
    ctx.textAlign = 'right';
    ctx.fillText(row[1], 520, y);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillText(row[0], 640, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.textAlign = 'left';
    ctx.fillText(row[2], 760, y);
  });
  ctx.restore();

  ctx.save();
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('ENTER — REMATCH      ESC — TITLE MENU', 640, 576);
  ctx.restore();
}
