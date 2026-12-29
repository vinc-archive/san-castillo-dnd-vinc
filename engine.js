var role = new URLSearchParams(location.search).get('p') || '';
var activeTab = 'sheet', rollMode = 'normal', lastRollText = 'Нажми на характеристику или навык.';
var lastTaskId = null, lastRollId = null, unlocked = false;
var state = { chars:{jules:{hp:15,res:3},felix:{hp:12,res:4},rafa:{hp:15,res:3},connor:{hp:18,res:4}}, task:null, lastRoll:null, felixSignal:false, logs:[] };

function selectRole(r) {
  role = r;
  unlocked = sessionStorage.getItem('u_' + role) === '1';
  render();
}

function checkUnlock() {
  var val = document.getElementById('lockInput').value.trim().toUpperCase();
  if (val === PASSWORDS[role]) { sessionStorage.setItem('u_' + role, '1'); unlocked = true; render(); }
  else document.getElementById('lockErr').textContent = 'НЕВЕРНЫЙ ПАРОЛЬ';
}

function saveState() {
  localStorage.setItem('sc_state', JSON.stringify(state));
  if (FIREBASE_DB_URL) fetch(FIREBASE_DB_URL + '/s.json', {method:'PUT', body:JSON.stringify(state)}).catch(function(){});
}

function loadState() {
  if (FIREBASE_DB_URL) {
    fetch(FIREBASE_DB_URL + '/s.json').then(function(r){return r.json();}).then(function(inc){ if(inc) applyIncoming(inc); }).catch(function(){});
  } else {
    var raw = localStorage.getItem('sc_state');
    if (raw) applyIncoming(JSON.parse(raw));
  }
}

function applyIncoming(inc) {
  state = Object.assign({}, state, inc);
  if (unlocked && state.task && state.task.id !== lastTaskId) {
    lastTaskId = state.task.id;
    var t = document.getElementById('missionToast');
    t.classList.toggle('urgent', !!state.task.urgent);
    document.getElementById('missionTag').textContent = state.task.urgent ? '⚠ ТРЕВОГА // НОВАЯ ЦЕЛЬ' : '★ ЗАДАНИЕ ОБНОВЛЕНО';
    document.getElementById('missionText').textContent = state.task.text;
    t.classList.add('visible');
    setTimeout(function(){ t.classList.remove('visible'); }, 6000);
  }
  if (unlocked && state.lastRoll && state.lastRoll.id !== lastRollId) {
    lastRollId = state.lastRoll.id;
    showDice(state.lastRoll.val, state.lastRoll.caption, state.lastRoll.is20, state.lastRoll.is1);
  }
  render();
}

window.addEventListener('storage', function(e) { if (e.key === 'sc_state') loadState(); });
if (FIREBASE_DB_URL) setInterval(loadState, 1500);

function broadcastRoll(val, caption, is20, is1) {
  var actor = CHARACTERS[role] ? CHARACTERS[role].name.split(' ')[0] : 'МАСТЕР';
  var full = '[' + actor + '] ' + caption;
  state.lastRoll = { id: Date.now() + Math.random(), val: val, caption: full, is20: is20, is1: is1 };
  lastRollId = state.lastRoll.id;
  state.logs.unshift({ time: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}), actor: actor, text: caption });
  if (state.logs.length > 20) state.logs.pop();
  saveState();
  showDice(val, full, is20, is1);
}

function rollD20(label, mod) {
  var r1 = Math.floor(Math.random()*20)+1, r2 = Math.floor(Math.random()*20)+1;
  var raw = rollMode==='adv' ? Math.max(r1,r2) : (rollMode==='dis' ? Math.min(r1,r2) : r1);
  var tot = raw + mod;
  var mStr = mod >= 0 ? '+ ' + mod : '- ' + Math.abs(mod);
  broadcastRoll(raw, label + ': d20(' + raw + ') ' + mStr + ' = ' + tot, raw===20, tot<=1);
}

function rollCustom(expr, label) {
  if (expr === 'COIN') { var s = Math.random() < 0.5 ? 'ОРЁЛ' : 'РЕШКА'; broadcastRoll(s, label + ': ' + s, s === 'ОРЁЛ', s === 'РЕШКА'); return; }
  if (expr === '3x1d4') { var a = [Math.floor(Math.random()*4)+1, Math.floor(Math.random()*4)+1, Math.floor(Math.random()*4)+1]; broadcastRoll(a[0]+a[1]+a[2], label + ': [' + a.join(',') + '] = ' + (a[0]+a[1]+a[2]), false, false); return; }
  var parts = expr.split('+'), dice = parts[0].split('d'), cnt = parseInt(dice[0],10), sides = parseInt(dice[1],10), bonus = parts[1] ? parseInt(parts[1],10) : 0;
  var sum = 0; for (var i=0; i<cnt; i++) sum += Math.floor(Math.random()*sides)+1;
  var tot = sum + bonus;
  broadcastRoll(tot, label + ' (' + expr + ') = ' + tot, sides===20 && sum===20, false);
}

function showDice(val, caption, is20, is1) {
  var ov = document.getElementById('diceOverlay');
  ov.classList.remove('crit-20','crit-1');
  if (is20) ov.classList.add('crit-20');
  if (is1) ov.classList.add('crit-1');
  document.getElementById('diceCaption').textContent = caption;
  lastRollText = caption;
  ov.classList.add('show');
  var svg = document.getElementById('polySvg');
  svg.classList.remove('spinning'); void svg.offsetWidth; svg.classList.add('spinning');
  var t = 0, iv = setInterval(function() {
    document.getElementById('polyNumber').textContent = Math.floor(Math.random()*20)+1;
    if (++t >= 10) { clearInterval(iv); document.getElementById('polyNumber').textContent = val; }
  }, 50);
  clearTimeout(window._dt); window._dt = setTimeout(function(){ ov.classList.remove('show'); }, 2200);
  render();
}

function changeHp(c, d) { state.chars[c].hp = Math.max(0, Math.min(CHARACTERS[c].hpMax, state.chars[c].hp + d)); saveState(); render(); }
function toggleRes(c, i) { state.chars[c].res = i < state.chars[c].res ? i : i + 1; saveState(); render(); }
function useFeat(c, i) {
  var f = CHARACTERS[c].features[i];
  if (f.interactive && state.chars[c].res > 0) { state.chars[c].res--; saveState(); }
  if (f.roll) rollCustom(f.roll, f.title); else render();
}
function sendTask(text, urgent) {
  if (!text || !text.trim()) return;
  state.task = { id: Date.now(), text: text.trim(), urgent: urgent };
  lastTaskId = state.task.id; saveState(); applyIncoming(state);
}
    ch.gear.forEach(function(g) { gul.appendChild(el('li', null, g)); });
    c1.appendChild(gul);
    g3.appendChild(c1);

    var c2 = el('div', 'panel');
    c2.appendChild(el('div', 'panel-title', 'ПОКАЗАТЕЛИ'));
    var cbs = el('div', 'core-boxes');
    [['КД', ch.ac, ''], ['АТАКА', '+' + ch.atk, ''], ['УРОН', ch.dmg, 'color:var(--gold);']].forEach(function(b) {
      var cb = el('div', 'core-box');
      cb.appendChild(el('div', 'lbl', b[0]));
      cb.appendChild(el('div', 'val', String(b[1]), b[2]));
      cbs.appendChild(cb);
    });
    c2.appendChild(cbs);

    var rmb = el('div', 'roll-mode-bar');
    [['normal', 'ОБЫЧНЫЙ'], ['adv', 'ПРЕИМ.'], ['dis', 'ПОМЕХА']].forEach(function(m) {
      var mb = el('button', 'mode-btn' + (rollMode === m[0] ? ' active' : ''), m[1]);
      mb.onclick = function() { rollMode = m[0]; render(); };
      rmb.appendChild(mb);
    });
    c2.appendChild(rmb);

    var ab = el('div', 'action-btns');
    var ba1 = el('button', 'big-action', '🔫 АТАКА (+' + ch.atk + ')');
    ba1.onclick = function() { rollD20('Атака (урон ' + ch.dmg + ')', ch.atk); };
    var ba2 = el('button', 'big-action', '⚡ ИНИЦИАТИВА (' + (dexMod >= 0 ? '+' + dexMod : dexMod) + ')');
    ba2.onclick = function() { rollD20('Инициатива', dexMod); };
    ab.appendChild(ba1); ab.appendChild(ba2);
    c2.appendChild(ab);
    c2.appendChild(el('div', 'panel-title', 'ХАРАКТЕРИСТИКИ'));
    ch.stats.forEach(function(s) {
      var rr = el('div', 'roll-row');
      rr.onclick = function() { rollD20(s.key, s.mod); };
      rr.appendChild(el('span', null, s.key + ' (' + s.val + ')'));
      rr.appendChild(el('span', 'roll-badge', s.mod >= 0 ? '+' + s.mod : String(s.mod)));
      c2.appendChild(rr);
    });

    c2.appendChild(el('div', 'panel-title', 'НАВЫКИ', 'margin-top:12px;'));
    ch.skills.forEach(function(sk) {
      var sr = el('div', 'roll-row');
      sr.onclick = function() { rollD20(sk.name, sk.total); };
      sr.appendChild(el('span', null, sk.name + ' (' + sk.attr + ')'));
      sr.appendChild(el('span', 'roll-badge', '+' + sk.total));
      c2.appendChild(sr);
    });

    c2.appendChild(el('div', 'panel-title', 'КУБЫ', 'margin-top:12px;'));
    var fd2 = el('div', 'free-dice');
    ['1d4','1d6','1d8','1d10','1d12','1d20','1d100'].forEach(function(d) {
      var dc2 = el('button', 'die-chip', d);
      dc2.onclick = function() { rollCustom(d, 'Бросок'); };
      fd2.appendChild(dc2);
    });
    c2.appendChild(fd2);
    g3.appendChild(c2);

    var c3 = el('div', 'panel');
    c3.appendChild(el('div', 'panel-title', 'ПЯТЬ ФИШЕК'));
    ch.features.forEach(function(f, idx) {
      var fc3 = el('div', 'feat-card' + (f.interactive || f.roll ? ' interactive' : ''));
      if (f.interactive || f.roll) {
        fc3.onclick = function() { useFeat(role, idx); };
      }
      var ft3 = el('div', 'feat-top');
      ft3.appendChild(el('strong', null, f.title));
      ft3.appendChild(el('span', 'feat-cost' + (f.interactive ? '' : ' passive'), f.cost));
      fc3.appendChild(ft3);
      fc3.appendChild(el('div', 'feat-desc', f.desc));
      c3.appendChild(fc3);
    });

    var lrb = el('div', null, null, 'margin-top:12px;padding:10px;border:1px solid var(--gold);font-size:13px;background:#0b0714;');
    lrb.appendChild(el('div', 'hud-font', 'ПОСЛЕДНИЙ БРОСОК', 'color:var(--gold);font-size:11px;'));
    lrb.appendChild(el('div', null, lastRollText));
    c3.appendChild(lrb);
    g3.appendChild(c3);

    cont.appendChild(g3);
  }
  app.appendChild(cont);
}

unlocked = sessionStorage.getItem('u_' + role) === '1';
loadState();
render();
