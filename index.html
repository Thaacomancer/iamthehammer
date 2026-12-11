<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Crónicas do Tasco &amp; Relíquia Eterna</title>
  <style>
    :root {
      --accent: #e74c3c; --bg-tint: #1e1210; --gold: #d4af37;
      --panel: rgba(20, 16, 13, 0.92); --border: rgba(212, 175, 55, 0.28);
      --text: #f0e6d2; --muted: #b7aa92;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh;
      background: radial-gradient(circle at top, var(--bg-tint) 0%, #0b0908 75%);
      color: var(--text); font-family: Georgia, "Times New Roman", serif;
      display: flex; flex-direction: column; align-items: center;
      padding: 12px 14px 20px; gap: 10px; transition: background 0.35s ease;
    }
    .hud-top, .hud-bottom {
      width: 100%; max-width: 1100px; background: var(--panel);
      border: 1px solid var(--border); border-radius: 10px;
      padding: 10px 14px; box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
    }
    .hud-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; font-size: 13.5px; }
    .stat-group { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .stat b { color: var(--gold); }
    .g { color: #58d68d; font-weight: bold; }
    .r { color: #ec7063; font-weight: bold; }
    button, select {
      background: linear-gradient(180deg, #2b221a, #191410); color: var(--text);
      border: 1px solid rgba(212, 175, 55, 0.35); border-radius: 7px;
      padding: 7px 11px; font-family: inherit; font-size: 12.5px; cursor: pointer;
    }
    button:hover:not(:disabled), select:hover:not(:disabled) { border-color: var(--accent); transform: translateY(-1px); }
    button:disabled, select:disabled { opacity: 0.42; cursor: not-allowed; }
    button.sel {
      border-color: var(--gold);
      box-shadow: 0 0 0 1px var(--gold), inset 0 0 12px rgba(212, 175, 55, 0.22);
      background: linear-gradient(180deg, #3c2e1e, #221911);
    }
    #tbtn { background: linear-gradient(180deg, var(--accent), #7c241b); border-color: rgba(255,255,255,0.25); font-weight: bold; padding: 8px 15px; }
    .board-wrap { position: relative; width: 100%; max-width: 1100px; border-radius: 12px; overflow: hidden; border: 2px solid var(--border); box-shadow: 0 16px 40px rgba(0,0,0,0.75); background: #14100d; }
    canvas { display: block; width: 100%; height: auto; }
    .hud-bottom { display: grid; grid-template-columns: 1.35fr 1fr; gap: 12px; }
    @media (max-width: 860px) { .hud-bottom { grid-template-columns: 1fr; } }
    .panel-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin-bottom: 6px; }
    .btn-row { display: flex; flex-wrap: wrap; gap: 6px; }
    #log { width: 100%; max-width: 1100px; min-height: 36px; background: rgba(14,11,9,0.88); border: 1px solid rgba(212,175,55,0.18); border-radius: 8px; padding: 8px 12px; font-size: 13px; color: #e8dcc4; }
    #tip { position: fixed; display: none; pointer-events: none; z-index: 50; background: rgba(15,12,10,0.96); border: 1px solid var(--gold); border-radius: 8px; padding: 8px 10px; font-size: 12px; line-height: 1.4; }
    .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.78); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 100; }
    #report-modal { display: none; }
    .card { width: 100%; max-width: 540px; background: #191410; border: 1px solid var(--gold); border-radius: 12px; padding: 22px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.85); }
    .card h2, .card h3 { margin-top: 0; color: var(--gold); }
    .field { margin: 12px 0; text-align: left; }
    .field label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 5px; }
    .field select { width: 100%; }
    .choice-row { display: flex; gap: 12px; justify-content: center; margin-top: 16px; flex-wrap: wrap; }
    .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 14px 0; text-align: left; font-size: 13px; }
    .stat-box { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; padding: 10px; }
  </style>
</head>
<body>
  <div class="hud-top">
    <div class="stat-group">
      <div class="stat">Turno: <b id="tn">1</b></div>
      <div class="stat">Fase: <b id="ph">MOBILIZAR</b></div>
      <div class="stat">Almas: <b id="s">30</b></div>
      <div class="stat">Provisões: <b id="dp">10</b></div>
      <div class="stat">Legião: <b id="rc">0</b> vs Café: <b id="bc">0</b></div>
      <div class="stat">Relíquia: <b id="rform">HAMMER</b> (<span id="rhold">0/180</span>)</div>
      <div class="stat">Mítica: <span id="mythic-cd" class="g">Pronto! (1 / 10 Turnos)</span></div>
    </div>
    <div class="stat-group">
      <select id="win-mode-hud" onchange="setWinMode(this.value)" title="Condição de vitória">
        <option value="annihilation">Vitória: Aniquilação</option>
        <option value="relic_control">Vitória: Domínio Relíquia (180)</option>
        <option value="turn_limit">Vitória: 5 Turnos</option>
        <option value="mythic_hunt">Vitória: Caça à Mítica</option>
      </select>
      <button id="mute-btn" onclick="toggleSound()">🔊 Som: ON</button>
      <button id="tbtn" onclick="startTurn()">⚔️ INICIAR BATALHA</button>
    </div>
  </div>

  <div class="board-wrap"><canvas id="c" width="1100" height="430"></canvas></div>

  <div class="hud-bottom">
    <div>
      <div class="panel-title">Tropas (Esq. mobiliza · Dir. devolve provisões)</div>
      <div class="btn-row">
        <button id="u-soldier" class="sel" onclick="selUnit('soldier')">Caralhudo (1)</button>
        <button id="u-flanker" onclick="selUnit('flanker')">Colhaozudo (2)</button>
        <button id="u-archer" onclick="selUnit('archer')">Pintelhudo (2)</button>
        <button id="u-cannon" onclick="selUnit('cannon')">Canhão (2)</button>
        <button id="u-healer" onclick="selUnit('healer')">Ganzudo (3)</button>
        <button id="u-buffer" onclick="selUnit('buffer')">Rabudo (3)</button>
        <button id="u-berserker" onclick="selUnit('berserker')"><span id="mythic-name">Unidade Mítica (8)</span></button>
      </div>
    </div>
    <div>
      <div class="panel-title">Editos de Sangue (Almas)</div>
      <div class="btn-row">
        <button id="b1" onclick="edict(side, 1, 15)">Armadura Titânica (15)</button>
        <button id="b2" onclick="edict(side, 2, 15)">Fúria Fanática (15)</button>
        <button id="b3" onclick="edict(side, 3, 20)">Recrutamento (20)</button>
        <button id="b4" onclick="edict(side, 4, 25)">Ira Divina (25)</button>
      </div>
    </div>
  </div>

  <div id="log">Escolhe a condição de vitória e a tua fação.</div>
  <div id="tip"></div>

  <div id="modal" class="overlay">
    <div class="card">
      <h2>Configurar Campanha</h2>
      <div class="field">
        <label for="win-mode-start">Condição de Vitória</label>
        <select id="win-mode-start" onchange="setWinMode(this.value)">
          <option value="annihilation">Aniquilação — Elimina todo o exército rival</option>
          <option value="relic_control">Domínio da Relíquia — Acumula 180 pts com a Relíquia</option>
          <option value="turn_limit">Duelo de 5 Turnos — Maior pontuação total ao fim de 5 turnos</option>
          <option value="mythic_hunt">Caça à Mítica — Abate a Unidade Mítica inimiga (ou aniquila)</option>
        </select>
      </div>
      <div class="choice-row">
        <button onclick="pick('r')" style="border-color:#e74c3c;">🔴 Legião do Grande Zé Bolas</button>
        <button onclick="pick('b')" style="border-color:#3498db;">🔵 Os Malvados do Café da Vera</button>
      </div>
    </div>
  </div>

  <div id="report-modal" class="overlay">
    <div class="card">
      <h3 id="rep-title">Relatório do Turno</h3>
      <p id="rep-note" style="color:var(--muted);font-size:13px;"></p>
      <div class="stats-grid">
        <div class="stat-box"><b style="color:#e74c3c;">Legião do Grande Zé Bolas</b><br>Dano: <span id="rep-rdmg">0</span><br>Abates: <span id="rep-rkills">0</span><br>Sobreviventes: <span id="rep-rsurv">0</span></div>
        <div class="stat-box"><b style="color:#3498db;">Os Malvados do Café da Vera</b><br>Dano: <span id="rep-bdmg">0</span><br>Abates: <span id="rep-bkills">0</span><br>Sobreviventes: <span id="rep-bsurv">0</span></div>
      </div>
      <button id="rep-btn" onclick="closeReport()">AVANÇAR</button>
    </div>
  </div>

  <script src="Game.js"></script>
</body>
</html>
