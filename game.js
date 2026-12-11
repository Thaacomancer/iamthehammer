  <div id="top">
    <span style="color: var(--accent); font-weight: bold; font-size: 15px;">TURNO <b id="tn">1</b> | <span id="ph" style="color: #58d68d;">MOBILIZAR</span></span>
    <div id="hud">
      <div class="res-box">
        <span class="res-lbl">ALMAS (ÉDITOS)</span>
        <span id="s" class="res-val" style="color: #f5c242;">30</span>
      </div>
      <div style="width: 1px; height: 32px; background: #5c4938;"></div>
      <div class="res-box">
        <span class="res-lbl">PROVISÕES (TROPAS)</span>
        <span id="dp" class="res-val" style="color: #58d68d;">10</span>
      </div>
      <div style="width: 1px; height: 32px; background: #5c4938;"></div>
      <div class="res-box">
        <span class="res-lbl">RELÍQUIA</span>
        <span id="rform" class="res-val" style="font-size: 17px; color: #f5c242;">HAMMER</span>
      </div>
      <div style="width: 1px; height: 32px; background: #5c4938;"></div>
      <div class="res-box">
        <span class="res-lbl">VIVOS</span>
        <span class="res-val" style="font-size: 19px;"><b id="rc" style="color: #e74c3c;">0</b> : <b id="bc" style="color: #3498db;">0</b></span>
      </div>
    </div>
    <span id="faction-badge" style="font-size: 12px; font-weight: bold; color: var(--accent);">Passa o rato nas tropas</span>
  </div>

  <div id="log">Os comandantes preparam as hostes...</div>

  <div id="roster" class="bar">
    <button type="button" id="u-soldier" class="sel" onclick="selUnit('soldier')">
      <b>Caralhudo (1 Prov)</b>
      <span class="g">Infantaria Equilibrada</span>
      <span class="y">Relíquia: -35% Dano Sof.</span>
    </button>
    <button type="button" id="u-flanker" onclick="selUnit('flanker')">
      <b>Colhaozudo (2 Prov)</b>
      <span class="g">Ataca Retaguarda</span>
      <span class="y">Relíquia: Crítico 2.2x</span>
    </button>
    <button type="button" id="u-archer" onclick="selUnit('archer')">
      <b>Pintelhudo (2 Prov)</b>
      <span class="g">Rajada à Distância</span>
      <span class="y">Relíquia: Flecha Tripla</span>
    </button>
    <button type="button" id="u-cannon" onclick="selUnit('cannon')">
      <b>Canhão (2 Prov)</b>
      <span class="g">Lento, Dano Massivo</span>
      <span class="y">Relíquia: Explosão Área</span>
    </button>
    <button type="button" id="u-healer" onclick="selUnit('healer')">
      <b>Ganzudo (3 Prov)</b>
      <span class="g">Cura Aliados Feridos</span>
      <span class="y">Relíquia: Pulso de Cura</span>
    </button>
    <button type="button" id="u-buffer" onclick="selUnit('buffer')">
      <b>Rabudo (3 Prov)</b>
      <span class="g">Aura +30% Dano/Vel</span>
      <span class="y">Relíquia: Mega Aura +60%</span>
    </button>
    <button type="button" id="u-berserker" style="width: 185px;" onclick="selUnit('berserker')">
      <b id="mythic-name">O Mítico Zé Bolas (8)</b>
      <span id="mythic-cd" class="g">Mítico (1 / 10 Turnos)</span>
      <span class="y">Relíquia: 8% Roubo Vida</span>
    </button>
  </div>

  <canvas id="c" width="1100" height="430"></canvas>

  <div id="ui" class="bar">
    <button type="button" id="b1" class="edict-btn" onclick="edict(side, 1, 15)">
      <b>Armadura Titânica (15)</b>
      <span class="g">+35% Vida Aliada</span>
      <span class="r">- Rival +2 Prov/Turno</span>
    </button>
    <button type="button" id="b2" class="edict-btn" onclick="edict(side, 2, 15)">
      <b>Fúria Fanática (15)</b>
      <span class="g">+25% Vel & Dano Aliado</span>
      <span class="r">- Rival +30% Vida</span>
    </button>
    <button type="button" id="b3" class="edict-btn" onclick="edict(side, 3, 20)">
      <b>Recrutamento (20)</b>
      <span class="g">+3 Provisões/Turno</span>
      <span class="r">- Rival +30% Dano</span>
    </button>
    <button type="button" id="b4" class="edict-btn" onclick="edict(side, 4, 25)">
      <b>Ira Divina (25)</b>
      <span class="g">+ Dano da Relíquia</span>
      <span class="r">- Relíquia Queima 2x</span>
    </button>
    <button type="button" id="tbtn" onclick="startTurn()">INICIAR BATALHA</button>
  </div>

  <script src="game.js"></script>
</body>
</html>
const c = document.getElementById('c');
const ctx = c.getContext('2d');
const $ = id => document.getElementById(id);

let side = 'r', phase = 'plan', turn = 1, timer = 0, gameOver = false;
let souls = 30, npcSouls = 30, supply = 10, maxSup = 10, npcSup = 10;
let selType = 'soldier';
let soldiers = [], projectiles = [], items = [], parts = [];
let turnStats = { rDmg: 0, bDmg: 0, rKills: 0, bKills: 0 };
let drunkTimer = { r: 0, b: 0 };
let mythicLastTurn = { r: -99, b: -99 };

const NAMES = { r: 'Legião do Grande Zé Bolas', b: 'Os Malvados do Café da Vera' };
const MYTHIC_NAMES = { r: 'O Mítico Zé Bolas', b: 'A Quenga Velha, Vera' };
const UNIT_LABELS = {
  soldier: 'Caralhudo',
  flanker: 'Colhaozudo',
  archer: 'Pintelhudo',
  cannon: 'Canhão',
  healer: 'Ganzudo',
  buffer: 'Rabudo',
  berserker: 'Unidade Mítica'
};

const FORMS = ['HAMMER', 'BOW', 'SPEAR', 'SWORD', 'STAFF', 'DAGGER', 'CROSSBOW', 'LEG', 'BIKINI'];

const CLASSES = {
  soldier:   { cost: 1, hp: 85,  dmg: 12, spd: 1.6, rng: 20,  cd: 30, r: 10, tag: 'C' },
  flanker:   { cost: 2, hp: 65,  dmg: 18, spd: 2.5, rng: 20,  cd: 24, r: 9,  tag: 'O' },
  archer:    { cost: 2, hp: 50,  dmg: 13, spd: 1.9, rng: 210, cd: 40, r: 9,  tag: 'P' },
  cannon:    { cost: 2, hp: 105, dmg: 52, spd: 0.45,rng: 270, cd: 95, r: 13, tag: 'K' },
  healer:    { cost: 3, hp: 65,  dmg: 18, spd: 1.7, rng: 185, cd: 42, r: 10, tag: 'G' },
  buffer:    { cost: 3, hp: 80,  dmg: 8,  spd: 1.6, rng: 20,  cd: 35, r: 11, tag: 'R' },
  berserker: { cost: 8, hp: 420, dmg: 38, spd: 2.2, rng: 30,  cd: 25, r: 16, tag: '★' }
};

let m = {
  r: { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 },
  b: { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 }
};

let h = { x: 550, y: 215, owner: null, t: 0, cd: 0, form: 'HAMMER' };

function canSummonMythic(team) {
  return (turn - mythicLastTurn[team]) >= 10;
}

function getDisplayName(team, type) {
  return type === 'berserker' ? MYTHIC_NAMES[team] : UNIT_LABELS[type];
}

function pick(s) {
  side = s;
  document.documentElement.style.setProperty('--accent', s === 'r' ? '#e74c3c' : '#3498db');
  document.documentElement.style.setProperty('--bg-tint', s === 'r' ? '#1e1210' : '#101822');
  $('faction-badge').innerText = 'Facção: ' + NAMES[s];
  $('mythic-name').innerText = MYTHIC_NAMES[s] + ' (8)';
  if ($('modal')) $('modal').remove();
  let foe = s === 'r' ? 'b' : 'r';
  npcTurn(foe);
  spawnSmartNpcArmy(foe);
}

c.addEventListener('click', e => {
  if (phase !== 'plan') return;
  let cost = CLASSES[selType].cost;
  if (supply < cost) return;
  if (selType === 'berserker' && !canSummonMythic(side)) return;

  const r = c.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const inZone = side === 'r' ? (x >= 10 && x <= 375) : (x >= 725 && x <= 1090);
  if (inZone && y >= 10 && y <= 420) {
    soldiers.push(makeUnit(side, selType, x, y));
    supply -= cost;
    if (selType === 'berserker') {
      mythicLastTurn[side] = turn;
      selUnit('soldier');
    }
    spark(x, y, side === 'r' ? '#e74c3c' : '#3498db', 12);
  }
});

c.addEventListener('mousemove', e => {
  const r = c.getBoundingClientRect();
  const mx = e.clientX - r.left, my = e.clientY - r.top;
  const tip = $('tip');
  let found = null;
  for (let s of soldiers) {
    if (Math.hypot(s.x - mx, s.y - my) <= s.r + 6) { found = s; break; }
  }
  if (found) {
    tip.style.display = 'block';
    tip.style.left = (e.clientX + 14) + 'px';
    tip.style.top = (e.clientY + 14) + 'px';
    let tCol = found.team === 'r' ? '#e74c3c' : '#3498db';
    let uName = getDisplayName(found.team, found.type).toUpperCase();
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
  let base = CLASSES[type], st = m[team];
  let customTag = type === 'berserker' ? (team === 'r' ? 'ZÉ' : 'VR') : base.tag;
  return {
    team, type, x, y, r: base.r, tag: customTag,
    hp: base.hp * st.hpMul, max: base.hp * st.hpMul,
    dmg: base.dmg * st.dmgMul, spd: base.spd * st.spdMul,
    rng: base.rng, baseCd: base.cd, cd: 0, has: false,
    arm: 0, flankLane: y < 215 ? 35 : 395, buffed: false, loot: [], stun: 0
  };
}
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function spawnSmartNpcArmy(foe) {
  let budget = npcSup;
  let pUnits = soldiers.filter(s => s.team === side);
  let pRanged = pUnits.filter(u => u.type === 'archer' || u.type === 'cannon' || u.type === 'healer').length;
  let pFront = pUnits.filter(u => u.type === 'soldier' || u.type === 'berserker').length;

  const place = (type) => {
    let isBack = (type === 'archer' || type === 'cannon' || type === 'healer');
    let isEdge = (type === 'flanker');
    let frontX = foe === 'r' ? 240 + Math.random() * 110 : 750 + Math.random() * 110;
    let backX  = foe === 'r' ? 35 + Math.random() * 120  : 945 + Math.random() * 120;
    let x = isBack ? backX : frontX;
    let y = isEdge ? (Math.random() < 0.5 ? 25 + Math.random() * 45 : 360 + Math.random() * 45) : 45 + Math.random() * 340;
    soldiers.push(makeUnit(foe, type, x, y));
    budget -= CLASSES[type].cost;
  };

  if (budget >= 8 && canSummonMythic(foe) && Math.random() < 0.75) {
    place('berserker');
    mythicLastTurn[foe] = turn;
  }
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
  if (Math.random() > 0.42) return;
  let roll = Math.random();
  let item = { x, y, life: 650 };
  if (roll < 0.08) {
    item.kind = 'tinto'; item.col = '#8e44ad'; item.lbl = '🍷 COPO DE TINTO';
  } else if (roll < 0.35) {
    let val = randInt(4, 12);
    item.kind = 'soul'; item.val = val; item.col = '#fff'; item.lbl = '+' + val + ' Almas';
  } else if (roll < 0.60) {
    let val = randInt(35, 95);
    item.kind = 'heal'; item.val = val; item.col = '#58d68d'; item.lbl = '+' + val + ' Vida';
  } else if (roll < 0.80) {
    let val = randInt(4, 14);
    item.kind = 'dmg'; item.val = val; item.col = '#5dade2'; item.lbl = '+' + val + ' Dano';
  } else if (roll < 0.93) {
    let val = +(0.3 + Math.random() * 0.6).toFixed(1);
    item.kind = 'spd'; item.val = val; item.col = '#5dade2'; item.lbl = '+' + val + ' Vel';
  } else {
    let hpVal = randInt(70, 160), armVal = randInt(15, 35);
    item.kind = 'aegis'; item.hpVal = hpVal; item.armVal = armVal / 100; item.col = '#f5c242';
    item.lbl = 'Égide +' + hpVal + 'HP/' + armVal + '%Arm';
  }
  items.push(item);
}

function triggerCopoDeTinto(team) {
  drunkTimer[team] = 480;
  $('log').innerText = "🍷 ESCÂNDALO NA TABERNA! " + NAMES[team].toUpperCase() + " BEBEU O COPO DE TINTO! HORDAS DE CARALHUDOS BÊBADOS INVADEM O CAMPO!";
  let currentCount = soldiers.filter(s => s.team === team).length;
  let toSpawn = Math.max(0, Math.min(180, 260 - currentCount));
  for (let i = 0; i < toSpawn; i++) {
    let x = team === 'r' ? 15 + Math.random() * 340 : 745 + Math.random() * 340;
    let y = 20 + Math.random() * 390;
    let u = makeUnit(team, 'soldier', x, y);
    u.loot.push('Bêbado de Tinto');
    soldiers.push(u);
  }
  spark(team === 'r' ? 200 : 900, 215, '#8e44ad', 60);
}

function applyLoot(s, it) {
  if (it.kind === 'tinto') { triggerCopoDeTinto(s.team); return; }
  if (it.kind === 'soul') { s.team === side ? souls += it.val : npcSouls += it.val; }
  else if (it.kind === 'heal') { s.hp = Math.min(s.max, s.hp + it.val); }
  else if (it.kind === 'dmg') { s.dmg += it.val; }
  else if (it.kind === 'spd') { s.spd += it.val; }
  else if (it.kind === 'aegis') { s.max += it.hpVal; s.hp += it.hpVal; s.arm = Math.min(0.65, s.arm + it.armVal); }
  s.loot.push(it.lbl);
  spark(s.x, s.y, it.col, 16);
}

function equipRelic(s, st) {
  s.has = true; h.owner = s; s.r += 5;
  s.max *= (h.form === 'HAMMER' ? 1.9 : 1.55); s.hp = s.max;
  s.dmg *= (st.wrath ? 1.85 : 1.45) * (h.form === 'CROSSBOW' ? 1.35 : 1);
  if (h.form === 'BOW') { s.rng = Math.max(s.rng, 250); s.baseCd = Math.floor(s.baseCd * 0.75); }
  if (h.form === 'SPEAR') { s.rng = Math.max(s.rng, 68); }
  if (h.form === 'SWORD') { s.baseCd = Math.floor(s.baseCd * 0.65); s.dmg *= 1.2; }
  if (h.form === 'DAGGER' || h.form === 'LEG') { s.spd *= 1.45; }
  if (h.form === 'BIKINI') { s.arm = Math.min(0.75, s.arm + 0.35); }
  spark(s.x, s.y, '#f5c242', 25);
}
function edict(who, id, cost) {
  if (who === side) { if (phase !== 'plan' || souls < cost) return; souls -= cost; }
  else { if (npcSouls < cost) return; npcSouls -= cost; }
  let a = m[who], b = m[who === 'r' ? 'b' : 'r'];
  if (id === 1) { a.hpMul += 0.35; if (who === side) npcSup += 2; else { maxSup += 2; supply += 2; } }
  if (id === 2) { a.spdMul += 0.25; a.dmgMul += 0.25; b.hpMul += 0.30; }
  if (id === 3) { if (who === side) { maxSup += 3; supply += 3; } else npcSup += 3; b.dmgMul += 0.30; }
  if (id === 4) { a.wrath = true; a.burn *= 2; }
}

function startTurn() {
  if (phase !== 'plan') return;
  turnStats = { rDmg: 0, bDmg: 0, rKills: 0, bKills: 0 };
  phase = 'battle'; timer = 660;
}

function getTurnWinner() {
  if (turnStats.rKills > turnStats.bKills) return 'r';
  if (turnStats.bKills > turnStats.rKills) return 'b';
  if (turnStats.rDmg > turnStats.bDmg) return 'r';
  if (turnStats.bDmg > turnStats.rDmg) return 'b';
  return null;
}

function endTurn() {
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
    let winner = getTurnWinner();
    let loser = winner === 'r' ? 'b' : (winner === 'b' ? 'r' : null);
    if (winner) {
      $('rep-title').innerText = "TURNO " + turn + " — VENCEDOR: " + NAMES[winner].toUpperCase() + "!";
      $('rep-title').style.color = winner === 'r' ? "#e74c3c" : "#3498db";
      $('rep-note').innerText = "Sobreviventes mantidos! +15 Almas para ambos. " + NAMES[loser] + " perdeu o turno e recebe +1 Provisão extra!";
    } else {
      $('rep-title').innerText = "TURNO " + turn + " — EMPATE SANGRENTO!";
      $('rep-title').style.color = "#d4af37";
      $('rep-note').innerText = "Sobreviventes mantidos! +15 Almas para ambos.";
    }
    $('rep-btn').innerText = "AVANÇAR PARA TURNO " + (turn + 1);
  }
  $('report-modal').style.display = 'flex';
}

function closeReport() {
  if (gameOver) {
    let savedSide = side;
    soldiers = []; projectiles = []; items = []; parts = [];
    turn = 1; souls = 30; npcSouls = 30; supply = 10; maxSup = 10; npcSup = 10;
    drunkTimer = { r: 0, b: 0 }; mythicLastTurn = { r: -99, b: -99 };
    m.r = { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 };
    m.b = { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 };
    h = { x: 550, y: 215, owner: null, t: 0, cd: 0, form: 'HAMMER' };
    gameOver = false;
    $('report-modal').style.display = 'none';
    phase = 'plan';
    let foe = savedSide === 'r' ? 'b' : 'r';
    npcTurn(foe);
    spawnSmartNpcArmy(foe);
    return;
  }

  $('report-modal').style.display = 'none';
  let winner = getTurnWinner();
  let loser = winner === 'r' ? 'b' : (winner === 'b' ? 'r' : null);
  phase = 'plan'; turn++; souls += 15; npcSouls += 15;
  supply = maxSup + (loser === side ? 1 : 0);
  let foe = side === 'r' ? 'b' : 'r';
  let savedNpcSup = npcSup;
  if (loser === foe) npcSup += 1;
  npcTurn(foe);
  spawnSmartNpcArmy(foe);
  npcSup = savedNpcSup;
}

function dealDamage(att, targ, amt) {
  let mult = 1 - targ.arm;
  if (targ.has && targ.type === 'soldier') mult *= 0.65;
  if (targ.has && targ.type === 'berserker') mult *= 1.25;
  if (att.has && h.form === 'DAGGER' && Math.random() < 0.30) amt *= 2.5;
  if (att.has && h.form === 'LEG') targ.stun = 35;
  if (drunkTimer[att.team] > 0) amt *= 1.40;
  let final = amt * Math.max(0.2, mult);
  targ.hp -= final;
  att.team === 'r' ? turnStats.rDmg += final : turnStats.bDmg += final;
  if (att.has && att.type === 'berserker') att.hp = Math.min(att.max, att.hp + final * 0.08);
}

function updateBattle(rc, bc) {
  timer--; if (h.cd > 0) h.cd--;
  if (drunkTimer.r > 0) drunkTimer.r--;
  if (drunkTimer.b > 0) drunkTimer.b--;
  if (rc === 0 || bc === 0) timer = 0;

  for (let s of soldiers) s.buffed = false;
  for (let b of soldiers) {
    if (b.type === 'buffer') {
      let rad = b.has ? 170 : 105;
      for (let a of soldiers) if (a !== b && a.team === b.team && Math.hypot(a.x - b.x, a.y - b.y) < rad) a.buffed = true;
    }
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
      if ((s.team === 'r' ? bc : rc) < 5) s.hp = 0;
      else s.hp -= s.max * st.burn;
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
        let d = Math.hypot(a.x - s.x, a.y - s.y); if (d < min) { min = d; targ = a; healingMode = true; }
      }
    }
    if (!targ && !h.owner && h.cd <= 0 && s.type !== 'cannon' && s.type !== 'healer') targ = { x: h.x, y: h.y, isH: true, r: 10 };
    if (!targ) {
      for (let o of soldiers) if (o.team !== s.team) {
        let d = Math.hypot(o.x - s.x, o.y - s.y);
        if (o.has && d < 250) d *= 0.45;
        if (s.type === 'flanker' && (o.type === 'archer' || o.type === 'cannon' || o.type === 'healer')) d *= 0.55;
        if (d < min) { min = d; targ = o; }
      }
    }

    if (targ) {
      let moveX = targ.x, moveY = targ.y;
      if (s.type === 'flanker' && !targ.isH && Math.abs(targ.x - s.x) > 160) moveY = s.flankLane;
      let dx = moveX - s.x, dy = moveY - s.y, d = Math.hypot(dx, dy);
      let reach = targ.isH ? (s.r + 10) : (s.rng + targ.r);
      let curSpd = s.spd * (s.buffed ? (h.owner && h.owner.type === 'buffer' ? 1.5 : 1.25) : 1);

      if (Math.hypot(targ.x - s.x, targ.y - s.y) > reach) {
        let wobble = drunkTimer[s.team] > 0 ? Math.sin(timer * 0.25 + i) * 2.2 : 0;
        s.x += (dx / d) * curSpd;
        s.y += (dy / d) * curSpd + wobble;
      } else if (!targ.isH && s.cd <= 0) {
        let curCd = s.baseCd;
        if (s.type === 'berserker') curCd = Math.max(8, Math.floor(s.baseCd * (1 - (1 - s.hp / s.max) * 0.72)));
        s.cd = curCd;
        let curDmg = s.dmg * (s.buffed ? (h.owner && h.owner.type === 'buffer' ? 1.6 : 1.3) : 1);

        if (healingMode) {
          projectiles.push({ team: s.team, owner: s, x: s.x, y: s.y, vx: ((targ.x-s.x)/Math.hypot(targ.x-s.x,targ.y-s.y))*7, vy: ((targ.y-s.y)/Math.hypot(targ.x-s.x,targ.y-s.y))*7, dmg: curDmg, heal: true, life: 60 });
        } else if (s.rng > 75) {
          let shots = (s.has && (s.type === 'archer' || h.form === 'BOW')) ? [-0.15, 0, 0.15] : new Array(1).fill(0);
          let ang0 = Math.atan2(targ.y - s.y, targ.x - s.x);
          for (let ang of shots) projectiles.push({ team: s.team, owner: s, x: s.x, y: s.y, vx: Math.cos(ang0+ang)*(s.type==='cannon'?4.8:7.5), vy: Math.sin(ang0+ang)*(s.type==='cannon'?4.8:7.5), dmg: curDmg, splash: (s.has && s.type==='cannon'), life: 75 });
        } else {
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
      if (s.has) {
        h.owner = null; h.y = s.y; h.cd = 90;
        h.form = FORMS.at(Math.floor(Math.random() * FORMS.length));
        spark(s.x, s.y, '#fff', 30);
      }
      if (s.team === 'r') { turnStats.bKills++; side === 'b' ? souls += 2 : npcSouls += 2; }
      else { turnStats.rKills++; side === 'r' ? souls += 2 : npcSouls += 2; }
      soldiers.splice(i, 1);
    }
  }
}
function updateProjectiles() {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    let p = projectiles.at(i); p.x += p.vx; p.y += p.vy; p.life--;
    let hit = false;
    for (let o of soldiers) {
      if ((p.heal ? o.team === p.team && o !== p.owner : o.team !== p.team) && Math.hypot(o.x - p.x, o.y - p.y) < o.r + 6) {
        hit = true;
        if (p.heal) { o.hp = Math.min(o.max, o.hp + p.dmg); spark(o.x, o.y, '#58d68d', 6); }
        else {
          dealDamage(p.owner, o, p.dmg);
          if (p.splash) {
            spark(p.x, p.y, '#f5c242', 18);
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
  ctx.fillStyle = '#8e5a2b';
  ctx.strokeStyle = '#f5c242';
  ctx.lineWidth = 2;
  if (h.form === 'HAMMER') {
    ctx.fillRect(-2, -5, 4, 22); ctx.fillStyle = '#f5c242'; ctx.fillRect(-10, -12, 20, 10);
  } else if (h.form === 'BOW') {
    ctx.beginPath(); ctx.arc(-4, 0, 14, -1.3, 1.3); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-1, -13); ctx.lineTo(-1, 13); ctx.stroke();
  } else if (h.form === 'SPEAR') {
    ctx.fillRect(-1.5, -14, 3, 30); ctx.fillStyle = '#f5c242';
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(5, -12); ctx.lineTo(-5, -12); ctx.fill();
  } else if (h.form === 'SWORD') {
    ctx.fillStyle = '#f5c242'; ctx.fillRect(-3, -16, 6, 22); ctx.fillRect(-9, 5, 18, 3);
    ctx.fillStyle = '#8e5a2b'; ctx.fillRect(-2, 8, 4, 8);
  } else if (h.form === 'STAFF') {
    ctx.fillRect(-2, -12, 4, 28); ctx.fillStyle = '#58d68d';
    ctx.beginPath(); ctx.arc(0, -14, 6, 0, Math.PI * 2); ctx.fill();
  } else if (h.form === 'DAGGER') {
    ctx.fillStyle = '#f5c242'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(4, 2); ctx.lineTo(-4, 2); ctx.fill();
    ctx.fillStyle = '#8e5a2b'; ctx.fillRect(-2, 2, 4, 7);
  } else if (h.form === 'CROSSBOW') {
    ctx.fillRect(-2, -10, 4, 22); ctx.beginPath(); ctx.arc(0, -4, 12, Math.PI, 0); ctx.stroke();
  } else if (h.form === 'LEG') {
    ctx.fillStyle = '#e0ac69'; ctx.fillRect(-4, -12, 8, 18); ctx.fillRect(-4, 4, 14, 6);
  } else if (h.form === 'BIKINI') {
    ctx.fillStyle = '#ff69b4';
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-2, -6); ctx.lineTo(-5.5, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(9, -6); ctx.lineTo(5.5, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineTo(0, 12); ctx.fill();
  }
}

function drawMedievalArena() {
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(550, 10); ctx.lineTo(550, 420); ctx.stroke();
  ctx.beginPath(); ctx.arc(550, 215, 65, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#5c4938';
  ctx.strokeRect(4, 4, 1092, 422);
}

function loop() {
  ctx.clearRect(0, 0, 1100, 430);
  drawMedievalArena();

  if (phase === 'plan') {
    let zx = side === 'r' ? 10 : 725;
    ctx.fillStyle = side === 'r' ? 'rgba(231, 76, 60, 0.15)' : 'rgba(52, 152, 219, 0.15)';
    ctx.fillRect(zx, 10, 365, 410);
    ctx.strokeStyle = side === 'r' ? '#e74c3c' : '#3498db';
    ctx.lineWidth = 2;
    ctx.strokeRect(zx, 10, 365, 410);
    ctx.fillStyle = '#f0e6d2'; ctx.font = 'bold 12px Georgia';
    ctx.fillText('CLICA AQUI PARA MOBILIZAR: ' + getDisplayName(side, selType).toUpperCase(), zx + 35, 28);
  }

  let rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;

  if (phase === 'battle') {
    updateBattle(rc, bc);
    updateProjectiles();
    if (timer <= 0) endTurn();
  }

  for (let it of items) {
    ctx.fillStyle = it.col; ctx.beginPath(); ctx.arc(it.x, it.y, it.kind === 'tinto' ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText(it.lbl, it.x, it.y - 11); ctx.textAlign = 'left';
  }

  for (let s of soldiers) {
    if (s.type === 'buffer') {
      ctx.beginPath(); ctx.arc(s.x, s.y, s.has ? 170 : 105, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(212, 175, 55, 0.07)'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = s.team === 'r' ? '#c0392b' : '#2980b9'; ctx.fill();
    if (s.has) { ctx.strokeStyle = '#f5c242'; ctx.lineWidth = 3; ctx.stroke(); }
    else if (drunkTimer[s.team] > 0) { ctx.strokeStyle = '#9b59b6'; ctx.lineWidth = 2; ctx.stroke(); }
    else if (s.buffed) { ctx.strokeStyle = '#f0e6d2'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(s.tag, s.x, s.y + 3.5); ctx.textAlign = 'left';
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

  $('tn').innerText = turn;
  $('ph').innerText = phase === 'plan' ? 'MOBILIZAR' : (phase === 'battle' ? 'BATALHA (' + Math.ceil(timer / 60) + 's)' : 'CRÓNICA');
  $('s').innerText = souls; $('dp').innerText = supply;
  $('rc').innerText = rc; $('bc').innerText = bc;
  $('rform').innerText = h.form;

  let mythicReady = canSummonMythic(side);
  let waitTurns = 10 - (turn - mythicLastTurn[side]);
  $('mythic-cd').innerText = mythicReady ? 'Pronto! (1 / 10 Turnos)' : ('Recarrega em ' + waitTurns + ' turno(s)');
  $('mythic-cd').className = mythicReady ? 'g' : 'r';

  const lk = phase !== 'plan';
  $('b1').disabled = lk || souls < 15; $('b2').disabled = lk || souls < 15;
  $('b3').disabled = lk || souls < 20; $('b4').disabled = lk || souls < 25;
  $('tbtn').disabled = lk;
  Object.keys(CLASSES).forEach(u => {
    let extraLock = (u === 'berserker' && !mythicReady);
    $('u-' + u).disabled = lk || supply < CLASSES[u].cost || extraLock;
  });

  requestAnimationFrame(loop);
}

loop();
