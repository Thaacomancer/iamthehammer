import { Combat } from './combat.js';
import { playSfx, toggleSound } from './audio.js';
import { edicts, chooseEdict } from './edicts.js';
import { applyLoot, rollLoot } from './loot.js';
import { equipForm, forms, relics } from './relics.js';
import { CLASSES, MYTHIC_NAMES, NAMES, getDisplayName, isBackline, Unit } from './units.js';
import { chooseTarget } from './targeting.js';

const c = document.getElementById('c'), ctx = c.getContext('2d');
const $ = id => document.getElementById(id);
const setText = (id, v) => { const el = $(id); if (el) el.innerText = v; };
const W = c.width || 1100, H = c.height || 430, MX = W / 2, MY = H / 2, FIXED_DT = 1000 / 60;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));


/* === ESTADO === */
let side = 'r', phase = 'pick', turn = 1, timer = 0, gameOver = false, winMode = 'annihilation';
let souls = 30, npcSouls = 30, supply = 10, maxSup = 10, npcSup = 10, selType = 'soldier';
let soldiers = [], items = [], parts = [], texts = [];

let relicHold = { r: 0, b: 0 };
let drunkTimer = { r: 0, b: 0 }, mythicLastTurn = { r: -99, b: -99 }, mythicKilled = { r: false, b: false };
let m = { r: { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 }, b: { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 } };
let h = { x: MX, y: MY, owner: null, t: 0, cd: 0, form: 'HAMMER' };

const canMythic = t => (turn - mythicLastTurn[t]) >= 10;

const addText = (x, y, txt, col = '#fff') => texts.push({ x, y, vy: -0.9, txt, col, life: 42, max: 42 });
const spark = (x, y, col, n) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, l: 20, col }); };

const combat = new Combat({ addFloatText: addText, spark });

const VictoryMod = {
  checkEndCondition(rc, bc) {
    if (winMode === 'relic_control' && (relicHold.r >= 180 || relicHold.b >= 180)) {
      const w = relicHold.r >= relicHold.b ? 'r' : 'b';
      return { over: true, winner: w, reason: `${NAMES[w]} dominou a Relíquia Eterna!` };
    }
    if (winMode === 'mythic_hunt' && (mythicKilled.r || mythicKilled.b)) {
      const w = mythicKilled.r ? 'b' : 'r';
      return { over: true, winner: w, reason: `${NAMES[w]} abateu a Unidade Mítica rival!` };
    }
    if (rc === 0 || bc === 0) {
      const w = rc > 0 ? 'r' : (bc > 0 ? 'b' : null);
      return { over: true, winner: w, reason: w ? `${NAMES[w]} aniquilou o exército inimigo!` : 'Aniquilação mútua!' };
    }
    if (winMode === 'turn_limit' && turn >= 5 && timer <= 0) {
      const w = combat.totalScore.r === combat.totalScore.b ? null : (combat.totalScore.r > combat.totalScore.b ? 'r' : 'b');
      return { over: true, winner: w, reason: `Fim dos 5 turnos (${Math.round(combat.totalScore.r)} vs ${Math.round(combat.totalScore.b)} pts).` };
    }
    return { over: false };
  },
  turnWinner() {
    if (winMode === 'relic_control' && relicHold.r !== relicHold.b) return relicHold.r > relicHold.b ? 'r' : 'b';
    return combat.winner;
  }
};

function setWinMode(mode) {
  winMode = mode;
  if ($('win-mode-hud')) $('win-mode-hud').value = mode;
  if ($('win-mode-start')) $('win-mode-start').value = mode;
  syncHud();
}

function selUnit(type) {
  selType = type;
  setText('log', `${getDisplayName(side, type)} (${CLASSES[type].cost}): ${CLASSES[type].description}.`);
  Object.keys(CLASSES).forEach(u => { const btn = $('u-' + u); if (btn) btn.className = u === type ? 'sel' : ''; });
}

function spawnSmartNpcArmy(foe) {
  let budget = npcSup, pUnits = soldiers.filter(s => s.team === side);
  let pRanged = pUnits.filter(u => isBackline(u.type)).length;
  let pFront = pUnits.filter(u => u.type === 'soldier' || u.type === 'berserker').length;
  const place = type => {
    let isBack = isBackline(type), isEdge = (type === 'flanker');
    let x = foe === 'r' ? (isBack ? 35 + Math.random() * 120 : 240 + Math.random() * 110) : (isBack ? W - 155 + Math.random() * 120 : W - 350 + Math.random() * 110);
    let y = isEdge ? (Math.random() < 0.5 ? 25 + Math.random() * 45 : H - 70 + Math.random() * 45) : 45 + Math.random() * (H - 90);
    soldiers.push(new Unit(foe, type, x, y, m[foe], H)); budget -= CLASSES[type].cost;
  };
  if (budget >= 8 && canMythic(foe) && Math.random() < 0.75) { place('berserker'); mythicLastTurn[foe] = turn; }
  if (budget >= 3 && Math.random() < 0.55) place('healer');
  if (budget >= 3 && Math.random() < 0.45) place('buffer');
  while (budget > 0) {
    const choice = reinforcements.find(rule =>
      budget >= CLASSES[rule.type].cost && rule.matches(pRanged, pFront) && Math.random() < rule.chance
    );
    place(choice?.type ?? 'soldier');
  }
}

const reinforcements = [
  { type: 'flanker', matches: ranged => ranged >= 2, chance: 0.5 },
  { type: 'cannon', matches: (_, front) => front >= 3, chance: 0.5 },
  { type: 'archer', matches: () => true, chance: 0.4 },
];

function npcTurn(foe) {
  if (npcSouls < 15) { $('log').innerText = NAMES[foe] + " poupa Almas (" + npcSouls + ") para o próximo assalto."; return; }
  let pRanged = soldiers.filter(s => s.team === side && (s.type === 'archer' || s.type === 'cannon')).length;
  const choice = chooseEdict({ ranged: pRanged, own: m[foe], enemy: m[side], turn, npcSup, maxSup, npcSouls });
  edict(foe, choice);
  $('log').innerText = NAMES[foe].toUpperCase() + ' ESCOLHEU: ' + choice.description;
}

function addSupply(team, amount) {
  if (team === side) {
    maxSup += amount;
    supply += amount;
  } else {
    npcSup += amount;
  }
}

function edict(who, choice) {
  const player = who === side;
  if (player && phase !== 'plan') return;
  if ((player ? souls : npcSouls) < choice.cost) return;
  addSouls(who, -choice.cost);
  if (player) playSfx('deploy');
  const foe = who === 'r' ? 'b' : 'r';
  choice.apply({ who, foe, own: m[who], enemy: m[foe], addSupply });
  if (player) setText('log', `Édito ativado: ${choice.description}`);
  syncHud();
}

function addSouls(team, amount) {
  if (team === side) souls += amount;
  else npcSouls += amount;
}

function pick(s) {
  side = s; phase = 'plan'; playSfx('horn');
  document.documentElement.style.setProperty('--accent', s === 'r' ? '#e74c3c' : '#3498db');
  document.documentElement.style.setProperty('--bg-tint', s === 'r' ? '#1e1210' : '#101822');
  setText('mythic-name', MYTHIC_NAMES[s] + ' (8)');
  if ($('modal')) $('modal').remove();
  const foe = s === 'r' ? 'b' : 'r';
  npcTurn(foe); spawnSmartNpcArmy(foe); syncHud();
}

function dropLoot(x, y) {
  if (Math.random() > 0.42 || items.length >= 28) return;
  items.push(rollLoot(x, y));
}

function triggerCopoDeTinto(team) {
  playSfx('tinto'); drunkTimer[team] = 480;
  $('log').innerText = "🍷 ESTRILHO NO TASCO! " + NAMES[team].toUpperCase() + " BEBEU O COPO DE TINTO! BÊBADOS INVADEM O CAMPO!";
  const activeCount = soldiers.filter(s => s.team === team).length;
  let toSpawn = clamp(16, 0, Math.max(0, 90 - activeCount));
  for (let i = 0; i < toSpawn; i++) {
    let x = team === 'r' ? 15 + Math.random() * 340 : W - 355 + Math.random() * 340;
    let y = 20 + Math.random() * (H - 40);
    let u = new Unit(team, 'soldier', x, y, m[team], H);
    u.loot.push('Bêbado de Tinto');
    soldiers.push(u);
  }
  addText(team === 'r' ? 200 : W - 200, 140, '🍷 TINTO!', '#bb8fce');
  spark(team === 'r' ? 200 : W - 200, MY, '#8e44ad', 36);
}

const lootEffects = { tinto: triggerCopoDeTinto, addSouls, addFloatText: addText, spark };

function equipRelic(s, st) {
  playSfx('relic'); s.has = true; h.owner = s; s.r += 5;
  equipForm(s, h.form, st.wrath);
  addText(s.x, s.y - 18, 'RELÍQUIA: ' + h.form, '#f5c242');
  spark(s.x, s.y, '#f5c242', 25);
}

function separateUnits() {
  for (let i = 0; i < soldiers.length; i++) {
    const a = soldiers[i];
    for (let j = i + 1; j < soldiers.length; j++) {
      const b = soldiers[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), minD = (a.r + b.r) * 0.92;
      if (d > 0.001 && d < minD) { const p = (minD - d) * 0.25, nx = dx / d, ny = dy / d; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; }
    }
    a.x = clamp(a.x, a.r + 2, W - a.r - 2); a.y = clamp(a.y, a.r + 2, H - a.r - 2);
  }
}

function updateBattle(rc, bc) {
  timer--; if (h.cd > 0) h.cd--;
  if (drunkTimer.r > 0) drunkTimer.r--; if (drunkTimer.b > 0) drunkTimer.b--;
  if (h.owner && timer % 6 === 0) {
    relicHold[h.owner.team] = Math.min(180, relicHold[h.owner.team] + 1);
    combat.totalScore[h.owner.team] += 2;
  }
  for (let j = items.length - 1; j >= 0; j--) if (--items[j].life <= 0) items.splice(j, 1);

  soldiers.forEach(s => (s.buffed = false));
  soldiers.filter(b => b.type === 'buffer').forEach(b => {
    const rad = b.has ? 170 : 105;
    soldiers.forEach(a => { if (a !== b && a.team === b.team && Math.hypot(a.x - b.x, a.y - b.y) < rad) a.buffed = true; });
  });

  for (let i = soldiers.length - 1; i >= 0; i--) {
    const s = soldiers[i], st = m[s.team];
    if (s.cd > 0) s.cd--;
    if (s.stun > 0) { s.stun--; continue; }

    for (let j = items.length - 1; j >= 0; j--) if (Math.hypot(s.x - items[j].x, s.y - items[j].y) < s.r + 10) { applyLoot(s, items[j], lootEffects); items.splice(j, 1); }
    if (!h.owner && h.cd <= 0 && Math.hypot(s.x - h.x, s.y - h.y) < s.r + 16) equipRelic(s, st);

    if (s.has) {
      if ((s.team === 'r' ? bc : rc) < 5) s.hp = 0; else s.hp -= s.max * st.burn;
      h.x = s.x; h.y = s.y - s.r - 12;
      if ((s.type === 'healer' || h.form === 'STAFF') && timer % 30 === 0) {
        spark(s.x, s.y, '#58d68d', 10);
        soldiers.forEach(a => { if (a.team === s.team && Math.hypot(a.x - s.x, a.y - s.y) < 115) a.hp = Math.min(a.max, a.hp + 14); });
      }
      if (h.form === 'BIKINI' && timer % 45 === 0) {
        spark(s.x, s.y, '#ff69b4', 12);
        soldiers.forEach(o => { if (o.team !== s.team && Math.hypot(o.x - s.x, o.y - s.y) < 130) o.stun = 25; });
      }
    }

    const targ = chooseTarget(s, soldiers, h);
    if (targ && !s.inReach(targ)) {
      const drift = drunkTimer[s.team] > 0 ? Math.sin(timer * 0.25 + i) * 2.2 : 0;
      s.moveToward(targ, h.owner, drift);
    } else if (targ && !targ.isH && s.cd <= 0) {
      combat.attack(s, targ, soldiers, h, drunkTimer);
    }

    if (s.hp <= 0) {
      dropLoot(s.x, s.y);
      if (s.type === 'berserker') mythicKilled[s.team] = true;
      if (s.has) { h.owner = null; h.y = s.y; h.cd = 90; h.form = forms[Math.floor(Math.random() * forms.length)]; spark(s.x, s.y, '#fff', 30); }
      if (s.team === 'r') { combat.stats.bKills++; combat.totalScore.b += 25; side === 'b' ? souls += 2 : npcSouls += 2; }
      else { combat.stats.rKills++; combat.totalScore.r += 25; side === 'r' ? souls += 2 : npcSouls += 2; }
      soldiers.splice(i, 1);
    }
  }
  separateUnits();
}

function startTurn() {
  if (phase !== 'plan') return;
  playSfx('horn'); combat.startTurn();
  phase = 'battle'; timer = 660; syncHud();
}

function endTurn() {
  if (phase !== 'battle') return;
  phase = 'report';
  const rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;
  setText('rep-rdmg', Math.round(combat.stats.rDmg)); setText('rep-rkills', combat.stats.rKills); setText('rep-rsurv', rc);
  setText('rep-bdmg', Math.round(combat.stats.bDmg)); setText('rep-bkills', combat.stats.bKills); setText('rep-bsurv', bc);
  const end = VictoryMod.checkEndCondition(rc, bc);
  const titleEl = $('rep-title');
  if (end.over) {
    gameOver = true;
    const won = end.winner === side;
    if (titleEl) {
      titleEl.innerText = end.winner ? (won ? 'VITÓRIA GLORIOSA!' : 'DERROTA!') : 'EMPATE TOTAL!';
      titleEl.style.color = end.winner ? (won ? '#58d68d' : '#ec7063') : '#d4af37';
    }
    setText('rep-note', end.reason);
    setText('rep-btn', 'JOGAR NOVAMENTE');
  } else {
    const w = VictoryMod.turnWinner(), l = w === 'r' ? 'b' : (w === 'b' ? 'r' : null);
    if (titleEl) {
      titleEl.innerText = w ? `TURNO ${turn} — ${NAMES[w].toUpperCase()}` : `TURNO ${turn} — EMPATE`;
      titleEl.style.color = w === 'r' ? '#e74c3c' : (w === 'b' ? '#3498db' : '#d4af37');
    }
    setText('rep-note', `+15 Almas para ambos.${l ? ` ${NAMES[l]} ganha +1 Provisão.` : ''}`);
    setText('rep-btn', `AVANÇAR PARA TURNO ${turn + 1}`);
  }
  if ($('report-modal')) $('report-modal').style.display = 'flex';
  syncHud();
}

function closeReport() {
  if ($('report-modal')) $('report-modal').style.display = 'none';
  if (gameOver) {
    soldiers = []; combat.projectiles.length = 0; items = []; parts = []; texts = [];
    turn = 1; souls = 30; npcSouls = 30; supply = 10; maxSup = 10; npcSup = 10;
    combat.startTurn();
    combat.totalScore = { r: 0, b: 0 }; relicHold = { r: 0, b: 0 };
    drunkTimer = { r: 0, b: 0 }; mythicLastTurn = { r: -99, b: -99 }; mythicKilled = { r: false, b: false };
    m.r = { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 };
    m.b = { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 };
    h = { x: MX, y: MY, owner: null, t: 0, cd: 0, form: 'HAMMER' }; gameOver = false;
  } else {
    const w = VictoryMod.turnWinner(), l = w === 'r' ? 'b' : (w === 'b' ? 'r' : null);
    turn++; souls += 15; npcSouls += 15; supply = maxSup + (l === side ? 1 : 0);
    if (!h.owner) { h.x = MX; h.y = MY; h.cd = 0; }
    const foe = side === 'r' ? 'b' : 'r', saved = npcSup;
    if (l === foe) npcSup += 1;
    phase = 'plan'; npcTurn(foe); spawnSmartNpcArmy(foe); npcSup = saved; syncHud(); return;
  }
  phase = 'plan'; const foe = side === 'r' ? 'b' : 'r'; npcTurn(foe); spawnSmartNpcArmy(foe); syncHud();
}

function syncHud() {
  const rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;
  setText('tn', turn);
  setText('ph', phase === 'plan' ? 'MOBILIZAR' : (phase === 'battle' ? `BATALHA (${Math.ceil(timer / 60)}s)` : 'CRÓNICA'));
  setText('s', souls); setText('dp', supply); setText('rc', rc); setText('bc', bc);
  setText('rform', h.form); setText('rhold', `${relicHold.r}/${relicHold.b}`);
  const ready = canMythic(side), wait = 10 - (turn - mythicLastTurn[side]), cdEl = $('mythic-cd');
  if (cdEl) {
    cdEl.innerText = ready ? 'Pronto! (1 / 10 Turnos)' : `Recarrega em ${wait} turno(s)`;
    cdEl.className = ready ? 'g' : 'r';
  }
  const lk = phase !== 'plan';
  if ($('win-mode-hud')) $('win-mode-hud').disabled = lk;
  for (const [id, choice] of Object.entries(edicts)) {
    $('b' + id).disabled = lk || souls < choice.cost;
  }
  if ($('tbtn')) $('tbtn').disabled = lk;
  Object.keys(CLASSES).forEach(u => {
    const btn = $('u-' + u);
    if (btn) btn.disabled = lk || supply < CLASSES[u].cost || (u === 'berserker' && !ready);
  });
}

const outlines = [
  { active: unit => unit.stun > 0, color: '#76d7ea', width: 2.5 },
  { active: unit => unit.has, color: '#f5c242', width: 3 },
  { active: unit => drunkTimer[unit.team] > 0, color: '#9b59b6', width: 2 },
  { active: unit => unit.buffed, color: '#f0e6d2', width: 1.5 },
];

function render() {
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(MX, 10); ctx.lineTo(MX, H - 10); ctx.arc(MX, MY, 65, 0, Math.PI * 2); ctx.stroke();
  if (phase === 'plan') {
    const zx = side === 'r' ? 10 : W - 375;
    ctx.fillStyle = side === 'r' ? 'rgba(231, 76, 60, 0.15)' : 'rgba(52, 152, 219, 0.15)'; ctx.fillRect(zx, 10, 365, H - 20);
    ctx.strokeStyle = side === 'r' ? '#e74c3c' : '#3498db'; ctx.strokeRect(zx, 10, 365, H - 20);
    ctx.fillStyle = '#f0e6d2'; ctx.font = 'bold 12px Georgia'; ctx.fillText('CLICA AQUI PARA MOBILIZAR: ' + getDisplayName(side, selType).toUpperCase(), zx + 35, 28);
  }
  items.forEach(it => {
    if (it.life < 90 && Math.floor(it.life / 8) % 2 === 0) return;
    ctx.fillStyle = it.col; ctx.beginPath(); ctx.arc(it.x, it.y, it.kind === 'tinto' ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText(it.lbl, it.x, it.y - 11); ctx.textAlign = 'left';
  });
  soldiers.forEach(s => {
    if (s.type === 'buffer') { ctx.beginPath(); ctx.arc(s.x, s.y, s.has ? 170 : 105, 0, Math.PI * 2); ctx.fillStyle = 'rgba(212, 175, 55, 0.07)'; ctx.fill(); }
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fillStyle = s.team === 'r' ? '#c0392b' : '#2980b9'; ctx.fill();
    const outline = outlines.find(style => style.active(s));
    if (outline) {
      ctx.strokeStyle = outline.color;
      ctx.lineWidth = outline.width;
      ctx.stroke();
    }

    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText(s.tag, s.x, s.y + 3.5); ctx.textAlign = 'left';
    ctx.fillStyle = '#000'; ctx.fillRect(s.x - 11, s.y - s.r - 8, 22, 4);
    ctx.fillStyle = '#58d68d'; ctx.fillRect(s.x - 11, s.y - s.r - 8, 22 * Math.max(0, s.hp / s.max), 4);
  });
  combat.projectiles.forEach(p => { ctx.fillStyle = p.heal ? '#58d68d' : (p.splash ? '#f5c242' : '#fff'); ctx.beginPath(); ctx.arc(p.x, p.y, p.splash ? 5 : 3, 0, Math.PI * 2); ctx.fill(); });
  h.t += 0.08; ctx.save(); ctx.translate(h.x, h.y); ctx.globalAlpha = h.cd > 0 ? 0.45 : 1;
  ctx.beginPath(); ctx.arc(0, 0, 18 + Math.sin(h.t) * 4, 0, Math.PI * 2); ctx.fillStyle = h.cd > 0 ? 'rgba(255,255,255,0.2)' : 'rgba(212,175,55,0.25)'; ctx.fill();
  ctx.fillStyle = '#8e5a2b'; ctx.strokeStyle = '#f5c242'; ctx.lineWidth = 2;
  relics[h.form].draw(ctx); ctx.restore();
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx; p.y += p.vy; p.l--; ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 3, 3); if (p.l <= 0) parts.splice(i, 1); }
  for (let i = texts.length - 1; i >= 0; i--) {
    const ft = texts[i]; ft.y += ft.vy; ft.life--;
    ctx.save(); ctx.globalAlpha = Math.max(0, ft.life / ft.max); ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = ft.col; ctx.fillText(ft.txt, ft.x, ft.y); ctx.restore();
    if (ft.life <= 0) texts.splice(i, 1);
  }
}

/* === EVENTOS === */
if ($('pick-r')) $('pick-r').addEventListener('click', () => pick('r'));
if ($('pick-b')) $('pick-b').addEventListener('click', () => pick('b'));
if ($('mute-btn')) $('mute-btn').addEventListener('click', () => setText('mute-btn', toggleSound() ? '?? Som: ON' : '?? Som: OFF'));
if ($('tbtn')) $('tbtn').addEventListener('click', startTurn);
if ($('rep-btn')) $('rep-btn').addEventListener('click', closeReport);
if ($('win-mode-hud')) $('win-mode-hud').addEventListener('change', e => setWinMode(e.target.value));
if ($('win-mode-start')) $('win-mode-start').addEventListener('change', e => setWinMode(e.target.value));

Object.keys(CLASSES).forEach(u => {
  const btn = $('u-' + u);
  if (btn) btn.addEventListener('click', () => selUnit(u));
});
for (const [id, choice] of Object.entries(edicts)) {
  $('b' + id).addEventListener('click', () => edict(side, choice));
}
const canvasPt = e => {
  const r = c.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
};
c.addEventListener('click', e => {
  if (phase !== 'plan') return;
  const cost = CLASSES[selType].cost;
  if (supply < cost || (selType === 'berserker' && !canMythic(side))) return;
  const { x, y } = canvasPt(e);
  const okX = side === 'r' ? (x >= 10 && x <= 375) : (x >= W - 375 && x <= W - 10);
  if (okX && y >= 10 && y <= H - 10) {
    soldiers.push(new Unit(side, selType, x, y, m[side], H)); supply -= cost; playSfx('deploy');
    if (selType === 'berserker') { mythicLastTurn[side] = turn; selUnit('soldier'); }
    spark(x, y, side === 'r' ? '#e74c3c' : '#3498db', 12); syncHud();
  }
});
c.addEventListener('contextmenu', e => {
  e.preventDefault();
  if (phase !== 'plan') return;
  const { x, y } = canvasPt(e);
  const idx = soldiers.findIndex(s => s.team === side && Math.hypot(s.x - x, s.y - y) <= s.r + 6);
  if (idx !== -1) {
    const u = soldiers[idx];
    if (u.type === 'berserker' && mythicLastTurn[side] === turn) mythicLastTurn[side] = -99;
    supply = Math.min(maxSup, supply + CLASSES[u.type].cost);
    spark(u.x, u.y, '#f5c242', 10); soldiers.splice(idx, 1); playSfx('deploy'); syncHud();
  }
});
c.addEventListener('mousemove', e => {
  const { x: mx, y: my } = canvasPt(e), tip = $('tip');
  if (!tip) return;
  const u = soldiers.find(s => Math.hypot(s.x - mx, s.y - my) <= s.r + 6);
  if (!u) return (tip.style.display = 'none');
  tip.style.display = 'block'; tip.style.left = (e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
  const col = u.team === 'r' ? '#e74c3c' : '#3498db';
  tip.innerHTML = `<b style="color:${col}">${NAMES[u.team]}</b><br>Tropa: <b>${getDisplayName(u.team, u.type).toUpperCase()}</b>`
    + `<br><span style="color:#b7aa92">${CLASSES[u.type].description}</span>`
    + (u.has ? `<br><b style="color:#f5c242">Empunha: ${h.form}</b>` : '')
    + (drunkTimer[u.team] > 0 ? `<br><b style="color:#bb8fce">🍷 EMBRIAGADO (+40%)</b>` : '')
    + `<br>Vida: ${Math.ceil(u.hp)} / ${Math.round(u.max)} | Dano: ${Math.round(u.dmg)}<br>Vel: ${u.spd.toFixed(1)} | Arm: ${Math.round(u.arm * 100)}%`
    + (u.loot.length ? `<br><span style="color:#f5c242">Itens: ${u.loot.join(', ')}</span>` : '');
});
c.addEventListener('mouseleave', () => { if ($('tip')) $('tip').style.display = 'none'; });

let lastT = performance.now(), acc = 0;
function loop(now = performance.now()) {
  acc += Math.min(100, Math.max(0, now - lastT)); lastT = now;
  let stepped = false;
  while (acc >= FIXED_DT) {
    if (phase === 'battle') {
      const rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;
      updateBattle(rc, bc); combat.updateProjectiles(soldiers, h, drunkTimer); stepped = true;
      const end = VictoryMod.checkEndCondition(rc, bc);
      if (timer <= 0 || (winMode !== 'turn_limit' && end.over && (winMode === 'relic_control' || winMode === 'mythic_hunt'))) { endTurn(); break; }
    }
    acc -= FIXED_DT;
  }
  render();
  if (stepped) syncHud();
  requestAnimationFrame(loop);
}

syncHud();
requestAnimationFrame(loop);
