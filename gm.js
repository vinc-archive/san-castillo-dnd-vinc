var lastRollText = 'Кубы мастера готовы.';
var unlocked = false;

var state = {
  chars: {
    jules: { hp: 15, res: 3 },
    felix: { hp: 12, res: 4 },
    rafa:  { hp: 15, res: 3 },
    connor:{ hp: 18, res: 4 }
  },
  npcHp: { g1: 12, g2: 12, g3: 12, k1: 14, k2: 14, k3: 14, k4: 14 },
  initList: [],
  initTurn: 0,
  combatMode: false,
  gifts: {},
  scenes: null,
  logs: []
};

function checkUnlock() {
  var inp = document.getElementById('lockInput');
  var err = document.getElementById('lockErr');
  if (!inp) return;
  if (inp.value.trim().toUpperCase() === PASSWORDS.gm.toUpperCase()) {
    sessionStorage.setItem('unlocked_gm', '1');
    unlocked = true;
    render();
  } else {
    err.textContent = 'НЕВЕРНЫЙ КОД ДОСТУПА';
  }
}

function saveState() { localStorage.setItem('sc_gm_state', JSON.stringify(state)); }
function loadState() {
  var raw = localStorage.getItem('sc_gm_state');
  if (raw) state = Object.assign({}, state, JSON.parse(raw));
}
function addLog(actor, text) {
  var time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  state.logs.unshift({ time: time, actor: actor, text: text });
  if (state.logs.length > 40) state.logs.pop();
}

function rollCustom(expr, label) {
  var parts = expr.split('+');
  var dice = parts[0].split('d');
  var cnt = parseInt(dice[0], 10);
  var sides = parseInt(dice[1], 10);
  var bonus = parts[1] ? parseInt(parts[1], 10) : 0;
  var sum = 0;
  for (var i = 0; i < cnt; i++) sum += Math.floor(Math.random() * sides) + 1;
  var tot = sum + bonus;
  var caption = label + ' (' + expr + ') = ' + tot;
  addLog('Мастер', caption);
  saveState();
  showDice(tot, caption, sides === 20 && sum === 20, sides === 20 && sum === 1);
}

function rollNpcAtk(npc) {
  var r = Math.floor(Math.random() * 20) + 1, tot = r + npc.atk;
  var msg = npc.name + ' (Атака): d20(' + r + ') + ' + npc.atk + ' = ' + tot + ' | Урон: ' + npc.dmg;
  addLog('NPC', msg);
  saveState(); render();
}

function showDice(val, caption, is20, is1) {
  var ov = document.getElementById('diceOverlay');
  if (!ov) return;
  ov.classList.remove('crit-20', 'crit-1');
  if (is20) ov.classList.add('crit-20');
  if (is1) ov.classList.add('crit-1');
  document.getElementById('diceCaption').textContent = caption;
  lastRollText = caption;
  ov.classList.add('show');
  var svg = document.getElementById('polySvg');
  svg.classList.remove('spinning');
  void svg.offsetWidth;
  svg.classList.add('spinning');
  var t = 0;
  var iv = setInterval(function() {
    document.getElementById('polyNumber').textContent = Math.floor(Math.random() * 20) + 1;
    if (++t >= 10) { clearInterval(iv); document.getElementById('polyNumber').textContent = val; }
  }, 50);
  clearTimeout(window._dt);
  window._dt = setTimeout(function() { ov.classList.remove('show'); }, 2200);
  render();
}

function getScenes() {
  if (!state.scenes) {
    state.scenes = GM_PRESET_TASKS.map(function(x) { return { text: x.text, urgent: !!x.urgent, done: false }; });
  }
  return state.scenes;
}
function toggleScene(i) { var sc = getScenes(); if (sc[i]) sc[i].done = !sc[i].done; saveState(); render(); }
function addScene(text, urgent) { if (text && text.trim()) { getScenes().push({ text: text.trim(), urgent: !!urgent, done: false }); saveState(); render(); } }
function delScene(i) { getScenes().splice(i, 1); saveState(); render(); }

function toggleGift(fromId, toId) {
  if (!state.gifts) state.gifts = {};
  var k = fromId + '_' + toId;
  state.gifts[k] = !state.gifts[k];
  saveState(); render();
}
function resetGifts() { state.gifts = {}; saveState(); render(); }

function changeHp(c, d) { state.chars[c].hp = Math.max(0, Math.min(CHARACTERS[c].hpMax, state.chars[c].hp + d)); saveState(); render(); }
function changeRes(c, d) { state.chars[c].res = Math.max(0, Math.min(CHARACTERS[c].resMax, state.chars[c].res + d)); saveState(); render(); }
function changeNpcHp(id, max, d) {
  if (!state.npcHp) state.npcHp = {};
  var cur = state.npcHp[id] !== undefined ? state.npcHp[id] : max;
  state.npcHp[id] = Math.max(0, Math.min(max, cur + d));
  saveState(); render();
}
function addInit(name, val) {
  if (!state.initList) state.initList = [];
  state.initList = state.initList.filter(function(item) { return item.name !== name; });
  state.initList.push({ name: name, val: Number(val) });
  state.initList.sort(function(a, b) { return b.val - a.val; });
  saveState(); render();
}
function nextTurn() { if (state.initList && state.initList.length) { state.initTurn = ((state.initTurn || 0) + 1) % state.initList.length; saveState(); render(); } }
function clearInit() { state.initList = []; state.initTurn = 0; saveState(); render(); }
function el(tag, cls, text, css) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; if (css) e.style.cssText = css; return e; }
function render() {
  var app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = '';

  if (!unlocked) {
    var ls = el('div', 'lock-screen'), lb = el('div', 'lock-box');
    lb.appendChild(el('div', 'hud-font', 'ТЕРМИНАЛ // МАСТЕР', 'color:var(--lagoon)'));
    lb.appendChild(el('h2', null, 'КОД ДОСТУПА', 'color:var(--gold);margin-top:6px'));
    var inp = el('input', 'lock-input');
    inp.id = 'lockInput'; inp.type = 'password'; inp.placeholder = 'ПАРОЛЬ';
    inp.onkeydown = function(e) { if (e.key === 'Enter') checkUnlock(); };
    var btn = el('button', 'big-action', 'ВОЙТИ В СИСТЕМУ', 'width:100%');
    btn.onclick = checkUnlock;
    var err = el('div', 'lock-err'); err.id = 'lockErr';
    lb.appendChild(inp); lb.appendChild(btn); lb.appendChild(err);
    ls.appendChild(lb); app.appendChild(ls);
    return;
  }

  var tb = el('div', 'topbar');
  tb.appendChild(el('div', 'hud-font', 'ПАНЕЛЬ МАСТЕРА // САН-КАСТИЛЬО', 'color:var(--fuchsia);font-size:18px'));

  var rightBtns = el('div', null, null, 'display:flex;gap:8px;flex-wrap:wrap');
  var cbBtn = el('button', 'mini-btn' + (state.combatMode ? ' dmg' : ''), state.combatMode ? 'БОЕВОЙ РЕЖИМ: ВКЛ' : 'БОЕВОЙ РЕЖИМ: ВЫКЛ', 'padding:6px 14px');
  cbBtn.onclick = function() { state.combatMode = !state.combatMode; saveState(); render(); };

  var gfBtn = el('button', 'mini-btn', 'СБРОС ПОДАРКОВ', 'padding:6px 14px;outline-color:var(--fuchsia);color:var(--fuchsia)');
  gfBtn.onclick = resetGifts;

  var rst = el('button', 'mini-btn dmg', 'СБРОС СЕССИИ', 'padding:6px 14px');
  rst.onclick = function() {
    if (confirm('Сбросить HP, ресурсы, сцены и лог к стартовым?')) {
      state.chars = { jules:{hp:15,res:3}, felix:{hp:12,res:4}, rafa:{hp:15,res:3}, connor:{hp:18,res:4} };
      state.npcHp = { g1:12, g2:12, g3:12, k1:14, k2:14, k3:14, k4:14 };
      state.initList = []; state.initTurn = 0; state.combatMode = false;
      state.gifts = {}; state.scenes = null; state.logs = [];
      saveState(); render();
    }
  };
  rightBtns.appendChild(cbBtn); rightBtns.appendChild(gfBtn); rightBtns.appendChild(rst);
  tb.appendChild(rightBtns);
  app.appendChild(tb);

  var cont = el('div', 'container');

  if (state.combatMode) {
    var bar = el('div', 'panel', null, 'margin-bottom:16px;border-color:var(--fuchsia);padding:12px');
    var iHead = el('div', 'panel-title', null, 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px');
    iHead.appendChild(el('span', null, 'ОЧЕРЕДЬ ИНИЦИАТИВЫ (БОЕВОЙ РЕЖИМ)'));
    var iControls = el('div', null, null, 'display:flex;gap:6px;flex-wrap:wrap');
    Object.values(CHARACTERS).forEach(function(pl) {
      var pb = el('button', 'mini-btn', '+ ' + pl.name.split(' ')[0].toUpperCase(), 'padding:4px 8px;outline-color:var(--gold);color:var(--gold)');
      pb.onclick = function() {
        var val = prompt('Инициатива для ' + pl.name.split(' ')[0] + ':', '10');
        if (val !== null && val !== '') addInit(pl.name.split(' ')[0], val);
      };
      iControls.appendChild(pb);
    });
    var bGuard = el('button', 'mini-btn', '+ ОХРАНА', 'padding:4px 10px');
    bGuard.onclick = function() { ['Охранник #1','Охранник #2','Охранник #3'].forEach(function(n) { addInit(n, Math.floor(Math.random()*20)+2); }); };
    var bKlaus = el('button', 'mini-btn', '+ КЛАУС', 'padding:4px 10px');
    bKlaus.onclick = function() { ['Боевик #1','Боевик #2','Боевик #3','Боевик #4'].forEach(function(n) { addInit(n, Math.floor(Math.random()*20)+3); }); };
    var bNext = el('button', 'mini-btn', 'СЛЕД. ХОД >>', 'padding:4px 12px;background:var(--gold);color:#000');
    bNext.onclick = nextTurn;
    var bClr = el('button', 'mini-btn dmg', 'ОЧИСТИТЬ', 'padding:4px 10px');
    bClr.onclick = clearInit;
    iControls.appendChild(bGuard); iControls.appendChild(bKlaus); iControls.appendChild(bNext); iControls.appendChild(bClr);
    iHead.appendChild(iControls);
    bar.appendChild(iHead);

    var iRow = el('div', null, null, 'display:flex;gap:8px;flex-wrap:wrap');
    if (!state.initList || !state.initList.length) {
      iRow.appendChild(el('span', null, 'Очередь пуста — добавь игроков или врагов кнопками выше.', 'color:var(--text-muted);font-size:13px'));
    } else {
      state.initList.forEach(function(item, idx) {
        var active = idx === (state.initTurn || 0);
        var chip = el('div', null, (active ? '>> ' : '') + item.name + ' [' + item.val + ']',
          'padding:6px 12px;border:2px solid #000;background:' + (active ? 'var(--gold)' : 'var(--bg-card-alt)') + ';color:' + (active ? '#000' : '#fff') + ';font-family:"Russo One",sans-serif;font-size:13px');
        iRow.appendChild(chip);
      });
    }
    bar.appendChild(iRow);
    cont.appendChild(bar);
  }

  var cardsRow = el('div', null, null, 'display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-bottom:18px');
  Object.values(CHARACTERS).forEach(function(c) {
    var cst = state.chars[c.id];
    var card = el('div', 'panel', null, 'border-color:var(--fuchsia)');
    var head = el('div', 'panel-title', null, 'display:flex;justify-content:space-between;align-items:center');
    head.appendChild(el('span', null, c.name));
    head.appendChild(el('span', 'feat-cost passive', 'КД ' + c.ac));
    card.appendChild(head);

    var hpRow = el('div', null, null, 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:14px');
    hpRow.appendChild(el('span', 'hud-font', 'HP: ' + cst.hp + ' / ' + c.hpMax, 'color:var(--lagoon)'));
    var hpBtns = el('div', null, null, 'display:flex;gap:4px');
    var hMinus = el('button', 'mini-btn dmg', '-1 HP', 'padding:4px 10px'); hMinus.onclick = function() { changeHp(c.id, -1); };
    var hPlus = el('button', 'mini-btn', '+1 HP', 'padding:4px 10px'); hPlus.onclick = function() { changeHp(c.id, 1); };
    hpBtns.appendChild(hMinus); hpBtns.appendChild(hPlus);
    hpRow.appendChild(hpBtns); card.appendChild(hpRow);

    var resRow = el('div', null, null, 'display:flex;justify-content:space-between;align-items:center;font-size:14px');
    resRow.appendChild(el('span', 'hud-font', 'РЕСУРС: ' + cst.res + ' / ' + c.resMax, 'color:var(--gold)'));
    var resBtns = el('div', null, null, 'display:flex;gap:4px');
    var rMinus = el('button', 'mini-btn dmg', '-1 РЕС', 'padding:4px 8px'); rMinus.onclick = function() { changeRes(c.id, -1); };
    var rPlus = el('button', 'mini-btn', '+1 РЕС', 'padding:4px 8px'); rPlus.onclick = function() { changeRes(c.id, 1); };
    resBtns.appendChild(rMinus); resBtns.appendChild(rPlus);
    resRow.appendChild(resBtns); card.appendChild(resRow);

    var giftRow = el('div', null, null, 'display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.1);font-size:12px');
    giftRow.appendChild(el('span', 'hud-font', 'ДАЛ:', 'color:var(--fuchsia)'));
    var gBtns = el('div', null, null, 'display:flex;gap:5px');
    Object.values(CHARACTERS).forEach(function(target) {
      if (target.id === c.id) return;
      var used = state.gifts && state.gifts[c.id + '_' + target.id];
      var letter = target.id.charAt(0).toUpperCase();
      var gb = el('button', 'mini-btn', letter,
        'padding:3px 10px;font-size:12px;outline-color:var(--fuchsia);' +
        (used ? 'opacity:0.3;background:#0b0714;color:var(--text-muted)' : 'background:var(--fuchsia);color:#fff'));
      gb.onclick = function() { toggleGift(c.id, target.id); };
      gBtns.appendChild(gb);
    });
    giftRow.appendChild(gBtns);
    card.appendChild(giftRow);

    cardsRow.appendChild(card);
  });
  cont.appendChild(cardsRow);
  if (typeof GM_NPCS !== 'undefined' && GM_NPCS.length) {
    var npcPanel = el('div', 'panel', null, 'margin-bottom:18px;border-color:var(--gold)');
    npcPanel.appendChild(el('div', 'panel-title', 'ПРОТИВНИКИ И NPC'));
    var npcGrid = el('div', null, null, 'display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px');
    GM_NPCS.forEach(function(npc) {
      var curHp = (state.npcHp && state.npcHp[npc.id] !== undefined) ? state.npcHp[npc.id] : npc.hpMax;
      var dead = curHp <= 0;
      var nc = el('div', 'feat-card', null, 'margin-bottom:0;opacity:' + (dead ? '0.45' : '1') + ';border-left-color:' + (dead ? '#555' : 'var(--gold)'));
      var topRow = el('div', 'feat-top');
      topRow.appendChild(el('strong', null, npc.name + (dead ? ' [ВЫБЫЛ]' : '')));
      topRow.appendChild(el('span', 'feat-cost passive', 'КД ' + npc.ac));
      nc.appendChild(topRow);
      var midRow = el('div', null, null, 'display:flex;justify-content:space-between;align-items:center;margin:6px 0;font-size:13px');
      midRow.appendChild(el('span', 'hud-font', 'HP: ' + curHp + ' / ' + npc.hpMax, 'color:' + (dead ? 'var(--text-muted)' : 'var(--fuchsia)')));
      var btns = el('div', null, null, 'display:flex;gap:4px');
      var b1 = el('button', 'mini-btn dmg', '-1', 'padding:2px 7px'); b1.onclick = function() { changeNpcHp(npc.id, npc.hpMax, -1); };
      var b5 = el('button', 'mini-btn dmg', '-5', 'padding:2px 7px'); b5.onclick = function() { changeNpcHp(npc.id, npc.hpMax, -5); };
      var bp = el('button', 'mini-btn', '+1', 'padding:2px 7px'); bp.onclick = function() { changeNpcHp(npc.id, npc.hpMax, 1); };
      btns.appendChild(b1); btns.appendChild(b5); btns.appendChild(bp);
      midRow.appendChild(btns); nc.appendChild(midRow);
      var atkBtn = el('button', 'mini-btn', 'АТАКА (+' + npc.atk + ' | УРОН ' + npc.dmg + ')', 'width:100%;margin-top:4px;outline-color:var(--gold);color:var(--gold)');
      atkBtn.onclick = function() { rollNpcAtk(npc); };
      nc.appendChild(atkBtn);
      npcGrid.appendChild(nc);
    });
    npcPanel.appendChild(npcGrid);
    cont.appendChild(npcPanel);
  }

  var bottomGrid = el('div', null, null, 'display:grid;grid-template-columns:1.2fr 1fr;gap:18px');
  var pTasks = el('div', 'panel');
  pTasks.appendChild(el('div', 'panel-title', 'ЧЕКЛИСТ СЦЕН МАСТЕРА'));
  var rw = el('div', null, null, 'display:flex;gap:6px;margin-bottom:10px');
  var ct = el('input', null, null, 'flex:1;padding:8px;background:#0b0714;border:2px solid #000;outline:1px solid var(--lagoon);color:#fff;user-select:text');
  ct.placeholder = 'Вписать новую сцену или заметку...';
  ct.onkeydown = function(e) { if (e.key === 'Enter') { addScene(ct.value, false); ct.value = ''; } };
  var bOk = el('button', 'mini-btn', '+ СЦЕНА', 'flex:0 0 80px');
  bOk.onclick = function() { addScene(ct.value, false); ct.value = ''; };
  var bUr = el('button', 'mini-btn dmg', '+ [!]', 'flex:0 0 55px');
  bUr.onclick = function() { addScene(ct.value, true); ct.value = ''; };
  rw.appendChild(ct); rw.appendChild(bOk); rw.appendChild(bUr); pTasks.appendChild(rw);

  getScenes().forEach(function(x, idx) {
    var row = el('div', null, null, 'display:flex;gap:6px;align-items:center;margin-bottom:6px');
    var b = el('button', 'gm-task-btn' + (x.urgent ? ' urgent' : ''),
      (x.done ? '[✓] ' : '[  ] ') + (x.urgent ? '[!] ' : '') + x.text,
      'margin-bottom:0;flex:1;' + (x.done ? 'opacity:0.4;text-decoration:line-through' : ''));
    b.onclick = function() { toggleScene(idx); };
    var del = el('button', 'mini-btn dmg', '×', 'flex:0 0 32px;padding:8px 0');
    del.onclick = function() { delScene(idx); };
    row.appendChild(b); row.appendChild(del);
    pTasks.appendChild(row);
  });

  pTasks.appendChild(el('div', 'panel-title', 'КУБЫ МАСТЕРА', 'margin-top:14px'));
  var fd = el('div', 'free-dice');
  ['1d4','1d6','1d8','1d10','1d12','1d20','1d100'].forEach(function(d) {
    var dc = el('button', 'die-chip', d); dc.onclick = function() { rollCustom(d, 'Мастер'); };
    fd.appendChild(dc);
  });
  pTasks.appendChild(fd); bottomGrid.appendChild(pTasks);

  var pLogs = el('div', 'panel', null, 'max-height:620px;overflow-y:auto');
  pLogs.appendChild(el('div', 'panel-title', 'ЖУРНАЛ МАСТЕРА И NPC'));
  if (!state.logs.length) pLogs.appendChild(el('p', null, 'Бросков пока нет.', 'color:var(--text-muted);font-size:14px'));
  state.logs.forEach(function(l) {
    pLogs.appendChild(el('div', 'log-entry', '[' + l.time + '] ' + l.actor + ': ' + l.text));
  });
  bottomGrid.appendChild(pLogs);
  cont.appendChild(bottomGrid);
  app.appendChild(cont);
}

window.addEventListener('DOMContentLoaded', function() {
  if (sessionStorage.getItem('unlocked_gm') === '1') unlocked = true;
  loadState();
  render();
});

(function() {
  var c = document.createElement('canvas'); c.width = 26; c.height = 26;
  var ctx = c.getContext('2d');
  ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(23, 11); ctx.lineTo(13, 14); ctx.lineTo(10, 24); ctx.closePath();
  ctx.fillStyle = '#00e5ff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#000000'; ctx.stroke();
  var st = document.createElement('style');
  st.textContent = 'html,body,button,a,input,.feat-card,.die-chip,.mini-btn,.gm-task-btn,.dice-overlay{cursor:url(' + c.toDataURL() + ') 2 2,auto!important}';
  document.head.appendChild(st);
})();
