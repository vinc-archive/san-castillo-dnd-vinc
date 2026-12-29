var activeTab = 'sheet';
var rollMode = 'normal';
var lastRollText = 'Нажми на характеристику или навык.';
var unlocked = false;

var state = {
  chars: {
    jules: { hp: 15, res: 3 },
    felix: { hp: 12, res: 4 },
    rafa:  { hp: 15, res: 3 },
    connor:{ hp: 18, res: 4 }
  },
  felixSignal: false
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
  localStorage.setItem('sc_player_' + PAGE_ROLE, JSON.stringify(state));
}

function loadState() {
  var raw = localStorage.getItem('sc_player_' + PAGE_ROLE);
  if (raw) state = Object.assign({}, state, JSON.parse(raw));
}

function rollD20(label, mod) {
  var r1 = Math.floor(Math.random() * 20) + 1;
  var r2 = Math.floor(Math.random() * 20) + 1;
  var raw = rollMode === 'adv' ? Math.max(r1, r2) : (rollMode === 'dis' ? Math.min(r1, r2) : r1);
  var tot = raw + mod;
  var mStr = mod >= 0 ? '+ ' + mod : '- ' + Math.abs(mod);
  showDice(raw, label + ': d20(' + raw + ') ' + mStr + ' = ' + tot, raw === 20, tot <= 1);
}

function rollCustom(expr, label) {
  if (expr === 'COIN') {
    var s = Math.random() < 0.5 ? 'ОРЁЛ' : 'РЕШКА';
    showDice(s, label + ': ' + s, s === 'ОРЁЛ', s === 'РЕШКА');
    return;
  }
  if (expr === '3x1d4') {
    var a = [Math.floor(Math.random() * 4) + 1, Math.floor(Math.random() * 4) + 1, Math.floor(Math.random() * 4) + 1];
    showDice(a[0] + a[1] + a[2], label + ': [' + a.join(',') + '] = ' + (a[0] + a[1] + a[2]), false, false);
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
  showDice(tot, label + ' (' + expr + ') = ' + tot, sides === 20 && sum === 20, false);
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

function changeHp(c, d) {
  state.chars[c].hp = Math.max(0, Math.min(CHARACTERS[c].hpMax, state.chars[c].hp + d));
  saveState(); render();
}

function toggleRes(c, i) {
  state.chars[c].res = i < state.chars[c].res ? i : i + 1;
  saveState(); render();
}

function useFeat(c, i) {
  var f = CHARACTERS[c].features[i];
  if (f.interactive && state.chars[c].res > 0) {
    state.chars[c].res--; saveState();
  }
  if (f.roll) rollCustom(f.roll, f.title);
  else render();
}

function el(tag, cls, text, css) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  if (css) e.style.cssText = css;
  return e;
}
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
  st.textContent = 'html,body,button,a,input,.roll-row,.feat-card,.res-dot,.die-chip,.mode-btn,.tab-btn,.mini-btn,.dice-overlay{cursor:url(' + c.toDataURL() + ') 2 2,auto!important}';
  document.head.appendChild(st);
})();
