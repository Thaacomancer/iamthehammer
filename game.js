window.addEventListener('DOMContentLoaded', () => {
  const c = document.getElementById('c'), ctx = c.getContext('2d');
  const $ = id => document.getElementById(id);
  const setText = (id, v) => { const el = $(id); if (el) el.innerText = v; };
  const W = c.width || 1100, H = c.height || 430, MX = W / 2, MY = H / 2, FIXED_DT = 1000 / 60;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

  const NAMES = { r: 'Legião do Grande Zé Bolas', b: 'Os Malvados do Café da Vera' };
  const MYTHIC_NAMES = { r: 'O Mítico Zé Bolas', b: 'A Quenga Velha, Vera' };
  const UNIT_LABELS = { soldier: 'Caralhudo', flanker: 'Colhaozudo', archer: 'Pintelhudo', cannon: 'Canhão', healer: 'Ganzudo', buffer: 'Rabudo', berserker: 'Unidade Mítica' };
  const UNIT_DESC = {
    soldier: 'Linha da frente equilibrada',
    flanker: 'Rápido, flanqueia retaguarda',
    archer: 'Ataque à distância',
    cannon: 'Artelharia pesada e lenta',
    healer: 'Cura aliados feridos',
    buffer: 'Aumenta dano e vel. próximos',
    berserker: 'Colosso com golpe em área'
  };
  const EDICT_INFO = {
    1: { name: 'Armadura Titânica', desc: '+35% Vida · Rival +2 Prov/turno', log: 'ARMADURA TITÂNICA (+35% Vida | Rival +2 Prov/turno)' },
    2: { name: 'Fúria Fanática', desc: '+25% Vel/Dano · Rival +30% Vida', log: 'FÚRIA FANÁTICA (+25% Vel/Dano | Rival +30% Vida)' },
    3: { name: 'Recrutamento', desc: '+3 Prov · Rival +30% Dano', log: 'RECRUTAMENTO (+3 Prov | Rival +30% Dano)' },
    4: { name: 'Ira Divina', desc: 'Relíquia +Dano · Queima 2x rápido', log: 'IRA DIVINA (Relíquia +Dano | Queima 2x mais rápido)' }
  };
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

  /* === ÁUDIO === */
  const AudioMod = (() => {
    let ctxAudio = null, on = true, last = 0;
    const tones = {
      sword:  ['triangle', 520, 140, 0.08, 0.09], bow:    ['sine',     750, 280, 0.06, 0.08],
      cannon: ['sawtooth', 110, 28,  0.18, 0.35], horn:   ['sawtooth', 146, 220, 0.14, 0.55],
      relic:  ['triangle', 440, 660, 0.15, 0.40], tinto:  ['sine',     300, 880, 0.18, 0.35],
      deploy: ['sine',     320, 480, 0.08, 0.07]
    };
    return {
      toggle() { on = !on; setText('mute-btn', on ? '🔊 Som: ON' : '🔇 Som: OFF'); },
      play(type) {
        if (!on) return;
        const now = performance.now();
        if ((type === 'sword' || type === 'bow') && now - last < 65) return;
        last = now;
        try {
          ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)();
          if (ctxAudio.state === 'suspended') ctxAudio.resume();
          const [kind, f0, f1, gain, dur] = tones[type] || tones.deploy;
          const t = ctxAudio.currentTime, osc = ctxAudio.createOscillator(), g = ctxAudio.createGain();
          osc.type = kind; osc.frequency.setValueAtTime(f0, t);
          if (type === 'horn') osc.frequency.linearRampToValueAtTime(f1, t + dur * 0.7);
          else osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
          g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(g); g.connect(ctxAudio.destination); osc.start(t); osc.stop(t + dur);
        } catch (_) {}
      }
    };
  })();
  const playSfx = t => AudioMod.play(t);

  /* === ESTADO === */
  let side = 'r', phase = 'pick', turn = 1, timer = 0, gameOver = false, winMode = 'annihilation';
  let souls = 30, npcSouls = 30, supply = 10, maxSup = 10, npcSup = 10, selType = 'soldier';
  let soldiers = [], projectiles = [], items = [], parts = [], texts = [];
  let turnStats = { rDmg: 0, bDmg: 0, rKills: 0, bKills: 0 };
  let totalScore = { r: 0, b: 0 }, relicHold = { r: 0, b: 0 };
  let drunkTimer = { r: 0, b: 0 }, mythicLastTurn = { r: -99, b: -99 }, mythicKilled = { r: false, b: false };
  let m = { r: { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 }, b: { hpMul: 1, dmgMul: 1, spdMul: 1, wrath: false, burn: 0.0032 } };
  let h = { x: MX, y: MY, owner: null, t: 0, cd: 0, form: 'HAMMER' };

  const canMythic = t => (turn - mythicLastTurn[t]) >= 10;
  const unitName = (t, type) => type === 'berserker' ? MYTHIC_NAMES[t] : UNIT_LABELS[type];
  const addText = (x, y, txt, col = '#fff') => texts.push({ x, y, vy: -0.9, txt, col, life: 42, max: 42 });
  const spark = (x, y, col, n) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, l: 20, col }); };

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
        const w = totalScore.r === totalScore.b ? null : (totalScore.r > totalScore.b ? 'r' : 'b');
        return { over: true, winner: w, reason: `Fim dos 5 turnos (${Math.round(totalScore.r)} vs ${Math.round(totalScore.b)} pts).` };
      }
      return { over: false };
    },
    turnWinner() {
      if (winMode === 'relic_control' && relicHold.r !== relicHold.b) return relicHold.r > relicHold.b ? 'r' : 'b';
      if (turnStats.rKills !== turnStats.bKills) return turnStats.rKills > turnStats.bKills ? 'r' : 'b';
      if (turnStats.rDmg !== turnStats.bDmg) return turnStats.rDmg > turnStats.bDmg ? 'r' : 'b';
      return null;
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
    Object.keys(CLASSES).forEach(u => { const btn = $('u-' + u); if (btn) btn.className = u === type ? 'sel' : ''; });
    setText('log', `${unitName(side, type)} (${CLASSES[type].cost}): ${UNIT_DESC[type]}.`);
  }

  function makeUnit(team, type, x, y) {
    const b = CLASSES[type], st = m[team];
    return { team, type, x, y, r: b.r, tag: type === 'berserker' ? (team === 'r' ? 'ZÉ' : 'VR') : b.tag, hp: b.hp * st.hpMul, max: b.hp * st.hpMul, dmg: b.dmg * st.dmgMul, spd: b.spd * st.spdMul, rng: b.rng, baseCd: b.cd, cd: 0, has: false, arm: 0, flankLane: y < MY ? 35 : H - 35, buffed: false, loot: [], stun: 0, target: null };
  }

  function spawnNpc(foe) {
    let budget = npcSup;
    const pUnits = soldiers.filter(s => s.team === side);
    const pRanged = pUnits.filter(u => ['archer', 'cannon', 'healer'].includes(u.type)).length;
    const pFront = pUnits.filter(u => ['soldier', 'berserker'].includes(u.type)).length;
    const place = type => {
      const back = ['archer', 'cannon', 'healer'].includes(type), edge = type === 'flanker';
      const x = foe === 'r' ? (back ? 35 + Math.random() * 120 : 240 + Math.random() * 110) : (back ? W - 155 + Math.random() * 120 : W - 350 + Math.random() * 110);
      const y = edge ? (Math.random() < 0.5 ? 25 + Math.random() * 45 : H - 70 + Math.random() * 45) : 45 + Math.random() * (H - 90);
      soldiers.push(makeUnit(foe, type, x, y)); budget -= CLASSES[type].cost;
    };
    if (budget >= 8 && canMythic(foe) && Math.random() < 0.75) { place('berserker'); mythicLastTurn[foe] = turn; }
    if (budget >= 3 && Math.random() < 0.55) place('healer');
    if (budget >= 3 && Math.random() < 0.45) place('buffer');
    while (budget > 0) {
      if (budget >= 2 && pRanged >= 2 && Math.random() < 0.5) place('flanker');
      else if (budget >= 2 && pFront >= 3 && Math.random() < 0.5) place('cannon');
      else if (budget >= 2 && Math.random() < 0.4) place('archer');
      else place('soldier');
    }
  }

  function edict(who, id, cost) {
    if (who === side) { if (phase !== 'plan' || souls < cost) return; souls -= cost; playSfx('deploy'); }
    else { if (npcSouls < cost) return; npcSouls -= cost; }
    const a = m[who], b = m[who === 'r' ? 'b' : 'r'];
    if (id === 1) { a.hpMul = Math.min(3, +(a.hpMul + 0.35).toFixed(2)); if (who === side) npcSup += 2; else { maxSup += 2; supply += 2; } }
    if (id === 2) { a.spdMul = Math.min(2.2, +(a.spdMul + 0.25).toFixed(2)); a.dmgMul = Math.min(3, +(a.dmgMul + 0.25).toFixed(2)); b.hpMul = Math.min(3, +(b.hpMul + 0.30).toFixed(2)); }
    if (id === 3) { if (who === side) { maxSup += 3; supply += 3; } else npcSup += 3; b.dmgMul = Math.min(3, +(b.dmgMul + 0.30).toFixed(2)); }
    if (id === 4) { a.wrath = true; a.burn = Math.min(0.02, +(a.burn * 2).toFixed(5)); }
    if (who === side && EDICT_INFO[id]) setText('log', `Édito ativado: ${EDICT_INFO[id].log}`);
    syncHud();
  }

  function npcTurn(foe) {
    if (npcSouls < 15) return setText('log', `${NAMES[foe]} poupa Almas (${npcSouls}).`);
    const pRanged = soldiers.filter(s => s.team === side && ['archer', 'cannon'].includes(s.type)).length;
    let ch = 1;
    if (npcSouls >= 25 && !m[foe].wrath && turn >= 2) ch = 4;
    else if (pRanged >= 2 || m[side].hpMul > m[foe].dmgMul) ch = 2;
    else if (npcSouls >= 20 && npcSup <= maxSup) ch = 3;
    edict(foe, ch, { 1: 15, 2: 15, 3: 20, 4: 25 }[ch]);
    setText('log', `${NAMES[foe].toUpperCase()} ESCOLHEU: ${EDICT_INFO[ch].log}`);
  }

  function pick(s) {
    side = s; phase = 'plan'; playSfx('horn');
    document.documentElement.style.setProperty('--accent', s === 'r' ? '#e74c3c' : '#3498db');
    document.documentElement.style.setProperty('--bg-tint', s === 'r' ? '#1e1210' : '#101822');
    setText('mythic-name', MYTHIC_NAMES[s] + ' (8)');
    if ($('modal')) $('modal').remove();
    const foe = s === 'r' ? 'b' : 'r';
    npcTurn(foe); spawnNpc(foe); syncHud();
  }

  function dropLoot(x, y) {
    if (Math.random() > 0.42 || items.length >= 28) return;
    const r = Math.random(), it = { x, y, life: 420 };
    if (r < 0.08) Object.assign(it, { kind: 'tinto', col: '#8e44ad', lbl: '🍷 COPO DE TINTO' });
    else if (r < 0.35) { const v = randInt(4, 12); Object.assign(it, { kind: 'soul', val: v, col: '#fff', lbl: `+${v} Almas` }); }
    else if (r < 0.60) { const v = randInt(35, 95); Object.assign(it, { kind: 'heal', val: v, col: '#58d68d', lbl: `+${v} Vida` }); }
    else if (r < 0.80) { const v = randInt(4, 14); Object.assign(it, { kind: 'dmg', val: v, col: '#5dade2', lbl: `+${v} Dano` }); }
    else if (r < 0.93) { const v = +(0.3 + Math.random() * 0.6).toFixed(1); Object.assign(it, { kind: 'spd', val: v, col: '#5dade2', lbl: `+${v} Vel` }); }
    else { const hpV = randInt(70, 160), armV = randInt(15, 35); Object.assign(it, { kind: 'aegis', hpVal: hpV, armVal: armV / 100, col: '#f5c242', lbl: `Égide +${hpV}/${armV}%` }); }
    items.push(it);
  }

  function applyLoot(s, it) {
    if (it.kind === 'tinto') {
      playSfx('tinto'); drunkTimer[s.team] = 480;
      const n = clamp(16, 0, Math.max(0, 90 - soldiers.filter(u => u.team === s.team).length));
      for (let i = 0; i < n; i++) {
        const u = makeUnit(s.team, 'soldier', s.team === 'r' ? 15 + Math.random() * 340 : W - 355 + Math.random() * 340, 20 + Math.random() * (H - 40));
        u.loot.push('Bêbado de Tinto'); soldiers.push(u);
      }
      addText(s.x, s.y - 16, '🍷 TINTO!', '#bb8fce'); spark(s.x, s.y, '#8e44ad', 32); return;
    }
    if (it.kind === 'soul') s.team === side ? souls += it.val : npcSouls += it.val;
    else if (it.kind === 'heal') s.hp = Math.min(s.max, s.hp + it.val);
    else if (it.kind === 'dmg') s.dmg += it.val;
    else if (it.kind === 'spd') s.spd += it.val;
    else if (it.kind === 'aegis') { s.max += it.hpVal; s.hp += it.hpVal; s.arm = Math.min(0.65, s.arm + it.armVal); }
    s.loot.push(it.lbl); addText(s.x, s.y - 14, it.lbl, it.col); spark(s.x, s.y, it.col, 14);
  }

  function equipRelic(s, st) {
    playSfx('relic'); s.has = true; h.owner = s; s.r += 5;
    s.max *= h.form === 'HAMMER' ? 1.9 : 1.55; s.hp = s.max;
    s.dmg *= (st.wrath ? 1.85 : 1.45) * (h.form === 'CROSSBOW' ? 1.35 : 1);
    if (h.form === 'BOW') { s.rng = Math.max(s.rng, 250); s.baseCd = Math.floor(s.baseCd * 0.75); }
    if (h.form === 'SPEAR') s.rng = Math.max(s.rng, 68);
    if (h.form === 'SWORD') { s.baseCd = Math.floor(s.baseCd * 0.65); s.dmg *= 1.2; }
    if (['DAGGER', 'LEG'].includes(h.form)) s.spd *= 1.45;
    if (h.form === 'BIKINI') s.arm = Math.min(0.75, s.arm + 0.35);
    addText(s.x, s.y - 18, 'RELÍQUIA: ' + h.form, '#f5c242'); spark(s.x, s.y, '#f5c242', 24);
  }

  function dealDamage(att, targ, amt) {
    let mult = 1 - targ.arm, crit = false;
    if (targ.has && targ.type === 'soldier') mult *= 0.65;
    if (targ.has && targ.type === 'berserker') mult *= 1.25;
    if (att && att.has && h.form === 'DAGGER' && Math.random() < 0.30) { amt *= 2.5; crit = true; }
    if (att && att.has && h.form === 'LEG') targ.stun = 35;
    if (att && drunkTimer[att.team] > 0) amt *= 1.40;
    const fin = amt * Math.max(0.2, mult);
    targ.hp -= fin;
    if (att) {
      if (att.team === 'r') { turnStats.rDmg += fin; totalScore.r += fin * 0.1; }
      else { turnStats.bDmg += fin; totalScore.b += fin * 0.1; }
      if (att.has && att.type === 'berserker') att.hp = Math.min(att.max, att.hp + fin * 0.08);
    }
    if (fin >= 8 || crit) addText(targ.x + (Math.random() - 0.5) * 14, targ.y - targ.r - 8, (crit ? '⚡' : '-') + Math.round(fin), crit ? '#f5c242' : '#ff8a80');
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
      totalScore[h.owner.team] += 2;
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

      for (let j = items.length - 1; j >= 0; j--) if (Math.hypot(s.x - items[j].x, s.y - items[j].y) < s.r + 10) { applyLoot(s, items[j]); items.splice(j, 1); }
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

      let targ = null, min = 9999, healMode = false;
      if (s.type === 'healer') {
        for (const a of soldiers) if (a !== s && a.team === s.team && a.hp < a.max) { const d = Math.hypot(a.x - s.x, a.y - s.y); if (d < min) { min = d; targ = a; healMode = true; } }
      }
      if (!targ && !h.owner && h.cd <= 0 && !['cannon', 'healer'].includes(s.type)) targ = { x: h.x, y: h.y, isH: true, r: 10 };
      if (!targ) {
        const keep = s.target && s.target.hp > 0 && !s.target.has && soldiers.includes(s.target) && Math.hypot(s.target.x - s.x, s.target.y - s.y) <= s.rng + s.target.r + 50;
        if (keep) targ = s.target;
        else {
          for (const o of soldiers) if (o.team !== s.team) {
            let d = Math.hypot(o.x - s.x, o.y - s.y);
            if (o.has && d < 250) d *= 0.45;
            if (s.type === 'flanker' && ['archer', 'cannon', 'healer'].includes(o.type)) d *= 0.55;
            if (d < min) { min = d; targ = o; }
          }
          if (targ && !targ.isH) s.target = targ;
        }
      }

      if (targ) {
        const my = (s.type === 'flanker' && !targ.isH && Math.abs(targ.x - s.x) > 160) ? s.flankLane : targ.y;
        const dx = targ.x - s.x, dy = my - s.y, d = Math.hypot(dx, dy) || 1, reach = targ.isH ? s.r + 10 : s.rng + targ.r;
        const spd = s.spd * (s.buffed ? (h.owner && h.owner.type === 'buffer' ? 1.5 : 1.25) : 1);
        if (Math.hypot(targ.x - s.x, targ.y - s.y) > reach) {
          s.x += (dx / d) * spd; s.y += (dy / d) * spd + (drunkTimer[s.team] > 0 ? Math.sin(timer * 0.25 + i) * 2.2 : 0);
        } else if (!targ.isH && s.cd <= 0) {
          s.cd = s.type === 'berserker' ? Math.max(8, Math.floor(s.baseCd * (1 - (1 - s.hp / s.max) * 0.72))) : s.baseCd;
          const dmg = s.dmg * (s.buffed ? (h.owner && h.owner.type === 'buffer' ? 1.6 : 1.3) : 1);
          if (healMode) {
            playSfx('bow');
            const dist = Math.hypot(targ.x - s.x, targ.y - s.y) || 1;
            projectiles.push({ team: s.team, owner: s, targetRef: targ, x: s.x, y: s.y, vx: ((targ.x - s.x) / dist) * 7, vy: ((targ.y - s.y) / dist) * 7, dmg, heal: true, life: 60 });
          } else if (s.rng > 75) {
            playSfx(s.type === 'cannon' ? 'cannon' : 'bow');
            const shots = (s.has && (s.type === 'archer' || h.form === 'BOW')) ? [-0.15, 0, 0.15] : [0], a0 = Math.atan2(targ.y - s.y, targ.x - s.x);
            shots.forEach(ang => projectiles.push({ team: s.team, owner: s, x: s.x, y: s.y, vx: Math.cos(a0 + ang) * (s.type === 'cannon' ? 4.8 : 7.5), vy: Math.sin(a0 + ang) * (s.type === 'cannon' ? 4.8 : 7.5), dmg, splash: s.has && s.type === 'cannon', life: 75 }));
          } else {
            playSfx('sword');
            const hit = s.has && s.type === 'flanker' ? dmg * 2.2 : dmg;
            dealDamage(s, targ, hit);
            if (s.type === 'berserker' || (s.has && ['SPEAR', 'HAMMER'].includes(h.form))) {
              soldiers.forEach(cl => { if (cl !== targ && cl.team !== s.team && Math.hypot(cl.x - s.x, cl.y - s.y) < 55) dealDamage(s, cl, hit * 0.6); });
            }
            spark(targ.x, targ.y, s.team === 'r' ? '#e74c3c' : '#3498db', 6);
          }
        }
      }

      if (s.hp <= 0) {
        dropLoot(s.x, s.y);
        if (s.type === 'berserker') mythicKilled[s.team] = true;
        if (s.has) { h.owner = null; h.y = s.y; h.cd = 90; h.form = FORMS[Math.floor(Math.random() * FORMS.length)]; spark(s.x, s.y, '#fff', 30); }
        if (s.team === 'r') { turnStats.bKills++; totalScore.b += 25; side === 'b' ? souls += 2 : npcSouls += 2; }
        else { turnStats.rKills++; totalScore.r += 25; side === 'r' ? souls += 2 : npcSouls += 2; }
        soldiers.splice(i, 1);
      }
    }
    separateUnits();
  }

  function updateProjectiles() {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i]; p.x += p.vx; p.y += p.vy; p.life--;
      let hit = false;
      for (const o of soldiers) {
        const ok = p.heal ? (o.team === p.team && o !== p.owner && o.hp < o.max && (!p.targetRef || o === p.targetRef)) : (o.team !== p.team);
        if (ok && Math.hypot(o.x - p.x, o.y - p.y) < o.r + 6) {
          hit = true;
          if (p.heal) {
            const hVal = Math.min(o.max - o.hp, p.dmg); o.hp += hVal;
            if (hVal > 0) addText(o.x, o.y - 12, '+' + Math.round(hVal), '#58d68d');
            spark(o.x, o.y, '#58d68d', 6);
          } else {
            dealDamage(p.owner, o, p.dmg);
            if (p.splash) {
              playSfx('cannon'); spark(p.x, p.y, '#f5c242', 18);
              soldiers.forEach(sp => { if (sp !== o && sp.team !== p.team && Math.hypot(sp.x - p.x, sp.y - p.y) < 85) dealDamage(p.owner, sp, p.dmg * 0.7); });
            } else spark(p.x, p.y, '#fff', 4);
          }
          break;
        }
      }
      if (hit || p.life <= 0) projectiles.splice(i, 1);
    }
  }

  function startTurn() {
    if (phase !== 'plan') return;
    playSfx('horn'); turnStats = { rDmg: 0, bDmg: 0, rKills: 0, bKills: 0 };
    phase = 'battle'; timer = 660; syncHud();
  }

  function endTurn() {
    if (phase !== 'battle') return;
    phase = 'report';
    const rc = soldiers.filter(s => s.team === 'r').length, bc = soldiers.filter(s => s.team === 'b').length;
    setText('rep-rdmg', Math.round(turnStats.rDmg)); setText('rep-rkills', turnStats.rKills); setText('rep-rsurv', rc);
    setText('rep-bdmg', Math.round(turnStats.bDmg)); setText('rep-bkills', turnStats.bKills); setText('rep-bsurv', bc);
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
      soldiers = []; projectiles = []; items = []; parts = []; texts = [];
      turn = 1; souls = 30; npcSouls = 30; supply = 10; maxSup = 10; npcSup = 10;
      turnStats = { rDmg: 0, bDmg: 0, rKills: 0, bKills: 0 };
      totalScore = { r: 0, b: 0 }; relicHold = { r: 0, b: 0 };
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
      phase = 'plan'; npcTurn(foe); spawnNpc(foe); npcSup = saved; syncHud(); return;
    }
    phase = 'plan'; const foe = side === 'r' ? 'b' : 'r'; npcTurn(foe); spawnNpc(foe); syncHud();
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
    if ($('b1')) $('b1').disabled = lk || souls < 15;
    if ($('b2')) $('b2').disabled = lk || souls < 15;
    if ($('b3')) $('b3').disabled = lk || souls < 20;
    if ($('b4')) $('b4').disabled = lk || souls < 25;
    if ($('tbtn')) $('tbtn').disabled = lk;
    Object.keys(CLASSES).forEach(u => {
      const btn = $('u-' + u);
      if (btn) btn.disabled = lk || supply < CLASSES[u].cost || (u === 'berserker' && !ready);
    });
  }

  function drawRelic() {
    ctx.fillStyle = '#8e5a2b'; ctx.strokeStyle = '#f5c242'; ctx.lineWidth = 2;
    const s = h.form;
    if (s === 'HAMMER') { ctx.fillRect(-2, -5, 4, 22); ctx.fillStyle = '#f5c242'; ctx.fillRect(-10, -12, 20, 10); }
    else if (s === 'BOW') { ctx.beginPath(); ctx.arc(-4, 0, 14, -1.3, 1.3); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-1, -13); ctx.lineTo(-1, 13); ctx.stroke(); }
    else if (s === 'SPEAR') { ctx.fillRect(-1.5, -14, 3, 30); ctx.fillStyle = '#f5c242'; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(5, -12); ctx.lineTo(-5, -12); ctx.fill(); }
    else if (s === 'SWORD') { ctx.fillStyle = '#f5c242'; ctx.fillRect(-3, -16, 6, 22); ctx.fillRect(-9, 5, 18, 3); ctx.fillStyle = '#8e5a2b'; ctx.fillRect(-2, 8, 4, 8); }
    else if (s === 'STAFF') { ctx.fillRect(-2, -12, 4, 28); ctx.fillStyle = '#58d68d'; ctx.beginPath(); ctx.arc(0, -14, 6, 0, Math.PI * 2); ctx.fill(); }
    else if (s === 'DAGGER') { ctx.fillStyle = '#f5c242'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(4, 2); ctx.lineTo(-4, 2); ctx.fill(); ctx.fillStyle = '#8e5a2b'; ctx.fillRect(-2, 2, 4, 7); }
    else if (s === 'CROSSBOW') { ctx.fillRect(-2, -10, 4, 22); ctx.beginPath(); ctx.arc(0, -4, 12, Math.PI, 0); ctx.stroke(); }
    else if (s === 'LEG') { ctx.fillStyle = '#e0ac69'; ctx.fillRect(-4, -12, 8, 18); ctx.fillRect(-4, 4, 14, 6); }
    else { ctx.fillStyle = '#ff69b4'; ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-2, -6); ctx.lineTo(-5.5, 0); ctx.moveTo(2, -6); ctx.lineTo(9, -6); ctx.lineTo(5.5, 0); ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineTo(0, 12); ctx.fill(); }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(MX, 10); ctx.lineTo(MX, H - 10); ctx.arc(MX, MY, 65, 0, Math.PI * 2); ctx.stroke();
    if (phase === 'plan') {
      const zx = side === 'r' ? 10 : W - 375;
      ctx.fillStyle = side === 'r' ? 'rgba(231, 76, 60, 0.15)' : 'rgba(52, 152, 219, 0.15)'; ctx.fillRect(zx, 10, 365, H - 20);
      ctx.strokeStyle = side === 'r' ? '#e74c3c' : '#3498db'; ctx.strokeRect(zx, 10, 365, H - 20);
      ctx.fillStyle = '#f0e6d2'; ctx.font = 'bold 12px Georgia'; ctx.fillText('CLICA AQUI PARA MOBILIZAR: ' + unitName(side, selType).toUpperCase(), zx + 35, 28);
    }
    items.forEach(it => {
      if (it.life < 90 && Math.floor(it.life / 8) % 2 === 0) return;
      ctx.fillStyle = it.col; ctx.beginPath(); ctx.arc(it.x, it.y, it.kind === 'tinto' ? 8 : 6, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText(it.lbl, it.x, it.y - 11); ctx.textAlign = 'left';
    });
    soldiers.forEach(s => {
      if (s.type === 'buffer') { ctx.beginPath(); ctx.arc(s.x, s.y, s.has ? 170 : 105, 0, Math.PI * 2); ctx.fillStyle = 'rgba(212, 175, 55, 0.07)'; ctx.fill(); }
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fillStyle = s.team === 'r' ? '#c0392b' : '#2980b9'; ctx.fill();
      if (s.stun > 0) { ctx.strokeStyle = '#76d7ea'; ctx.lineWidth = 2.5; ctx.stroke(); }
      else if (s.has) { ctx.strokeStyle = '#f5c242'; ctx.lineWidth = 3; ctx.stroke(); }
      else if (drunkTimer[s.team] > 0) { ctx.strokeStyle = '#9b59b6'; ctx.lineWidth = 2; ctx.stroke(); }
      else if (s.buffed) { ctx.strokeStyle = '#f0e6d2'; ctx.lineWidth = 1.5; ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center'; ctx.fillText(s.tag, s.x, s.y + 3.5); ctx.textAlign = 'left';
      ctx.fillStyle = '#000'; ctx.fillRect(s.x - 11, s.y - s.r - 8, 22, 4);
      ctx.fillStyle = '#58d68d'; ctx.fillRect(s.x - 11, s.y - s.r - 8, 22 * Math.max(0, s.hp / s.max), 4);
    });
    projectiles.forEach(p => { ctx.fillStyle = p.heal ? '#58d68d' : (p.splash ? '#f5c242' : '#fff'); ctx.beginPath(); ctx.arc(p.x, p.y, p.splash ? 5 : 3, 0, Math.PI * 2); ctx.fill(); });
    h.t += 0.08; ctx.save(); ctx.translate(h.x, h.y); ctx.globalAlpha = h.cd > 0 ? 0.45 : 1;
    ctx.beginPath(); ctx.arc(0, 0, 18 + Math.sin(h.t) * 4, 0, Math.PI * 2); ctx.fillStyle = h.cd > 0 ? 'rgba(255,255,255,0.2)' : 'rgba(212,175,55,0.25)'; ctx.fill();
    drawRelic(); ctx.restore();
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
  if ($('mute-btn')) $('mute-btn').addEventListener('click', () => AudioMod.toggle());
  if ($('tbtn')) $('tbtn').addEventListener('click', startTurn);
  if ($('rep-btn')) $('rep-btn').addEventListener('click', closeReport);
  if ($('win-mode-hud')) $('win-mode-hud').addEventListener('change', e => setWinMode(e.target.value));
  if ($('win-mode-start')) $('win-mode-start').addEventListener('change', e => setWinMode(e.target.value));

  Object.keys(CLASSES).forEach(u => {
    const btn = $('u-' + u);
    if (btn) btn.addEventListener('click', () => selUnit(u));
  });
  [[1, 15], [2, 15], [3, 20], [4, 25]].forEach(([id, cost]) => {
    const btn = $('b' + id);
    if (btn) btn.addEventListener('click', () => edict(side, id, cost));
  });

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
      soldiers.push(makeUnit(side, selType, x, y)); supply -= cost; playSfx('deploy');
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
    tip.innerHTML = `<b style="color:${col}">${NAMES[u.team]}</b><br>Tropa: <b>${unitName(u.team, u.type).toUpperCase()}</b>`
      + `<br><span style="color:#b7aa92">${UNIT_DESC[u.type] || ''}</span>`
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
        updateBattle(rc, bc); updateProjectiles(); stepped = true;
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
});
