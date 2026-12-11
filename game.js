const c = document.getElementById('c'), ctx = c.getContext('2d'), $ = id => document.getElementById(id);
const W = c.width || 1100, H = c.height || 430, MID_X = W / 2, MID_Y = H / 2;
const FIXED_DT = 1000 / 60, MAX_FRAME_MS = 100;

let audioCtx = null, soundOn = true, lastSfx = 0;
function toggleSound() {
  soundOn = !soundOn;
  $('mute-btn').innerText = soundOn ? '🔊 Som: ON' : '🔇 Som: OFF';
}
function playSfx(type) {
  if (!soundOn) return;
  let now = performance.now();
  if ((type === 'sword' || type === 'bow') && now - lastSfx < 65) return;
  lastSfx = now;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime, osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.connect(g); g.connect(audioCtx.destination);
    if (type === 'sword') { osc.type = 'triangle'; osc.frequency.setValueAtTime(520, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.09); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); osc.start(t); osc.stop(t + 0.09); }
    else if (type === 'bow') { osc.type = 'sine'; osc.frequency.setValueAtTime(750, t); osc.frequency.exponentialRampToValueAtTime(280, t + 0.08); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08); osc.start(t); osc.stop(t + 0.08); }
    else if (type === 'cannon') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(110, t); osc.frequency.exponentialRampToValueAtTime(28, t + 0.35); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); osc.start(t); osc.stop(t + 0.35); }
    else if (type === 'horn') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(146, t); osc.frequency.linearRampToValueAtTime(220, t + 0.4); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); osc.start(t); osc.stop(t + 0.55); }
    else if (type === 'relic') { osc.type = 'triangle'; osc.frequency.setValueAtTime(440, t); osc.frequency.setValueAtTime(660, t + 0.12); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); osc.start(t); osc.stop(t + 0.4); }
    else if (type === 'tinto') { osc.type = 'sine'; osc.frequency.setValueAtTime(300, t); osc.frequency.exponentialRampToValueAtTime(880, t + 0.25); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); osc.start(t); osc.stop(t + 0.35); }
    else { osc.type = 'sine'; osc.frequency.setValueAtTime(320, t); osc.frequency.exponentialRampToValueAtTime(480, t + 0.07); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); osc.start(t); osc.stop(t + 0.07); }
  } catch (e) {}
}

let side = 'r', phase = 'pick', turn = 1, timer = 0, gameOver = false;
let souls = 30, npcSouls = 30, supply = 10, maxSup = 10, npcSup = 10, selType = 'soldier';
let soldiers = [], projectiles = [], items = [], parts = [], floatTexts = [];
let turnStats = { rDmg: 0, bDmg: 0, rKills: 0, bKills: 0 }, drunkTimer = { r: 0, b: 0 }, mythicLastTurn = { r: -99, b: -99 };
let lastFrameTime = performance.now(), accumulator = 0;

const NAMES = { r: 'Legião do Grande Zé Bolas', b: 'Os Malvados do Café da Vera' };
const MYTHIC_NAMES = { r: 'O Mítico Zé Bolas', b: 'A Quenga Velha, Vera' };
const UNIT_LABELS = { soldier: 'Caralhudo', flanker: 'Colhaozudo', archer: 'Pintelhudo', cannon: 'Canhão', healer: 'Ganzudo', buffer: 'Rabudo', berserker: 'Unidade Mítica' };
const FORMS = ['HAMMER', 'BOW', 'SPEAR', 'SWORD', 'STAFF', 'DAGGER', 'CROSSBOW', 'LEG', 'BIKINI'];
const CLASSES = {
  soldier:   { cost: 1, hp: 850,  dmg: 12, spd: 1.6, rng: 20,  cd: 30, r: 10, tag: 'C' },
  flanker:   { cost: 2, hp: 650,  dmg: 18, spd: 2.5, rng: 20,  cd: 24, r: 9,  tag: 'O' },
  archer:    { cost: 2, hp: 500,  dmg: 13, spd: 1.9, rng: 210, cd: 40, r: 9,  tag: 'P' },
  cannon:    { cost: 2, hp: 1050, dmg: 52, spd: 0.45,rng: 270, cd: 95, r: 13, tag: 'K' },
  healer:    { cost: 3, hp: 650,  dmg: 18, spd: 1.7, rng: 185, cd: 42, r: 10, tag: 'G' },
  buffer:    { cost: 3, hp: 800,  dmg: 8,  spd: 1.6, rng: 20,  cd: 35, r: 11, tag: 'R' },
  berserker: { cost: 8, hp: 4200, dmg: 38, spd: 2.2, rng: 30,  cd: 25, r: 16, tag: '★' }
};
const MAX_MUL = 3.0;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const canSummonMythic = t => (turn - mythicLastTurn[t]) >= 10;
const getDisplayName = (t, type) => type === 'berserker' ? MYTHIC_NAMES[t] : UNIT_LABELS[type];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

let m = {
  r: { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 },
  b: { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 }
};
let h = { x: MID_X, y: MID_Y, owner: null, t: 0, cd: 0, form: 'HAMMER' };

function addFloatText(x, y, txt, col = '#fff') {
  floatTexts.push({ x, y, vy: -0.9, txt, col, life: 42, maxLife: 42 });
}

function pick(s) {
  side = s; phase = 'plan'; playSfx('horn');
  document.documentElement.style.setProperty('--accent', s === 'r' ? '#e74c3c' : '#3498db');
  document.documentElement.style.setProperty('--bg-tint', s === 'r' ? '#1e1210' : '#101822');
  $('mythic-name').innerText = MYTHIC_NAMES[s] + ' (8)';
  if ($('modal')) $('modal').remove();
  let foe = s === 'r' ? 'b' : 'r';
  npcTurn(foe); spawnSmartNpcArmy(foe);
  syncHud();
}

function getCanvasCoords(e) {
  const r = c.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * H
  };
}

c.addEventListener('click', e => {
  if (phase !== 'plan') return;
  let cost = CLASSES[selType].cost;
  if (supply < cost || (selType === 'berserker' && !canSummonMythic(side))) return;
  const { x, y } = getCanvasCoords(e);
  const inZone = side === 'r' ? (x >= 10 && x <= 375) : (x >= W - 375 && x <= W - 10);
  if (inZone && y >= 10 && y <= H - 10) {
    soldiers.push(makeUnit(side, selType, x, y));
    supply -= cost;
    playSfx('deploy');
    if (selType === 'berserker') { mythicLastTurn[side] = turn; selUnit('soldier'); }
    spark(x, y, side === 'r' ? '#e74c3c' : '#3498db', 12);
    syncHud();
  }
});

c.addEventListener('contextmenu', e => {
  e.preventDefault();
  if (phase !== 'plan') return;
  const { x, y } = getCanvasCoords(e);
  const idx = soldiers.findIndex(s => s.team === side && Math.hypot(s.x - x, s.y - y) <= s.r + 6);
  if (idx !== -1) {
    const removed = soldiers[idx];
    if (removed.type === 'berserker' && mythicLastTurn[side] === turn) mythicLastTurn[side] = -99;
    supply = Math.min(maxSup, supply + CLASSES[removed.type].cost);
    spark(removed.x, removed.y, '#f5c242', 10);
    soldiers.splice(idx, 1);
    playSfx('deploy');
    syncHud();
  }
});

c.addEventListener('mousemove', e => {
  const { x: mx, y: my } = getCanvasCoords(e), tip = $('tip');
  let found = soldiers.find(s => Math.hypot(s.x - mx, s.y - my) <= s.r + 6);
  if (found) {
    tip.style.display = 'block';
    tip.style.left = (e.clientX + 14) + 'px';
    tip.style.top = (e.clientY + 14) + 'px';
    let tCol = found.team === 'r' ? '#e74c3c' : '#3498db', uName = getDisplayName(found.team, found.type).toUpperCase();
    let lootTxt = found.loot.length ? '<br><span style="color:#f5c242">Itens: ' + found.loot.join(', ') + '</span>' : '';
    let relicTxt = found.has ? '<br><b style="color:#f5c242">Empunha: ' + h.form + '</b>' : '';
    let drunkTxt = drunkTimer[found.team] > 0 ? '<br><b style="color:#bb8fce">🍷 EMBRIAGADO (+40% Dano)</b>' : '';
    tip.innerHTML = `<b style="color:${tCol}">${NAMES[found.team]}</b><br>Tropa: <b>${uName}</b>${relicTxt}${drunkTxt}<br>Vida: ${Math.ceil(found.hp)} / ${Math.round(found.max)}<br>Dano: ${Math.round(found.dmg)} | Vel: ${found.spd.toFixed(1)}<br>Armadura: ${Math.round(found.arm * 100)}%${lootTxt}`;
  } else {
    tip.style.display = 'none';
  }
});
c.addEventListener('mouseleave', () => { $('tip').style.display = 'none'; });

function selUnit(type) {
  selType = type;
  Object.keys(CLASSES).forEach(u => { $('u-' + u).className = (u === type) ? 'sel' : ''; });
}

function makeUnit(team, type, x, y) {
  let base = CLASSES[type], st = m[team], customTag = type === 'berserker' ? (team === 'r' ? 'ZÉ' : 'VR') : base.tag;
  return {
    team, type, x, y, r: base.r, tag: customTag,
    hp: base.hp * st.hpMul, max: base.hp * st.hpMul,
    dmg: base.dmg * st.dmgMul, spd: base.spd * st.spdMul,
    rng: base.rng, baseCd: base.cd, cd: 0,
    has: false, arm: 0, flankLane: y < MID_Y ? 35 : H - 35,
    buffed: false, loot: [], stun: 0, target: null
  };
}

function spawnSmartNpcArmy(foe) {
  let budget = npcSup, pUnits = soldiers.filter(s => s.team === side);
  let pRanged = pUnits.filter(u => u.type === 'archer' || u.type === 'cannon' || u.type === 'healer').length;
  let pFront = pUnits.filter(u => u.type === 'soldier' || u.type === 'berserker').length;
  const place = type => {
    let isBack = (type === 'archer' || type === 'cannon' || type === 'healer'), isEdge = (type === 'flanker');
    let x = foe === 'r' ? (isBack ? 35 + Math.random() * 120 : 240 + Math.random() * 110) : (isBack ? W - 155 + Math.random() * 120 : W - 350 + Math.random() * 110);
    let y = isEdge ? (Math.random() < 0.5 ? 25 + Math.random() * 45 : H - 70 + Math.random() * 45) : 45 + Math.random() * (H - 90);
    soldiers.push(makeUnit(foe, type, x, y)); budget -= CLASSES[type].cost;
  };
  if (budget >= 8 && canSummonMythic(foe) && Math.random() < 0.75) { place('berserker'); mythicLastTurn[foe] = turn; }
  if (budget >= 3 && Math.random() < 0.55) place('healer');
  if (budget >= 3 && Math.random() < 0.45) place('buffer');
  while (budget > 0) {
    if (budget >= 2 && pRanged >= 2 && Math.random() < 0.5) place('flanker');
    else if (budget >= 2 && pFront >= 3 && Math.random() < 0.5) place('cannon');
    else if (budget >= 2 && Math.random() < 0.4) place('archer');
    else place('soldier');
  }
}

function npcTurn(foe) {
  if (npcSouls < 15) { $('log').innerText = NAMES[foe] + " poupa Almas (" + npcSouls + ") para o próximo assalto."; return; }
  let pRanged = soldiers.filter(s => s.team === side && (s.type === 'archer' || s.type === 'cannon')).length;
  let ch = 1, txt = "ARMADURA TITÂNICA (Rival +35% Vida | Tu ganhas +2 Prov/turno)";
  if (npcSouls >= 25 && !m[foe].wrath && turn >= 2) { ch = 4; txt = "IRA DIVINA (Relíquia Rival +Dano | Queima 2x mais rápido)"; }
  else if (pRanged >= 2 || m[side].hpMul > m[foe].dmgMul) { ch = 2; txt = "FÚRIA FANÁTICA (Rival +25% Vel/Dano | Tu ganhas +30% Vida)"; }
  else if (npcSouls >= 20 && npcSup <= maxSup) { ch = 3; txt = "RECRUTAMENTO (Rival +3 Prov/turno | Tu ganhas +30% Dano)"; }
  edict(foe, ch, { 1: 15, 2: 15, 3: 20, 4: 25 }[ch]);
  $('log').innerText = NAMES[foe].toUpperCase() + " ESCOLHEU: " + txt;
}

function spark(x, y, col, n) {
  for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, l: 20, col });
}

function dropLoot(x, y) {
  if (Math.random() > 0.42 || items.length >= 28) return;
  let roll = Math.random(), item = { x, y, life: 420 };
  if (roll < 0.08) { item.kind = 'tinto'; item.col = '#8e44ad'; item.lbl = '🍷 COPO DE TINTO'; }
  else if (roll < 0.35) { let v = randInt(4, 12); item.kind = 'soul'; item.val = v; item.col = '#fff'; item.lbl = '+' + v + ' Almas'; }
  else if (roll < 0.60) { let v = randInt(35, 95); item.kind = 'heal'; item.val = v; item.col = '#58d68d'; item.lbl = '+' + v + ' Vida'; }
  else if (roll < 0.80) { let v = randInt(4, 14); item.kind = 'dmg'; item.val = v; item.col = '#5dade2'; item.lbl = '+' + v + ' Dano'; }
  else if (roll < 0.93) { let v = +(0.3 + Math.random() * 0.6).toFixed(1); item.kind = 'spd'; item.val = v; item.col = '#5dade2'; item.lbl = '+' + v + ' Vel'; }
  else { let hpV = randInt(70, 160), armV = randInt(15, 35); item.kind = 'aegis'; item.hpVal = hpV; item.armVal = armV / 100; item.col = '#f5c242'; item.lbl = 'Égide +' + hpV + 'HP/' + armV + '%Arm'; }
  items.push(item);
}

function triggerCopoDeTinto(team) {
  playSfx('tinto'); drunkTimer[team] = 480;
  $('log').innerText = "🍷 ESTRILHO NO TASCO! " + NAMES[team].toUpperCase() + " BEBEU O COPO DE TINTO! BÊBADOS INVADEM O CAMPO!";
  const activeCount = soldiers.filter(s => s.team === team).length;
  let toSpawn = clamp(16, 0, Math.max(0, 90 - activeCount));
  for (let i = 0; i < toSpawn; i++) {
    let x = team === 'r' ? 15 + Math.random() * 340 : W - 355 + Math.random() * 340;
    let y = 20 + Math.random() * (H - 40);
    let u = makeUnit(team, 'soldier', x, y);
    u.loot.push('Bêbado de Tinto');
    soldiers.push(u);
  }
  addFloatText(team === 'r' ? 200 : W - 200, 140, '🍷 TINTO!', '#bb8fce');
  spark(team === 'r' ? 200 : W - 200, MID_Y, '#8e44ad', 36);
}

function applyLoot(s, it) {
  if (it.kind === 'tinto') { triggerCopoDeTinto(s.team); return; }
  if (it.kind === 'soul') {
    s.team === side ? souls += it.val : npcSouls += it.val;
    addFloatText(s.x, s.y - 14, it.lbl, '#fff');
  } else if (it.kind === 'heal') {
    s.hp = Math.min(s.max, s.hp + it.val);
    addFloatText(s.x, s.y - 14, it.lbl, '#58d68d');
  } else if (it.kind === 'dmg') {
    s.dmg += it.val;
    addFloatText(s.x, s.y - 14, it.lbl, '#5dade2');
  } else if (it.kind === 'spd') {
    s.spd += it.val;
    addFloatText(s.x, s.y - 14, it.lbl, '#5dade2');
  } else if (it.kind === 'aegis') {
    s.max += it.hpVal; s.hp += it.hpVal; s.arm = Math.min(0.65, s.arm + it.armVal);
    addFloatText(s.x, s.y - 14, 'Égide!', '#f5c242');
  }
  s.loot.push(it.lbl);
  spark(s.x, s.y, it.col, 16);
}

function equipRelic(s, st) {
  playSfx('relic'); s.has = true; h.owner = s; s.r += 5;
  s.max *= (h.form === 'HAMMER' ? 1.9 : 1.55); s.hp = s.max;
  s.dmg *= (st.wrath ? 1.85 : 1.45) * (h.form === 'CROSSBOW' ? 1.35 : 1);
  if (h.form === 'BOW') { s.rng = Math.max(s.rng, 250); s.baseCd = Math.floor(s.baseCd * 0.75); }
  if (h.form === 'SPEAR') s.rng = Math.max(s.rng, 68);
  if (h.form === 'SWORD') { s.baseCd = Math.floor(s.baseCd * 0.65); s.dmg *= 1.2; }
  if (h.form === 'DAGGER' || h.form === 'LEG') s.spd *= 1.45;
  if (h.form === 'BIKINI') s.arm = Math.min(0.75, s.arm + 0.35);
  addFloatText(s.x, s.y - 18, 'RELÍQUIA: ' + h.form, '#f5c242');
  spark(s.x, s.y, '#f5c242', 25);
}

function edict(who, id, cost) {
  if (who === side) { if (phase !== 'plan' || souls < cost) return; souls -= cost; playSfx('deploy'); }
  else { if (npcSouls < cost) return; npcSouls -= cost; }
  let a = m[who], b = m[who === 'r' ? 'b' : 'r'];
  if (id === 1) {
    a.hpMul = Math.min(MAX_MUL, +(a.hpMul + 0.35).toFixed(2));
    if (who === side) npcSup += 2; else { maxSup += 2; supply += 2; }
  }
  if (id === 2) {
    a.spdMul = Math.min(2.2, +(a.spdMul + 0.25).toFixed(2));
    a.dmgMul = Math.min(MAX_MUL, +(a.dmgMul + 0.25).toFixed(2));
    b.hpMul = Math.min(MAX_MUL, +(b.hpMul + 0.30).toFixed(2));
  }
  if (id === 3) {
    if (who === side) { maxSup += 3; supply += 3; } else npcSup += 3;
    b.dmgMul = Math.min(MAX_MUL, +(b.dmgMul + 0.30).toFixed(2));
  }
  if (id === 4) { a.wrath = true; a.burn = Math.min(0.02, +(a.burn * 2).toFixed(5)); }
  syncHud();
}

function startTurn() {
  if (phase !== 'plan') return;
  playSfx('horn');
  turnStats = { rDmg: 0, bDmg: 0, rKills: 0, bKills: 0 };
  phase = 'battle';
  timer = 660;
  syncHud();
}

function getTurnWinner() {
  if (turnStats.rKills !== turnStats.bKills) return turnStats.rKills > turnStats.bKills ? 'r' : 'b';
  if (turnStats.rDmg !== turnStats.bDmg) return turnStats.rDmg > turnStats.bDmg ? 'r' : 'b';
  return null;
}

function endTurn() {
  if (phase !== 'battle') return;
  phase = 'report';
  let rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;
  $('rep-rdmg').innerText = Math.round(turnStats.rDmg); $('rep-rkills').innerText = turnStats.rKills; $('rep-rsurv').innerText = rc;
  $('rep-bdmg').innerText = Math.round(turnStats.bDmg); $('rep-bkills').innerText = turnStats.bKills; $('rep-bsurv').innerText = bc;
  if (rc === 0 || bc === 0) {
    gameOver = true;
    let won = (side === 'r' && bc === 0 && rc > 0) || (side === 'b' && rc === 0 && bc > 0);
    $('rep-title').innerText = won ? "VITÓRIA GLORIOSA! INIMIGO ANIQUILADO!" : (rc === 0 && bc === 0 ? "ANIQUILAÇÃO MÚTUA!" : "DERROTA! O TEU EXÉRCITO CAIU!");
    $('rep-title').style.color = won ? "#58d68d" : "#ec7063";
    $('rep-note').innerText = "A relíquia eterna reclama mais um capítulo de sangue e tinto.";
    $('rep-btn').innerText = "JOGAR NOVAMENTE (MESMA EQUIPA)";
  } else {
    let winner = getTurnWinner(), loser = winner === 'r' ? 'b' : (winner === 'b' ? 'r' : null);
    $('rep-title').innerText = winner ? ("TURNO " + turn + " — VENCEDOR: " + NAMES[winner].toUpperCase() + "!") : ("TURNO " + turn + " — EMPATE SANGRENTO!");
    $('rep-title').style.color = winner === 'r' ? "#e74c3c" : (winner === 'b' ? "#3498db" : "#d4af37");
    $('rep-note').innerText = "Sobreviventes mantidos! +15 Almas para ambos." + (loser ? " " + NAMES[loser] + " perdeu e ganha +1 Provisão!" : "");
    $('rep-btn').innerText = "AVANÇAR PARA TURNO " + (turn + 1);
  }
  $('report-modal').style.display = 'flex';
  syncHud();
}

function closeReport() {
  if (gameOver) {
    soldiers = []; projectiles = []; items = []; parts = []; floatTexts = [];
    turn = 1; souls = 30; npcSouls = 30; supply = 10; maxSup = 10; npcSup = 10;
    drunkTimer = { r: 0, b: 0 }; mythicLastTurn = { r: -99, b: -99 };
    m.r = { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 };
    m.b = { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 };
    h = { x: MID_X, y: MID_Y, owner: null, t: 0, cd: 0, form: 'HAMMER' }; gameOver = false;
    $('report-modal').style.display = 'none'; phase = 'plan';
    let foe = side === 'r' ? 'b' : 'r'; npcTurn(foe); spawnSmartNpcArmy(foe);
    syncHud();
    return;
  }
  $('report-modal').style.display = 'none';
  let winner = getTurnWinner(), loser = winner === 'r' ? 'b' : (winner === 'b' ? 'r' : null);
  phase = 'plan'; turn++; souls += 15; npcSouls += 15; supply = maxSup + (loser === side ? 1 : 0);
  if (!h.owner) { h.x = MID_X; h.y = MID_Y; h.cd = 0; }
  let foe = side === 'r' ? 'b' : 'r', savedNpcSup = npcSup;
  if (loser === foe) npcSup += 1;
  npcTurn(foe); spawnSmartNpcArmy(foe); npcSup = savedNpcSup;
  syncHud();
}

function dealDamage(att, targ, amt) {
  let mult = 1 - targ.arm, isCrit = false;
  if (targ.has && targ.type === 'soldier') mult *= 0.65;
  if (targ.has && targ.type === 'berserker') mult *= 1.25;
  if (att && att.has && h.form === 'DAGGER' && Math.random() < 0.30) { amt *= 2.5; isCrit = true; }
  if (att && att.has && h.form === 'LEG') targ.stun = 35;
  if (att && drunkTimer[att.team] > 0) amt *= 1.40;
  let final = amt * Math.max(0.2, mult);
  targ.hp -= final;
  if (att) att.team === 'r' ? turnStats.rDmg += final : turnStats.bDmg += final;
  if (att && att.has && att.type === 'berserker') att.hp = Math.min(att.max, att.hp + final * 0.08);
  if (final >= 8 || isCrit) {
    addFloatText(targ.x + (Math.random() - 0.5) * 14, targ.y - targ.r - 8, (isCrit ? '⚡' : '-') + Math.round(final), isCrit ? '#f5c242' : '#ff8a80');
  }
}

function applyUnitSeparation() {
  for (let i = 0; i < soldiers.length; i++) {
    const a = soldiers[i];
    for (let j = i + 1; j < soldiers.length; j++) {
      const b = soldiers[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = (a.r + b.r) * 0.92;
      if (dist > 0.001 && dist < minDist) {
        const push = (minDist - dist) * 0.25;
        const nx = dx / dist, ny = dy / dist;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
    a.x = clamp(a.x, a.r + 2, W - a.r - 2);
    a.y = clamp(a.y, a.r + 2, H - a.r - 2);
  }
}

function updateBattle(rc, bc) {
  timer--; if (h.cd > 0) h.cd--;
  if (drunkTimer.r > 0) drunkTimer.r--; if (drunkTimer.b > 0) drunkTimer.b--;
  if (rc === 0 || bc === 0) timer = 0;

  for (let j = items.length - 1; j >= 0; j--) {
    items[j].life--;
    if (items[j].life <= 0) items.splice(j, 1);
  }

  for (let s of soldiers) s.buffed = false;
  for (let b of soldiers) if (b.type === 'buffer') {
    let rad = b.has ? 170 : 105;
    for (let a of soldiers) if (a !== b && a.team === b.team && Math.hypot(a.x - b.x, a.y - b.y) < rad) a.buffed = true;
  }

  for (let i = soldiers.length - 1; i >= 0; i--) {
    let s = soldiers.at(i), st = m[s.team];
    if (s.cd > 0) s.cd--;
    if (s.stun > 0) { s.stun--; continue; }

    for (let j = items.length - 1; j >= 0; j--) {
      let it = items.at(j);
      if (Math.hypot(s.x - it.x, s.y - it.y) < s.r + 10) { applyLoot(s, it); items.splice(j, 1); }
    }
    if (!h.owner && h.cd <= 0 && Math.hypot(s.x - h.x, s.y - h.y) < s.r + 16) equipRelic(s, st);

    if (s.has) {
      if ((s.team === 'r' ? bc : rc) < 5) s.hp = 0; else s.hp -= s.max * st.burn;
      h.x = s.x; h.y = s.y - s.r - 12;
      if ((s.type === 'healer' || h.form === 'STAFF') && timer % 30 === 0) {
        spark(s.x, s.y, '#58d68d', 10);
        for (let a of soldiers) if (a.team === s.team && Math.hypot(a.x - s.x, a.y - s.y) < 115) a.hp = Math.min(a.max, a.hp + 14);
      }
      if (h.form === 'BIKINI' && timer % 45 === 0) {
        spark(s.x, s.y, '#ff69b4', 12);
        for (let o of soldiers) if (o.team !== s.team && Math.hypot(o.x - s.x, o.y - s.y) < 130) o.stun = 25;
      }
    }

    let targ = null, min = 9999, healingMode = false;
    if (s.type === 'healer') {
      for (let a of soldiers) if (a !== s && a.team === s.team && a.hp < a.max) {
        let d = Math.hypot(a.x - s.x, a.y - s.y);
        if (d < min) { min = d; targ = a; healingMode = true; }
      }
    }
    if (!targ && !h.owner && h.cd <= 0 && s.type !== 'cannon' && s.type !== 'healer') {
      targ = { x: h.x, y: h.y, isH: true, r: 10 };
    }
    if (!targ) {
      const keepCurrent = s.target && s.target.hp > 0 && soldiers.includes(s.target) && Math.hypot(s.target.x - s.x, s.target.y - s.y) <= s.rng + s.target.r + 50;
      if (keepCurrent && !s.target.has) {
        targ = s.target;
      } else {
        for (let o of soldiers) if (o.team !== s.team) {
          let d = Math.hypot(o.x - s.x, o.y - s.y);
          if (o.has && d < 250) d *= 0.45;
          if (s.type === 'flanker' && (o.type === 'archer' || o.type === 'cannon' || o.type === 'healer')) d *= 0.55;
          if (d < min) { min = d; targ = o; }
        }
        if (targ && !targ.isH) s.target = targ;
      }
    }

    if (targ) {
      let moveX = targ.x, moveY = targ.y;
      if (s.type === 'flanker' && !targ.isH && Math.abs(targ.x - s.x) > 160) moveY = s.flankLane;
      let dx = moveX - s.x, dy = moveY - s.y, d = Math.hypot(dx, dy) || 1, reach = targ.isH ? (s.r + 10) : (s.rng + targ.r);
      let curSpd = s.spd * (s.buffed ? (h.owner && h.owner.type === 'buffer' ? 1.5 : 1.25) : 1);
      if (Math.hypot(targ.x - s.x, targ.y - s.y) > reach) {
        s.x += (dx / d) * curSpd;
        s.y += (dy / d) * curSpd + (drunkTimer[s.team] > 0 ? Math.sin(timer * 0.25 + i) * 2.2 : 0);
      } else if (!targ.isH && s.cd <= 0) {
        s.cd = s.type === 'berserker' ? Math.max(8, Math.floor(s.baseCd * (1 - (1 - s.hp / s.max) * 0.72))) : s.baseCd;
        let curDmg = s.dmg * (s.buffed ? (h.owner && h.owner.type === 'buffer' ? 1.6 : 1.3) : 1);
        if (healingMode) {
          playSfx('bow');
          let distT = Math.hypot(targ.x - s.x, targ.y - s.y) || 1;
          projectiles.push({ team: s.team, owner: s, targetRef: targ, x: s.x, y: s.y, vx: ((targ.x - s.x) / distT) * 7, vy: ((targ.y - s.y) / distT) * 7, dmg: curDmg, heal: true, life: 60 });
        } else if (s.rng > 75) {
          playSfx(s.type === 'cannon' ? 'cannon' : 'bow');
          let shots = (s.has && (s.type === 'archer' || h.form === 'BOW')) ? [-0.15, 0, 0.15] : [0];
          let ang0 = Math.atan2(targ.y - s.y, targ.x - s.x);
          for (let ang of shots) {
            projectiles.push({ team: s.team, owner: s, x: s.x, y: s.y, vx: Math.cos(ang0 + ang) * (s.type === 'cannon' ? 4.8 : 7.5), vy: Math.sin(ang0 + ang) * (s.type === 'cannon' ? 4.8 : 7.5), dmg: curDmg, splash: (s.has && s.type === 'cannon'), life: 75 });
          }
        } else {
          playSfx('sword');
          let hitDmg = (s.has && s.type === 'flanker') ? curDmg * 2.2 : curDmg;
          dealDamage(s, targ, hitDmg);
          if (s.type === 'berserker' || (s.has && (h.form === 'SPEAR' || h.form === 'HAMMER'))) {
            for (let cl of soldiers) if (cl !== targ && cl.team !== s.team && Math.hypot(cl.x - s.x, cl.y - s.y) < 55) dealDamage(s, cl, hitDmg * 0.6);
          }
          spark(targ.x, targ.y, s.team === 'r' ? '#e74c3c' : '#3498db', 6);
        }
      }
    }

    if (s.hp <= 0) {
      dropLoot(s.x, s.y);
      if (s.has) { h.owner = null; h.y = s.y; h.cd = 90; h.form = FORMS.at(Math.floor(Math.random() * FORMS.length)); spark(s.x, s.y, '#fff', 30); }
      if (s.team === 'r') { turnStats.bKills++; side === 'b' ? souls += 2 : npcSouls += 2; }
      else { turnStats.rKills++; side === 'r' ? souls += 2 : npcSouls += 2; }
      soldiers.splice(i, 1);
    }
  }

  applyUnitSeparation();
}

function updateProjectiles() {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    let p = projectiles.at(i); p.x += p.vx; p.y += p.vy; p.life--;
    let hit = false;
    for (let o of soldiers) {
      const validTarget = p.heal
        ? (o.team === p.team && o !== p.owner && o.hp < o.max && (!p.targetRef || o === p.targetRef))
        : (o.team !== p.team);
      if (validTarget && Math.hypot(o.x - p.x, o.y - p.y) < o.r + 6) {
        hit = true;
        if (p.heal) {
          const healed = Math.min(o.max - o.hp, p.dmg);
          o.hp += healed;
          if (healed > 0) addFloatText(o.x, o.y - 12, '+' + Math.round(healed), '#58d68d');
          spark(o.x, o.y, '#58d68d', 6);
        } else {
          dealDamage(p.owner, o, p.dmg);
          if (p.splash) {
            playSfx('cannon'); spark(p.x, p.y, '#f5c242', 18);
            for (let sp of soldiers) if (sp !== o && sp.team !== p.team && Math.hypot(sp.x - p.x, sp.y - p.y) < 85) dealDamage(p.owner, sp, p.dmg * 0.7);
          } else spark(p.x, p.y, '#fff', 4);
        }
        break;
      }
    }
    if (hit || p.life <= 0) projectiles.splice(i, 1);
  }
}

function drawRelicShape() {
  ctx.fillStyle = '#8e5a2b'; ctx.strokeStyle = '#f5c242'; ctx.lineWidth = 2;
  if (h.form === 'HAMMER') { ctx.fillRect(-2, -5, 4, 22); ctx.fillStyle = '#f5c242'; ctx.fillRect(-10, -12, 20, 10); }
  else if (h.form === 'BOW') { ctx.beginPath(); ctx.arc(-4, 0, 14, -1.3, 1.3); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-1, -13); ctx.lineTo(-1, 13); ctx.stroke(); }
  else if (h.form === 'SPEAR') { ctx.fillRect(-1.5, -14, 3, 30); ctx.fillStyle = '#f5c242'; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(5, -12); ctx.lineTo(-5, -12); ctx.fill(); }
  else if (h.form === 'SWORD') { ctx.fillStyle = '#f5c242'; ctx.fillRect(-3, -16, 6, 22); ctx.fillRect(-9, 5, 18, 3); ctx.fillStyle = '#8e5a2b'; ctx.fillRect(-2, 8, 4, 8); }
  else if (h.form === 'STAFF') { ctx.fillRect(-2, -12, 4, 28); ctx.fillStyle = '#58d68d'; ctx.beginPath(); ctx.arc(0, -14, 6, 0, Math.PI * 2); ctx.fill(); }
  else if (h.form === 'DAGGER') { ctx.fillStyle = '#f5c242'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(4, 2); ctx.lineTo(-4, 2); ctx.fill(); ctx.fillStyle = '#8e5a2b'; ctx.fillRect(-2, 2, 4, 7); }
  else if (h.form === 'CROSSBOW') { ctx.fillRect(-2, -10, 4, 22); ctx.beginPath(); ctx.arc(0, -4, 12, Math.PI, 0); ctx.stroke(); }
  else if (h.form === 'LEG') { ctx.fillStyle = '#e0ac69'; ctx.fillRect(-4, -12, 8, 18); ctx.fillRect(-4, 4, 14, 6); }
  else if (h.form === 'BIKINI') { ctx.fillStyle = '#ff69b4'; ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-2, -6); ctx.lineTo(-5.5, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(9, -6); ctx.lineTo(5.5, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineTo(0, 12); ctx.fill(); }
}

function syncHud() {
  let rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;
  $('tn').innerText = turn;
  $('ph').innerText = phase === 'plan' ? 'MOBILIZAR' : (phase === 'battle' ? 'BATALHA (' + Math.ceil(timer / 60) + 's)' : 'CRÓNICA');
  $('s').innerText = souls; $('dp').innerText = supply; $('rc').innerText = rc; $('bc').innerText = bc; $('rform').innerText = h.form;
  let mythicReady = canSummonMythic(side), waitTurns = 10 - (turn - mythicLastTurn[side]);
  $('mythic-cd').innerText = mythicReady ? 'Pronto! (1 / 10 Turnos)' : ('Recarrega em ' + waitTurns + ' turno(s)');
  $('mythic-cd').className = mythicReady ? 'g' : 'r';
  const lk = phase !== 'plan';
  $('b1').disabled = lk || souls < 15; $('b2').disabled = lk || souls < 15; $('b3').disabled = lk || souls < 20; $('b4').disabled = lk || souls < 25; $('tbtn').disabled = lk;
  Object.keys(CLASSES).forEach(u => { $('u-' + u).disabled = lk || supply < CLASSES[u].cost || (u === 'berserker' && !mythicReady); });
}

function render() {
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(MID_X, 10); ctx.lineTo(MID_X, H - 10); ctx.stroke();
  ctx.beginPath(); ctx.arc(MID_X, MID_Y, 65, 0, Math.PI * 2); ctx.stroke();

  if (phase === 'plan') {
    let zx = side === 'r' ? 10 : W - 375;
    ctx.fillStyle = side === 'r' ? 'rgba(231, 76, 60, 0.15)' : 'rgba(52, 152, 219, 0.15)'; ctx.fillRect(zx, 10, 365, H - 20);
    ctx.strokeStyle = side === 'r' ? '#e74c3c' : '#3498db'; ctx.strokeRect(zx, 10, 365, H - 20);
    ctx.fillStyle = '#f0e6d2'; ctx.font = 'bold 12px Georgia'; ctx.fillText('CLICA AQUI PARA MOBILIZAR: ' + getDisplayName(side, selType).toUpperCase(), zx + 35, 28);
  }

  for (let it of items) {
    if (it.life < 90 && Math.floor(it.life / 8) % 2 === 0) continue;
    ctx.fillStyle = it.col; ctx.beginPath(); ctx.arc(it.x, it.y, it.kind === 'tinto' ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText(it.lbl, it.x, it.y - 11); ctx.textAlign = 'left';
  }

  for (let s of soldiers) {
    if (s.type === 'buffer') { ctx.beginPath(); ctx.arc(s.x, s.y, s.has ? 170 : 105, 0, Math.PI * 2); ctx.fillStyle = 'rgba(212, 175, 55, 0.07)'; ctx.fill(); }
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fillStyle = s.team === 'r' ? '#c0392b' : '#2980b9'; ctx.fill();
    if (s.stun > 0) { ctx.strokeStyle = '#76d7ea'; ctx.lineWidth = 2.5; ctx.stroke(); }
    else if (s.has) { ctx.strokeStyle = '#f5c242'; ctx.lineWidth = 3; ctx.stroke(); }
    else if (drunkTimer[s.team] > 0) { ctx.strokeStyle = '#9b59b6'; ctx.lineWidth = 2; ctx.stroke(); }
    else if (s.buffed) { ctx.strokeStyle = '#f0e6d2'; ctx.lineWidth = 1.5; ctx.stroke(); }

    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText(s.tag, s.x, s.y + 3.5); ctx.textAlign = 'left';
    ctx.fillStyle = '#000'; ctx.fillRect(s.x - 11, s.y - s.r - 8, 22, 4);
    ctx.fillStyle = '#58d68d'; ctx.fillRect(s.x - 11, s.y - s.r - 8, 22 * Math.max(0, s.hp / s.max), 4);
  }

  for (let p of projectiles) {
    ctx.fillStyle = p.heal ? '#58d68d' : (p.splash ? '#f5c242' : '#fff');
    ctx.beginPath(); ctx.arc(p.x, p.y, p.splash ? 5 : 3, 0, Math.PI * 2); ctx.fill();
  }

  h.t += 0.08; ctx.save(); ctx.translate(h.x, h.y); ctx.globalAlpha = h.cd > 0 ? 0.45 : 1;
  ctx.beginPath(); ctx.arc(0, 0, 18 + Math.sin(h.t) * 4, 0, Math.PI * 2);
  ctx.fillStyle = h.cd > 0 ? 'rgba(255,255,255,0.2)' : 'rgba(212,175,55,0.25)'; ctx.fill();
  drawRelicShape(); ctx.restore();

  for (let i = parts.length - 1; i >= 0; i--) {
    let p = parts.at(i); p.x += p.vx; p.y += p.vy; p.l--;
    ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 3, 3);
    if (p.l <= 0) parts.splice(i, 1);
  }

  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts[i];
    ft.y += ft.vy; ft.life--;
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = 'bold 11px Georgia';
    ctx.textAlign = 'center';
    ctx.fillStyle = ft.col;
    ctx.fillText(ft.txt, ft.x, ft.y);
    ctx.restore();
    if (ft.life <= 0) floatTexts.splice(i, 1);
  }
}

function loop(now = performance.now()) {
  const frameMs = Math.min(MAX_FRAME_MS, Math.max(0, now - lastFrameTime));
  lastFrameTime = now;
  accumulator += frameMs;

  let stepped = false;
  while (accumulator >= FIXED_DT) {
    if (phase === 'battle') {
      let rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;
      updateBattle(rc, bc);
      updateProjectiles();
      stepped = true;
      if (timer <= 0) { endTurn(); break; }
    }
    accumulator -= FIXED_DT;
  }

  render();
  if (stepped) syncHud();
  requestAnimationFrame(loop);
}

syncHud();
requestAnimationFrame(loop);
