export const NAMES = { r: 'Legião do Grande Zé Bolas', b: 'Os Malvados do Café da Vera' };
export const MYTHIC_NAMES = { r: 'O Mítico Zé Bolas', b: 'A Quenga Velha, Vera' };
const UNIT_LABELS = { soldier: 'Caralhudo', flanker: 'Colhaozudo', archer: 'Pintelhudo', cannon: 'Canhão', healer: 'Ganzudo', buffer: 'Rabudo', berserker: 'Unidade Mítica' };
const backline = new Set(['archer', 'cannon', 'healer']);
export const isBackline = type => backline.has(type);
export const CLASSES = {
  soldier:   { description: 'Linha da frente equilibrada', cost: 1, hp: 850,  dmg: 12, spd: 1.6, rng: 20,  cd: 30, r: 10, tag: 'C' },
  flanker:   { description: 'Rápido, flanqueia retaguarda', cost: 2, hp: 650,  dmg: 18, spd: 2.5, rng: 20,  cd: 24, r: 9,  tag: 'O' },
  archer:    { description: 'Ataque à distância', cost: 2, hp: 500,  dmg: 13, spd: 1.9, rng: 210, cd: 40, r: 9,  tag: 'P' },
  cannon:    { description: 'Artelharia pesada e lenta', cost: 2, hp: 1050, dmg: 52, spd: 0.45,rng: 270, cd: 95, r: 13, tag: 'K' },
  healer:    { description: 'Cura aliados feridos', cost: 3, hp: 650,  dmg: 18, spd: 1.7, rng: 185, cd: 42, r: 10, tag: 'G' },
  buffer:    { description: 'Aumenta dano e vel. próximos', cost: 3, hp: 800,  dmg: 8,  spd: 1.6, rng: 20,  cd: 35, r: 11, tag: 'R' },
  berserker: { description: 'Colosso com golpe em área', cost: 8, hp: 4200, dmg: 38, spd: 2.2, rng: 30,  cd: 25, r: 16, tag: '★' }
};
export const getDisplayName = (t, type) => type === 'berserker' ? MYTHIC_NAMES[t] : UNIT_LABELS[type];

export class Unit {
  cd = 0;
  has = false;
  arm = 0;
  buffed = false;
  loot = [];
  stun = 0;
  target = null;

  constructor(team, type, x, y, modifiers, height) {
    const base = CLASSES[type];
    this.team = team;
    this.type = type;
    this.x = x;
    this.y = y;
    this.r = base.r;
    this.tag = type === 'berserker' ? (team === 'r' ? 'ZÉ' : 'VR') : base.tag;
    this.max = base.hp * modifiers.hpMul;
    this.hp = this.max;
    this.dmg = base.dmg * modifiers.dmgMul;
    this.spd = base.spd * modifiers.spdMul;
    this.rng = base.rng;
    this.baseCd = base.cd;
    this.flankLane = y < height / 2 ? 35 : height - 35;
  }

  distanceTo(point) {
    return Math.hypot(point.x - this.x, point.y - this.y);
  }

  inReach(target) {
    return this.distanceTo(target) <= (target.isH ? this.r + 10 : this.rng + target.r);
  }

  moveToward(target, relicOwner, drift) {
    const dx = target.x - this.x;
    const flank = this.type === 'flanker' && !target.isH && Math.abs(dx) > 160;
    const dy = (flank ? this.flankLane : target.y) - this.y;
    const distance = Math.hypot(dx, dy) || 1;
    const speed = this.spd * (this.buffed ? (relicOwner?.type === 'buffer' ? 1.5 : 1.25) : 1);
    this.x += (dx / distance) * speed;
    this.y += (dy / distance) * speed + drift;
  }

  attackDamage(relicOwner) {
    if (!this.buffed) return this.dmg;
    return this.dmg * (relicOwner?.type === 'buffer' ? 1.6 : 1.3);
  }

  resetCooldown() {
    this.cd = this.type === 'berserker'
      ? Math.max(8, Math.floor(this.baseCd * (1 - (1 - this.hp / this.max) * 0.72)))
      : this.baseCd;
  }
}
