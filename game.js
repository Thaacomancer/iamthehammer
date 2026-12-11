import { Combat } from './combat.js';
import { playSfx, toggleSound } from './audio.js';
import { edicts, chooseEdict } from './edicts.js';
import { applyLoot, rollLoot } from './loot.js';
import { equipForm, forms, relics } from './relics.js';
import { CLASSES, MYTHIC_NAMES, NAMES, getDisplayName, isBackline, Unit } from './units.js';
import { chooseTarget } from './targeting.js';

const c = document.getElementById('c'), ctx = c.getContext('2d'), $ = id => document.getElementById(id);
const W = c.width || 1100, H = c.height || 430, MID_X = W / 2, MID_Y = H / 2;
const FIXED_DT = 1000 / 60, MAX_FRAME_MS = 100;

let side = 'r', phase = 'pick', turn = 1, timer = 0, gameOver = false;
let souls = 30, npcSouls = 30, supply = 10, maxSup = 10, npcSup = 10, selType = 'soldier';
let soldiers = [], items = [], parts = [], floatTexts = [];
const combat = new Combat({ addFloatText, spark });
let drunkTimer = { r: 0, b: 0 }, mythicLastTurn = { r: -99, b: -99 };
let lastFrameTime = performance.now(), accumulator = 0;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const canSummonMythic = t => (turn - mythicLastTurn[t]) >= 10;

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
    soldiers.push(new Unit(side, selType, x, y, m[side], H));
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
  if (budget >= 8 && canSummonMythic(foe) && Math.random() < 0.75) { place('berserker'); mythicLastTurn[foe] = turn; }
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

function spark(x, y, col, n) {
  for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, l: 20, col });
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
  addFloatText(team === 'r' ? 200 : W - 200, 140, '🍷 TINTO!', '#bb8fce');
  spark(team === 'r' ? 200 : W - 200, MID_Y, '#8e44ad', 36);
}

function addSouls(team, amount) {
  if (team === side) souls += amount;
  else npcSouls += amount;
}

const lootEffects = { tinto: triggerCopoDeTinto, addSouls, addFloatText, spark };

function equipRelic(s, st) {
  playSfx('relic'); s.has = true; h.owner = s; s.r += 5;
  equipForm(s, h.form, st.wrath);
  addFloatText(s.x, s.y - 18, 'RELÍQUIA: ' + h.form, '#f5c242');
  spark(s.x, s.y, '#f5c242', 25);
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
  syncHud();
}

function startTurn() {
  if (phase !== 'plan') return;
  playSfx('horn');
  combat.startTurn();
  phase = 'battle';
  timer = 660;
  syncHud();
}

function endTurn() {
  if (phase !== 'battle') return;
  phase = 'report';
  let rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;
  $('rep-rdmg').innerText = Math.round(combat.stats.rDmg); $('rep-rkills').innerText = combat.stats.rKills; $('rep-rsurv').innerText = rc;
  $('rep-bdmg').innerText = Math.round(combat.stats.bDmg); $('rep-bkills').innerText = combat.stats.bKills; $('rep-bsurv').innerText = bc;
  if (rc === 0 || bc === 0) {
    gameOver = true;
    let won = (side === 'r' && bc === 0 && rc > 0) || (side === 'b' && rc === 0 && bc > 0);
    $('rep-title').innerText = won ? "VITÓRIA GLORIOSA! INIMIGO ANIQUILADO!" : (rc === 0 && bc === 0 ? "ANIQUILAÇÃO MÚTUA!" : "DERROTA! O TEU EXÉRCITO CAIU!");
    $('rep-title').style.color = won ? "#58d68d" : "#ec7063";
    $('rep-note').innerText = "A relíquia eterna reclama mais um capítulo de sangue e tinto.";
    $('rep-btn').innerText = "JOGAR NOVAMENTE (MESMA EQUIPA)";
  } else {
    let winner = combat.winner, loser = winner === 'r' ? 'b' : (winner === 'b' ? 'r' : null);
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
    soldiers = []; combat.projectiles.length = 0; items = []; parts = []; floatTexts = [];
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
  let winner = combat.winner, loser = winner === 'r' ? 'b' : (winner === 'b' ? 'r' : null);
  phase = 'plan'; turn++; souls += 15; npcSouls += 15; supply = maxSup + (loser === side ? 1 : 0);
  if (!h.owner) { h.x = MID_X; h.y = MID_Y; h.cd = 0; }
  let foe = side === 'r' ? 'b' : 'r', savedNpcSup = npcSup;
  if (loser === foe) npcSup += 1;
  npcTurn(foe); spawnSmartNpcArmy(foe); npcSup = savedNpcSup;
  syncHud();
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
      if (Math.hypot(s.x - it.x, s.y - it.y) < s.r + 10) { applyLoot(s, it, lootEffects); items.splice(j, 1); }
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

    const targ = chooseTarget(s, soldiers, h);
    if (targ && !s.inReach(targ)) {
      const drift = drunkTimer[s.team] > 0 ? Math.sin(timer * 0.25 + i) * 2.2 : 0;
      s.moveToward(targ, h.owner, drift);
    } else if (targ && !targ.isH && s.cd <= 0) {
      combat.attack(s, targ, soldiers, h, drunkTimer);
    }

    if (s.hp <= 0) {
      dropLoot(s.x, s.y);
      if (s.has) { h.owner = null; h.y = s.y; h.cd = 90; h.form = forms.at(Math.floor(Math.random() * forms.length)); spark(s.x, s.y, '#fff', 30); }
      const victor = s.team === 'r' ? 'b' : 'r';
      combat.stats[victor + 'Kills']++;
      addSouls(victor, 2);
      soldiers.splice(i, 1);
    }
  }

  applyUnitSeparation();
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
  for (const [id, choice] of Object.entries(edicts)) {
    $('b' + id).disabled = lk || souls < choice.cost;
  }
  $('tbtn').disabled = lk;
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
    const outline = outlines.find(style => style.active(s));
    if (outline) {
      ctx.strokeStyle = outline.color;
      ctx.lineWidth = outline.width;
      ctx.stroke();
    }

    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText(s.tag, s.x, s.y + 3.5); ctx.textAlign = 'left';
    ctx.fillStyle = '#000'; ctx.fillRect(s.x - 11, s.y - s.r - 8, 22, 4);
    ctx.fillStyle = '#58d68d'; ctx.fillRect(s.x - 11, s.y - s.r - 8, 22 * Math.max(0, s.hp / s.max), 4);
  }

  for (let p of combat.projectiles) {
    ctx.fillStyle = p.heal ? '#58d68d' : (p.splash ? '#f5c242' : '#fff');
    ctx.beginPath(); ctx.arc(p.x, p.y, p.splash ? 5 : 3, 0, Math.PI * 2); ctx.fill();
  }

  h.t += 0.08; ctx.save(); ctx.translate(h.x, h.y); ctx.globalAlpha = h.cd > 0 ? 0.45 : 1;
  ctx.beginPath(); ctx.arc(0, 0, 18 + Math.sin(h.t) * 4, 0, Math.PI * 2);
  ctx.fillStyle = h.cd > 0 ? 'rgba(255,255,255,0.2)' : 'rgba(212,175,55,0.25)'; ctx.fill();
  ctx.fillStyle = '#8e5a2b'; ctx.strokeStyle = '#f5c242'; ctx.lineWidth = 2;
  relics[h.form].draw(ctx);
  ctx.restore();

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
      combat.updateProjectiles(soldiers, h, drunkTimer);
      stepped = true;
      if (timer <= 0) { endTurn(); break; }
    }
    accumulator -= FIXED_DT;
  }

  render();
  if (stepped) syncHud();
  requestAnimationFrame(loop);
}

const outlines = [
  { active: unit => unit.stun > 0, color: '#76d7ea', width: 2.5 },
  { active: unit => unit.has, color: '#f5c242', width: 3 },
  { active: unit => drunkTimer[unit.team] > 0, color: '#9b59b6', width: 2 },
  { active: unit => unit.buffed, color: '#f0e6d2', width: 1.5 },
];

$('mute-btn').addEventListener('click', () => {
  $('mute-btn').innerText = toggleSound() ? '🔊 Som: ON' : '🔇 Som: OFF';
});
$('tbtn').addEventListener('click', startTurn);
$('rep-btn').addEventListener('click', closeReport);
for (const team of Object.keys(NAMES)) {
  $('pick-' + team).addEventListener('click', () => pick(team));
}
for (const type of Object.keys(CLASSES)) {
  $('u-' + type).addEventListener('click', () => selUnit(type));
}
for (const [id, choice] of Object.entries(edicts)) {
  $('b' + id).addEventListener('click', () => edict(side, choice));
}

syncHud();
requestAnimationFrame(loop);
