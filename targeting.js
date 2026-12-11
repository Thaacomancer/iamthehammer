import { isBackline } from './units.js';

function nearest(unit, soldiers, score) {
  let best = null;
  let bestScore = Infinity;
  for (const candidate of soldiers) {
    const distance = Math.hypot(candidate.x - unit.x, candidate.y - unit.y);
    const priority = score(unit, candidate, distance);
    if (priority < bestScore) {
      bestScore = priority;
      best = candidate;
    }
  }
  return best;
}

function woundedAlly(unit, candidate, distance) {
  return candidate !== unit && candidate.team === unit.team && candidate.hp < candidate.max
    ? distance : Infinity;
}

function enemyPriority(unit, candidate, distance) {
  if (candidate.team === unit.team) return Infinity;
  if (candidate.has && distance < 250) distance *= 0.45;
  if (unit.type === 'flanker' && isBackline(candidate.type)) distance *= 0.55;
  return distance;
}

export function chooseTarget(unit, soldiers, relic) {
  if (unit.type === 'healer') {
    const ally = nearest(unit, soldiers, woundedAlly);
    if (ally) return ally;
  }
  if (!relic.owner && relic.cd <= 0 && unit.type !== 'cannon' && unit.type !== 'healer') {
    return { x: relic.x, y: relic.y, isH: true, r: 10 };
  }
  const current = unit.target;
  if (current && !current.has && current.hp > 0 && soldiers.includes(current)
      && Math.hypot(current.x - unit.x, current.y - unit.y) <= unit.rng + current.r + 50) {
    return current;
  }
  const enemy = nearest(unit, soldiers, enemyPriority);
  if (enemy) unit.target = enemy;
  return enemy;
}
