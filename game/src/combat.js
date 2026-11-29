// How strikes land. Each fight frame, after both fighters have stepped,
// resolveCombat looks at both attack boxes before applying anything, so
// two strikes that connect on the same frame trade — and can knock both
// fighters out for a draw. A guarded hit deals chip damage and the
// shorter blockstun; a clean hit deals full damage, starts or extends
// the defender's combo chain, and may launch (BLAZE's Rising Flame Arc).

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function findHit(attacker, defender) {
  if (defender.state === 'ko' || !attacker.action || attacker.action.hasHit) return null;
  const box = attacker.attackBox();
  if (!box) return null;
  const body = defender.bodyBox();
  if (!boxesOverlap(box, body)) return null;
  return {
    attacker,
    defender,
    action: attacker.action,
    move: box.move,
    data: box.data,
    x: attacker.facing > 0 ? body.left + 6 : body.right - 6,
    y: (box.top + box.bottom) / 2,
  };
}

function applyHit(hit, events) {
  const { attacker, defender, data } = hit;
  // The action is the object captured when the hit was found: applying
  // the other fighter's hit first may have stunned this attacker and
  // cleared attacker.action, but a trade still lands.
  if (hit.action) hit.action.hasHit = true;
  const guarded = defender.blocking && defender.grounded;

  if (guarded) {
    defender.health = Math.max(0, defender.health - data.chip);
    defender.vx = attacker.facing * data.push * 0.45;
    if (defender.health <= 0) {
      defender.enterKo(attacker.facing);
      events.push({ type: 'ko', attacker, defender, x: hit.x, y: hit.y });
    } else {
      defender.enterStun('block', data.blockstun);
      events.push({ type: 'block', attacker, defender, move: hit.move, x: hit.x, y: hit.y });
    }
    return;
  }

  defender.health = Math.max(0, defender.health - data.damage);
  defender.chainTaken++;
  defender.vx = attacker.facing * data.push;
  if (data.launch > 0) defender.vy = -data.launch;
  if (defender.health <= 0) {
    defender.enterKo(attacker.facing);
    events.push({
      type: 'ko', attacker, defender, x: hit.x, y: hit.y,
      move: hit.move, combo: defender.chainTaken, damage: data.damage,
    });
  } else {
    defender.enterStun('hit', data.hitstun);
    events.push({
      type: 'hit', attacker, defender, x: hit.x, y: hit.y,
      move: hit.move, combo: defender.chainTaken, damage: data.damage,
    });
  }
}

// Both fighters stepped; now settle the frame's strikes. Returns the
// hitstop the match should freeze for (the larger of the two moves').
export function resolveCombat(first, second, events) {
  const pending = [];
  const hitA = findHit(first, second);
  if (hitA) pending.push(hitA);
  const hitB = findHit(second, first);
  if (hitB) pending.push(hitB);
  let hitstop = 0;
  for (const hit of pending) {
    applyHit(hit, events);
    hitstop = Math.max(hitstop, hit.data.hitstop);
  }
  return hitstop;
}

// Two bodies may not share the rooftop: push overlapping fighters apart
// by half the overlap each, unless one of them is high above the other.
export function separateFighters(a, b) {
  if (a.state === 'ko' || b.state === 'ko') return;
  if (Math.abs(a.y - b.y) > 92) return;
  const minGap = (a.def.bodyW + b.def.bodyW) / 2 + 2;
  const dx = b.x - a.x;
  const overlap = minGap - Math.abs(dx);
  if (overlap <= 0) return;
  const dir = dx >= 0 ? 1 : -1;
  a.x -= (dir * overlap) / 2;
  b.x += (dir * overlap) / 2;
  const halfA = a.def.bodyW / 2;
  const halfB = b.def.bodyW / 2;
  a.x = Math.min(1216 - halfA, Math.max(64 + halfA, a.x));
  b.x = Math.min(1216 - halfB, Math.max(64 + halfB, b.x));
}
