export const relics = {
  HAMMER: {
    hp: 1.9,
    draw(ctx) {
      ctx.fillRect(-2, -5, 4, 22);
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-10, -12, 20, 10);
    },
  },
  BOW: {
    range: 250, cooldown: 0.75,
    draw(ctx) {
      ctx.beginPath();
      ctx.arc(-4, 0, 14, -1.3, 1.3);
      ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(-1, -13);
      ctx.lineTo(-1, 13);
      ctx.stroke();
    },
  },
  SPEAR: {
    range: 68,
    draw(ctx) {
      ctx.fillRect(-1.5, -14, 3, 30);
      ctx.fillStyle = '#f5c242';
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(5, -12);
      ctx.lineTo(-5, -12);
      ctx.fill();
    },
  },
  SWORD: {
    cooldown: 0.65, damage: 1.2,
    draw(ctx) {
      ctx.fillStyle = '#f5c242';
      ctx.fillRect(-3, -16, 6, 22);
      ctx.fillRect(-9, 5, 18, 3);
      ctx.fillStyle = '#8e5a2b';
      ctx.fillRect(-2, 8, 4, 8);
    },
  },
  STAFF: {
    draw(ctx) {
      ctx.fillRect(-2, -12, 4, 28);
      ctx.fillStyle = '#58d68d';
      ctx.beginPath();
      ctx.arc(0, -14, 6, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  DAGGER: {
    speed: 1.45,
    draw(ctx) {
      ctx.fillStyle = '#f5c242';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(4, 2);
      ctx.lineTo(-4, 2);
      ctx.fill();
      ctx.fillStyle = '#8e5a2b';
      ctx.fillRect(-2, 2, 4, 7);
    },
  },
  CROSSBOW: {
    damage: 1.35,
    draw(ctx) {
      ctx.fillRect(-2, -10, 4, 22);
      ctx.beginPath();
      ctx.arc(0, -4, 12, Math.PI, 0);
      ctx.stroke();
    },
  },
  LEG: {
    speed: 1.45,
    draw(ctx) {
      ctx.fillStyle = '#e0ac69';
      ctx.fillRect(-4, -12, 8, 18);
      ctx.fillRect(-4, 4, 14, 6);
    },
  },
  BIKINI: {
    armor: 0.35,
    draw(ctx) {
      ctx.fillStyle = '#ff69b4';
      ctx.beginPath();
      ctx.moveTo(-9, -6);
      ctx.lineTo(-2, -6);
      ctx.lineTo(-5.5, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2, -6);
      ctx.lineTo(9, -6);
      ctx.lineTo(5.5, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.lineTo(6, 4);
      ctx.lineTo(0, 12);
      ctx.fill();
    },
  },
};

export const forms = Object.keys(relics);

export function equipForm(unit, form, wrath) {
  const bonuses = relics[form];
  unit.max *= bonuses.hp ?? 1.55;
  unit.hp = unit.max;
  unit.dmg *= (wrath ? 1.85 : 1.45) * (bonuses.damage ?? 1);
  unit.rng = Math.max(unit.rng, bonuses.range ?? 0);
  unit.baseCd = Math.floor(unit.baseCd * (bonuses.cooldown ?? 1));
  unit.spd *= bonuses.speed ?? 1;
  if (bonuses.armor) unit.arm = Math.min(0.75, unit.arm + bonuses.armor);
}
