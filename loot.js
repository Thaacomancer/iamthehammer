const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function bonus(val, stat) {
  return { val, lbl: `+${val} ${stat}` };
}

const loot = {
  tinto: {
    threshold: 0.08, col: '#8e44ad',
    roll: () => ({ lbl: '🍷 COPO DE TINTO' }),
    apply: (unit, item, effects) => effects.tinto(unit.team),
  },
  soul: {
    threshold: 0.35, col: '#fff',
    roll: () => bonus(randInt(4, 12), 'Almas'),
    apply: (unit, item, effects) => effects.addSouls(unit.team, item.val),
  },
  heal: {
    threshold: 0.60, col: '#58d68d',
    roll: () => bonus(randInt(35, 95), 'Vida'),
    apply(unit, item) { unit.hp = Math.min(unit.max, unit.hp + item.val); },
  },
  dmg: {
    threshold: 0.80, col: '#5dade2',
    roll: () => bonus(randInt(4, 14), 'Dano'),
    apply(unit, item) { unit.dmg += item.val; },
  },
  spd: {
    threshold: 0.93, col: '#5dade2',
    roll: () => bonus(Number((0.3 + Math.random() * 0.6).toFixed(1)), 'Vel'),
    apply(unit, item) { unit.spd += item.val; },
  },
  aegis: {
    threshold: 1, col: '#f5c242', pickupText: 'Égide!',
    roll() {
      const hpVal = randInt(70, 160);
      const armor = randInt(15, 35);
      return { hpVal, armVal: armor / 100, lbl: `Égide +${hpVal}HP/${armor}%Arm` };
    },
    apply(unit, item) {
      unit.max += item.hpVal;
      unit.hp += item.hpVal;
      unit.arm = Math.min(0.65, unit.arm + item.armVal);
    },
  },
};

export function rollLoot(x, y) {
  const roll = Math.random();
  const [kind, definition] = Object.entries(loot).find(([, entry]) => roll < entry.threshold);
  return { kind, x, y, life: 420, col: definition.col, ...definition.roll() };
}

export function applyLoot(unit, item, effects) {
  const definition = loot[item.kind];
  definition.apply(unit, item, effects);
  if (item.kind === 'tinto') return;
  effects.addFloatText(unit.x, unit.y - 14, definition.pickupText ?? item.lbl, item.col);
  unit.loot.push(item.lbl);
  effects.spark(unit.x, unit.y, item.col, 16);
}
