import { playSfx } from './audio.js';

export class Combat {
  projectiles = [];
  totalScore = { r: 0, b: 0 };

  constructor({ addFloatText, spark }) {
    this.addFloatText = addFloatText;
    this.spark = spark;
    this.startTurn();
  }

  startTurn() {
    this.stats = { rDmg: 0, bDmg: 0, rKills: 0, bKills: 0 };
  }

  get winner() {
    const { rKills, bKills, rDmg, bDmg } = this.stats;
    if (rKills !== bKills) return rKills > bKills ? 'r' : 'b';
    if (rDmg !== bDmg) return rDmg > bDmg ? 'r' : 'b';
    return null;
  }

  attack(unit, target, soldiers, relic, drunkTimer) {
    unit.resetCooldown();
    const damage = unit.attackDamage(relic.owner);
    if (target.team === unit.team) return this.heal(unit, target, damage);
    if (unit.rng > 75) return this.shoot(unit, target, damage, relic.form);

    playSfx('sword');
    const hit = unit.has && unit.type === 'flanker' ? damage * 2.2 : damage;
    this.damage(unit, target, hit, relic.form, drunkTimer);
    const cleaves = unit.type === 'berserker' || (unit.has && ['SPEAR', 'HAMMER'].includes(relic.form));
    if (cleaves) {
      for (const other of soldiers) {
        if (other !== target && other.team !== unit.team && unit.distanceTo(other) < 55) {
          this.damage(unit, other, hit * 0.6, relic.form, drunkTimer);
        }
      }
    }
    this.spark(target.x, target.y, unit.team === 'r' ? '#e74c3c' : '#3498db', 6);
  }

  damage(unit, target, amount, form, drunkTimer) {
    let multiplier = 1 - target.arm;
    if (target.has && target.type === 'soldier') multiplier *= 0.65;
    if (target.has && target.type === 'berserker') multiplier *= 1.25;
    const critical = unit.has && form === 'DAGGER' && Math.random() < 0.30;
    if (critical) amount *= 2.5;
    if (unit.has && form === 'LEG') target.stun = 35;
    if (drunkTimer[unit.team] > 0) amount *= 1.40;
    const dealt = amount * Math.max(0.2, multiplier);
    target.hp -= dealt;
    this.stats[unit.team + 'Dmg'] += dealt;
    this.totalScore[unit.team] += dealt * 0.1;
    if (unit.has && unit.type === 'berserker') unit.hp = Math.min(unit.max, unit.hp + dealt * 0.08);
    if (dealt >= 8 || critical) {
      this.addFloatText(target.x + (Math.random() - 0.5) * 14, target.y - target.r - 8,
        (critical ? '⚡' : '-') + Math.round(dealt), critical ? '#f5c242' : '#ff8a80');
    }
  }

  heal(owner, target, dmg) {
    playSfx('bow');
    const distance = owner.distanceTo(target) || 1;
    this.projectiles.push({
      owner, team: owner.team, x: owner.x, y: owner.y, dmg, targetRef: target, heal: true, life: 60,
      vx: ((target.x - owner.x) / distance) * 7, vy: ((target.y - owner.y) / distance) * 7,
    });
  }

  shoot(owner, target, dmg, form) {
    const cannon = owner.type === 'cannon';
    playSfx(cannon ? 'cannon' : 'bow');
    const offsets = owner.has && (owner.type === 'archer' || form === 'BOW') ? [-0.15, 0, 0.15] : [0];
    const aim = Math.atan2(target.y - owner.y, target.x - owner.x);
    const speed = cannon ? 4.8 : 7.5;
    for (const offset of offsets) {
      this.projectiles.push({
        owner, team: owner.team, x: owner.x, y: owner.y, dmg, splash: owner.has && cannon, life: 75,
        vx: Math.cos(aim + offset) * speed, vy: Math.sin(aim + offset) * speed,
      });
    }
  }

  updateProjectiles(soldiers, relic, drunkTimer) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const shot = this.projectiles[i];
      shot.x += shot.vx;
      shot.y += shot.vy;
      shot.life--;
      const hit = soldiers.find(unit => {
        const valid = shot.heal ? unit === shot.targetRef && unit.hp < unit.max : unit.team !== shot.team;
        return valid && unit.distanceTo(shot) < unit.r + 6;
      });
      if (hit) this.impact(shot, hit, soldiers, relic.form, drunkTimer);
      if (hit || shot.life <= 0) this.projectiles.splice(i, 1);
    }
  }

  impact(shot, target, soldiers, form, drunkTimer) {
    if (shot.heal) {
      const healed = Math.min(target.max - target.hp, shot.dmg);
      target.hp += healed;
      this.addFloatText(target.x, target.y - 12, '+' + Math.round(healed), '#58d68d');
      this.spark(target.x, target.y, '#58d68d', 6);
      return;
    }
    this.damage(shot.owner, target, shot.dmg, form, drunkTimer);
    if (!shot.splash) return this.spark(shot.x, shot.y, '#fff', 4);
    playSfx('cannon');
    this.spark(shot.x, shot.y, '#f5c242', 18);
    for (const other of soldiers) {
      if (other !== target && other.team !== shot.team && other.distanceTo(shot) < 85) {
        this.damage(shot.owner, other, shot.dmg * 0.7, form, drunkTimer);
      }
    }
  }
}
