/* StayOn interface: drawing, status, switches, appliances, scenarios. The model lives in engine.js. */
(function(){
const E=Engine,$=id=>document.getElementById(id),sv=$('sv');
const COL={NEPA:'#1f6fe5',GEN:'#f07c12',BATT:'#16a05a',SOL:'#f2b705',BYP:'#8b3dff'},OFFC='#c3c9d0',NM={NEPA:'NEPA',GEN:'the generator'};
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const W=E.W,num=(v,lo,hi,df)=>{v=parseFloat(v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):df};
const hms=h=>{const s=Math.max(0,Math.round(h*3600)),H=Math.floor(s/3600),p=n=>String(n).padStart(2,'0');return p(H)+':'+p(Math.floor(s%3600/60))+':'+p(s%60)};
const hm=h=>{const m=Math.max(0,Math.round(h*60));return m<60?m+' min':Math.floor(m/60)+' h '+(m%60)+' m'};
const naira=n=>'₦'+Math.round(n).toLocaleString('en-US');
const kwh=wh=>(wh/1000).toFixed(wh<9995?2:1)+' kWh';
const units=wh=>(wh/1000).toFixed(1)+' units';

/* ---------- appliance drawings (x = centre each was drawn at) ---------- */
const STUB=(x,y)=>`<path d="M${x} 768 V${y}" stroke="#2d3740" stroke-width="2"/>`;
const ICON={
ac:{x:400,l:'Air conditioner',s:`<rect x="348" y="772" width="104" height="44" rx="10" fill="#fff" stroke="#6f7b86" stroke-width="2"/><rect x="357" y="800" width="86" height="8" rx="3" fill="#dfe4e8"/><circle class="lit" cx="438" cy="784" r="3" fill="#2ac06a"/><g class="lit" stroke="#7cc4ff" stroke-width="2.5" fill="none" stroke-linecap="round"><path class="air" d="M368 826 q10 8 0 16"/><path class="air" d="M400 826 q10 8 0 16" style="animation-delay:.4s"/><path class="air" d="M432 826 q10 8 0 16" style="animation-delay:.8s"/></g>`},
iron:{x:530,l:'Iron',s:STUB(530,782)+`<path d="M496 866 H560 Q568 866 564 856 L552 826 Q548 816 536 816 H510 Q500 816 498 826 Z" fill="#7a8ea3" stroke="#3c4a55" stroke-width="2"/><path d="M510 816 Q514 794 532 794 H548 Q556 794 554 804 L550 816" fill="none" stroke="#3c4a55" stroke-width="5" stroke-linecap="round"/><rect class="lit" x="498" y="862" width="64" height="5" rx="2" fill="#ff6a2b"/>`},
kettle:{x:635,l:'Kettle',s:STUB(635,784)+`<rect x="603" y="866" width="64" height="10" rx="3" fill="#3c4a55"/><path d="M612 866 L618 806 Q635 796 652 806 L658 866 Z" fill="#dfe6ec" stroke="#3c4a55" stroke-width="2"/><path d="M614 822 L596 806" stroke="#3c4a55" stroke-width="5" stroke-linecap="round"/><path d="M655 814 Q676 818 670 846 Q668 856 657 856" fill="none" stroke="#3c4a55" stroke-width="5"/><circle class="lit" cx="635" cy="858" r="3" fill="#ff4b3a"/><g class="lit" stroke="#aab4bd" stroke-width="2" fill="none" stroke-linecap="round"><path class="air" d="M592 796 q-6-8 0-14"/><path class="air" d="M600 796 q-6-8 0-14" style="animation-delay:.5s"/></g>`},
freezer:{x:960,l:'Fridge / freezer',s:STUB(960,790)+`<rect x="914" y="790" width="92" height="14" rx="4" fill="#f4f7f9" stroke="#6f7b86" stroke-width="2"/><rect x="918" y="804" width="84" height="64" rx="4" fill="#fff" stroke="#6f7b86" stroke-width="2"/><rect x="944" y="808" width="32" height="4" rx="2" fill="#9aa5ae"/><rect x="922" y="868" width="8" height="5" fill="#3c4a55"/><rect x="990" y="868" width="8" height="5" fill="#3c4a55"/><rect x="928" y="826" width="22" height="12" rx="2" fill="#1d2b36"/><text class="pw" x="939" y="836" text-anchor="middle" style="font:800 9px Overpass,Arial,sans-serif;fill:#6cc7ff">-18°</text><path class="lit" d="M985 836 l0 -14 M979 825 l12 8 M991 825 l-12 8" stroke="#3aa0ff" stroke-width="2"/>`},
laptop:{x:1060,l:'Laptop',s:STUB(1060,798)+`<rect x="1030" y="800" width="60" height="44" rx="4" fill="#2d3740"/><rect x="1034" y="804" width="52" height="36" rx="2" fill="#4a5661"/><rect class="lit" x="1034" y="804" width="52" height="36" rx="2" fill="#bfe0ff"/><path d="M1020 846 H1100 L1108 858 H1012 Z" fill="#9aa5ae" stroke="#3c4a55" stroke-width="1.5"/>`},
monitor:{x:1160,l:'Monitor',s:STUB(1160,794)+`<path d="M1116 798 Q1160 788 1204 798 V842 Q1160 832 1116 842 Z" fill="#2d3740"/><path class="lit" d="M1121 803 Q1160 794 1199 803 V837 Q1160 828 1121 837 Z" fill="#c9e6ff"/><path d="M1160 838 V858 M1142 862 H1178" stroke="#3c4a55" stroke-width="5" stroke-linecap="round"/>`},
tv:{x:0,l:'TV',s:STUB(0,794)+`<rect x="-42" y="794" width="84" height="52" rx="4" fill="#2d3740"/><rect x="-38" y="798" width="76" height="44" rx="2" fill="#4a5661"/><rect class="lit" x="-38" y="798" width="76" height="44" rx="2" fill="#bfe0ff"/><path d="M0 846 V858 M-18 862 H18" stroke="#3c4a55" stroke-width="5" stroke-linecap="round"/>`},
router:{x:1260,l:'Router',s:STUB(1260,830)+`<path d="M1236 830 L1228 796 M1284 830 L1292 796" stroke="#3c4a55" stroke-width="4" stroke-linecap="round"/><rect x="1226" y="830" width="68" height="24" rx="7" fill="#f4f7f9" stroke="#3c4a55" stroke-width="2"/><g class="lit" fill="#2ac06a"><circle cx="1240" cy="842" r="3"/><circle cx="1252" cy="842" r="3"/><circle cx="1264" cy="842" r="3"/></g>`},
fan:{x:1540,l:'Fan',s:STUB(1540,786)+`<path d="M1540 838 V872" stroke="#3c4a55" stroke-width="5"/><ellipse cx="1540" cy="874" rx="22" ry="5" fill="#3c4a55"/><circle cx="1540" cy="812" r="27" fill="#f4f7f9" stroke="#6f7b86" stroke-width="2"/><g class="spin"><path d="M1540 812 q-4-20 6-22 q6 6-6 22 M1540 812 q20-4 22 6 q-6 6-22-6 M1540 812 q4 20-6 22 q-6-6 6-22 M1540 812 q-20 4-22-6 q6-6 22 6" fill="#7b8fa3"/></g><circle cx="1540" cy="812" r="4" fill="#3c4a55"/>`},
bulb:{x:1450,l:'Light',s:STUB(1450,800)+`<circle class="lit" cx="1450" cy="818" r="30" fill="url(#glow)"/><circle cx="1450" cy="818" r="15" fill="#e8ecef" stroke="#6f7b86" stroke-width="2"/><circle class="lit" cx="1450" cy="818" r="13" fill="#ffd84d"/><rect x="1442" y="798" width="16" height="7" rx="2" fill="#9aa5ae"/>`},
phone:{x:0,l:'Phone charger',s:STUB(0,796)+`<rect x="-17" y="796" width="34" height="64" rx="7" fill="#2d3740"/><rect x="-13" y="802" width="26" height="50" rx="2" fill="#4a5661"/><rect class="lit" x="-13" y="802" width="26" height="50" rx="2" fill="#d9f5e4"/><path class="lit" d="M3 812 l-9 16 h6 l-3 13 l10 -17 h-6 z" fill="#16a05a"/>`},
socket:{x:1355,l:'Socket / other',s:STUB(1355,806)+`<rect x="1318" y="806" width="74" height="40" rx="6" fill="#fff" stroke="#6f7b86" stroke-width="2"/><g fill="#2d3740"><rect x="1333" y="812" width="5" height="9" rx="1"/><rect x="1325" y="826" width="9" height="5" rx="1"/><rect x="1337" y="826" width="9" height="5" rx="1"/><rect x="1370" y="812" width="5" height="9" rx="1"/><rect x="1362" y="826" width="9" height="5" rx="1"/><rect x="1374" y="826" width="9" height="5" rx="1"/></g><circle class="lit" cx="1355" cy="838" r="3" fill="#ff4b3a"/>`},
more:{x:0,l:'',s:STUB(0,802)+`<rect x="-28" y="802" width="56" height="40" rx="9" fill="#f4f7f9" stroke="#6f7b86" stroke-width="2"/><g fill="#3c4a55"><circle cx="-13" cy="822" r="4"/><circle cx="0" cy="822" r="4"/><circle cx="13" cy="822" r="4"/></g>`}
};

/* ---------- typical appliances and starting points: all estimates ---------- */
const LIB=[['Fridge',150,40,30,5,'freezer'],['Chest freezer',120,45,30,5,'freezer'],['TV',100,100,0,1,'tv'],['Decoder',20,100,0,1,'socket'],['Standing fan',60,100,0,2,'fan'],['Ceiling fan',75,100,0,2,'fan'],['LED bulb',9,100,0,1,'bulb'],['Laptop',65,60,0,1,'laptop'],['Desktop computer and monitor',200,80,0,1,'monitor'],['Router',12,100,0,1,'router'],['Phone charger',15,50,0,1,'phone'],['Sound system',80,100,0,1,'socket'],['Blender',400,100,0,2,'socket'],['Washing machine',500,60,10,3,'socket'],['Microwave',1200,100,0,1,'socket'],['Pressing iron',1000,100,0,1,'iron'],['Electric kettle',1800,100,0,1,'kettle'],['Hot plate',1000,100,0,1,'socket'],['Water heater',1500,100,0,1,'socket'],['Pumping machine (1 HP)',750,100,0,3,'socket'],['Air conditioner (1 HP)',900,70,20,3,'ac'],['Air conditioner (1.5 HP)',1300,70,20,3,'ac']];
const mk=(g,n,w,q,duty,cyc,surge,ic,on)=>({g,n,w,q,duty,cyc,surge,ic,on:on!==false,est:1});
const HOMES={
 family:{n:'Typical family home',dev:()=>E.defaults().dev.map(d=>Object.assign(d,{est:1}))},
 office:{n:'Home office with a freezer',dev:()=>[mk('e','Inverter freezer (150 L)',105,1,50,30,5,'freezer'),mk('e','Laptop',130,1,60,0,1,'laptop'),mk('e','Curved monitor',60,1,100,0,1,'monitor'),mk('e','5G router',25,1,100,0,1,'router'),mk('e','Standing fan',60,1,100,0,2,'fan'),mk('e','LED bulbs',9,5,100,0,1,'bulb'),mk('e','Phone charger',45,1,30,0,1,'phone'),mk('h','Air conditioner',900,1,70,20,3,'ac'),mk('h','Pressing iron',1000,1,100,0,1,'iron',false),mk('h','Electric kettle',1800,1,100,0,1,'kettle',false)]},
 bedsit:{n:'One-room flat',dev:()=>[mk('e','Small fridge',90,1,40,30,5,'freezer'),mk('e','TV',80,1,100,0,1,'tv'),mk('e','Standing fan',60,1,100,0,2,'fan'),mk('e','LED bulbs',9,3,100,0,1,'bulb'),mk('e','Phone charger',15,2,50,0,1,'phone'),mk('h','Pressing iron',1000,1,100,0,1,'iron',false),mk('h','Hot plate',1000,1,100,0,1,'socket',false)]},
 shop:{n:'Small shop',dev:()=>[mk('e','Chest freezer',120,2,45,30,5,'freezer'),mk('e','Ceiling fan',75,2,100,0,2,'fan'),mk('e','LED bulbs',9,8,100,0,1,'bulb'),mk('e','POS and phone chargers',15,3,60,0,1,'phone'),mk('e','TV',100,1,100,0,1,'tv'),mk('h','Air conditioner (1.5 HP)',1300,1,70,20,3,'ac',false)]}
};
const SYS={
 ps:{n:'Portable power station · 1 kW · 2 kWh lithium · 1.2 kW solar',unit:'Portable power station',listed:['bat.capWh','inv.W','pv.mppt'],set:{bat:{chem:'lfp',capWh:2000,dod:90,chgEff:96,maxChg:1000},inv:{W:1000,surge:2,idle:15,eff:88},pv:{W:1200,mppt:1200},chg:{acW:500},gen:{W:2000}}},
 s:{n:'Small home · 1.5 kW · 2.5 kWh lithium · 1.1 kW solar',unit:'Inverter + lithium battery',set:{bat:{chem:'lfp',capWh:2500,dod:90,chgEff:96,maxChg:1250},inv:{W:1500,surge:2,idle:25,eff:90},pv:{W:1100,mppt:1500},chg:{acW:600},gen:{W:2500}}},
 m:{n:'Family home · 3.5 kW · 5 kWh lithium · 2.7 kW solar',unit:'Hybrid inverter + lithium battery',set:{bat:{chem:'lfp',capWh:5000,dod:90,chgEff:96,maxChg:2500},inv:{W:3500,surge:2,idle:40,eff:92},pv:{W:2700,mppt:4000},chg:{acW:1500},gen:{W:3500}}},
 l:{n:'Large home · 5 kW · 10 kWh lithium · 4.4 kW solar',unit:'Hybrid inverter + lithium battery',set:{bat:{chem:'lfp',capWh:10000,dod:90,chgEff:96,maxChg:5000},inv:{W:5000,surge:2,idle:55,eff:93},pv:{W:4400,mppt:5500},chg:{acW:2500},gen:{W:5500}}},
 own:{n:'The system from your answers',unit:'Inverter and battery',set:{}},
 t:{n:'Tubular batteries · 1.2 kW · 2 × 200 Ah 12 V · 1 kW solar',unit:'Inverter + tubular batteries',set:{bat:{chem:'tub',capWh:4800,dod:50,chgEff:85,maxChg:600},inv:{W:1200,surge:2,idle:25,eff:85},pv:{W:1000,mppt:1200},chg:{acW:500},gen:{W:2500}}}
};

/* ---------- saved state ---------- */
const KEY='stayon-v1';
function merge(def,j){
 if(Array.isArray(def))return Array.isArray(j)&&j.length===def.length?j.map(v=>v?1:0):def;
 const o={};
 for(const k in def){
  const d=def[k],v=j?j[k]:undefined;
  if(k==='dev')o.dev=devs(Array.isArray(v)?v:d);
  else if(typeof d==='number')o[k]=num(v,-1e9,1e9,d);
  else if(typeof d==='boolean')o[k]=typeof v==='boolean'?v:d;
  else if(typeof d==='string')o[k]=typeof v==='string'?v.slice(0,40):d;
  else o[k]=merge(d,v);
 }
 return o;
}
function devs(a){return a.slice(0,40).filter(d=>d&&typeof d==='object').map((d,i)=>({id:'d'+i,g:d.g==='h'?'h':'e',n:String(d.n==null?'Appliance':d.n).slice(0,40),w:num(d.w,0,2e4,0),q:Math.round(num(d.q,0,99,1)),duty:num(d.duty,0,100,100),cyc:num(d.cyc,0,240,0),surge:num(d.surge,1,10,1),on:!!d.on,ic:ICON[d.ic]&&d.ic!=='more'?d.ic:'socket',sch:E.SCH[d.sch]?d.sch:'all',est:d.est?1:0}))}
function guard(C){
 const c=(o,k,lo,hi)=>{o[k]=num(o[k],lo,hi,lo)};
 c(C.bat,'capWh',50,2e5);c(C.bat,'dod',10,100);c(C.bat,'chgEff',50,100);c(C.bat,'maxChg',0,1e5);
 c(C.inv,'W',50,1e5);c(C.inv,'surge',1,5);c(C.inv,'idle',0,500);c(C.inv,'eff',50,100);
 c(C.pv,'W',0,1e5);c(C.pv,'eff',30,100);c(C.pv,'mppt',0,1e5);c(C.pv,'rise',4,9);c(C.pv,'set',16,21);
 c(C.env,'psh',1,8);c(C.grid,'tariff',0,5000);c(C.gen,'W',100,1e5);c(C.gen,'lph',0,20);c(C.gen,'tank',0,500);c(C.gen,'price',0,2e4);c(C.gen,'from',0,23);c(C.gen,'to',0,24);
 c(C.chg,'acW',0,1e5);c(C.chg,'sbuBack',20,100);c(C.sim,'start',0,23.75);c(C.sim,'soc',0,100);c(C.cost,'equip',0,1e9);
 if(!E.CHEM[C.bat.chem])C.bat.chem='lfp';if(!E.PLACES[C.env.place]&&C.env.place!=='custom')C.env.place='lagos';if(!E.WEATHER[C.env.weather])C.env.weather='typ';
 if(!['solar','grid','sbu'].includes(C.chg.prio))C.chg.prio='solar';
 return C;
}
let store={};try{store=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const App=window.App={E,ICON,SYS,HOMES,hooks:{render:[],config:[],fast:[]},edited:store.edited&&typeof store.edited==='object'?store.edited:{},sys:SYS[store.sys]?store.sys:'ps'};
App.C=guard(merge(E.defaults(),store.C));
App.S=E.init(App.C);
let C=App.C,S=App.S,F=null,speed=1,sig='',SL={},dirty=true,proj={h:Infinity,why:'ok',end:Infinity},projAt=0,active=null,timers=[];
const save=App.save=()=>{try{localStorage.setItem(KEY,JSON.stringify({C,edited:App.edited,sys:App.sys,intro:store.intro,view:store.view,cue:store.cue}))}catch(e){}};
const byId=id=>C.dev.find(d=>d.id===id);
/* a hand-set battery level is an outside adjustment, so keep it out of the energy check */
const setBat=wh=>{const d=wh-S.batWh;S.batWh=wh;if(S.bat0!=null)S.bat0+=d};
const note=(k,m)=>{S.log.push({t:S.t,k,m});if(S.log.length>60)S.log.shift()};
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),3800)}
App.toast=toast;

/* ---------- cables ---------- */
const wire=(at,d)=>`<g class="w" ${at}><path class="o" d="${d}"/><path class="b" d="${d}"/><path class="f" d="${d}"/></g>`;
for(const g of sv.querySelectorAll('.w[data-d]')){const d=g.dataset.d;g.innerHTML=`<path class="o" d="${d}"/><path class="b" d="${d}"/><path class="f" d="${d}"/>`}
/* ---------- the sky follows the pretend time: dawn, day, dusk, night, with the sun and moon crossing it ---------- */
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const SKY={night:['#14233f','#2b3f63'],edge:['#5b7fb3','#f4b888'],day:['#bfe0fb','#eef6fc']};
const skyStops=sv.querySelectorAll('#sky stop'),skyG=$('sun').parentNode,roof=sv.querySelector('polygon');
roof.parentNode.insertBefore(skyG,roof);                      /* so the sun and moon set behind the roof */
const stars=document.createElementNS('http://www.w3.org/2000/svg','g');stars.id='stars';
stars.innerHTML=[[200,40],[262,92],[332,30],[402,82],[452,24],[560,44],[624,18],[760,14],[1150,24],[1250,34],[1352,44],[1450,72],[1522,30],[1570,96],[60,120],[30,300],[40,520]].map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${i%3?1.6:2.2}" fill="#fff" style="animation:tw ${2+i%4}s ease-in-out ${i%5*.4}s infinite alternate"/>`).join('');
$('skyR').after(stars);$('skyR').style.opacity=1;
let skyKey='';
function skyAt(hr,wx){
 const a=C.pv.rise,b=C.pv.set,day=hr>a&&hr<b,e=day?Math.sin(Math.PI*(hr-a)/(b-a)):0,gap=day?0:Math.min((hr-b+24)%24,(a-hr+24)%24);
 let c=day?(e>.4?SKY.day:[0,1].map(i=>mix(SKY.edge[i],SKY.day[i],e/.4))):gap<.75?[0,1].map(i=>mix(SKY.edge[i],SKY.night[i],gap/.75)):SKY.night;
 if(day&&wx==='cloud')c=c.map(x=>mix(x,'#aeb7c0',.65));else if(day&&wx==='haze')c=c.map(x=>mix(x,'#e2d6bd',.45));
 return{c,night:day?0:Math.min(1,gap/.75),e};
}
function paintSky(hr,day,wx){
 const k=Math.round(hr*30)+wx+C.pv.rise+C.pv.set;if(k===skyKey)return;skyKey=k;
 const s=skyAt(hr,wx),a=C.pv.rise,b=C.pv.set,p=day?(hr-a)/(b-a):((hr-b+24)%24)/(24-(b-a));
 skyStops[0].setAttribute('stop-color',s.c[0]);skyStops[1].setAttribute('stop-color',s.c[1]);
 /* sun and moon were drawn at (520,62); carry them along an arc from the left sky to behind the roof */
 skyG.setAttribute('transform',`translate(${Math.round(330+250*p-520)} ${Math.round(150-105*Math.sin(Math.PI*p)-62)})`);
 $('sun').style.display=day?'':'none';$('sun').style.opacity=wx==='cloud'?.35:wx==='haze'?.6:1;$('moon').style.display=day?'none':'';
 $('cloud').style.display=day&&(wx==='cloud'||wx==='haze')?'':'none';
 stars.style.opacity=s.night;sv.classList.toggle('night',s.night>.5);
 const ft=document.querySelector('#flow [data-act=wx]');if(ft)ft.style.background=`linear-gradient(${s.c[0]},${s.c[1]})`,ft.classList.toggle('dark',s.night>.5);
}
/* tap cues: labels that say what a tap does, and pulsing rings until the first tap */
const NSV='http://www.w3.org/2000/svg';
const cue=(tag,at,txt)=>{const e=document.createElementNS(NSV,tag);for(const k in at)e.setAttribute(k,at[k]);if(txt)e.textContent=txt;sv.append(e);return e};
cue('circle',{class:'cue',cx:136,cy:150,r:13});cue('circle',{class:'cue',cx:140,cy:926,r:13});
const cueN=cue('text',{class:'cuet',x:14,y:238}),cueG=cue('text',{class:'cuet',x:198,y:848});
if(store.cue)sv.classList.add('nocue');
function setWg(g,c,fl){if(!g)return;g.style.setProperty('--c',c||OFFC);g.classList.toggle('on',!!(c&&fl))}
const setW=(id,c,fl)=>setWg($(id),c,fl);
function slots(g){
 const all=C.dev.filter(d=>d.g===g),max=g==='e'?8:5;
 let list=all,more=null;
 if(all.length>max){list=all.slice(0,max-1);more=all.slice(max-1)}
 const n=list.length+(more?1:0),c=g==='e'?1250:565,sp=n>1?Math.min(g==='e'?100:110,(g==='e'?600:440)/(n-1)):0;
 return{list,more,n,sp:sp||100,xs:Array.from({length:n},(_,i)=>Math.round(c-sp*(n-1)/2+i*sp))};
}
function buildDia(){
 let w='',a='';
 for(const g of['h','e']){
  const X=SL[g]=slots(g),tx=g==='e'?1310:580;
  if(!X.n)continue;
  w+=wire(`id="bus-${g}"`,`M${Math.min(X.xs[0],tx)} 720 H${Math.max(X.xs[X.n-1],tx)}`);
  X.xs.forEach((x,i)=>{
   const dv=X.list[i],id=dv?dv.id:'more-'+g,ic=ICON[dv?dv.ic:'more'],mc=Math.max(6,Math.floor(X.sp/6.3)),suf=dv&&dv.q>1?' ×'+dv.q:'';
   let nm=dv?dv.n.split(' (')[0]:'+'+X.more.length+' more';
   if(nm.length+suf.length>mc)nm=nm.slice(0,Math.max(1,mc-suf.length-1))+'…';
   w+=wire(`data-drop="${id}"`,`M${x} 720 V764`);
   if(g==='e'&&i===0)a+=`<circle class="cue" cx="${x}" cy="828" r="13"/>`;
   a+=`<g class="ap" data-ap="${id}"><circle cx="${x}" cy="766" r="4" fill="#2d3740"/><g transform="translate(${x-ic.x} 0)">${ic.s}</g><text x="${x}" y="900" text-anchor="middle" class="sm an">${esc(nm+suf)}</text><text x="${x}" y="914" text-anchor="middle" class="sub aw"></text>${dv?`<rect class="hit" x="${x-X.sp/2}" y="770" width="${X.sp}" height="150" data-dev="${id}"/>`:''}</g>`;
  });
 }
 $('dynW').innerHTML=w;$('dynA').innerHTML=a;
 $('capH').style.display=SL.h.n?'':'none';$('capE').style.display=SL.e.n?'':'none';
}

/* ---------- plain-language status ---------- */
function headline(){
 const on=C.dev.filter(d=>d.g==='e'&&d.on).length,hv=F.hv>0;
 if(F.from==='INV'&&F.src)return{c:COL.BATT,t:'Running on solar and battery by choice.',b:`${NM[F.src][0].toUpperCase()+NM[F.src].slice(1)} is available, but your charging priority keeps the chosen appliances on the inverter until the battery runs low.`};
 if(F.from==='INV')return{c:COL.BATT,t:(S.nepa&&S.co1!=='NEPA'?'':'NEPA is off. ')+'The battery is carrying the appliances you chose to keep on.',b:(F.pvPot>F.pvLoad+1?'Solar is covering them and charging the battery. ':F.pvPot>0?'Solar is helping. ':'')+'Heavy appliances are off because they are never put on the battery.'};
 if(S.trip)return{c:'#c0392b',t:S.trip.type==='surge'?'Tripped: a start-up surge was too much for the inverter.':'Tripped: too much load on the inverter.',b:S.trip.m};
 if(S.lock&&S.co2==='INV'&&S.inv)return{c:'#c0392b',t:'Battery protection: the chosen appliances are off.',b:`The battery is at its ${Math.round(100-C.bat.dod)}% protection level. Power returns when NEPA, the generator or enough sun comes back.`};
 if(F.from==='PASS'||F.from==='BYP'){
  const g=F.src==='GEN',via=F.from==='BYP'?' The inverter is bypassed, so there is no backup if this supply fails.':'';
  return{c:F.from==='BYP'?COL.BYP:g?COL.GEN:COL.NEPA,t:F.from==='BYP'?(g?'On the generator with the inverter bypassed.':'On NEPA with the inverter bypassed.'):g?'Running on the generator.':'NEPA is on. Everything you switched on is running.',b:(g?`About ${hm(S.fuel/Math.max(.01,C.gen.lph*(.35+.65*Math.min(1,F.main/C.gen.W))))} of fuel left at this load. `:'')+(F.acBat+F.pvBat>1?'The battery is charging.':S.inv&&S.batWh>=C.bat.capWh-1?'The battery is full.':'')+via};
 }
 if(F.src){
  const why=S.co2==='OFF'?'Changeover 2 is OFF':!S.inv?'the inverter is switched off while Changeover 2 points at it':'the inverter has no output';
  return{c:'#6f7b86',t:`${on?'The appliances you chose to keep on are off':'Heavy appliances only'}: ${why}.`,b:hv?'Heavy appliances are running on '+NM[F.src]+'.':''};
 }
 const why=S.co1==='OFF'?'Changeover 1 is OFF':S.co1==='NEPA'?(S.gen?'NEPA is off and the generator is running, but Changeover 1 still points at NEPA':'NEPA is off'):(S.nepa?'the generator is stopped and Changeover 1 still points at it, even though NEPA is on':'the generator is stopped');
 return{c:'#55606a',t:'Nothing in the house has power.',b:`${why[0].toUpperCase()+why.slice(1)}${S.co2==='INV'&&!S.inv?', and the inverter is switched off':S.co2!=='INV'?', and Changeover 2 is not on the inverter':''}.`};
}

/* ---------- drawing and panels ---------- */
function sigOf(){return JSON.stringify([F.src,F.from,F.mode,S.trip&&S.trip.t,S.lock,S.co1,S.co2,S.inv,S.nepa,S.gen,C.dev.map(d=>F.run[d.id]>0?1:0).join(''),F.pvPot>0,F.batOut>0,F.acBat>0,F.pvBat>0,F.pvLoad>0,S.log.length,C.env.weather,S.batWh>=C.bat.capWh-1,active])}
function renderSlow(){
 sig=sigOf();
 const sc=F.src?COL[F.src]:null,acIn=!!F.src&&!!S.inv;
 setW('wNepa',S.nepa?COL.NEPA:null,F.src==='NEPA'&&F.main>0);
 setW('wGen',S.gen?COL.GEN:null,F.src==='GEN'&&F.main>0);
 setW('wCo1',sc,F.main>0);setW('wAt',sc,F.hv>0);setW('bus-h',sc,F.hv>0);
 setW('wB',sc,F.acUnit>0);setW('iPass',acIn?sc:null,F.acUnit>0);
 setW('iChg',F.acBat>0?sc:null,true);
 const pvOn=F.pvLoad+F.pvBat>0;
 setW('wSol',F.pvPot>0?COL.SOL:null,pvOn);setW('iMppt',pvOn?COL.SOL:null,true);
 setW('iInv',F.mode==='inv'?(F.batOut>0?COL.BATT:COL.SOL):null,F.ess>0);
 const outC=!S.inv?null:F.from==='PASS'||(acIn&&F.from!=='INV')?sc:S.trip||S.lock?null:COL.BATT,outF=(F.from==='PASS'||F.from==='INV')&&F.ess>0;
 setW('iOut',outC,outF);setW('wPTout',outC,outF);
 setW('wC',sc?COL.BYP:null,F.from==='BYP'&&F.ess>0);
 const ec=F.from==='PASS'?sc:F.from==='INV'?COL.BATT:F.from==='BYP'?COL.BYP:null;
 setW('wCo2',ec,F.ess>0);setW('wEt',ec,F.ess>0);setW('bus-e',ec,F.ess>0);
 const grp=id=>id.startsWith('more-')?id.slice(5):(byId(id)||{}).g;
 const running=id=>id.startsWith('more-')?SL[id.slice(5)].more.some(x=>F.run[x.id]>0):F.run[id]>0;
 for(const g of sv.querySelectorAll('[data-drop]')){const id=g.dataset.drop;setWg(g,grp(id)==='h'?sc:ec,running(id))}
 for(const g of sv.querySelectorAll('[data-ap]')){
  const id=g.dataset.ap,dv=byId(id),live=grp(id)==='h'?!!F.src:!!F.from,run=running(id),want=dv?dv.on&&dv.w*dv.q>0:true;
  g.classList.toggle('off',!(live&&want));g.classList.toggle('idle',live&&want&&!run);
  g.querySelector('.aw').textContent=!dv?'':!dv.on?'switched off':!live?'no power':run?W(F.run[id]):E.inUse(dv,S.t)?'resting':'not in use';
 }
 for(const t of sv.querySelectorAll('.tg1'))t.style.fill=sc||OFFC;
 for(const t of sv.querySelectorAll('.tg2'))t.style.fill=ec||OFFC;
 const dy={NEPA:-55,INV:-55,OFF:0,GEN:55,BYP:55};
 $('lv1').setAttribute('transform',`translate(0 ${dy[S.co1]})`);$('lv2').setAttribute('transform',`translate(0 ${dy[S.co2]})`);
 const nb=$('nepaBadge').querySelector('rect');nb.setAttribute('fill',S.nepa?COL.NEPA:'#9aa5ae');nb.setAttribute('width',S.nepa?66:96);
 $('nepaBadgeT').textContent=S.nepa?'LIVE':'NO SUPPLY';$('nepaBadgeT').setAttribute('x',S.nepa?49:64);
 $('gen').classList.toggle('run',!!S.gen);
 $('genBadge').querySelector('rect').setAttribute('fill',S.gen?COL.GEN:'#9aa5ae');$('genBadgeT').textContent=S.gen?'RUNNING':'STOPPED';
 const md=!S.inv?'':S.trip?(S.trip.type==='surge'?'SURGE TRIP':'OVERLOAD TRIP'):S.lock?'LOW BATTERY':F.mode==='pass'?'PASS-THROUGH':F.mode==='inv'?'ON BATTERY':'STANDBY';
 $('lcdMode').textContent=md;$('lcdMode').style.fill=S.trip||S.lock?'#ff8f84':F.mode==='pass'?'#9cc7ff':'#7fe0a0';
 $('lcdBar').style.display=S.inv?'':'none';$('ptBtnC').setAttribute('fill',S.inv?'#16a05a':'#6f7b86');
 $('unitName').textContent=SYS[App.sys].unit;
 $('batLbl').textContent='Battery '+Math.round(C.bat.capWh).toLocaleString('en-US')+' Wh';$('invLbl').textContent='Inverter '+Math.round(C.inv.W).toLocaleString('en-US')+' W';
 /* status banner */
 const H=headline();$('status').style.setProperty('--tone',H.c);$('stT').textContent=H.t;$('stB').textContent=H.b;
 $('btnReset').hidden=!S.trip;
 for(const id of['btnNepa','dNepa','fNepa'])$(id).textContent=S.nepa?'Take light':'Bring light back';
 for(const id of['btnGen','dGen','fGen'])$(id).textContent=S.gen?'Stop generator':'Start generator';
 cueN.textContent=S.nepa?'Tap to take light':'Tap to bring light';cueG.textContent=S.gen?'Tap to stop':'Tap to start';
 const fs=$('fabS');fs.style.setProperty('--d',H.c);fs.firstChild.textContent=S.trip?'Inverter tripped':F.from==='INV'?'On battery':F.from==='BYP'?'Bypass, no backup':F.src==='GEN'?'On generator':F.src==='NEPA'?'NEPA is on':'No power';
 /* event log */
 const ul=$('log');ul.textContent='';
 for(const e of S.log.slice(-12).reverse()){const li=document.createElement('li');li.className=e.k;const tm=document.createElement('time');tm.textContent=E.hhmm(e.t);li.append(tm,e.m);ul.append(li)}
 if(!S.log.length){const li=document.createElement('li');li.textContent='Nothing yet. Take light, start the generator or switch an appliance on to see what happens.';ul.append(li)}
 /* switches */
 for(const seg of document.querySelectorAll('.seg'))for(const b of seg.children)b.setAttribute('aria-pressed',String(b.dataset.v)===String(S[seg.dataset.k]));
 for(const b of $('spd').children)b.setAttribute('aria-pressed',+b.dataset.v===speed);
 $('spdN').textContent={0:'Paused: nothing changes until you pick a speed.',1:'Normal: one second is one second.',60:'Fast: a minute passes every second.',600:'Faster: ten minutes pass every second.',1200:'Speeded up: twenty minutes pass every second.',3600:'Fastest: an hour passes every second.'}[speed];
 renderFlow();
 for(const b of document.querySelectorAll('.dv .sw')){const dv=byId(b.closest('.dv').dataset.id);if(dv)b.setAttribute('aria-checked',!!dv.on)}
 const eP=C.dev.reduce((a,d)=>a+(d.g==='e'&&d.on?d.w*d.q:0),0),eA=C.dev.reduce((a,d)=>a+(d.g==='e'?E.avgW(d):0),0),hP=C.dev.reduce((a,d)=>a+(d.g==='h'&&d.on?d.w*d.q:0),0);
 $('totE').textContent=`${W(eA)} on average · ${W(eP)} if everything runs at once · inverter limit ${W(C.inv.W)}`;
 $('totH').textContent=`${W(hP)} switched on · needs NEPA or the generator`;
 $('wx').value=C.env.weather;
 for(const b of $('scen').children)b.setAttribute('aria-pressed',b.dataset.s===active);
 /* what is on right now, as tappable chips */
 const chip=d=>{const live=d.g==='h'?!!F.src:!!F.from,run=F.run[d.id]>0,st=!d.on?['','switched off']:!E.inUse(d,S.t)?['','not in use now']:!live?['np','no power']:run?['run','on']:['rest','resting'];return`<button class="${st[0]}" data-dev="${d.id}">${esc(d.n.split(' (')[0])}<small>${st[1]}</small></button>`};
 $('chips').innerHTML='<b>Stay on</b>'+C.dev.filter(d=>d.g==='e').map(chip).join('')+(C.dev.some(d=>d.g==='h')?'<i></i><b>Heavy</b>'+C.dev.filter(d=>d.g==='h').map(chip).join(''):'');
 for(const h of App.hooks.render)h();
 renderFast();
}
function renderFast(){
 const soc=S.batWh/C.bat.capWh*100,r=Math.round(soc),hr=(S.t/3600)%24;
 const h=66*soc/100,bc=soc>50?'#16a05a':soc>25?'#e8a317':'#d93a2b',bf=$('bfill');
 bf.setAttribute('y',332+66-h);bf.setAttribute('height',h);bf.setAttribute('fill',bc);
 $('lcdBar').setAttribute('width',76*soc/100);$('lcdBar').setAttribute('fill',bc);$('lcdSoc').textContent=S.inv?r+'%':'';
 if(document.activeElement!==$('soc'))$('soc').value=r;$('socv').textContent=r+'%';
 if(!todDrag){$('tod').value=Math.floor(hr*4)/4;$('todv').textContent=E.hhmm(S.t)}
 {const c=$('clk'),d=S.t>=86400?' (day '+(Math.floor(S.t/86400)+1)+')':'',t=d+E.hhmm(S.t);if(c._t!==t){c._t=t;c.innerHTML='<small>Pretend time'+d+'</small> '+E.hhmm(S.t)}}
 /* sky */
 const day=hr>C.pv.rise&&hr<C.pv.set,wx=C.env.weather;
 paintSky(hr,day,wx);
 $('genLab').textContent=`Generator · ${S.fuel.toFixed(1)} L of ${C.gen.tank} L in the tank`;
 /* countdown */
 const left=isFinite(proj.end)?Math.max(0,(proj.end-S.t)/3600):Infinity,tFull=F.net>0&&proj.full!=null?(isFinite(proj.full)?Math.max(0,(proj.full-S.t)/3600):Infinity):null;
 let lab,big,sub='',tone='',txt=true;
 const T=(v,why)=>{if(why==='overload'||why==='surge'){tone='bad';return'Would trip'}if(why==='noload')return'No load';if(!isFinite(v))return'More than 36 h';txt=false;return hms(v)};
 const chg=tFull==null||soc>=99.5?'':isFinite(tFull)?` The battery is taking in ${W(F.net)} right now and should be full by about ${E.hhmm(proj.full)} (in ${hm(tFull)}).`:` The battery is taking in ${W(F.net)} right now, but will not reach full in the next 24 hours as things stand.`;
 const dd=isFinite(proj.end)?Math.floor(proj.end/86400)-Math.floor(S.t/86400):0,until=()=>isFinite(proj.end)?`Until about ${E.hhmm(proj.end)}${dd===1?' tomorrow':dd===2?' the day after tomorrow':dd>2?' in '+dd+' days':''} on the simulator clock, when ${proj.why==='lowbatt'?'the battery reaches its protection level':'a start-up surge or overload would trip the inverter'}.`:'The sun and battery can carry this load through the next day and a half.';
 if(!S.inv){lab='Inverter';big='Switched off';sub='No backup while it is off.'}
 else if(S.trip){lab='Inverter';big='Tripped';tone='bad';sub='Switch something off, then press Reset the inverter.'}
 else if(F.from==='INV'){lab='Your chosen appliances stay on for';big=T(left,isFinite(left)?'':proj.why==='ok'?'':proj.why);tone=soc<25&&isFinite(left)?'warn':tone;sub=until()+chg}
 else if(S.lock){lab='Battery';big='Protected';tone='bad';sub=`Output is off at ${r}% to protect the battery.`+chg}
 else if(F.from==='PASS'){lab=`If ${NM[F.src]} fails now, backup lasts`;big=T(proj.h,proj.h>0?'':proj.why);sub=(proj.why==='overload'||proj.why==='surge')&&proj.h===0?'The appliances switched on are more than the inverter could carry by itself.':chg.trim()||(soc>=99.5?'Battery full.':'Battery not charging right now.')}
 else{lab='On the inverter, backup would last';big=T(proj.h,proj.h>0?'':proj.why);sub='Changeover 2 is not on the inverter, so nothing switches over automatically.'+chg}
 $('twL').textContent=lab;const tt=$('twT');tt.textContent=big;tt.className=(txt?'txt ':'')+tone;$('twS').textContent=sub;
 $('lcdT').textContent=!S.inv?'':F.from==='INV'&&isFinite(left)?hm(left)+' left':tFull!=null&&isFinite(tFull)&&soc<99.5?'full '+hm(tFull):'';
 $('twLoad').textContent=W(F.ess);
 const pc=F.ess/C.inv.W*100,B=$('twBar');B.style.width=Math.min(100,pc)+'%';B.style.background=pc>100?'#ff6b5e':pc>80?'#ffc857':'#2ac06a';
 $('twPeak').textContent=`${Math.round(pc)}% of the ${W(C.inv.W)} it can supply at once (inverter limit)`;
 $('twSol').textContent=W(F.pvPot);
 $('twSolS').textContent=!S.inv?'Inverter off':F.pvPot<=0?(day?'No output':'Night'):`${Math.round((F.pvLoad+F.pvBat)/F.pvPot*100)}% in use · ${E.WEATHER[wx].n.toLowerCase()}`;
 $('twNet').textContent=(F.net>.5?'+':F.net<-.5?'−':'')+W(Math.abs(F.net));
 $('twNetS').textContent=F.net>.5?'Going in (charging)':F.net<-.5?'Coming out (discharging)':'Nothing moving';
 $('twWh').textContent=units(Math.max(0,S.batWh-F.minWh))+' to use';
 $('twWhS').textContent=`${r}% full (${Math.round(S.batWh).toLocaleString('en-US')} Wh). The last ${Math.round(100-C.bat.dod)}% is kept back to protect the battery.`;
 /* simple view */
 const fb=$('flSoc');if(fb){$('flSolS').textContent=day?W(F.pvPot)+' · '+E.WEATHER[wx].n.toLowerCase():'Night';fb.textContent=S.inv?r+'%':'Off';$('flBar').style.width=soc+'%';$('flBar').style.background=bc;$('flLine').textContent=!S.inv?'The inverter is switched off.':S.trip?'Tripped: too much was switched on.':S.lock?'Switched off to protect the battery.':F.from==='INV'?(isFinite(left)?'Lasts about '+hm(left)+' like this':'Can carry this for more than a day'):tFull!=null&&soc<99.5?(isFinite(tFull)?'Charging, full by about '+E.hhmm(proj.full):'Charging slowly'):soc>=99.5?'Full and waiting':proj.h>0&&isFinite(proj.h)?'Would last about '+hm(proj.h)+' if the light went now':'Ready'}
 /* energy ledger */
 const L=S.L,loss=L.conv+L.idle+L.chg,dB=S.batWh-(S.bat0==null?S.batWh:S.bat0),res=E.residual(S),rows=[
  ['From NEPA',kwh(L.grid)+' · '+naira(L.grid/1000*C.grid.tariff)],['From the generator',kwh(L.gen)+' · '+L.fuel.toFixed(2)+' L · '+naira(L.fuel*C.gen.price)],['From solar',kwh(L.pv)],
  ['To chosen appliances',kwh(L.ess)],['To heavy appliances',kwh(L.hv)],['Lost in conversion, standby and charging',kwh(loss)],['Change in the battery',(dB<0?'−':'+')+kwh(Math.abs(dB))],['Solar that had nowhere to go',kwh(L.curt)]];
 $('led').innerHTML=rows.map(x=>`<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')+`<div class="sum"><span>Energy check: in − out − stored</span><b>${Math.abs(res)<.01?'balanced ✓':res.toFixed(2)+' Wh off'}</b></div>`;
 $('ledT').textContent=L.want?`Chosen appliances had power ${Math.floor((1-L.down/L.want)*1000)/10}% of the time so far${L.down?' (off for '+hm(L.down/3600)+')':''}.`:'Counting from when you opened the page or last reset.';
 for(const row of document.querySelectorAll('.dv')){
  const dv=byId(row.dataset.id);if(!dv)continue;
  let t=dv.cyc>0&&dv.duty<100?`Runs ${Math.round(dv.cyc*dv.duty/100)} min, rests ${Math.round(dv.cyc*(1-dv.duty/100))} min · averages ${W(dv.w*dv.q*dv.duty/100)}`:`Averages ${W(dv.w*dv.q*dv.duty/100)}`;
  if(dv.surge>1)t+=` · needs about ${W(dv.w*dv.q*dv.surge)} for an instant to start`;
  row.querySelector('.dvt').textContent=t;
 }
 for(const h of App.hooks.fast)h();
}
/* ---------- simple view: who is feeding the house, the battery, and big tappable appliances ---------- */
const SVGI={nepa:'<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 5v35M9 12h26M13 20h18" stroke="#8a6a48" stroke-width="3.5" stroke-linecap="round"/><circle cx="9" cy="12" r="3" fill="#5fae9a"/><circle cx="35" cy="12" r="3" fill="#5fae9a"/></svg>',
 gen:'<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="5" y="17" width="34" height="18" rx="4" fill="#59646e"/><rect x="10" y="10" width="24" height="10" rx="5" fill="#f07c12"/><circle cx="12" cy="37" r="4" fill="#2d3740"/><circle cx="32" cy="37" r="4" fill="#2d3740"/></svg>',
 sun:'<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="9" fill="#ffc21a"/><path d="M22 4v6M22 34v6M4 22h6M34 22h6M9 9l4 4M31 31l4 4M35 9l-4 4M13 31l-4 4" stroke="#f2b705" stroke-width="3" stroke-linecap="round"/></svg>',
 moon:'<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M28 6a16 16 0 1 0 10 26A13 13 0 0 1 28 6z" fill="#9aa8b6"/></svg>'};
function renderFlow(){
 if(!F)return;
 const hr=(S.t/3600)%24,day=hr>C.pv.rise&&hr<C.pv.set,sc=F.src?COL[F.src]:null,ec=F.from==='PASS'?sc:F.from==='INV'?COL.BATT:F.from==='BYP'?COL.BYP:null;
 const tile=(act,k,on,ic,nm,st)=>`<button class="flt${on?' on':''}" style="--k:${k}" data-act="${act}">${ic}${nm}<small${act==='wx'?' id="flSolS"':''}>${st}</small></button>`;
 const ap=d=>{const live=d.g==='h'?!!F.src:!!F.from,run=F.run[d.id]>0,use=E.inUse(d,S.t),ic=ICON[d.ic]||ICON.socket;
  const st=!d.on?['no','Off · tap to switch on']:!use?['no','Not in use now']:!live?['np','No power']:run?['run','On · '+W(F.run[d.id])]:['','Resting'];
  return`<button class="fla ${st[0]}" data-dev="${d.id}"><svg class="ap${live&&d.on&&use?(run?'':' idle'):' off'}" viewBox="${ic.x-64} 764 128 118" aria-hidden="true">${ic.s}</svg>${esc(d.n.split(' (')[0])}${d.q>1?' ×'+d.q:''}<small>${st[1]}</small></button>`};
 const e=C.dev.filter(d=>d.g==='e'),h=C.dev.filter(d=>d.g==='h');
 const p1=F.src?[`${F.src==='NEPA'?'NEPA':'The generator'} is feeding the house`,sc]:['No NEPA and no generator',null];
 const p2=F.from==='PASS'?[`${F.src==='NEPA'?'NEPA':'Generator'} power passes through to your appliances`,ec]:F.from==='INV'?[(F.pvLoad>1?(F.batOut>1?'Solar and the battery are':'Solar is'):'The battery is')+' feeding your appliances',F.pvLoad>1&&F.batOut<=1?COL.SOL:ec]:F.from==='BYP'?['Straight from '+(F.src==='NEPA'?'NEPA':'the generator')+', skipping the inverter',ec]:['Your chosen appliances have no power',null];
 const pipe=p=>`<div class="flp${p[1]?' live':''}" style="--k:${p[1]||'#b9c1c9'}"><i></i>${p[0]}</div>`;
 $('flow').innerHTML=`<div class="flr">
  ${tile('nepa',COL.NEPA,F.src==='NEPA',SVGI.nepa,'NEPA',S.nepa?'On · tap to take light':'Off · tap to bring light')}
  ${tile('gen',COL.GEN,F.src==='GEN',SVGI.gen,'Generator',S.gen?'Running · tap to stop':'Off · tap to start')}
  ${tile('wx',COL.SOL,F.pvLoad+F.pvBat>0,day?SVGI.sun:SVGI.moon,'Solar',day?W(F.pvPot)+' · '+E.WEATHER[C.env.weather].n.toLowerCase():'Night')}
 </div>${pipe(p1)}
 <div class="flb${F.from==='INV'?' on':''}" style="--k:${COL.BATT}"><b class="big" id="flSoc"></b><div><span>Inverter and battery</span><small id="flLine"></small></div><i class="bar"><u id="flBar"></u></i>${S.trip?'<button class="btn" data-act="reset">Switch something off, then tap here to reset</button>':''}</div>
 ${pipe(p2)}
 ${e.length?`<h3>Stay on when NEPA is off · tap to switch</h3><div class="flg">${e.map(ap).join('')}</div>`:''}
 ${C.dev.some(d=>d.on&&!E.inUse(d,S.t))?'<p style="font-size:13.5px;color:var(--mute);margin:8px 0 0">Greyed appliances are outside the hours you said you use them. Use Skip ahead, further down, to see another part of the day.</p>':''}
 ${h.length?`<h3>Only work on NEPA or generator</h3><div class="flg">${h.map(ap).join('')}</div>`:''}`;
 skyKey='';
}
function refresh(){F=E.settle(S,C);dirty=true;project();renderSlow()}
App.refresh=refresh;
/* the Try it screen reads the live state and acts through these */
App.live=()=>({F,proj,speed,S,C});
App.headline=()=>F?headline():null;
let snap=null;
App.setSpeed=v=>{if(v>1&&speed<=1)snap={S:JSON.parse(JSON.stringify(S)),at:Date.now()};speed=v;renderSlow()};
const realSec=()=>{const d=new Date();return d.getHours()*3600+d.getMinutes()*60+d.getSeconds()};
/* back to normal speed and to the real time of day: the clock runs through the hours in between, as Skip ahead does */
App.toRealTime=function(){
 speed=1;clearScen();
 /* undo the fast-forward: go back to the moment it started, then let the real time that has passed since then run at normal speed */
 if(snap){const back=snap,el=Math.min(86400,Math.max(0,(Date.now()-back.at)/1000));snap=null;for(const k in S)delete S[k];Object.assign(S,back.S);if(el>=1)E.step(S,C,el);note('info','Back to real time, '+E.hhmm(S.t)+'.');refresh();saveSim();return}
 const gap=(realSec()-S.t%86400+86400)%86400;
 if(gap>=60&&gap<=43200){const b0=Math.round(S.batWh/C.bat.capWh*100);E.step(S,C,gap);const b1=Math.round(S.batWh/C.bat.capWh*100);
  const m=`Back to real time, ${E.hhmm(S.t)}. The clock ran on ${hm(gap/3600)}, so the battery ${b0===b1?'stayed at '+b1+'%':'went from '+b0+'% to '+b1+'%'}.`;note('info',m);toast(m)}
 refresh();saveSim();
};
App.act={nepa:()=>{clearScen();manual('nepa',S.nepa?0:1)},gen:()=>$('btnGen').click(),reset:()=>$('btnReset').click(),
 dev:id=>{const dv=byId(id);if(dv){clearScen();toggleDev(dv)}},
 wx:()=>{C.env.weather=WX[(WX.indexOf(C.env.weather)+1)%4];App.edited['env.weather']=1;toast('Weather: '+E.WEATHER[C.env.weather].n);App.configChanged()}};
function project(){
 const b=E.backup(S,C),from=F&&F.from,end=from==='INV'&&isFinite(b.h)?S.t+b.h*3600:Infinity;
 /* time to full follows the sun's curve through the day, not the charging rate of this instant */
 let full=null;if(F&&F.net>0){const h=E.fullIn(S,C);full=isFinite(h)?S.t+h*3600:Infinity}
 const keep=(a,z)=>!dirty&&isFinite(a)&&isFinite(z)&&Math.abs(a-z)<300;
 if(full!=null&&proj.full!=null&&keep(full,proj.full))full=proj.full;
 /* a routine re-check must not make the countdown jump: keep the end time unless it moved by more than five minutes */
 if(proj.from===from&&keep(end,proj.end)){proj.full=full;projAt=performance.now();return}
 proj={h:b.h,why:b.why,from,end,full};projAt=performance.now();dirty=false;
}

/* show how much backup time a change bought or cost */
function withDelta(fn){
 const a=E.backup(S,C);fn();const b=E.backup(S,C),D=$('twD');
 if(a.h===b.h||(!isFinite(a.h)&&!isFinite(b.h)))return;
 const neg=b.h<a.h,t=!isFinite(b.h)?'now lasts 36 h+':!isFinite(a.h)?'now limited':Math.abs(b.h-a.h)<1/60?'':(neg?'−':'+')+hm(Math.abs(b.h-a.h));
 if(!t)return;D.textContent=t;D.className='show'+(neg?' neg':'');clearTimeout(D._h);D._h=setTimeout(()=>D.className='',4000);
}
App.configChanged=function(rebuild){guard(C);save();if(rebuild){renderDevs();buildDia()}setBat(Math.min(S.batWh,C.bat.capWh));S.fuel=Math.min(S.fuel,C.gen.tank);refresh();for(const h of App.hooks.config)h()};

App.fmt={W,hm,hms,naira,kwh,esc};
App.exportSetup=()=>JSON.stringify({app:'stayon',v:1,sys:App.sys,edited:App.edited,C});
App.importSetup=function(txt){
 let j;try{j=JSON.parse(txt)}catch(e){return false}
 if(!j||typeof j!=='object'||!j.C||typeof j.C!=='object')return false;
 const n=guard(merge(E.defaults(),j.C));for(const k in n)C[k]=n[k];
 App.edited=j.edited&&typeof j.edited==='object'&&!Array.isArray(j.edited)?j.edited:{};App.sys=SYS[j.sys]?j.sys:App.sys;$('sysSel').value=App.sys;
 App.restart(true);App.configChanged(true);return true;
};
/* now=true starts the pretend clock at the real time of day */
App.restart=function(now){const n=E.init(C);if(now){const d=new Date();n.t=d.getHours()*3600+d.getMinutes()*60}for(const k in S)delete S[k];Object.assign(S,n);clearScen();active=null;$('scx').hidden=true;refresh();saveSim()};
App.resetAll=function(){
 const d=E.defaults();for(const k in d)C[k]=d[k];C.dev=devs(C.dev.map(x=>Object.assign(x,{est:1})));
 App.edited={};App.sys='ps';$('sysSel').value='ps';App.restart();App.configChanged(true);
};
/* ---------- appliance editor ---------- */
const OPTS=Object.entries(ICON).filter(([k])=>k!=='more');
function renderDevs(){
 for(const g of['e','h'])$(g==='e'?'devE':'devH').innerHTML=C.dev.filter(d=>d.g===g).map(d=>`<div class="dv" data-id="${d.id}">
<button class="sw" role="switch" aria-checked="${!!d.on}" aria-label="Switch this appliance on or off"></button>
<input class="nm" data-f="n" value="${esc(d.n)}" maxlength="40" aria-label="Appliance name">
<button class="del" aria-label="Remove this appliance">×</button>
<div class="f"><label>Watts<input type="number" inputmode="decimal" min="0" data-f="w" value="${d.w}"></label><label>Qty<input type="number" inputmode="numeric" min="0" max="99" data-f="q" value="${d.q}"></label><label>Duty %<input type="number" inputmode="numeric" min="0" max="100" data-f="duty" value="${d.duty}"></label><label>Cycle min<input type="number" inputmode="numeric" min="0" max="240" data-f="cyc" value="${d.cyc}"></label><label>Surge ×<input type="number" inputmode="decimal" min="1" max="10" step="0.5" data-f="surge" value="${d.surge}"></label><label>Icon<select data-f="ic">${OPTS.map(([k,v])=>`<option value="${k}"${k===d.ic?' selected':''}>${v.l}</option>`).join('')}</select></label><label>When used<select data-f="sch">${Object.entries(E.SCH).map(([k,v])=>`<option value="${k}"${k===d.sch?' selected':''}>${v.n}</option>`).join('')}</select></label></div>
<span class="dvs"><span class="tag ${d.est?'est':'you'}">${d.est?'Typical values':'Your values'}</span> <span class="dvt"></span> · <button class="mv" style="border:0;background:none;padding:0;color:var(--nepa);font-weight:600;cursor:pointer;text-decoration:underline">${g==='e'?'Move to heavy':'Keep on when NEPA is off'}</button></span></div>`).join('')||'<p style="color:var(--mute);margin:12px 0 0">No appliances here yet.</p>';
}
const LIM={w:[0,2e4],q:[0,99],duty:[0,100],cyc:[0,240],surge:[1,10]};
for(const box of[$('devE'),$('devH')]){
 box.addEventListener('input',e=>{
  const row=e.target.closest('.dv'),f=e.target.dataset.f,dv=row&&byId(row.dataset.id);if(!dv||!f)return;
  withDelta(()=>{
   if(f==='n')dv.n=e.target.value.slice(0,40);else if(f==='sch')dv.sch=E.SCH[e.target.value]?e.target.value:'all';else if(f==='ic')dv.ic=ICON[e.target.value]?e.target.value:'socket';
   else{dv[f]=num(e.target.value,LIM[f][0],LIM[f][1],LIM[f][0]);if(f==='q')dv.q=Math.round(dv.q);dv.est=0;const tg=row.querySelector('.tag');tg.className='tag you';tg.textContent='Your values'}
  });
  save();if(f==='n'||f==='ic'||f==='q')buildDia();refresh();for(const h of App.hooks.config)h('dev');
 });
 box.addEventListener('click',e=>{
  const row=e.target.closest('.dv'),dv=row&&byId(row.dataset.id);if(!dv)return;
  if(e.target.closest('.sw'))toggleDev(dv);
  else if(e.target.closest('.del')){withDelta(()=>{C.dev=C.dev.filter(x=>x!==dv)});App.configChanged(true)}
  else if(e.target.closest('.mv')){withDelta(()=>{dv.g=dv.g==='e'?'h':'e'});App.configChanged(true)}
 });
}
function toggleDev(dv){withDelta(()=>{dv.on=!dv.on});note('info',`${dv.n} switched ${dv.on?'on':'off'}.`);save();refresh();for(const h of App.hooks.config)h('dev')}
let uid=0;
for(const g of['e','h']){
 const sel=$(g==='e'?'addE':'addH');
 sel.innerHTML='<option value="">Add an appliance…</option>'+LIB.map((x,i)=>`<option value="${i}">${x[0]} · ${x[1]} W</option>`).join('')+'<option value="c">Something else…</option>';
 sel.addEventListener('change',()=>{
  if(sel.value==='')return;
  if(C.dev.length>=40){toast('That is the most appliances this page keeps.');sel.value='';return}
  const x=sel.value==='c'?['New appliance',100,100,0,1,'socket']:LIB[+sel.value],id='n'+Date.now().toString(36)+(uid++);
  withDelta(()=>C.dev.push({id,g,n:x[0],w:x[1],q:1,duty:x[2],cyc:x[3],surge:x[4],ic:x[5],on:true,est:1}));
  sel.value='';note('info',`${x[0]} added and switched on.`);App.configChanged(true);
 });
}

/* ---------- switches ---------- */
function stopTimetable(){if(C.grid.follow){C.grid.follow=false;save();if(document.body.dataset.tab!=='run')toast('NEPA timetable paused because you switched by hand.');for(const h of App.hooks.config)h()}}
/* starting a generator with an empty tank fills it first, as anyone would, instead of refusing */
function refill(){S.fuel=C.gen.tank;S.genTrip=0;note('info',`Generator tank refilled (${C.gen.tank} L).`);toast('Tank was empty, so it was refilled. Generator started.')}
function manual(k,v){
 if(k==='gen'&&v&&S.fuel<=0)refill();
 if(['nepa','gen','co1'].includes(k))stopTimetable();
 if(k==='gen'&&v)S.genTrip=0;
 const was=S[k];S[k]=v;
 if(was!==v){
  const m={nepa:v?'NEPA brought light.':'NEPA took light.',gen:v?'Generator started.':'Generator stopped.',co1:`Changeover 1 moved to ${v==='GEN'?'Generator':v}.`,co2:`Changeover 2 moved to ${v==='INV'?'Inverter':v==='BYP'?'Bypass':'OFF'}.`,inv:v?'Inverter switched on.':'Inverter switched off.'}[k];
  if(m)note(k==='nepa'&&!v?'warn':'info',m);
 }
 refresh();
}
for(const seg of document.querySelectorAll('.seg'))seg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;clearScen();const k=seg.dataset.k;manual(k,['co1','co2'].includes(k)?b.dataset.v:+b.dataset.v)});
$('soc').addEventListener('input',e=>{setBat(C.bat.capWh*e.target.value/100);S.lock=0;refresh()});
/* Moving the time slider skips ahead: the clock runs through the hours in between, so the battery
   drains or charges as it really would. Jumping without that made backup time look far too good. */
let todDrag=false;
$('tod').addEventListener('pointerdown',()=>{todDrag=true});
$('tod').addEventListener('input',e=>{todDrag=true;$('todv').textContent=E.hhmm(e.target.value*3600)});
$('tod').addEventListener('change',e=>{
 todDrag=false;clearScen();
 const gap=(e.target.value*3600-S.t%86400+86400)%86400;if(gap<60){refresh();return}
 const b0=Math.round(S.batWh/C.bat.capWh*100);
 E.step(S,C,gap);
 const b1=Math.round(S.batWh/C.bat.capWh*100),m=`Skipped ahead ${hm(gap/3600)} to ${E.hhmm(S.t)}. The battery ${b0===b1?'stayed at '+b1+'%':'went from '+b0+'% to '+b1+'%'}.`;
 note('info',m);toast(m);refresh();saveSim();
});
$('wx').innerHTML=Object.entries(E.WEATHER).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('');
$('wx').addEventListener('change',e=>{C.env.weather=e.target.value;App.edited['env.weather']=1;App.configChanged()});
$('spd').addEventListener('click',e=>{const b=e.target.closest('button');if(b){speed=+b.dataset.v;renderSlow()}});
$('refuel').addEventListener('click',()=>{S.fuel=C.gen.tank;S.genTrip=0;note('info','Generator tank refilled.');refresh()});
$('ledX').addEventListener('click',()=>{S.L=E.init(C).L;S.bat0=S.batWh;refresh()});
$('btnNepa').addEventListener('click',()=>{clearScen();manual('nepa',S.nepa?0:1)});
$('btnGen').addEventListener('click',()=>{
 clearScen();
 if(S.gen){manual('gen',0);if(S.co1==='GEN')manual('co1','NEPA')}
 else{if(S.fuel<=0)refill();manual('gen',1);if(S.co1!=='GEN'){manual('co1','OFF');manual('co1','GEN')}}
});
$('chips').addEventListener('click',e=>{const b=e.target.closest('[data-dev]'),dv=b&&byId(b.dataset.dev);if(dv){clearScen();toggleDev(dv)}});
for(const[a,b]of[['dNepa','btnNepa'],['fNepa','btnNepa'],['dGen','btnGen'],['fGen','btnGen']])$(a).addEventListener('click',()=>$(b).click());
/* the quick switches float in once the main buttons have scrolled out of sight */
new IntersectionObserver(es=>{const on=!es[0].isIntersecting;$('fab').classList.toggle('show',on);document.body.classList.toggle('fabOn',on)}).observe($('status'));
$('btnReset').addEventListener('click',()=>{E.resetTrip(S);note('info','Inverter reset.');refresh();if(S.trip)toast('It tripped again. Switch more off first.')});

/* ---------- quick start ---------- */
$('sysSel').innerHTML=Object.entries(SYS).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('');$('sysSel').value=App.sys;
$('homeSel').innerHTML='<option value="">Keep my current appliances</option>'+Object.entries(HOMES).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('');
App.applySys=function(k){
 const p=SYS[k];if(!p)return;App.sys=k;
 for(const g in p.set)for(const f in p.set[g]){C[g][f]=p.set[g][f];delete App.edited[g+'.'+f]}
 setBat(C.bat.capWh*C.sim.soc/100);S.trip=null;S.lock=0;$('sysSel').value=k;App.configChanged();
};
$('sysSel').addEventListener('change',e=>{App.applySys(e.target.value);toast('System figures loaded. They are examples: change any of them under Settings.')});
$('homeSel').addEventListener('change',e=>{const h=HOMES[e.target.value];if(!h)return;C.dev=devs(h.dev());S.was={};e.target.value='';App.configChanged(true);toast(h.n+' loaded.')});
$('introX').addEventListener('click',()=>{$('intro').style.display='none';store.intro=1;save()});
$('intro').style.display=store.intro?'none':'';

/* ---------- situations ---------- */
const base=o=>{Object.assign(S,{nepa:1,gen:0,co1:'NEPA',co2:'INV',inv:1,trip:null,lock:0,genTrip:0},o);if(o.h!=null)S.t=Math.floor(S.t/86400)*86400+o.h*3600;if(o.soc!=null)setBat(C.bat.capWh*o.soc/100);if(S.fuel<=0)S.fuel=C.gen.tank;delete S.h;delete S.soc};
const heavy=on=>C.dev.forEach(d=>{if(d.g==='h')d.on=on&&d.ic==='ac'});
const SC={
A:{t:'NEPA on, essentials only',go(){heavy(false);base({h:20,soc:80})},x:'NEPA feeds the house through Changeover 1. The chosen appliances take NEPA straight through the inverter, which tops the battery up at the same time. Nothing is drawn from the battery, so it is full and waiting when the light goes.'},
B:{t:'NEPA goes off suddenly',go(){base({h:20.5,soc:85})},st:[[()=>manual('nepa',0),'NEPA took light']],c:'NEPA is on',x:'The moment NEPA drops, the inverter stops passing it through and starts making power from the battery. The chosen appliances carry on without anyone touching a switch; the heavy appliances go off because they are deliberately kept off the battery. The countdown shows how long the battery can keep this up.'},
C:{t:'NEPA returns, battery charges',go(){base({nepa:0,h:21,soc:45})},st:[[()=>manual('nepa',1),'NEPA brought light']],c:'On battery at 45%',x:'When NEPA comes back the inverter hands the appliances back to it and starts refilling the battery. Watch the battery flow turn positive. Supply is often unsteady for the first few minutes, so it is sensible to wait before running heavy appliances.'},
D:{t:'Generator during an outage',go(){heavy(false);base({nepa:0,h:19,soc:40})},st:[[()=>manual('gen',1),'Generator started'],[()=>manual('co1','OFF'),'Changeover 1 to OFF'],[()=>manual('co1','GEN'),'Changeover 1 down to Generator']],c:'NEPA is off, house on battery',x:'Start the generator, then move Changeover 1 through OFF to Generator. The generator now feeds the house and the inverter, which passes it to the chosen appliances and recharges the battery. Passing through OFF means NEPA and the generator can never be joined together. Fuel use and cost build up under Energy so far.'},
E:{t:'Generator stops unexpectedly',go(){heavy(false);base({nepa:0,gen:1,co1:'GEN',h:21,soc:70})},st:[[()=>manual('gen',0),'Generator stopped']],c:'Running on the generator',x:'The generator cuts out: empty tank, a trip, or a fault. The inverter sees its input disappear and takes over from the battery, so the chosen appliances do not notice. Changeover 1 is still on Generator, so when NEPA returns you must switch it back yourself.'},
F:{t:'Too much load: the inverter trips',go(){base({nepa:0,h:20,soc:80})},st:[[()=>{let d=C.dev.find(x=>x.n==='Electric kettle on an inverter socket');if(!d){C.dev.push({id:'k'+Date.now().toString(36),g:'e',n:'Electric kettle on an inverter socket',w:1800,q:1,duty:100,cyc:0,surge:1,on:true,ic:'kettle',est:1});renderDevs();buildDia()}else d.on=true;note('info','Electric kettle plugged into an inverter socket and switched on.');save();refresh()},'A kettle is switched on']],c:'On battery, all normal',x:'Someone plugs a kettle into a socket the inverter feeds during an outage. The total is now more than the inverter can supply, so it shuts its output to protect itself and everything on it goes dark. The log explains why. Switch the kettle off, then press Reset the inverter. This is why kettles, irons and air conditioners belong on circuits the inverter does not feed.'},
G:{t:'Six daytime hours on solar',go(){base({nepa:0,h:10,soc:50});speed=600},x:'No NEPA from 10 am, with the clock running at ten minutes per second. Solar carries the appliances and pushes what is left into the battery. Once the battery is full the spare sunshine has nowhere to go: watch "Solar that had nowhere to go" grow under Energy so far. Change the weather to see how much a cloudy day takes away.'},
H:{t:'Battery runs low at night',go(){base({nepa:0,h:2,soc:Math.round(100-C.bat.dod)+6});speed=60},x:'A long night outage with the clock at one minute per second. When the battery reaches its protection level the inverter switches the chosen appliances off rather than damage the battery. They come back by themselves when NEPA, the generator or enough morning sun returns.'},
I:{t:'Inverter bypassed',go(){base({co2:'BYP',inv:0,h:14})},x:'Changeover 2 is on Bypass, so the circuits for your chosen appliances take NEPA or the generator directly and skip the inverter. Use this if the inverter is faulty or away for repair. There is no backup in this position: if the supply fails, everything goes off.'},
J:{t:'Both changeovers OFF',go(){base({co1:'OFF',co2:'OFF',h:12})},x:'Nothing in the house is supplied. This is still not safe to work on: NEPA is live up to Changeover 1, the battery holds energy and the inverter output is live up to Changeover 2, and the solar cables are live in daylight. Only a qualified electrician should isolate and prove dead.'}
};
$('scen').innerHTML=Object.entries(SC).map(([k,v])=>`<button data-s="${k}" aria-pressed="false"><b>${k}</b>${v.t}</button>`).join('');
function clearScen(){timers.forEach(clearTimeout);timers=[]}
function runScen(k){
 clearScen();stopTimetable();const s=SC[k];active=k;speed=1;C.dev=C.dev.filter(d=>d.n!=='Electric kettle on an inverter socket');s.go();S.was={};save();renderDevs();buildDia();F=E.settle(S,C);
 note('info','Situation: '+s.t+'.');
 $('scx').hidden=false;$('scT').textContent=k+'. '+s.t;$('scP').textContent=s.x;
 const n=(s.st||[]).length+1,cap=i=>$('scS').textContent=n>1?`Step ${i} of ${n} · ${i===1?s.c:s.st[i-2][1]}`:'';
 cap(1);refresh();
 (s.st||[]).forEach(([fn],i)=>timers.push(setTimeout(()=>{fn();cap(i+2)},1900*(i+1))));
}
$('scen').addEventListener('click',e=>{const b=e.target.closest('button');if(b){runScen(b.dataset.s);$('status').scrollIntoView({behavior:'smooth',block:'start'})}});

/* ---------- engine self-check ---------- */
function runTests(){
 const r=E.selfTest(),ok=r.filter(x=>x.pass).length,ul=$('tests');ul.textContent='';
 $('tstT').textContent=`Engine self-check: ${ok} of ${r.length} passed`;
 for(const t of r){const li=document.createElement('li');li.className=t.pass?'ok':'no';const i=document.createElement('i');i.textContent=t.pass?'PASS':'FAIL';const b=document.createElement('b');b.textContent=t.name;const s=document.createElement('span');s.textContent=t.note;li.append(i,b,s);ul.append(li)}
}
$('tstRun').addEventListener('click',()=>{runTests();toast('Checks run again.')});

/* ---------- clock ---------- */
/* The clock follows real elapsed time, so it keeps going while the page is scrolled away or in the background,
   and the state is saved so that reopening the page carries on instead of starting again. */
const SKEY='stayon-sim-v1';
function saveSim(){try{localStorage.setItem(SKEY,JSON.stringify({at:Date.now(),speed,S:Object.assign({},S,{log:S.log.slice(-20)})}))}catch(e){}}
function loadSim(){
 let j;try{j=JSON.parse(localStorage.getItem(SKEY))}catch(e){}
 if(!j||!j.S||typeof j.S!=='object'||!(Date.now()-j.at<7*864e5))return;
 const o=j.S,n=E.init(C);
 n.t=num(o.t,0,1e10,n.t);n.batWh=num(o.batWh,0,C.bat.capWh,n.batWh);n.fuel=num(o.fuel,0,C.gen.tank,n.fuel);
 for(const k of['nepa','gen','inv','lock','sbuGrid','genTrip'])n[k]=o[k]?1:0;
 if(['NEPA','OFF','GEN'].includes(o.co1))n.co1=o.co1;if(['INV','OFF','BYP'].includes(o.co2))n.co2=o.co2;
 if(o.L&&typeof o.L==='object')for(const k in n.L)n.L[k]=num(o.L[k],0,1e12,0);
 n.bat0=o.bat0==null?null:num(o.bat0,-1e12,1e12,null);
 if(o.trip&&typeof o.trip==='object'&&typeof o.trip.m==='string')n.trip={t:num(o.trip.t,0,1e10,n.t),type:o.trip.type==='surge'?'surge':'overload',m:o.trip.m.slice(0,600)};
 if(o.was&&typeof o.was==='object')for(const d of C.dev)n.was[d.id]=!!o.was[d.id];
 if(Array.isArray(o.log))n.log=o.log.slice(-20).filter(e=>e&&typeof e.m==='string').map(e=>({t:num(e.t,0,1e10,0),k:['trip','warn','info'].includes(e.k)?e.k:'info',m:e.m.slice(0,600)}));
 for(const k in S)delete S[k];Object.assign(S,n);
 const gap=Math.min(86400,Math.max(0,(Date.now()-j.at)/1000));
 if(gap>5){E.step(S,C,gap);note('info',`Carried on from where you left off, ${hm(gap/3600)} later.`)}
}
let last=Date.now(),ticks=0;
setInterval(()=>{
 const t=Date.now(),now=performance.now(),dt=Math.min(21600,Math.max(0,(t-last)/1000));last=t;
 F=speed?E.step(S,C,Math.min(172800,dt*speed)):E.settle(S,C);
 if(++ticks%20===0)saveSim();
 if(dirty||F.from!==proj.from||now-projAt>(speed>60?1500:4000))project();
 if(sigOf()!==sig)renderSlow();else renderFast();
},250);

/* ---------- zoom, pan, drawing clicks ---------- */
const box=$('svgbox'),vb={x:0,y:0,w:1600,h:1000};
function setVB(){sv.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);box.classList.toggle('zoomed',vb.w<1599)}
function clampVB(){vb.x=Math.min(Math.max(0,vb.x),1600-vb.w);vb.y=Math.min(Math.max(0,vb.y),1000-vb.h)}
function zoom(k,cx=vb.x+vb.w/2,cy=vb.y+vb.h/2){const nw=Math.min(1600,Math.max(320,vb.w/k)),nh=nw*1000/1600;vb.x=cx-(cx-vb.x)*nw/vb.w;vb.y=cy-(cy-vb.y)*nh/vb.h;vb.w=nw;vb.h=nh;clampVB();setVB()}
$('zIn').onclick=()=>zoom(1.4);$('zOut').onclick=()=>zoom(1/1.4);$('zReset').onclick=()=>{vb.x=0;vb.y=0;vb.w=1600;vb.h=1000;setVB()};
let drag=null,moved=false;
box.addEventListener('pointerdown',e=>{moved=false;if(vb.w>=1599)return;drag={x:e.clientX,y:e.clientY,vx:vb.x,vy:vb.y}});
box.addEventListener('pointermove',e=>{if(!drag)return;const k=vb.w/sv.clientWidth,dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4){moved=true;box.setPointerCapture?.(e.pointerId)}vb.x=drag.vx-dx*k;vb.y=drag.vy-dy*k;clampVB();setVB()});
const end=()=>{drag=null};box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
box.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();const r=sv.getBoundingClientRect();zoom(e.deltaY<0?1.15:1/1.15,vb.x+(e.clientX-r.left)/r.width*vb.w,vb.y+(e.clientY-r.top)/r.height*vb.h)},{passive:false});
const WX=['typ','clear','haze','cloud'];
sv.addEventListener('click',e=>{
 if(moved)return;const t=e.target.closest('[data-tog],[data-k],[data-dev]');if(!t)return;clearScen();
 if(!store.cue){store.cue=1;sv.classList.add('nocue');save()}
 if(t.dataset.dev){const dv=byId(t.dataset.dev);if(dv)toggleDev(dv)}
 else if(t.dataset.k)manual(t.dataset.k,t.dataset.v);
 else if(t.dataset.tog==='wx'){C.env.weather=WX[(WX.indexOf(C.env.weather)+1)%4];toast('Weather: '+E.WEATHER[C.env.weather].n);App.configChanged()}
 else manual(t.dataset.tog,S[t.dataset.tog]?0:1);
});

/* ---------- fullscreen and export ---------- */
const dia=$('dia');
$('fs').onclick=()=>{
 if(document.fullscreenElement){document.exitFullscreen();return}
 if(dia.classList.contains('max')){dia.classList.remove('max');$('fs').textContent='Fullscreen';return}
 (dia.requestFullscreen?dia.requestFullscreen():Promise.reject()).catch(()=>{dia.classList.add('max');$('fs').textContent='Exit fullscreen'});
};
document.addEventListener('fullscreenchange',()=>{$('fs').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen'});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){dia.classList.remove('max');$('fs').textContent='Fullscreen';$('modal').classList.remove('open')}});
function svgStr(){const c=sv.cloneNode(true);c.setAttribute('viewBox','0 0 1600 1000');c.setAttribute('width','1600');c.setAttribute('height','1000');c.querySelectorAll('.hit,.cue,.cuet').forEach(n=>n.remove());return '<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(c)}
let alone=false;try{alone=window.self===window.top}catch(e){}
let dlP=null;
function getDL(){if(!dlP){const u=window.claude&&typeof window.claude.use==='function'?window.claude.use('downloads').catch(()=>null):Promise.resolve(null);dlP=Promise.race([u,new Promise(r=>setTimeout(()=>r(null),4000))])}return dlP}
if(!alone)getDL();
let lastSvg='';
function preview(blob){$('mImg').src=URL.createObjectURL(blob);$('modal').classList.add('open');$('mClose').focus()}
async function saveFile(name,blob){
 if(alone){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();return}
 const dl=await getDL();if(!dl){preview(blob);return}
 try{await dl.save({filename:name,data:blob});toast('Saved '+name)}catch(e){try{await dl.save({filename:name,data:new Uint8Array(await blob.arrayBuffer())});toast('Saved '+name)}catch(e2){preview(blob)}}
}
$('exSvg').onclick=()=>{lastSvg=svgStr();saveFile('stayon-diagram.svg',new Blob([lastSvg],{type:'image/svg+xml'}))};
$('exPng').onclick=()=>{
 lastSvg=svgStr();const img=new Image(),url=URL.createObjectURL(new Blob([lastSvg],{type:'image/svg+xml'}));
 img.onload=()=>{const cv=document.createElement('canvas');cv.width=3200;cv.height=2000;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,3200,2000);x.drawImage(img,0,0,3200,2000);URL.revokeObjectURL(url);cv.toBlob(b=>{if(b)saveFile('stayon-diagram.png',b);else toast('PNG export failed in this browser — try SVG.')},'image/png')};
 img.onerror=()=>toast('PNG export failed in this browser — try SVG.');img.src=url;
};
$('mClose').onclick=()=>$('modal').classList.remove('open');
$('mCopy').onclick=async()=>{try{await navigator.clipboard.writeText(lastSvg||svgStr());toast('SVG code copied')}catch(e){toast('Copy was blocked by the browser.')}};
$('prt').onclick=()=>{try{window.print()}catch(e){}if(!alone)toast("If no print dialog opened, use your browser's Print command (Ctrl/Cmd + P).")};

/* simple view by default; the technical panels sit behind one switch */
/* ---------- tabs ---------- */
const TAB={plan:'plan',running:'run',tryit:'run',day:'more',details:'more',more:'more'},HASH={plan:'plan',run:'try-it',more:'details'};
App.go=function(t,quiet){
 if(!HASH[t])t='run';document.body.dataset.tab=t;
 for(const b of $('tabs').children)b.setAttribute('aria-selected',b.dataset.t===t);
 $('detBtn').textContent=t==='more'?'Back to Try it':'Details';
 if(!quiet){try{if(location.hash.slice(1)!==HASH[t])history.replaceState(null,'','#'+HASH[t])}catch(e){try{location.hash=HASH[t]}catch(e2){}}window.scrollTo(0,0)}
};
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t==='q'){if(App.openQuestions)App.openQuestions()}else App.go(b.dataset.t)});
$('detBtn').addEventListener('click',()=>App.go(document.body.dataset.tab==='more'?'run':'more'));
addEventListener('hashchange',()=>{const t=TAB[location.hash.slice(1)];if(t&&t!==document.body.dataset.tab)App.go(t,true)});
App.go(TAB[location.hash.slice(1)]||'run',true);
/* ---------- simple view or full drawing ---------- */
App.setView=function(v){v=v==='full'?'full':'flow';store.view=v;document.body.classList.toggle('vflow',v==='flow');document.body.classList.toggle('vfull',v==='full');for(const b of document.querySelectorAll('.vw button'))b.setAttribute('aria-pressed',b.dataset.v===v);save()};
document.querySelector('.vw').addEventListener('click',e=>{const b=e.target.closest('button');if(b)App.setView(b.dataset.v)});
$('flow').addEventListener('click',e=>{
 const t=e.target.closest('[data-dev],[data-act]');if(!t)return;clearScen();
 if(t.dataset.dev){const dv=byId(t.dataset.dev);if(dv)toggleDev(dv)}
 else if(t.dataset.act==='nepa')$('btnNepa').click();else if(t.dataset.act==='gen')$('btnGen').click();else if(t.dataset.act==='reset')$('btnReset').click();
 else if(t.dataset.act==='wx'){C.env.weather=WX[(WX.indexOf(C.env.weather)+1)%4];toast('Weather: '+E.WEATHER[C.env.weather].n);App.configChanged()}
});
loadSim();{const r=(()=>{const d=new Date();return d.getHours()*3600+d.getMinutes()*60+d.getSeconds()})();S.t=Math.floor(S.t/86400)*86400+r}
addEventListener('pagehide',saveSim);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveSim()});
App.setView('full');
try{if(!localStorage.getItem(SKEY)){const d=new Date();S.t=d.getHours()*3600+d.getMinutes()*60}}catch(e){}
renderDevs();buildDia();runTests();refresh();
})();
