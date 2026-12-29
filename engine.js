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
