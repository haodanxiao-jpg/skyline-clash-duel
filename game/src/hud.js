// The heads-up display: health bars with a trailing damage ghost, the
// round timer, round pips, combo counters, and the big centre
// announcements (ROUND, FIGHT!, K.O.!, TIME UP, DRAW).

import { MAX_HEALTH } from './config.js';

function healthBar(ctx, match, index, tick) {
  const f = match.fighters[index];
  const left = index === 0;
  const x0 = left ? 36 : 684;
  const w = 560;
  const y = 26;
  const h = 24;
  const healthFrac = Math.max(0, f.health / MAX_HEALTH);
  const ghostFrac = Math.max(0, f.ghostHealth / MAX_HEALTH);

  ctx.save();
  ctx.fillStyle = 'rgba(5, 4, 14, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x0 - 5, y - 5, w + 10, h + 10, 8);
  ctx.fill();

  ctx.fillStyle = '#3d0a18';
  ctx.fillRect(x0, y, w, h);
  // The ghost of recent damage drains a moment behind the real bar.
  ctx.fillStyle = '#e8e3d8';
  const gw = w * ghostFrac;
  ctx.fillRect(left ? x0 + w - gw : x0, y, gw, h);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (f.health > 30) {
    grad.addColorStop(0, '#8be04e');
    grad.addColorStop(1, '#4da324');
  } else {
    grad.addColorStop(0, '#ff7a59');
    grad.addColorStop(1, '#d7263d');
  }
  ctx.fillStyle = grad;
  const hw = w * healthFrac;
  ctx.fillRect(left ? x0 + w - hw : x0, y, hw, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, y, w, h);

  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = left ? 'left' : 'right';
  ctx.fillText(f.def.name, left ? x0 + 2 : x0 + w - 2, y + h + 24);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText(f.def.epithet, left ? x0 + 2 : x0 + w - 2, y + h + 42);

  // Round pips, filled as rounds are won.
  for (let i = 0; i < 2; i++) {
    const px = left ? x0 + 12 + i * 24 : x0 + w - 12 - i * 24;
    ctx.beginPath();
    ctx.arc(px, y + h + 62, 7, 0, Math.PI * 2);
    if (match.wins[index] > i) {
      ctx.fillStyle = f.def.trim;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function comboCallout(ctx, match, tick) {
  for (let i = 0; i < 2; i++) {
    const defender = match.fighters[1 - i];
    const attacker = match.fighters[i];
    if (defender.state !== 'hitstun' || defender.chainTaken < 2) continue;
    const left = i === 0;
    const pop = 1 + Math.max(0, 6 - defender.stateFrame) * 0.05;
    ctx.save();
    ctx.translate(left ? 150 : 1130, 300);
    ctx.rotate(left ? -0.06 : 0.06);
    ctx.scale(pop, pop);
    ctx.font = 'italic bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = attacker.def.spark;
    ctx.shadowColor = attacker.def.spark;
    ctx.shadowBlur = 16;
    ctx.fillText(`${defender.chainTaken} HITS`, 0, 0);
    ctx.restore();
  }
}

function announce(ctx, big, small, scaleIn = 1) {
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scaleIn, scaleIn);
  ctx.font = 'italic bold 92px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(255, 45, 120, 0.9)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(big, 0, 0);
  ctx.shadowBlur = 0;
  if (small) {
    ctx.font = 'bold 27px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(small, 0, 52);
  }
  ctx.restore();
}

export function drawHud(ctx, match, tick) {
  healthBar(ctx, match, 0, tick);
  healthBar(ctx, match, 1, tick);

  // The clock.
  ctx.save();
  ctx.fillStyle = 'rgba(5, 4, 14, 0.78)';
  ctx.beginPath();
  ctx.roundRect(640 - 37, 18, 74, 56, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.stroke();
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = match.phase === 'fight' && match.timerSeconds <= 10 ? '#ff5964' : '#ffffff';
  ctx.fillText(String(match.timerSeconds), 640, 59);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.fillText(`ROUND ${match.round}`, 640, 96);
  ctx.restore();

  comboCallout(ctx, match, tick);

  if (match.phase === 'intro') {
    if (match.phaseFrame < 58) {
      announce(ctx, `ROUND ${match.round}`, match.mode === 'cpu' ? 'FIRST TO TAKE TWO ROUNDS' : 'FIRST TO TAKE TWO ROUNDS', Math.min(1, match.phaseFrame / 8));
    } else {
      announce(ctx, 'FIGHT!', '', Math.min(1, (match.phaseFrame - 58) / 6));
    }
  } else if (match.phase === 'roundEnd') {
    const scale = Math.min(1, match.phaseFrame / 7);
    if (match.roundWinner === 2) {
      announce(ctx, 'DRAW', 'NO POINT THIS ROUND', scale);
    } else {
      const loser = match.fighters[1 - match.roundWinner];
      const winner = match.fighters[match.roundWinner];
      announce(ctx, loser.state === 'ko' ? 'K.O.!' : 'TIME UP', `${winner.def.name} TAKES THE ROUND`, scale);
    }
  }
}
