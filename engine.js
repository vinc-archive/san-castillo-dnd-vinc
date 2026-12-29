var role='',tab='sheet',mode='normal',lastTxt='Нажми на стат или навык.',tId=null,rId=null,ok=false;
var st={hp:{jules:15,felix:12,rafa:15,connor:18},res:{jules:3,felix:4,rafa:3,connor:4},task:null,roll:null,sig:false,log:[]};

function sel(r){role=r;ok=sessionStorage.getItem('u_'+r)==='1';draw();}
function login(){if(document.getElementById('pin').value.trim().toUpperCase()===PASSWORDS[role]){sessionStorage.setItem('u_'+role,'1');ok=true;draw();}else document.getElementById('err').textContent='НЕВЕРНЫЙ КОД';}
function save(){localStorage.setItem('sc',JSON.stringify(st));if(FIREBASE_DB_URL)fetch(FIREBASE_DB_URL+'/s.json',{method:'PUT',body:JSON.stringify(st)}).catch(function(){});}
function load(){if(FIREBASE_DB_URL)fetch(FIREBASE_DB_URL+'/s.json').then(function(r){return r.json();}).then(function(d){if(d)sync(d);}).catch(function(){});else{var r=localStorage.getItem('sc');if(r)sync(JSON.parse(r));}}
function sync(d){st=Object.assign({},st,d);if(ok&&st.task&&st.task.id!==tId){tId=st.task.id;var el=document.getElementById('missionToast');el.classList.toggle('urgent',!!st.task.u);document.getElementById('missionTag').textContent=st.task.u?'[!] ТРЕВОГА':'ЗАДАНИЕ ОБНОВЛЕНО';document.getElementById('missionText').textContent=st.task.t;el.classList.add('visible');setTimeout(function(){el.classList.remove('visible');},6000);}if(ok&&st.roll&&st.roll.id!==rId){rId=st.roll.id;dice(st.roll.v,st.roll.c,st.roll.g,st.roll.b);}draw();}
window.addEventListener('storage',function(e){if(e.key==='sc')load();});if(FIREBASE_DB_URL)setInterval(load,1500);

function sendRoll(v,c,g,b){var a=CHARACTERS[role]?CHARACTERS[role].name.split(' ')[0]:'GM',f='['+a+'] '+c;st.roll={id:Date.now()+Math.random(),v:v,c:f,g:g,b:b};rId=st.roll.id;st.log.unshift('['+a+'] '+c);if(st.log.length>20)st.log.pop();save();dice(v,f,g,b);}
function r20(l,m){var a=Math.floor(Math.random()*20)+1,b=Math.floor(Math.random()*20)+1,r=mode==='adv'?Math.max(a,b):(mode==='dis'?Math.min(a,b):a),t=r+m;sendRoll(r,l+': d20('+r+')'+(m>=0?'+'+m:m)+' = '+t,r===20,t<=1);}
function rCustom(e,l){if(e==='COIN'){var s=Math.random()<0.5?'ОРЁЛ':'РЕШКА';sendRoll(s[0],l+': '+s,s==='ОРЁЛ',s==='РЕШКА');return;}if(e==='3x1d4'){var x=[1,2,3].map(function(){return Math.floor(Math.random()*4)+1;});sendRoll(x[0]+x[1]+x[2],l+': ['+x.join(',')+']='+(x[0]+x[1]+x[2]),false,false);return;}var p=e.split('+'),d=p[0].split('d'),s=0;for(var i=0;i<+d[0];i++)s+=Math.floor(Math.random()*+d[1])+1;var t=s+(p[1]?+p[1]:0);sendRoll(t,l+' ('+e+') = '+t,+d[1]===20&&s===20,false);}
function dice(v,c,g,b){var o=document.getElementById('diceOverlay');o.classList.remove('crit-20','crit-1');if(g)o.classList.add('crit-20');if(b)o.classList.add('crit-1');document.getElementById('diceCaption').textContent=c;lastTxt=c;o.classList.add('show');var n=0,iv=setInterval(function(){document.getElementById('polyNumber').textContent=Math.floor(Math.random()*20)+1;if(++n>=10){clearInterval(iv);document.getElementById('polyNumber').textContent=v;}},50);clearTimeout(window._t);window._t=setTimeout(function(){o.classList.remove('show');},2200);draw();}

function hp(c,d){st.hp[c]=Math.max(0,Math.min(CHARACTERS[c].hpMax,st.hp[c]+d));save();draw();}
function res(c,i){st.res[c]=i<st.res[c]?i:i+1;save();draw();}
function feat(c,i){var f=CHARACTERS[c].features[i];if(f.interactive&&st.res[c]>0){st.res[c]--;save();}if(f.roll)rCustom(f.roll,f.title);else draw();}
function task(t,u){if(!t||!t.trim())return;st.task={id:Date.now(),t:t.trim(),u:u};tId=st.task.id;save();sync(st);}
function el(t,c,tx,s){var e=document.createElement(t);if(c)e.className=c;if(tx!=null)e.textContent=tx;if(s)e.style.cssText=s;return e;}
function draw(){
  var app=document.getElementById('app');if(!app)return;app.innerHTML='';
  if(!role||!PASSWORDS[role]){
    var ls=el('div','lock-screen'),lb=el('div','lock-box',null,'max-width:440px');
    lb.appendChild(el('h2',null,'САН-КАСТИЛЬО // ПРОФИЛЬ','color:var(--gold);margin-bottom:14px'));
    ['jules','felix','rafa','connor','gm'].forEach(function(k){
      var b=el('button','big-action',k==='gm'?'ПАНЕЛЬ МАСТЕРА':CHARACTERS[k].name,'width:100%;margin-bottom:8px;'+(k==='gm'?'border-color:var(--fuchsia)':''));
      b.onclick=function(){sel(k);};lb.appendChild(b);
    });
    ls.appendChild(lb);app.appendChild(ls);return;
  }
  if(!ok){
    var ls2=el('div','lock-screen'),lb2=el('div','lock-box');
    lb2.appendChild(el('div','hud-font','ТЕРМИНАЛ // '+role.toUpperCase(),'color:var(--lagoon)'));
    lb2.appendChild(el('h2',null,'КОД ДОСТУПА','color:var(--gold);margin-top:6px'));
    var inp=el('input','lock-input');inp.id='pin';inp.type='password';inp.placeholder='ПАРОЛЬ';
    var btn=el('button','big-action','ВОЙТИ','width:100%');btn.onclick=login;
    var err=el('div','lock-err');err.id='err';
    var bk=el('button','mini-btn','НАЗАД','margin-top:10px;width:100%');bk.onclick=function(){role='';draw();};
    lb2.appendChild(inp);lb2.appendChild(btn);lb2.appendChild(err);lb2.appendChild(bk);
    ls2.appendChild(lb2);app.appendChild(ls2);return;
  }
  if(role==='gm'){
    var tb=el('div','topbar');tb.appendChild(el('div','hud-font','ПАНЕЛЬ МАСТЕРА','color:var(--fuchsia);font-size:18px'));
    var ex=el('button','tab-btn','ВЫХОД');ex.onclick=function(){role='';draw();};tb.appendChild(ex);app.appendChild(tb);
    var gr=el('div','container gm-grid'),p1=el('div','panel');p1.appendChild(el('div','panel-title','ПУШ-ЗАДАЧИ'));
    var rw=el('div',null,null,'display:flex;gap:6px;margin-bottom:10px'),ct=el('input',null,null,'flex:1;padding:8px;background:#0b0714;border:1px solid var(--lagoon);color:#fff;user-select:text');ct.placeholder='Своя задача...';
    var bOk=el('button','mini-btn','ОК','flex:0 0 55px');bOk.onclick=function(){task(ct.value,false);ct.value='';};
    var bUr=el('button','mini-btn dmg','[!]','flex:0 0 55px');bUr.onclick=function(){task(ct.value,true);ct.value='';};
    rw.appendChild(ct);rw.appendChild(bOk);rw.appendChild(bUr);p1.appendChild(rw);
    GM_PRESET_TASKS.forEach(function(x){
      var b=el('button','gm-task-btn'+(x.urgent?' urgent':''),(x.urgent?'[!] ':'')+x.text);
      b.onclick=function(){task(x.text,x.urgent);};p1.appendChild(b);
    });
    gr.appendChild(p1);
    var p2=el('div','panel');p2.appendChild(el('div','panel-title','КОМАНДА'));
    if(st.sig)p2.appendChild(el('div','hud-font','СИГНАЛ ФЕЛИКСА: ЖУЧОК #2','padding:10px;background:var(--fuchsia-dim);border:1px solid var(--fuchsia);margin-bottom:10px'));
    Object.values(CHARACTERS).forEach(function(c){
      var fc=el('div','feat-card'),ft=el('div','feat-top');ft.appendChild(el('strong',null,c.name));ft.appendChild(el('span','feat-cost passive','КД '+c.ac));fc.appendChild(ft);
      var sb=el('div',null,null,'display:flex;justify-content:space-between;font-size:13px');
      sb.appendChild(el('span',null,'HP: '+st.hp[c.id]+'/'+c.hpMax+' | Рес: '+st.res[c.id]+'/'+c.resMax));
      var bg=el('div'),m1=el('button','mini-btn dmg','-1','padding:2px 8px');m1.onclick=function(){hp(c.id,-1);};
      var p1b=el('button','mini-btn','+1','padding:2px 8px');p1b.onclick=function(){hp(c.id,1);};
      bg.appendChild(m1);bg.appendChild(p1b);sb.appendChild(bg);fc.appendChild(sb);p2.appendChild(fc);
    });
    p2.appendChild(el('div','panel-title','КУБЫ','margin-top:12px'));
    var fd=el('div','free-dice');['1d4','1d6','1d8','1d10','1d12','1d20','1d100'].forEach(function(d){var dc=el('button','die-chip',d);dc.onclick=function(){rCustom(d,'GM');};fd.appendChild(dc);});
    p2.appendChild(fd);gr.appendChild(p2);
    var p3=el('div','panel');p3.appendChild(el('div','panel-title','ЛОГ'));st.log.forEach(function(l){p3.appendChild(el('div','log-entry',l));});gr.appendChild(p3);
    app.appendChild(gr);return;
  }
  var c=CHARACTERS[role],pct=Math.round((st.hp[role]/c.hpMax)*100),dx=c.stats[1].mod;
  var top=el('div','topbar'),tabs=el('div','tabs');
  var t1=el('button','tab-btn'+(tab==='sheet'?' active':''),'ПЕРСОНАЖ');t1.onclick=function(){tab='sheet';draw();};
  var t2=el('button','tab-btn'+(tab==='team'?' active':''),'КОМАНДА');t2.onclick=function(){tab='team';draw();};
  tabs.appendChild(t1);tabs.appendChild(t2);
  if(role==='felix'){var t3=el('button','tab-btn secret-tab'+(tab==='sec'?' active':''),'ДОСЬЕ');t3.onclick=function(){tab='sec';draw();};tabs.appendChild(t3);}
  top.appendChild(tabs);var sw=el('button','tab-btn','СМЕНИТЬ');sw.onclick=function(){role='';draw();};top.appendChild(sw);app.appendChild(top);
  var cont=el('div','container');
  if(tab==='team'){
    var tg=el('div','team-grid');Object.values(CHARACTERS).forEach(function(m){
      var mp=el('div','panel'),pb=el('div','portrait-box'),im=el('img');im.src=m.art;im.onerror=function(){this.style.display='none';};pb.appendChild(im);
      var po=el('div','portrait-overlay');po.appendChild(el('h3',null,m.name));po.appendChild(el('div',null,m.archetype,'color:var(--lagoon);font-size:12px'));pb.appendChild(po);mp.appendChild(pb);
      mp.appendChild(el('p',null,m.publicSummary,'color:var(--text-muted);font-size:13px'));tg.appendChild(mp);
    });cont.appendChild(tg);
  }else if(tab==='sec'&&role==='felix'){
    var sp=el('div','panel',null,'max-width:700px;margin:0 auto;border-color:var(--fuchsia)');sp.appendChild(el('div','panel-title',c.secretDossier.title,'color:var(--fuchsia)'));
    var ul=el('ul','gear-list',null,'color:#fff');c.secretDossier.text.forEach(function(l){ul.appendChild(el('li',null,l));});sp.appendChild(ul);
    var sb=el('button','big-action',st.sig?'СИГНАЛ ОТПРАВЛЕН':'ПОДАТЬ СИГНАЛ МАСТЕРУ','width:100%;margin-top:14px;border-color:var(--fuchsia)');sb.onclick=function(){st.sig=!st.sig;save();draw();};sp.appendChild(sb);cont.appendChild(sp);
  }else{
    var g3=el('div','grid-3'),c1=el('div','panel'),pb1=el('div','portrait-box'),im1=el('img');im1.src=c.art;im1.onerror=function(){this.style.display='none';};pb1.appendChild(im1);
    var po1=el('div','portrait-overlay');po1.appendChild(el('h2',null,c.name));po1.appendChild(el('div',null,c.archetype,'color:var(--lagoon);font-size:12px'));pb1.appendChild(po1);c1.appendChild(pb1);
    var hph=el('div','hud-font',null,'display:flex;justify-content:space-between');hph.appendChild(el('span',null,'HP'));hph.appendChild(el('span',null,st.hp[role]+'/'+c.hpMax,'color:var(--lagoon)'));c1.appendChild(hph);
    var hpbg=el('div','hp-bar-bg');hpbg.appendChild(el('div','hp-bar-fill',null,'width:'+pct+'%'));c1.appendChild(hpbg);
    var hpr=el('div','btn-row'),hm=el('button','mini-btn dmg','-1 HP');hm.onclick=function(){hp(role,-1);};var hpB=el('button','mini-btn','+1 HP');hpB.onclick=function(){hp(role,1);};hpr.appendChild(hm);hpr.appendChild(hpB);c1.appendChild(hpr);
    var rsh=el('div','hud-font',null,'display:flex;justify-content:space-between');rsh.appendChild(el('span',null,'РЕСУРС'));rsh.appendChild(el('span',null,st.res[role]+'/'+c.resMax,'color:var(--fuchsia)'));c1.appendChild(rsh);
    var rd=el('div','res-dots');for(var i=0;i<c.resMax;i++){(function(ix){var d=el('div','res-dot'+(ix<st.res[role]?' active':''),'I');d.onclick=function(){res(role,ix);};rd.appendChild(d);})(i);}c1.appendChild(rd);
    c1.appendChild(el('div','panel-title','СНАРЯЖЕНИЕ'));var gul=el('ul','gear-list');c.gear.forEach(function(g){gul.appendChild(el('li',null,g));});c1.appendChild(gul);g3.appendChild(c1);
    var c2=el('div','panel');c2.appendChild(el('div','panel-title','ПОКАЗАТЕЛИ'));var cbs=el('div','core-boxes');[['КД',c.ac,''],['АТАКА','+'+c.atk,''],['УРОН',c.dmg,'color:var(--gold)']].forEach(function(b){var cb=el('div','core-box');cb.appendChild(el('div','lbl',b[0]));cb.appendChild(el('div','val',String(b[1]),b[2]));cbs.appendChild(cb);});c2.appendChild(cbs);
    var rmb=el('div','roll-mode-bar');[['normal','ОБЫЧН.'],['adv','ПРЕИМ.'],['dis','ПОМЕХА']].forEach(function(m){var mb=el('button','mode-btn'+(mode===m[0]?' active':''),m[1]);mb.onclick=function(){mode=m[0];draw();};rmb.appendChild(mb);});c2.appendChild(rmb);
    var ab=el('div','action-btns'),ba1=el('button','big-action','АТАКА (+'+c.atk+')');ba1.onclick=function(){r20('Атака',c.atk);};var ba2=el('button','big-action','ИНИЦИАТИВА');ba2.onclick=function(){r20('Инициатива',dx);};ab.appendChild(ba1);ab.appendChild(ba2);c2.appendChild(ab);
    c2.appendChild(el('div','panel-title','ХАРАКТЕРИСТИКИ'));c.stats.forEach(function(s){var rr=el('div','roll-row');rr.onclick=function(){r20(s.key,s.mod);};rr.appendChild(el('span',null,s.key+' ('+s.val+')'));rr.appendChild(el('span','roll-badge',s.mod>=0?'+'+s.mod:String(s.mod)));c2.appendChild(rr);});
    c2.appendChild(el('div','panel-title','НАВЫКИ','margin-top:12px'));c.skills.forEach(function(s){var sr=el('div','roll-row');sr.onclick=function(){r20(s.name,s.total);};sr.appendChild(el('span',null,s.name));sr.appendChild(el('span','roll-badge','+'+s.total));c2.appendChild(sr);});
    c2.appendChild(el('div','panel-title','КУБЫ','margin-top:12px'));var fd2=el('div','free-dice');['1d4','1d6','1d8','1d10','1d12','1d20','1d100'].forEach(function(d){var dc2=el('button','die-chip',d);dc2.onclick=function(){rCustom(d,'Бросок');};fd2.appendChild(dc2);});c2.appendChild(fd2);g3.appendChild(c2);
    var c3=el('div','panel');c3.appendChild(el('div','panel-title','ПЯТЬ ФИШЕК'));c.features.forEach(function(f,ix){var fc3=el('div','feat-card'+(f.interactive||f.roll?' interactive':''));if(f.interactive||f.roll)fc3.onclick=function(){feat(role,ix);};var ft3=el('div','feat-top');ft3.appendChild(el('strong',null,f.title));ft3.appendChild(el('span','feat-cost'+(f.interactive?'':' passive'),f.cost));fc3.appendChild(ft3);fc3.appendChild(el('div','feat-desc',f.desc));c3.appendChild(fc3);});
    var lrb = el('div', null, null, 'margin-top:12px;padding:10px;border:1px solid var(--gold);font-size:13px;background:#0b0714');
    lrb.appendChild(el('div', 'hud-font', 'ПОСЛЕДНИЙ БРОСОК', 'color:var(--gold);font-size:11px'));
    lrb.appendChild(el('div', null, lastTxt));
    c3.appendChild(lrb);
    g3.appendChild(c3);
    cont.appendChild(g3);
  }
  app.appendChild(cont);
}
load();
draw();



