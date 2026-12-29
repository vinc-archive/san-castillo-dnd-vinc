var activeTab = 'sheet';
var rollMode = 'normal';
var lastRollText = 'Нажми на характеристику или навык.';
var lastTaskId = null;
var lastRollId = null;
var isFirstLoad = true;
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
  task: null,
  lastRoll: null,
  felixSignal: false,
  gifts: {},
  logs: []
};

function checkUnlock() {
  var inp = document.getElementById('lockInput');
  var err = document.getElementById('lockErr');
  if (!inp) return;
  if (inp.value.trim().toUpperCase() === PASSWORDS[PAGE_ROLE].toUpperCase()) {
    sessionStorage.setItem('unlocked_' + PAGE_ROLE, '1');
    unlocked = true;
    render();
  } else {
    err.textContent = 'НЕВЕРНЫЙ КОД ДОСТУПА';
  }
}

function saveState() {
  localStorage.setItem('sc_gta_state', JSON.stringify(state));
}

function loadState() {
  var raw = localStorage.getItem('sc_gta_state');
  if (raw) applyIncoming(JSON.parse(raw));
  else isFirstLoad = false;
}

function applyIncoming(inc) {
  state = Object.assign({}, state, inc);
  if (isFirstLoad) {
    isFirstLoad = false;
    if (state.task) lastTaskId = state.task.id;
    if (state.lastRoll) {
      lastRollId = state.lastRoll.id;
      lastRollText = state.lastRoll.caption;
    }
    render();
    return;
  }
  if (unlocked && state.task && state.task.id !== lastTaskId) {
    lastTaskId = state.task.id;
    var t = document.getElementById('missionToast');
    if (t) {
      t.classList.toggle('urgent', !!state.task.urgent);
      document.getElementById('missionTag').textContent = state.task.urgent ? '[!] ТРЕВОГА // НОВАЯ ЦЕЛЬ' : 'ЗАДАНИЕ ОБНОВЛЕНО';
      document.getElementById('missionText').textContent = state.task.text;
      t.classList.add('visible');
      setTimeout(function() { t.classList.remove('visible'); }, 6000);
    }
  }
  if (unlocked && state.lastRoll && state.lastRoll.id !== lastRollId) {
    lastRollId = state.lastRoll.id;
    showDice(state.lastRoll.val, state.lastRoll.caption, state.lastRoll.is20, state.lastRoll.is1);
  }
  render();
}

window.addEventListener('storage', function(e) { if (e.key === 'sc_gta_state') loadState(); });

function broadcastRoll(val, caption, is20, is1) {
  var actor = CHARACTERS[PAGE_ROLE] ? CHARACTERS[PAGE_ROLE].name.split(' ')[0] : 'МАСТЕР';
  var full = '[' + actor + '] ' + caption;
  state.lastRoll = { id: Date.now() + Math.random(), val: val, caption: full, is20: is20, is1: is1 };
  lastRollId = state.lastRoll.id;
  var time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  state.logs.unshift({ time: time, actor: actor, text: caption });
  if (state.logs.length > 30) state.logs.pop();
  saveState();
  showDice(val, full, is20, is1);
}

function rollD20(label, mod) {
  var r1 = Math.floor(Math.random() * 20) + 1;
  var r2 = Math.floor(Math.random() * 20) + 1;
  var raw = rollMode === 'adv' ? Math.max(r1, r2) : (rollMode === 'dis' ? Math.min(r1, r2) : r1);
  var tot = raw + mod;
  if (label === 'Инициатива' && CHARACTERS[PAGE_ROLE]) {
    addInit(CHARACTERS[PAGE_ROLE].name.split(' ')[0], tot);
  }
  var mStr = mod >= 0 ? '+ ' + mod : '- ' + Math.abs(mod);
  broadcastRoll(raw, label + ': d20(' + raw + ') ' + mStr + ' = ' + tot, raw === 20, tot <= 1);
}

function rollCustom(expr, label) {
  if (expr === 'COIN') {
    var s = Math.random() < 0.5 ? 'ОРЁЛ' : 'РЕШКА';
    broadcastRoll(s, label + ': ' + s, s === 'ОРЁЛ', s === 'РЕШКА');
    return;
  }
  if (expr === '3x1d4') {
    var a = [Math.floor(Math.random() * 4) + 1, Math.floor(Math.random() * 4) + 1, Math.floor(Math.random() * 4) + 1];
    broadcastRoll(a[0] + a[1] + a[2], label + ': [' + a.join(',') + '] = ' + (a[0] + a[1] + a[2]), false, false);
    return;
  }
  var parts = expr.split('+');
  var dice = parts[0].split('d');
  var cnt = parseInt(dice[0], 10);
  var sides = parseInt(dice[1], 10);
  var bonus = parts[1] ? parseInt(parts[1], 10) : 0;
  var sum = 0;
  for (var i = 0; i < cnt; i++) sum += Math.floor(Math.random() * sides) + 1;
  var tot = sum + bonus;
  broadcastRoll(tot, label + ' (' + expr + ') = ' + tot, sides === 20 && sum === 20, false);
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
    if (++t >= 10) {
      clearInterval(iv);
      document.getElementById('polyNumber').textContent = val;
    }
  }, 50);
  clearTimeout(window._dt);
  window._dt = setTimeout(function() { ov.classList.remove('show'); }, 2200);
  render();
}

function changeHp(c, d) { state.chars[c].hp = Math.max(0, Math.min(CHARACTERS[c].hpMax, state.chars[c].hp + d)); saveState(); render(); }
function changeRes(c, d) { state.chars[c].res = Math.max(0, Math.min(CHARACTERS[c].resMax, state.chars[c].res + d)); saveState(); render(); }
function toggleGift(fromId, toId) {
  if (!state.gifts) state.gifts = {};
  var k = fromId + '_' + toId;
  state.gifts[k] = !state.gifts[k];
  saveState(); render();
}

function resetGifts() {
  state.gifts = {};
  saveState(); render();
}
function toggleRes(c, i) { state.chars[c].res = i < state.chars[c].res ? i : i + 1; saveState(); render(); }
function useFeat(c, i) {
  var f = CHARACTERS[c].features[i];
  if (f.interactive && state.chars[c].res > 0) { state.chars[c].res--; saveState(); }
  if (f.roll) rollCustom(f.roll, f.title); else render();
}
function changeNpcHp(id, max, d) {
  if (!state.npcHp) state.npcHp = {};
  var cur = state.npcHp[id] !== undefined ? state.npcHp[id] : max;
  state.npcHp[id] = Math.max(0, Math.min(max, cur + d));
  saveState(); render();
}
function rollNpcAtk(npc) {
  var r = Math.floor(Math.random() * 20) + 1, tot = r + npc.atk;
  var msg = npc.name + ' (Атака): d20(' + r + ') + ' + npc.atk + ' = ' + tot + ' | Урон: ' + npc.dmg;
  var time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  state.logs.unshift({ time: time, actor: 'NPC', text: msg });
  if (state.logs.length > 30) state.logs.pop();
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
function sendTask(text, urgent) { if (text && text.trim()) { state.task = { id: Date.now(), text: text.trim(), urgent: urgent }; lastTaskId = state.task.id; saveState(); applyIncoming(state); } }
function el(tag, cls, text, css) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; if (css) e.style.cssText = css; return e; }
function render() {
  var app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = '';

  if (!unlocked) {
    var ls = el('div', 'lock-screen'), lb = el('div', 'lock-box');
    lb.appendChild(el('div', 'hud-font', 'ТЕРМИНАЛ // ' + PAGE_ROLE.toUpperCase(), 'color:var(--lagoon)'));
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

  if (PAGE_ROLE === 'gm') {
    var tb = el('div', 'topbar');
    tb.appendChild(el('div', 'hud-font', 'ПАНЕЛЬ МАСТЕРА // САН-КАСТИЛЬО', 'color:var(--fuchsia);font-size:18px'));

    var rightBtns = el('div', null, null, 'display:flex;gap:8px;flex-wrap:wrap');
    var cbBtn = el('button', 'mini-btn' + (state.combatMode ? ' dmg' : ''), state.combatMode ? 'БОЕВОЙ РЕЖИМ: ВКЛ' : 'БОЕВОЙ РЕЖИМ: ВЫКЛ', 'padding:6px 14px');
    cbBtn.onclick = function() { state.combatMode = !state.combatMode; saveState(); render(); };

    var rst = el('button', 'mini-btn dmg', 'СБРОС СЕССИИ', 'padding:6px 14px');
    rst.onclick = function() {
      if (confirm('Сбросить HP, ресурсы и лог к стартовым?')) {
        state.chars = { jules:{hp:15,res:3}, felix:{hp:12,res:4}, rafa:{hp:15,res:3}, connor:{hp:18,res:4} };
        state.npcHp = { g1:12, g2:12, g3:12, k1:14, k2:14, k3:14, k4:14 };
        state.initList = []; state.initTurn = 0; state.combatMode = false;
        state.logs = []; state.felixSignal = false; state.task = null;
        saveState(); render();
      }
    };
    rightBtns.appendChild(cbBtn); rightBtns.appendChild(rst);
    var gfBtn = el('button', 'mini-btn', 'СБРОС ПОДАРКОВ', 'padding:6px 14px;outline-color:var(--fuchsia);color:var(--fuchsia)');
    gfBtn.onclick = resetGifts;
    rightBtns.appendChild(gfBtn);
    tb.appendChild(rightBtns);
    app.appendChild(tb);

    var cont = el('div', 'container');

    if (state.combatMode) {
      var bar = el('div', 'panel', null, 'margin-bottom:16px;border-color:var(--fuchsia);padding:12px');
      var iHead = el('div', 'panel-title', null, 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px');
      iHead.appendChild(el('span', null, 'ОЧЕРЕДЬ ИНИЦИАТИВЫ (БОЕВОЙ РЕЖИМ)'));
      var iControls = el('div', null, null, 'display:flex;gap:6px;flex-wrap:wrap');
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
        iRow.appendChild(el('span', null, 'Очередь пуста — игроки жмут «Инициатива», или добавь врагов кнопками.', 'color:var(--text-muted);font-size:13px'));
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

    if (state.felixSignal) {
      cont.appendChild(el('div', 'hud-font', '[!] ТАЙНЫЙ СИГНАЛ ОТ ФЕЛИКСА: ЖУЧОК #2 УСТАНОВЛЕН', 'padding:12px;background:var(--fuchsia-dim);border:3px solid var(--fuchsia);margin-bottom:16px;color:#fff'));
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

    var bottomGrid = el('div', null, null, 'display:grid;grid-template-columns:1fr 1.2fr;gap:18px');
    var pTasks = el('div', 'panel');
    pTasks.appendChild(el('div', 'panel-title', 'ПУШ-ЗАДАЧИ ИГРОКАМ'));
    var rw = el('div', null, null, 'display:flex;gap:6px;margin-bottom:10px');
    var ct = el('input', null, null, 'flex:1;padding:8px;background:#0b0714;border:2px solid #000;outline:1px solid var(--lagoon);color:#fff;user-select:text');
    ct.placeholder = 'Своя задача...';
    var bOk = el('button', 'mini-btn', 'ОБЫЧН.', 'flex:0 0 70px'); bOk.onclick = function() { sendTask(ct.value, false); ct.value = ''; };
    var bUr = el('button', 'mini-btn dmg', 'ТРЕВОГА', 'flex:0 0 75px'); bUr.onclick = function() { sendTask(ct.value, true); ct.value = ''; };
    rw.appendChild(ct); rw.appendChild(bOk); rw.appendChild(bUr); pTasks.appendChild(rw);

    GM_PRESET_TASKS.forEach(function(x) {
      var b = el('button', 'gm-task-btn' + (x.urgent ? ' urgent' : ''), (x.urgent ? '[!] ' : '') + x.text);
      b.onclick = function() { sendTask(x.text, x.urgent); };
      pTasks.appendChild(b);
    });
    pTasks.appendChild(el('div', 'panel-title', 'КУБЫ МАСТЕРА', 'margin-top:14px'));
    var fd = el('div', 'free-dice');
['1d4','1d6','1d8','1d10','1d12','1d20','1d100'].forEach(function(d) {
var dc = el('button', 'die-chip', d); dc.onclick = function() { rollCustom(d, 'Мастер'); };
fd.appendChild(dc);
});
pTasks.appendChild(fd); bottomGrid.appendChild(pTasks);
var pLogs = el('div', 'panel', null, 'max-height:620px;overflow-y:auto');
pLogs.appendChild(el('div', 'panel-title', 'ИСТОРИЯ БРОСКОВ'));
if (!state.logs.length) pLogs.appendChild(el('p', null, 'Пока никто не бросал кубы.', 'color:var(--text-muted);font-size:14px'));
state.logs.forEach(function(l) {
pLogs.appendChild(el('div', 'log-entry', '[' + l.time + '] ' + l.actor + ': ' + l.text));
});
bottomGrid.appendChild(pLogs);
cont.appendChild(bottomGrid);
app.appendChild(cont);
return;
}
  var ch = CHARACTERS[PAGE_ROLE], st = state.chars[PAGE_ROLE];
  var hpPct = Math.round((st.hp / ch.hpMax) * 100), dexMod = ch.stats[1].mod;

  var top = el('div', 'topbar'), tabs = el('div', 'tabs');
  var t1 = el('button', 'tab-btn' + (activeTab === 'sheet' ? ' active' : ''), 'ПЕРСОНАЖ');
  t1.onclick = function() { activeTab = 'sheet'; render(); };
  var t2 = el('button', 'tab-btn' + (activeTab === 'team' ? ' active' : ''), 'КОМАНДА');
  t2.onclick = function() { activeTab = 'team'; render(); };
  tabs.appendChild(t1); tabs.appendChild(t2);
  if (PAGE_ROLE === 'felix') {
    var t3 = el('button', 'tab-btn secret-tab' + (activeTab === 'secret' ? ' active' : ''), 'ЗАМЕТКИ');
    t3.onclick = function() { activeTab = 'secret'; render(); };
    tabs.appendChild(t3);
  }
  top.appendChild(tabs);
  top.appendChild(el('div', 'hud-font', 'САН-КАСТИЛЬО // ' + ch.name, 'color:var(--gold);font-size:14px'));
  app.appendChild(top);

  if (state.combatMode && state.initList && state.initList.length) {
    var cbar = el('div', null, null, 'background:#0f0a1c;border-bottom:3px solid var(--fuchsia);padding:10px 20px;display:flex;align-items:center;gap:10px;flex-wrap:wrap');
    cbar.appendChild(el('span', 'hud-font', 'ОЧЕРЕДЬ БОЯ:', 'color:var(--fuchsia);font-size:13px'));
    state.initList.forEach(function(item, idx) {
      var isTurn = idx === (state.initTurn || 0);
      cbar.appendChild(el('span', null, (isTurn ? '>> ' : '') + item.name + ' (' + item.val + ')',
        'padding:5px 12px;border:2px solid #000;font-family:"Russo One",sans-serif;font-size:12px;background:' + (isTurn ? 'var(--gold)' : 'var(--bg-card-alt)') + ';color:' + (isTurn ? '#000' : '#fff')));
    });
    app.appendChild(cbar);
  }

  var cont = el('div', 'container');
  if (activeTab === 'team') {
    var tg = el('div', 'team-grid');
    Object.values(CHARACTERS).forEach(function(m) {
      var mp = el('div', 'panel'), pb = el('div', 'portrait-box'), im = el('img');
      im.src = m.art; im.onerror = function() { this.style.display = 'none'; };
      pb.appendChild(im);
      var po = el('div', 'portrait-overlay');
      po.appendChild(el('h3', null, m.name));
      po.appendChild(el('div', null, m.archetype, 'color:var(--lagoon);font-size:12px'));
      pb.appendChild(po); mp.appendChild(pb);
      mp.appendChild(el('p', null, m.publicSummary, 'color:var(--text-muted);font-size:13px'));
      tg.appendChild(mp);
    });
    cont.appendChild(tg);
  } else if (activeTab === 'secret' && PAGE_ROLE === 'felix') {
    var sp = el('div', 'panel', null, 'max-width:720px;margin:0 auto;border-color:var(--fuchsia)');
    sp.appendChild(el('div', 'panel-title', ch.secretDossier.title, 'color:var(--fuchsia)'));
    var ul = el('ul', 'gear-list', null, 'color:#fff');
    ch.secretDossier.text.forEach(function(l) { ul.appendChild(el('li', null, l)); });
    sp.appendChild(ul);
    var sb = el('button', 'big-action', state.felixSignal ? 'СИГНАЛ ОТПРАВЛЕН МАСТЕРУ' : 'ПОДАТЬ СИГНАЛ МАСТЕРУ (ЖУЧОК #2)', 'width:100%;margin-top:14px;outline-color:var(--fuchsia)');
    sb.onclick = function() { state.felixSignal = !state.felixSignal; saveState(); render(); };
    sp.appendChild(sb); cont.appendChild(sp);
  } else {
    var g3 = el('div', 'grid-3'), c1 = el('div', 'panel'), pb1 = el('div', 'portrait-box'), im1 = el('img');
    im1.src = ch.art; im1.onerror = function() { this.style.display = 'none'; };
    pb1.appendChild(im1);
    var po1 = el('div', 'portrait-overlay');
    po1.appendChild(el('h2', null, ch.name));
    po1.appendChild(el('div', null, ch.archetype, 'color:var(--lagoon);font-size:12px'));
    pb1.appendChild(po1); c1.appendChild(pb1);

    var hph = el('div', 'hud-font', null, 'display:flex;justify-content:space-between');
    hph.appendChild(el('span', null, 'ЗДОРОВЬЕ'));
    hph.appendChild(el('span', null, st.hp + '/' + ch.hpMax, 'color:var(--fuchsia)'));
    c1.appendChild(hph);
    var hpbg = el('div', 'hp-bar-bg');
    hpbg.appendChild(el('div', 'hp-bar-fill', null, 'width:' + hpPct + '%'));
    c1.appendChild(hpbg);
    var hpr = el('div', 'btn-row');
    var hm = el('button', 'mini-btn dmg', '-1 HP'); hm.onclick = function() { changeHp(PAGE_ROLE, -1); };
    var hpB = el('button', 'mini-btn', '+1 HP'); hpB.onclick = function() { changeHp(PAGE_ROLE, 1); };
    hpr.appendChild(hm); hpr.appendChild(hpB); c1.appendChild(hpr);

    var rsh = el('div', 'hud-font', null, 'display:flex;justify-content:space-between');
    rsh.appendChild(el('span', null, 'РЕСУРС'));
    rsh.appendChild(el('span', null, st.res + '/' + ch.resMax, 'color:var(--gold)'));
    c1.appendChild(rsh);
    var rd = el('div', 'res-dots');
    for (var i = 0; i < ch.resMax; i++) {
      (function(ix) {
        var d = el('div', 'res-dot' + (ix < st.res ? ' active' : ''), 'I');
        d.onclick = function() { toggleRes(PAGE_ROLE, ix); };
        rd.appendChild(d);
      })(i);
    }
    c1.appendChild(rd);
    c1.appendChild(el('div', 'panel-title', 'СНАРЯЖЕНИЕ'));
    var gul = el('ul', 'gear-list');
    ch.gear.forEach(function(g) { gul.appendChild(el('li', null, g)); });
    c1.appendChild(gul); g3.appendChild(c1);

    var c2 = el('div', 'panel');
    c2.appendChild(el('div', 'panel-title', 'ПОКАЗАТЕЛИ'));
    var cbs = el('div', 'core-boxes');
    [['КД', ch.ac, ''], ['АТАКА', '+' + ch.atk, ''], ['УРОН', ch.dmg, 'color:var(--gold)']].forEach(function(b) {
      var cb = el('div', 'core-box');
      cb.appendChild(el('div', 'lbl', b[0]));
      cb.appendChild(el('div', 'val', String(b[1]), b[2]));
      cbs.appendChild(cb);
    });
    c2.appendChild(cbs);

    var rmb = el('div', 'roll-mode-bar');
    [['normal', 'ОБЫЧН.'], ['adv', 'ПРЕИМ.'], ['dis', 'ПОМЕХА']].forEach(function(m) {
      var mb = el('button', 'mode-btn' + (rollMode === m[0] ? ' active' : ''), m[1]);
      mb.onclick = function() { rollMode = m[0]; render(); };
      rmb.appendChild(mb);
    });
    c2.appendChild(rmb);

    var ab = el('div', 'action-btns');
    var ba1 = el('button', 'big-action', 'АТАКА (+' + ch.atk + ')');
    ba1.onclick = function() { rollD20('Атака (урон ' + ch.dmg + ')', ch.atk); };
    var ba2 = el('button', 'big-action', 'ИНИЦИАТИВА (' + (dexMod >= 0 ? '+' + dexMod : dexMod) + ')');
    ba2.onclick = function() { rollD20('Инициатива', dexMod); };
    ab.appendChild(ba1); ab.appendChild(ba2); c2.appendChild(ab);

    c2.appendChild(el('div', 'panel-title', 'ХАРАКТЕРИСТИКИ'));
    ch.stats.forEach(function(s) {
      var rr = el('div', 'roll-row');
      rr.onclick = function() { rollD20(s.key, s.mod); };
      rr.appendChild(el('span', null, s.key + ' (' + s.val + ')'));
      rr.appendChild(el('span', 'roll-badge', s.mod >= 0 ? '+' + s.mod : String(s.mod)));
      c2.appendChild(rr);
    });

    c2.appendChild(el('div', 'panel-title', 'НАВЫКИ', 'margin-top:12px'));
    ch.skills.forEach(function(s) {
      var sr = el('div', 'roll-row');
      sr.onclick = function() { rollD20(s.name, s.total); };
      sr.appendChild(el('span', null, s.name));
      sr.appendChild(el('span', 'roll-badge', '+' + s.total));
      c2.appendChild(sr);
    });

    c2.appendChild(el('div', 'panel-title', 'СВОБОДНЫЕ КУБЫ', 'margin-top:12px'));
    var fd2 = el('div', 'free-dice');
    ['1d4','1d6','1d8','1d10','1d12','1d20','1d100'].forEach(function(d) {
      var dc2 = el('button', 'die-chip', d);
      dc2.onclick = function() { rollCustom(d, 'Бросок'); };
      fd2.appendChild(dc2);
    });
    c2.appendChild(fd2); g3.appendChild(c2);

    var c3 = el('div', 'panel');
    c3.appendChild(el('div', 'panel-title', 'ПЯТЬ ФИШЕК'));
    ch.features.forEach(function(f, ix) {
      var fc3 = el('div', 'feat-card' + (f.interactive || f.roll ? ' interactive' : ''));
      if (f.interactive || f.roll) fc3.onclick = function() { useFeat(PAGE_ROLE, ix); };
      var ft3 = el('div', 'feat-top');
      ft3.appendChild(el('strong', null, f.title));
      ft3.appendChild(el('span', 'feat-cost' + (f.interactive ? '' : ' passive'), f.cost));
      fc3.appendChild(ft3);
      fc3.appendChild(el('div', 'feat-desc', f.desc));
      c3.appendChild(fc3);
    });

    var lrb = el('div', null, null, 'margin-top:12px;padding:10px;border:2px solid var(--gold);font-size:13px;background:#0b0714');
    lrb.appendChild(el('div', 'hud-font', 'ПОСЛЕДНИЙ БРОСОК', 'color:var(--gold);font-size:11px'));
    lrb.appendChild(el('div', null, lastRollText));
    c3.appendChild(lrb); g3.appendChild(c3);
    cont.appendChild(g3);
  }
  app.appendChild(cont);
}

window.addEventListener('DOMContentLoaded', function() {
  if (sessionStorage.getItem('unlocked_' + PAGE_ROLE) === '1') unlocked = true;
  loadState();
  render();
});

(function() {
  var c = document.createElement('canvas'); c.width = 26; c.height = 26;
  var ctx = c.getContext('2d');
  ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(23, 11); ctx.lineTo(13, 14); ctx.lineTo(10, 24); ctx.closePath();
  ctx.fillStyle = '#00e5ff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#000000'; ctx.stroke();
  var st = document.createElement('style');
  st.textContent = 'html,body,button,a,input,.roll-row,.feat-card,.res-dot,.die-chip,.mode-btn,.tab-btn,.mini-btn,.gm-task-btn,.dice-overlay{cursor:url(' + c.toDataURL() + ') 2 2,auto!important}';
  document.head.appendChild(st);
})();
