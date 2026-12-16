/* StayOn guided start: asks about appliances, supply and goal, recommends a system the engine has checked,
   and compares its estimated price with petrol and NEPA units. Typical watts, prices and tariffs are estimates. */
(function(){
const A=App,E=A.E,{W,hm,naira,esc}=A.fmt,$=id=>document.getElementById(id);
/* name, icon, typical W, [W,label] choices, duty %, cycle min, surge ×, usual hours, keep on by default */
const CAT=[
 ['Fridge','freezer',150,[[90,'Small or bedside'],[150,'Medium'],[250,'Large double-door']],40,30,5,'all',1],
 ['Chest freezer','freezer',120,[[90,'Small, up to 150 L'],[120,'Medium, 200–300 L'],[200,'Large']],45,30,5,'all',1],
 ['TV','tv',100,[[60,'32 inch'],[100,'43–50 inch'],[160,'55 inch or bigger']],100,0,1,'eve',1],
 ['Decoder','socket',20,[[20,'Standard']],100,0,1,'eve',1],
 ['Standing fan','fan',60,[[45,'Small'],[60,'Standard'],[80,'Large']],100,0,2,'evn',1],
 ['Ceiling fan','fan',75,[[60,'Small'],[75,'Standard'],[90,'Large']],100,0,2,'evn',1],
 ['LED bulb','bulb',9,[[5,'5 W'],[9,'9 W'],[15,'15 W']],100,0,1,'eve',1],
 ['Laptop','laptop',65,[[45,'Slim'],[65,'Standard'],[130,'Gaming or workstation']],60,0,1,'day',1],
 ['Desktop computer and monitor','monitor',200,[[150,'Small'],[200,'Standard'],[350,'Powerful']],80,0,1,'day',1],
 ['Router or MiFi','router',12,[[10,'MiFi'],[12,'Standard router'],[25,'5G outdoor unit']],100,0,1,'all',1],
 ['Phone charger','phone',15,[[10,'Standard'],[15,'Fast'],[45,'Super-fast']],50,0,1,'evn',1],
 ['Sound system','socket',80,[[40,'Small'],[80,'Medium'],[200,'Large']],100,0,1,'eve',1],
 ['Blender','socket',400,[[300,'Small'],[400,'Standard'],[600,'Large']],100,0,2,'brief',0],
 ['Washing machine','socket',500,[[350,'Small'],[500,'Standard'],[800,'Large']],60,10,3,'brief',0],
 ['Microwave','socket',1200,[[800,'Small'],[1200,'Standard'],[1500,'Large']],100,0,1,'brief',0],
 ['Pressing iron','iron',1000,[[1000,'Standard'],[1500,'Steam'],[2000,'Heavy']],100,0,1,'brief',0],
 ['Electric kettle','kettle',1800,[[1500,'Small'],[1800,'Standard'],[2200,'Large']],100,0,1,'brief',0],
 ['Water heater','socket',1500,[[1200,'Small'],[1500,'Standard'],[3000,'Large']],100,0,1,'brief',0],
 ['Pumping machine','socket',750,[[370,'0.5 HP'],[750,'1 HP'],[1100,'1.5 HP']],100,0,3,'brief',0],
 ['Air conditioner','ac',900,[[750,'1 HP'],[1100,'1.5 HP'],[1500,'2 HP']],70,20,3,'night',0]
];
const QUICK=[0,2,4,6,10,7];
const NEPA=[[0,'Almost none'],[4,'About 4 hours a day'],[8,'About 8 hours a day'],[12,'About 12 hours a day'],[18,'About 18 hours a day'],[22,'Nearly always']];
const GEN={none:['No generator',2000,1.2],s:['Small, about 1 kVA',700,.6],m:['Medium, 2.5 to 3.5 kVA',2200,1.3],l:['Large, 5 kVA or more',4500,2.4]};
const GOAL=[[4,'About 4 hours','Short outages'],[8,'About 8 hours','An evening and part of the night'],[12,'About 12 hours','Right through the night'],[24,'All day, every day','Live on solar, with NEPA as a bonus']];
const KVA=[1,1.5,2.5,3.5,5,7.5,10],BAT=[1.2,2,2.5,3.5,5,7.5,10,15,20,30],PWS=[300,350,400,450,500,550,600,650],PW=550;
/* state, distribution company, nearest city used for sun hours */
const STATES=[['Abia','EEDC','enugu'],['Adamawa','YEDC','maid'],['Akwa Ibom','PHED','ph'],['Anambra','EEDC','enugu'],['Bauchi','JED','kaduna'],['Bayelsa','PHED','ph'],['Benue','JED','abuja'],['Borno','YEDC','maid'],['Cross River','PHED','ph'],['Delta','BEDC','ph'],['Ebonyi','EEDC','enugu'],['Edo','BEDC','enugu'],['Ekiti','BEDC','ibadan'],['Enugu','EEDC','enugu'],['FCT Abuja','AEDC','abuja'],['Gombe','JED','kano'],['Imo','EEDC','enugu'],['Jigawa','KEDCO','kano'],['Kaduna','KAEDCO','kaduna'],['Kano','KEDCO','kano'],['Katsina','KEDCO','kano'],['Kebbi','KAEDCO','kano'],['Kogi','AEDC','abuja'],['Kwara','IBEDC','ibadan'],['Lagos, Ikeja Electric area','IKEDC','lagos'],['Lagos, Eko Electricity area','EKEDC','lagos'],['Nasarawa','AEDC','abuja'],['Niger','AEDC','abuja'],['Ogun','IBEDC','lagos'],['Ondo','BEDC','ibadan'],['Osun','IBEDC','ibadan'],['Oyo','IBEDC','ibadan'],['Plateau','JED','kaduna'],['Rivers','PHED','ph'],['Sokoto','KAEDCO','kano'],['Taraba','YEDC','abuja'],['Yobe','YEDC','maid'],['Zamfara','KAEDCO','kano']];
const DISCO={AEDC:'Abuja Electricity',BEDC:'Benin Electricity',EEDC:'Enugu Electricity',EKEDC:'Eko Electricity',IBEDC:'Ibadan Electricity',IKEDC:'Ikeja Electric',JED:'Jos Electricity',KAEDCO:'Kaduna Electric',KEDCO:'Kano Electricity',PHED:'Port Harcourt Electricity',YEDC:'Yola Electricity'};
/* ₦ per unit before VAT, Bands A to E, as published in 2026 tariff guides; null = not found, so a typical figure is used */
const RATES={AEDC:[209.5,63.35,51.79,33.95,33.95],BEDC:[209.5,68.56,56.91,41.2,41.21],IBEDC:[209.5,67.25,56.4,32.44,32.26],EKEDC:[209.5,61,48.53,null,32.44],IKEDC:[209.5,62.48,45.8,null,31.24],PHED:[209.5,68.96,null,null,null]};
const TYPICAL=[209.5,63,50,43.3,32],BANDS='ABCDE',VAT=1.075;
const PRICE={inv:120000,lfp:330000,tub:75000,panel:140000,inst:20,maint:0};
const PL={inv:'Inverter, per kVA (₦)',lfp:'Lithium battery, per kWh (₦)',tub:'Tubular battery, per kWh (₦)',panel:'One 550 W panel (₦)',inst:'Installation, mounting and cables (%)',maint:'Generator servicing a month (₦)'};

const KEY='stayon-wiz-v1';
let a={items:[],nepa:8,gen:'m',genH:'auto',st:24,band:'auto',rate:0,goal:8,mode:'rec',own:{kva:0,kwh:0,chem:'lfp',panels:0,pw:PW},prices:{},done:0,skip:0};
try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&Array.isArray(j.items))a=Object.assign(a,j)}catch(e){}
a.prices=Object.assign({},PRICE,a.prices||{});a.own=Object.assign({kva:0,kwh:0,chem:'lfp',panels:0,pw:PW},a.own||{});
if(!STATES[a.st])a.st=24;
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}};
const n=(v,lo,hi,df)=>{v=parseFloat(v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):df};
const watts=it=>{const c=CAT[it.c];return it.p==='own'?n(it.w,0,2e4,c?c[2]:100):it.p==='typ'||!c?(c?c[2]:n(it.w,0,2e4,100)):c[3][it.p]?c[3][it.p][0]:c[2]};
const nameOf=it=>CAT[it.c]?CAT[it.c][0]:String(it.n||'Appliance').slice(0,40);
const kwhT=wh=>(wh/1000).toFixed(wh<9950?1:0)+' kWh';
function tariff(){
 const st=STATES[a.st],bi=a.band==='auto'?(a.nepa>=20?0:a.nepa>=16?1:a.nepa>=12?2:a.nepa>=8?3:4):Math.max(0,BANDS.indexOf(a.band));
 let r=(RATES[st[1]]||[])[bi],listed=r!=null;
 if(!listed)r=TYPICAL[bi];
 if(bi===0&&st[0]==='Enugu'){r=160;listed=true}
 if(a.rate>0)return{rate:a.rate,src:'your figure',band:BANDS[bi],disco:DISCO[st[1]]};
 return{rate:r,src:listed?'as published in 2026 tariff guides':'a typical figure, as this one was not found',band:BANDS[bi],disco:DISCO[st[1]]};
}

/* ---------- sizing ---------- */
function devsFrom(){return a.items.map((it,i)=>{const c=CAT[it.c]||[0,'socket',100,[],100,0,1,'all',1];return{id:'w'+i,g:it.b?'e':'h',n:nameOf(it)+(CAT[it.c]&&c[0]==='LED bulb'&&it.q>1?'s':''),w:watts(it),q:Math.round(n(it.q,1,20,1)),duty:c[4],cyc:c[5],surge:c[6],ic:c[1],sch:E.SCH[it.s]?it.s:c[7],on:true,est:it.p==='own'?0:1}})}
function cfgFor(sys,devs){
 const C=JSON.parse(JSON.stringify(A.C)),cap=sys.kwh*1000,g=GEN[a.gen]||GEN.m,tub=sys.chem==='tub',pv=sys.panels*sys.pw;
 C.dev=devs;C.bat={chem:tub?'tub':'lfp',capWh:cap,dod:tub?50:90,chgEff:tub?85:96,maxChg:Math.round(cap*(tub?.15:.5))};
 C.inv={W:sys.kva*800,surge:2,idle:Math.round(10+sys.kva*8),eff:90};
 C.pv.W=pv;C.pv.mppt=Math.max(600,Math.round(pv*1.2));
 /* someone who wants to live on solar uses the sun and battery first; otherwise the battery is kept full for outages */
 C.chg.acW=Math.round(Math.min(C.bat.maxChg,sys.kva*800*.6));C.chg.prio=a.goal>=24?'sbu':'solar';C.chg.grid=true;C.chg.sbuBack=60;
 C.env.place=STATES[a.st][2];C.env.psh=E.PLACES[C.env.place].psh;C.env.weather='typ';
 C.gen.W=g[1];C.gen.lph=g[2];C.grid.follow=true;C.grid.tariff=Math.round(tariff().rate*VAT*100)/100;
 C.grid.hours=C.grid.hours.map((_,i)=>{const h=a.nepa;return h>=22?1:h<=0?0:((i+Math.ceil(h/2))%24)<h?1:0});
 return C;
}
/* how long the kept-on appliances last from 6 pm on a full battery with no NEPA and no generator */
function lasts(C,noSun){if(noSun){C=JSON.parse(JSON.stringify(C));C.pv.W=0}const S=E.init(C,{t:18*3600});S.batWh=C.bat.capWh;return E.backup(S,C,72)}
const meets=(b,goal)=>goal>=24?!isFinite(b.h):b.h>=goal-1e-6;
function energy(devs,from,hours){let e=0;for(let t=from*3600;t<(from+hours)*3600;t+=300)devs.forEach((d,i)=>{if(d.g==='e')e+=E.devRun(d,t,i)/12});return e}
function recommend(devs,pw){
 const ess=devs.filter(d=>d.g==='e');if(!ess.length)return null;
 const peak=ess.reduce((s,d)=>s+d.w*d.q,0),extra=Math.max(0,...ess.map(d=>d.w*d.q*(d.surge-1))),goal=a.goal,dark=goal>=24?13:goal;
 let ki=KVA.findIndex(k=>k*800>=peak*1.25&&k*1600>=(peak+extra)*1.1);const big=ki<0;if(big)ki=KVA.length-1;
 const idle=10+KVA[ki]*8,eN=energy(devs,18,dark),eD=goal>=24?energy(devs,0,24):eN,psh=E.PLACES[STATES[a.st][2]].psh;
 const batNeed=(eN/.9+idle*dark)/.9,pvNeed=eD/.9/.96+idle*(goal>=24?24:dark);
 let bi=BAT.findIndex(b=>b*1000>=batNeed);if(bi<0)bi=BAT.length-1;
 let panels=Math.max(1,Math.ceil(pvNeed/(psh*.8)*1.15/pw)),ok=false,b=null,bumps=0;
 for(let i=0;i<16;i++){
  b=lasts(cfgFor({kva:KVA[ki],kwh:BAT[bi],chem:'lfp',panels,pw},devs),goal<24);
  if(meets(b,goal)){ok=true;break}
  bumps++;
  if((b.why==='overload'||b.why==='surge')&&ki<KVA.length-1)ki++;
  else if(goal>=24&&i%2&&panels<40)panels++;
  else if(bi<BAT.length-1)bi++;else if(panels<40)panels++;else break;
 }
 return{kva:KVA[ki],kwh:BAT[bi],chem:'lfp',panels,pw,ok,big,b,calc:{peak,extra,dark,eN,eD,psh,batNeed,pvNeed,bumps}};
}
function parts(sys){const p=a.prices,inv=sys.kva*p.inv,bat=sys.kwh*(sys.chem==='tub'?p.tub:p.lfp),pan=sys.panels*p.panel*sys.pw/PW,inst=(inv+bat+pan)*p.inst/100;return{inv,bat,pan,inst,total:inv+bat+pan+inst}}
/* NEPA units used in a settled day, with the system or with everything straight on NEPA */
function gridDay(C,without){
 const S=E.init(C,{t:0});S.quiet=true;S.batWh=C.bat.capWh*.6;if(without){S.co2='BYP';S.inv=0}
 E.step(S,C,48*3600);const g=S.L.grid;E.step(S,C,24*3600);return S.L.grid-g;
}

/* ---------- the plan ---------- */
let plan=null;
function build(apply){
 const devs=devsFrom(),o=a.own,pw=o.pw>0?o.pw:PW,rec=recommend(devs,pw);
 let sys=rec;
 if(a.mode==='own'&&rec)sys={kva:o.kva||rec.kva,kwh:o.kwh||rec.kwh,chem:o.chem==='tub'?'tub':'lfp',panels:o.panels||rec.panels,pw};
 if(!sys){plan={devs,none:1};if(apply)push(null,devs);render();return}
 const C=cfgFor(sys,devs),sun=lasts(C),b=a.goal<24?lasts(C,true):sun,ess=devs.filter(d=>d.g==='e'),g=GEN[a.gen]||GEN.m,T=tariff();
 const hrs=Math.max(1,Math.min(12,a.goal)),auto=a.gen==='none'||a.genH==='auto',genH=auto?Math.min(a.goal>=24?24:a.goal,24-a.nepa):n(a.genH,0,24,0),load=energy(devs,18,hrs)/hrs;
 const lpd=g[2]*(.35+.65*Math.min(1,load/g[1]))*genH,petrol=lpd*30.4*A.C.gen.price+(genH>0?a.prices.maint:0),cost=parts(sys);
 const g0=gridDay(C,true),g1=gridDay(C,false),nepaM=(g0-g1)/1000*30.4*T.rate*VAT,month=petrol+nepaM;
 plan={devs,sys,rec,C,b,sun,ok:meets(b,a.goal),ess,heavy:devs.filter(d=>d.g==='h'),auto,genH,lpd,petrol,g0,g1,nepaM,month,T,cost,be:month>0?cost.total/month:Infinity};
 if(apply)push(C,devs);render();
}
function push(C,devs){
 if(C)for(const k of['bat','inv','pv','chg','env','gen','grid'])A.C[k]=C[k];
 A.C.dev=devs;
 /* app.js re-checks the figures, restarts the clock and redraws */
 A.importSetup(JSON.stringify({C:A.C,edited:{},sys:'own'}));
}
const kv=k=>k+' kVA',kw=k=>k+' kWh',sysT=s=>`${kv(s.kva)}, ${kw(s.kwh)} of ${s.chem==='tub'?'tubular':'lithium'} battery and ${s.panels} panel${s.panels>1?'s':''} of ${s.pw} W`;
function render(){
 const P=$('plan');
 if(!plan){P.innerHTML=`<div class="pl"><div class="ph"><h2>How much solar does your home need?</h2><p>Four quick questions about your appliances and your light. You get a system that fits, what it costs, and how it compares with buying petrol.</p><div class="pla"><button class="btn" style="background:var(--sun);border-color:var(--sun);color:var(--ink)" data-wz="1">Start the questions</button></div></div></div>`;return}
 if(plan.none){P.innerHTML=`<div class="pl"><div class="ph"><h2>Pick what must stay on</h2><p>None of your appliances is set to stay on when NEPA goes off, so there is nothing for a battery to do yet.</p><div class="pla"><button class="btn" style="background:var(--sun);border-color:var(--sun);color:var(--ink)" data-wz="1">Change my answers</button></div></div></div>`;return}
 const{sys,rec,b,sun,ok,ess,heavy,cost,petrol,nepaM,month,be,lpd,genH,T,g0,g1}=plan,own=a.mode==='own',c=rec.calc;
 const goalT=a.goal>=24?'all day and night':a.goal+' hours without NEPA';
 const nm=d=>{let x=d.n.split(' (')[0];x=/^[A-Z]{2}/.test(x)?x:x[0].toLowerCase()+x.slice(1);return d.q>1?d.q+' '+(x.endsWith('s')?x:x+'s'):x};
 const names=ess.map(nm),list=names.length>4?names.slice(0,3).join(', ')+' and '+(names.length-3)+' more':names.length>1?names.slice(0,-1).join(', ')+' and '+names[names.length-1]:names[0];
 const lastT=b.h<=0?'It would trip or cut out at once.':!isFinite(b.h)?(a.goal>=24?'Keeps going day after day on a typical day’s sun.':'Lasts more than three days on its own.'):'Lasts about '+hm(b.h)+' on its own from 6 pm.';
 const st=esc(STATES[a.st][0]),sunOK=!isFinite(sun.h);
 const M=v=>v>=1e6?'₦'+(v/1e6).toFixed(1)+'m':'₦'+Math.round(v/1e4)*10+'k',lo=M(cost.total*.9),hi=M(cost.total*1.15);
 const be2=isFinite(be)?(be<24?Math.ceil(be)+' months':(be/12).toFixed(1)+' years'):null;
 const ic={inv:'<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="6" width="28" height="28" rx="6" fill="#ffc83d"/><path d="M21 11l-7 10h5l-2 8 8-11h-5z" fill="#1b2150"/></svg>',
  bat:'<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="8" y="9" width="24" height="26" rx="5" fill="none" stroke="#ffc83d" stroke-width="3"/><rect x="15" y="5" width="10" height="5" rx="2" fill="#ffc83d"/><rect x="12" y="20" width="16" height="11" rx="2" fill="#ffc83d"/></svg>',
  pv:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 30l6-18h22l-6 18z" fill="none" stroke="#ffc83d" stroke-width="3" stroke-linejoin="round"/><path d="M15 12l-3 18M25 12l-3 18M9 21h22" stroke="#ffc83d" stroke-width="2"/></svg>'};
 const five=month*60,row=(l,v,s)=>`<div class="plr"><span>${l}<small>${s}</small></span><i><u style="width:${Math.round(v/cost.total*100)}%"></u></i><b>${naira(v)}</b></div>`;
 P.innerHTML=`<div class="pl">
 <div class="ph">
  <h2>${ok?`This keeps your ${esc(list)} on for <em>${goalT}</em>.`:`${own?'This system':'Even the largest home system here'} falls short of ${goalT}.`}</h2>
  ${own?'<p>The system you were quoted, checked in the simulator.</p>':''}
  <div class="pt">
   <div>${ic.inv}<b>${kv(sys.kva)} inverter</b><span>Runs up to ${W(sys.kva*800)} at once. Everything you ticked needs ${W(c.peak)}.</span></div>
   <div>${ic.bat}<b>${kw(sys.kwh)} ${sys.chem==='tub'?'tubular':'lithium'} battery</b><span>${lastT}</span></div>
   <div>${ic.pv}<b>${sys.panels} solar panel${sys.panels>1?'s':''}</b><span>${sys.pw} W each. ${sunOK?'Enough to refill the battery on a typical day in '+st+'.':'Helps refill the battery each day.'}</span></div>
  </div>
  <div class="pp"><b>${lo} to ${hi}</b><span>estimated, installed. Not a quote.</span></div>
  ${own&&!ok?`<p class="plw">To reach your goal, the simulator suggests ${sysT(rec)}, about ${naira(parts(rec).total)}. <button class="btn" data-rec="1">Use that instead</button></p>`:''}
  ${rec.big?'<p class="plw">What you want kept on needs more than a 10 kVA inverter. Taking the heaviest things off the battery cuts the cost sharply.</p>':''}
 </div>
 ${month>0?`<p class="ps">Compared with ${a.gen==='none'?'running a generator':'your generator'} for the same hours, it saves about <b>${naira(Math.round(month/1000)*1000)} a month</b>${be2?` and pays for itself in about <b>${be2}</b>`:''}.</p>`:`<p class="ps">On these figures it does not save money each month, but it keeps your appliances on when the light goes.</p>`}
 ${heavy.length?`<p class="ps" style="font-size:15.5px;color:var(--mute)">Not on the battery: ${heavy.map(d=>esc(d.n)).join(', ')}. ${heavy.length>1?'They run':'It runs'} only on NEPA or the generator.</p>`:''}
 <div class="pla"><button class="btn wzgo" data-sim="1">Try it: take light</button><a class="btn" id="plWa" target="_blank" rel="noopener">Send on WhatsApp</a></div>
 <div class="pdx">
 <details class="plp"><summary>What the price includes</summary><div class="plb">${row('Inverter',cost.inv,'('+kv(sys.kva)+')')}${row('Battery',cost.bat,'('+kw(sys.kwh)+(sys.chem==='tub'?', tubular)':', lithium)'))}${row('Solar panels',cost.pan,'('+sys.panels+' × '+sys.pw+' W)')}${row('Installation, mounting and cables',cost.inst,a.prices.inst+'% of the equipment')}<div class="plr tot"><span>Total, estimated</span><i></i><b>${naira(cost.total)}</b></div></div>
 <p class="pls">The range above runs from 10% below to 15% above this total, because real quotes vary. Change any price under "Prices used".</p></details>
 <details class="plp"><summary>How the savings work</summary>
 <p>${genH>0?(plan.auto?`To keep the same appliances on for the ${genH} hour${genH===1?'':'s'} a day NEPA does not cover, ${a.gen==='none'?'a medium generator (assumed, as you have none)':'a '+({s:'small',m:'medium',l:'large'}[a.gen]||'medium')+' generator'} would burn about ${lpd.toFixed(1)} litres a day.`:`You run your generator about ${genH} hour${genH===1?'':'s'} a day. For these appliances that is about ${lpd.toFixed(1)} litres a day.`):'With your answers, no generator hours are replaced.'} Your NEPA units are priced for ${esc(T.disco)}, Band ${T.band}: ₦${T.rate.toFixed(2)} a unit before VAT (${T.src}).</p>
 <div class="plg">
  <div><span>${a.gen==='none'?'Petrol a generator would need':'Petrol not bought'}</span><b>${naira(petrol)}</b><small>a month, at ${naira(A.C.gen.price)} a litre</small></div>
  <div><span>NEPA units</span><b>${nepaM>=0?naira(nepaM)+' less':naira(-nepaM)+' more'}</b><small>a month: ${(g0/1000).toFixed(1)} units a day now, ${(g1/1000).toFixed(1)} with the system</small></div>
  <div><span>Pays for itself in</span><b>${be2||'—'}</b><small>${month>0?naira(month)+' saved a month':'no monthly saving on these figures'}</small></div>
  <div><span>After 5 years</span><b>${five>=cost.total?naira(five-cost.total)+' ahead':naira(cost.total-five)+' behind'}</b><small>savings against the system price</small></div>
 </div>
 ${nepaM<0?'<p class="pls">NEPA use goes up because the battery is topped up from NEPA so that it is full when the light goes. That energy replaces petrol, which costs far more per unit.</p>':''}
 ${month>0?`<div class="plc"><svg id="plS" role="img" tabindex="0" aria-label="Running total of petrol and NEPA savings against the one-off system price over five years"></svg><div class="tip" id="plTip"></div></div>
 <div class="fkey"><span><i style="--c:var(--c1)"></i>Petrol and NEPA savings, running total</span><span><i style="--c:var(--c2)"></i>Solar system, paid once</span></div>`:''}
 </details>
 <details class="plp"><summary>Where these sizes come from</summary><ol class="plo">
  <li><b>Inverter.</b> Everything you ticked, running at the same moment, draws ${W(c.peak)}, and the biggest motor start-up pushes that to about ${W(c.peak+c.extra)} for an instant. The inverter must cover the steady figure with 25% to spare and the start-up figure within twice its rating. The smallest standard size that does both is ${kv(rec.kva)}, about ${W(rec.kva*800)}.</li>
  <li><b>Battery.</b> From 6 pm your ticked appliances use about ${kwhT(c.eN)} over ${c.dark} hours${a.goal>=24?' of darkness, which the battery must bridge':''}. Adding the inverter's losses and standby, and using only 90% of a lithium battery, that calls for ${kwhT(c.batNeed)}. The next standard size up is ${kw(BAT.find(x=>x*1000>=c.batNeed)||BAT[BAT.length-1])}.</li>
  <li><b>Panels.</b> The panels must put back about ${kwhT(c.pvNeed)} a day. ${st} is taken as ${c.psh} peak sun hours a day, with 80% system efficiency and a 15% margin, which works out at ${Math.max(1,Math.ceil(c.pvNeed/(c.psh*.8)*1.15/rec.pw))} panel${Math.ceil(c.pvNeed/(c.psh*.8)*1.15/rec.pw)>1?'s':''} of ${rec.pw} W.</li>
  <li><b>Check.</b> The simulator then runs that system minute by minute from 6 pm with no NEPA and no generator. ${c.bumps?`It fell short ${c.bumps} time${c.bumps>1?'s':''}, so the size was stepped up to ${sysT(rec)}.`:'It passed first time.'}</li>
 </ol><p class="pls">Appliance watts, run times, start-up surges and sun hours are typical figures unless you typed your own. An installer's site survey should replace all of them before you buy.</p></details>
 <details class="plp"><summary>Prices used. Put in your own quotes</summary><div class="plpr">${Object.keys(PL).map(k=>`<label>${PL[k]}<input type="number" inputmode="decimal" min="0" data-pr="${k}" value="${a.prices[k]}"></label>`).join('')}<label>Petrol, per litre (₦)<input type="number" inputmode="decimal" min="0" data-pr="petrol" value="${A.C.gen.price}"></label><label>NEPA, per unit before VAT (₦)<input type="number" inputmode="decimal" min="0" data-pr="nepa" value="${a.rate||T.rate}"></label></div>
 <p class="pls">Equipment prices start at mid-points of Nigerian price guides from late 2026, and a panel's price is scaled by its wattage. Battery replacement and generator repairs are not counted, and the panel count assumes the inverter's solar input can take that many. This is information to help you compare, not financial advice or a quotation.</p></details>
 <details class="plp"><summary>Share, change or check a quote</summary><div class="pla"><button class="btn" data-share="1">Copy my plan</button><button class="btn" data-wz="1">Change my answers</button><button class="btn" data-quote="1">Check a quote I was given</button></div></details>
 </div>
</div>`;
 $('plWa').href='https://wa.me/?text='+encodeURIComponent(summary());
 drawCost();
}
/* the plan as a short message someone can send to an installer or a relative */
function summary(){
 const{sys,cost,ess,b,petrol,be,month}=plan,goalT=a.goal>=24?'all day and night':a.goal+' hours';
 return['My StayOn power plan','','Keep on without NEPA ('+goalT+'): '+ess.map(d=>d.n+(d.q>1?' x'+d.q:'')).join(', '),
  'System: '+sys.kva+' kVA inverter, '+sys.kwh+' kWh '+(sys.chem==='tub'?'tubular':'lithium')+' battery, '+sys.panels+' x '+sys.pw+' W solar panels',
  'Estimated price installed: '+naira(cost.total)+' (inverter '+naira(cost.inv)+', battery '+naira(cost.bat)+', panels '+naira(cost.pan)+', installation '+naira(cost.inst)+')',
  isFinite(b.h)&&a.goal<24?'On the battery alone it lasts about '+hm(b.h):'',
  petrol>0?'Petrol for the same hours: about '+naira(petrol)+' a month':'',isFinite(be)&&month>0?'Pays for itself in about '+(be<24?Math.ceil(be)+' months':(be/12).toFixed(1)+' years'):'',
  '','These are estimates from StayOn, not a quotation. Please confirm sizes and prices on site.'].filter((x,i,r)=>x!==''||(i>0&&r[i-1]!=='')).join('\n');
}
A.planSummary=()=>plan&&!plan.none?summary():'';
const NS='http://www.w3.org/2000/svg';let G=null;
function drawCost(){
 const svg=$('plS');G=null;if(!svg||!plan||!(plan.month>0))return;
 const w=svg.clientWidth||600,ml=52,mr=16,H=230,y0=16,h=H-y0-28,pw=w-ml-mr,cost=plan.cost.total,month=plan.month,max=Math.max(cost,month*60)*1.08;
 svg.setAttribute('viewBox',`0 0 ${w} ${H}`);svg.setAttribute('height',H);svg.textContent='';
 const el=(t,at,tx)=>{const e=document.createElementNS(NS,t);for(const k in at)e.setAttribute(k,at[k]);if(tx!=null)e.textContent=tx;svg.append(e);return e};
 const X=m=>ml+m/60*pw,Y=v=>y0+h-v/max*h,mil=v=>'₦'+(v/1e6).toFixed(v<1e7?1:0)+'m';
 for(let i=0;i<=4;i++){const v=max/1.08*i/4;el('line',{x1:ml,x2:w-mr,y1:Y(v),y2:Y(v),style:'stroke:var(--line)'});el('text',{x:ml-6,y:Y(v)+4,'text-anchor':'end'},mil(v))}
 for(let m=0;m<=60;m+=12)el('text',{x:X(m),y:H-8,'text-anchor':'middle'},m?'Year '+m/12:'Today');
 el('path',{d:`M${X(0)} ${Y(cost)}H${X(60)}`,fill:'none',style:'stroke:var(--c2)','stroke-width':2});
 el('path',{d:`M${X(0)} ${Y(0)}L${X(60)} ${Y(month*60)}`,fill:'none',style:'stroke:var(--c1)','stroke-width':2});
 const be=plan.be;if(be<=60){el('circle',{cx:X(be),cy:Y(cost),r:5,style:'fill:var(--card);stroke:var(--ink)','stroke-width':2});el('text',{x:Math.min(w-mr-4,X(be)+8),y:Y(cost)-10,class:'ttl','text-anchor':X(be)>w*.7?'end':'start'},'Level after '+Math.ceil(be)+' months')}
 G={X,ml,pw,cur:el('line',{y1:y0,y2:y0+h,style:'stroke:var(--ink);display:none'})};
}
function tip(m){
 const t=$('plTip'),svg=$('plS');if(!G||!t)return;m=Math.max(0,Math.min(60,m));const x=G.X(m);
 G.cur.setAttribute('x1',x);G.cur.setAttribute('x2',x);G.cur.style.display='';t._m=m;
 t.textContent='';const b=document.createElement('b');b.textContent=m?'After '+m+' month'+(m>1?'s':''):'Today';t.append(b);
 for(const[k,v]of[['Saved so far',naira(plan.month*m)],['Solar system',naira(plan.cost.total)]]){const d=document.createElement('div'),s=document.createElement('strong'),sp=document.createElement('span');sp.textContent=k;s.textContent=v;d.append(sp,s);t.append(d)}
 t.style.display='block';const w=svg.clientWidth;t.style.left=Math.min(w-190,Math.max(8,x+(x>w/2?-190:14)))+'px';t.style.top='24px';
}
$('plan').addEventListener('pointermove',e=>{const s=e.target.closest('#plS');if(s&&G){const r=s.getBoundingClientRect();tip(Math.round((e.clientX-r.left-G.ml)/G.pw*60))}});
$('plan').addEventListener('pointerleave',()=>{const t=$('plTip');if(t)t.style.display='none';if(G)G.cur.style.display='none'},true);
$('plan').addEventListener('keydown',e=>{if(e.target.id==='plS'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();tip(($('plTip')._m||0)+(e.key==='ArrowRight'?3:-3))}});
$('plan').addEventListener('click',e=>{
 if(e.target.closest('[data-wz]'))open(0);
 else if(e.target.closest('[data-quote]')){a.mode='own';keep();open(4)}
 else if(e.target.closest('[data-rec]')){a.mode='rec';keep();build(true);A.toast('Recommended system loaded into the simulator.')}
 else if(e.target.closest('[data-sim]'))A.go('run');
 else if(e.target.closest('[data-share]')){const t=summary();(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>A.toast('Plan copied. Paste it into a message.')).catch(()=>{const b=document.createElement('textarea');b.value=t;b.rows=9;b.style.cssText='width:100%;margin-top:10px;font:14px/1.4 inherit;border:1px solid var(--line);border-radius:9px;padding:8px;background:var(--bg);color:var(--ink)';e.target.closest('.pla').after(b);b.select();A.toast('Copy the text in the box.')})}
});
let busy=0;
$('plan').addEventListener('change',e=>{
 const k=e.target.dataset.pr;if(!k||busy)return;busy=1;const v=n(e.target.value,0,1e9,0);
 if(k==='petrol'){A.C.gen.price=v;A.edited['gen.price']=1}else if(k==='nepa'){a.rate=v;A.C.grid.tariff=Math.round(tariff().rate*VAT*100)/100;A.edited['grid.tariff']=1}else a.prices[k]=v;
 if(k==='petrol'||k==='nepa')A.configChanged();
 keep();const was=[...$('plan').querySelectorAll('.plp')].map(d=>d.open);build(false);[...$('plan').querySelectorAll('.plp')].forEach((d,i)=>d.open=!!was[i]);busy=0;
});
new ResizeObserver(()=>drawCost()).observe($('plan'));

/* ---------- the questions ---------- */
let step=0;
const TITLES=['What do you have at home?','How much light do you get?','Your generator and area','How long should it last without light?','Check a system you were quoted'];
const opt=(v,l,cur)=>`<option value="${v}"${String(v)===String(cur)?' selected':''}>${l}</option>`;
function itemHTML(it,i){
 const c=CAT[it.c],heavy=c&&!c[8];
 return`<div class="wzi" data-i="${i}">
 <div class="wzh">${c?`<b>${c[0]}</b>`:`<input data-f="n" value="${esc(it.n||'')}" placeholder="Name of the appliance" maxlength="40" aria-label="Appliance name">`}<button class="del" data-rm="1" aria-label="Remove">×</button></div>
 <div class="wzs"><span class="wzst"><button data-q="-1" aria-label="One fewer">−</button><b>${it.q}</b><button data-q="1" aria-label="One more">+</button></span><label class="wzc"><input type="checkbox" data-f="b"${it.b?' checked':''}> Keep it on when NEPA is off</label></div>
 <div class="wzf">
  ${it.x||it.p==='own'||!c?`<label>Size or power<select data-f="p">${c?opt('typ',`Not sure · typical ${c[2]} W`,it.p)+c[3].map((o,k)=>opt(k,`${o[1]} · ${o[0]} W`,it.p)).join(''):''}${opt('own','I know the watts',it.p)}</select></label>
  ${it.p==='own'?`<label>Watts<input type="number" inputmode="decimal" min="1" data-f="w" value="${it.w||''}" placeholder="From the label"></label>`:''}
  <label>When is it used<select data-f="s">${Object.entries(E.SCH).map(([k,v])=>opt(k,v.n,it.s)).join('')}</select></label>`:''}
 </div>
 ${it.x||it.p==='own'||!c?'':`<p class="wzn">${watts(it)} W each${it.p==='typ'?' (typical)':''}, used ${(E.SCH[it.s]||E.SCH.all).n.toLowerCase()}. <button class="wzl" data-x="1">Change size or hours</button></p>`}
 ${heavy&&it.b?'<p class="wzn">This is a heavy appliance. Keeping it on the battery needs a much bigger and costlier system.</p>':''}
</div>`;
}
/* a list of usual sizes, with the option to type an exact figure */
function pick(key,label,list,unit,notSure,lo,hi){
 const o=a.own,typed=o[key+'T']||(o[key]>0&&!list.includes(o[key]));
 return`<label>${label}<select data-o="${key}">${notSure?opt(0,'Not sure',typed?'x':o[key]):''}${list.map(k=>opt(k,k+' '+unit,typed?'x':o[key])).join('')}${opt('x','Type the exact size',typed?'x':'')}</select></label>${typed?`<label>Type it here (${unit})<input type="number" inputmode="decimal" min="${lo}" max="${hi}" step="any" data-ot="${key}" value="${o[key]||''}"></label>`:''}`;
}
function tileHTML(i){
 const c=CAT[i],it=a.items.find(x=>x.c===i),ic=A.ICON[c[1]]||A.ICON.socket;
 return`<div class="wzp${it?' sel':''}"><button class="wza" data-add="${i}" aria-pressed="${!!it}"><svg viewBox="${ic.x-62} 772 124 108" aria-hidden="true">${ic.s}</svg><b>${c[0]}</b><small>about ${c[2].toLocaleString('en-US')} W</small></button>${it?`<span class="wzst"><button data-tq="${i}" data-d="-1" aria-label="One fewer">−</button><b>${it.q}</b><button data-tq="${i}" data-d="1" aria-label="One more">+</button></span>`:''}</div>`;
}
const radios=(name,list,cur)=>`<div class="wzr">${list.map(x=>`<label><input type="radio" name="${name}" value="${x[0]}"${String(cur)===String(x[0])?' checked':''}><span><b>${x[1]}</b>${x[2]?`<small>${x[2]}</small>`:''}</span></label>`).join('')}</div>`;
function body(){
 if(step===0){const ev=CAT.map((c,i)=>i).filter(i=>CAT[i][8]),hv=CAT.map((c,i)=>i).filter(i=>!CAT[i][8]),open=a.items.some(it=>it.x||it.p==='own'||!CAT[it.c]);
  return`<p>Tap what you have. Not sure how big it is? A typical size is used, and you can change it below.</p>
 <h3 class="wzh3">Everyday things</h3><div class="wzg">${ev.map(tileHTML).join('')}</div>
 <h3 class="wzh3">Heavy things</h3><p class="wzn">These usually stay on NEPA or the generator, because keeping them on a battery needs a much bigger system.</p><div class="wzg">${hv.map(tileHTML).join('')}</div>
 <div><button class="btn" data-add="x">Add something else</button></div>
 <details class="wzd"${open?' open':''}><summary>Adjust sizes, hours and what stays on (optional)</summary><div id="wzL">${a.items.map(itemHTML).join('')||'<p class="wzn">Nothing added yet.</p>'}</div></details>`}
 if(step===1)return radios('nepa',[[0,'Almost none','Mostly darkness or the generator'],[4,'About 4 hours a day'],[8,'About 8 hours a day'],[12,'About 12 hours a day'],[18,'About 18 hours a day'],[22,'Nearly always','Band A areas often get this']],a.nepa);
 if(step===2){const T=tariff();return`${radios('gen',Object.entries(GEN).map(([k,v])=>[k,v[0]]),a.gen)}
 ${a.gen==='none'?'':`<label>How many hours a day do you really run it?<select data-a="genH">${opt('auto','Not sure: whenever there is no light',a.genH)}${[1,2,3,4,5,6,8,10,12,16,20,24].map(h=>opt(h,h+(h>1?' hours':' hour'),a.genH)).join('')}</select></label>`}
 <label>Which state do you live in?<select data-a="st">${STATES.map((s,i)=>opt(i,s[0],a.st)).join('')}</select></label>
 <p class="wzn">Your state sets how much sun your panels get and your electricity company's price per unit.</p>
 <details class="wzd"${a.band!=='auto'?' open':''}><summary>I know my NEPA band</summary><label>Band, as printed on your bill or meter receipt<select data-a="band">${opt('auto','Not sure: work it out from my hours',a.band)}${[...BANDS].map((b,i)=>opt(b,`Band ${b} (${['20 hours or more','16 to 20 hours','12 to 16 hours','8 to 12 hours','4 to 8 hours'][i]})`,a.band)).join('')}</select></label>
 <p class="wzn">${esc(T.disco)}, Band ${T.band}: ₦${T.rate.toFixed(2)} a unit before VAT (${T.src}).</p></details>`}
 if(step===3)return`<p>With no NEPA and no generator, how long should the things you picked stay on?</p>${radios('goal',GOAL,a.goal)}`;
 return`<div class="wzr"><label><input type="radio" name="mode" value="rec"${a.mode!=='own'?' checked':''}><span><b>Recommend one for me</b><small>Sized from your answers and checked in the simulator</small></span></label>
 <label><input type="radio" name="mode" value="own"${a.mode==='own'?' checked':''}><span><b>I have one in mind</b><small>Test a system you own or have been quoted</small></span></label></div>
 ${a.mode==='own'?`<div class="wzf" style="margin-top:12px">
  ${pick('kva','Inverter size (kVA)',KVA,'kVA',1,.3,50)}
  ${pick('kwh','Battery size (kWh, the units it stores)',BAT,'kWh',1,.3,200)}
  <label>Battery type<select data-o="chem">${opt('lfp','Lithium',a.own.chem)}${opt('tub','Tubular lead-acid',a.own.chem)}</select></label>
  <label>Number of panels<select data-o="panels">${opt(0,'Not sure',a.own.panels)}${Array.from({length:30},(_,k)=>opt(k+1,k+1,a.own.panels)).join('')}</select></label>
  ${pick('pw','Size of each panel (watts)',PWS,'W',0,50,800)}
 </div><p class="wzn">Anything left on "Not sure" takes the recommended size. A 12 V 200 Ah tubular battery holds about 2.4 kWh; for others, multiply volts by amp-hours and divide by 1,000.</p>`:''}`;
}
let drawing=0;
function draw(){
 if(drawing)return;drawing=1;
 const m0=$('wiz').querySelector('.wzm'),st=m0?m0.scrollTop:0;
 $('wiz').innerHTML=`<div class="wz" role="dialog" aria-modal="true" aria-labelledby="wzT"><div class="wzb">
 <div class="wzt"><small>${step<4?'Question '+(step+1)+' of 4':'Optional'}</small><h2 id="wzT">${TITLES[step]}</h2><i><u style="width:${Math.min(4,step+1)*25}%"></u></i></div>
 <div class="wzm">${body()}</div>
 <div class="wzk">${step?'<button class="btn" data-go="-1">Back</button>':'<button class="btn" data-skip="1">Skip, show me a demo</button>'}<span style="flex:1"></span><button class="btn wzgo" data-go="1"${step===0&&!a.items.length?' disabled':''}>${step>=3?'Show my plan':'Next'}</button></div>
 </div></div>`;
 $('wiz').querySelector('.wzm').scrollTop=st;drawing=0;
}
function open(s){step=s||0;draw();document.body.style.overflow='hidden'}
function close(){$('wiz').innerHTML='';document.body.style.overflow=''}
function add(i){if(a.items.length>=30)return;const c=CAT[i];a.items.push(c?{c:+i,q:1,p:'typ',b:!!c[8],s:c[7]}:{c:-1,n:'',q:1,p:'own',w:100,b:true,s:'all'});keep();draw()}
$('wiz').addEventListener('click',e=>{
 const t=e.target;
 if(t.closest('[data-tq]')){const b=t.closest('[data-tq]'),i=+b.dataset.tq,k=a.items.findIndex(x=>x.c===i);if(k>=0){const q=(+a.items[k].q||1)+ +b.dataset.d;if(q<1)a.items.splice(k,1);else a.items[k].q=Math.min(20,q);keep();draw()}}
 else if(t.closest('[data-add]')){const v=t.closest('[data-add]').dataset.add;if(v==='x'){add(-1);const d=$('wiz').querySelector('.wzd');if(d){d.open=true;const L=$('wzL');if(L&&L.lastElementChild)L.lastElementChild.scrollIntoView({block:'nearest'})}}else{const i=+v,k=a.items.findIndex(x=>x.c===i);if(k>=0){a.items.splice(k,1);keep();draw()}else add(i)}}
 else if(t.closest('[data-q]')){const it=a.items[+t.closest('.wzi').dataset.i];it.q=Math.max(1,Math.min(20,(+it.q||1)+ +t.closest('[data-q]').dataset.q));keep();draw()}
 else if(t.closest('[data-x]')){a.items[+t.closest('.wzi').dataset.i].x=1;draw()}
 else if(t.closest('[data-rm]')){a.items.splice(+t.closest('.wzi').dataset.i,1);keep();draw()}
 else if(t.closest('[data-skip]')){a.skip=1;keep();close()}
 else if(t.closest('[data-go]')){
  const d=+t.closest('[data-go]').dataset.go;
  if(d>0&&step>=3){a.done=1;keep();close();build(true);A.go('plan');A.toast('Your plan is ready.');window.stayonTrack&&window.stayonTrack('plan-made')}
  else{step=Math.max(0,step+d);draw();$('wiz').querySelector('.wzm').scrollTop=0}
 }
});
const OLIM={kva:[.3,50],kwh:[.3,200],pw:[50,800]};
$('wiz').addEventListener('change',e=>{
 const t=e.target,row=t.closest('.wzi');
 if(t.id==='wzAdd'){if(t.value!=='')add(t.value==='x'?-1:t.value);return}
 if(row){
  const it=a.items[+row.dataset.i],f=t.dataset.f;if(!it||!f)return;
  if(f==='b')it.b=t.checked;else if(f==='q')it.q=+t.value;else if(f==='w')it.w=n(t.value,1,2e4,100);else if(f==='n')it.n=t.value.slice(0,40);else if(f==='s')it.s=t.value;
  else if(f==='p'){it.p=t.value==='typ'||t.value==='own'?t.value:+t.value;if(it.p==='own'&&!it.w)it.w=CAT[it.c]?CAT[it.c][2]:100}
  keep();if(f==='p'||f==='b')draw();return;
 }
 if(t.dataset.a){const k=t.dataset.a;a[k]=k==='nepa'||k==='st'?+t.value:k==='genH'&&t.value!=='auto'?+t.value:t.value;if(k==='st'||k==='band')a.rate=0;keep();draw();return}
 if(t.name==='goal'){a.goal=+t.value;keep();return}
 if(t.name==='nepa'){a.nepa=+t.value;a.rate=0;keep();return}
 if(t.name==='gen'){a.gen=t.value;keep();draw();return}
 if(t.name==='mode'){a.mode=t.value;keep();draw();return}
 if(t.dataset.ot){const k=t.dataset.ot;a.own[k]=n(t.value,OLIM[k][0],OLIM[k][1],a.own[k]||0);keep();return}
 if(t.dataset.o){
  const k=t.dataset.o;
  if(k==='chem')a.own.chem=t.value;
  else if(t.value==='x'){a.own[k+'T']=1;if(k==='pw'&&!a.own.pw)a.own.pw=PW}
  else{a.own[k+'T']=0;a.own[k]=+t.value}
  keep();if(k!=='chem'&&k!=='panels')draw();
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('wiz').firstChild&&(a.done||a.skip))close()});
$('wizBtn').addEventListener('click',()=>open(0));
A.openQuestions=()=>open(0);

const css=document.createElement('style');css.textContent=`
.pl{margin-top:16px;padding:20px}.pl h2{font-size:clamp(22px,3.2vw,32px);max-width:28ch}.pl h3{font-size:20px;font-weight:800;margin:22px 0 4px}
.pl p{margin:8px 0 0;max-width:72ch}.plw{background:var(--warn);border-radius:10px;padding:10px 12px}.pls{font-size:14px;color:var(--mute)}
.plg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:14px}@media(max-width:820px){.plg{grid-template-columns:repeat(2,minmax(0,1fr))}}
.plg div{border:1px solid var(--line);border-radius:11px;padding:10px 12px}.plg span{display:block;font-size:13px;font-weight:600;color:var(--mute)}
.plg b{display:block;font-size:clamp(18px,2.4vw,26px);font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums}.plg small{display:block;font-size:13px;color:var(--mute)}
.plb{margin-top:10px;max-width:760px}.plr{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto;gap:12px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}
.plr span{font-weight:600}.plr small{display:block;font-weight:400;font-size:13px;color:var(--mute)}.plr i{display:block;height:8px;border-radius:4px;background:var(--line);overflow:hidden}.plr u{display:block;height:100%;background:var(--c2);border-radius:4px}
.plr b{font-variant-numeric:tabular-nums;font-weight:800;text-align:end}.plr.tot{border-bottom:0;font-size:18px}.plr.tot i{background:none}
@media(max-width:600px){.plr{grid-template-columns:minmax(0,1fr) auto}.plr i{display:none}}
.plo{margin:10px 0 0;padding-inline-start:20px;max-width:76ch}.plo li{margin:8px 0}
.plc{position:relative;margin-top:14px}.plc svg{display:block;width:100%}.plc text{font:600 11px Overpass,Arial,sans-serif;fill:var(--mute)}.plc .ttl{font-weight:800;fill:var(--ink);font-size:12px}
.plp{margin-top:16px}.plp summary{cursor:pointer;font-weight:600}.plpr{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr));gap:10px;margin-top:10px}
.plpr label,.wzm label{display:grid;gap:4px;font-size:13px;font-weight:600;color:var(--mute)}
.plpr input,.wzm select,.wzm input[type=number],.wzh input{font-size:16px;height:44px;width:100%;border:1px solid var(--line);border-radius:9px;padding:0 8px;background:var(--bg);color:var(--ink)}
.pla{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.wz{position:fixed;inset:0;z-index:100;background:rgba(10,20,28,.62);display:flex;align-items:center;justify-content:center;padding:12px}
.wzb{background:var(--card);color:var(--ink);border-radius:16px;width:100%;max-width:620px;max-height:100%;display:flex;flex-direction:column;overflow:hidden}
@media(max-width:600px){.wz{padding:0}.wzb{border-radius:0;height:100%}}
.wzt{padding:16px 18px 12px;border-bottom:1px solid var(--line)}.wzt small{font-weight:600;color:var(--mute)}.wzt h2{font-size:24px;margin-top:2px}
.wzt i{display:block;height:5px;border-radius:3px;background:var(--line);margin-top:10px;overflow:hidden}.wzt u{display:block;height:100%;background:var(--bat)}
.wzm{padding:14px 18px;overflow:auto;flex:1;display:grid;gap:12px;align-content:start}.wzm p{margin:0}
.wzk{display:flex;gap:8px;padding:12px 18px;border-top:1px solid var(--line)}.wzgo{background:var(--head);color:#fff;border-color:var(--head)}.wzgo:disabled{opacity:.4}
.wzq{display:flex;flex-wrap:wrap;gap:6px}.wzq button{min-height:40px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--bg);font-weight:600;font-size:14px;cursor:pointer;color:var(--ink)}
.wzi{border:1px solid var(--line);border-radius:12px;padding:12px;display:grid;gap:10px;margin-top:10px}
.wzh{display:flex;gap:8px;align-items:center;justify-content:space-between}.wzh b{font-size:17px}
.wzf{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,170px),1fr));gap:10px}
.wzc{display:flex!important;gap:10px;align-items:center;font-size:15px!important;color:var(--ink)!important}.wzc input{width:22px;height:22px;accent-color:var(--bat)}
.wzn{font-size:14px;color:var(--mute)}
.wzs{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}.wzst{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:10px;overflow:hidden}.wzst button{width:44px;height:44px;border:0;background:var(--bg);font-size:22px;font-weight:800;cursor:pointer;color:var(--ink)}.wzst b{min-width:40px;text-align:center;font-size:18px}
.wzl{border:0;background:none;padding:0;color:var(--nepa);font-weight:600;text-decoration:underline;cursor:pointer;font-size:14px}
a.btn{display:inline-flex;align-items:center;text-decoration:none;color:var(--ink)}.pla .wzgo{color:#fff}
.wzr{display:grid;gap:8px}.wzr label{display:flex!important;gap:12px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:12px;cursor:pointer}
.wzr input{width:22px;height:22px;accent-color:var(--bat);flex:none}.wzr b{display:block;font-size:16px;color:var(--ink)}.wzr small{font-weight:400}
.wzr label:has(input:checked){border-color:var(--bat);box-shadow:0 0 0 1px var(--bat) inset}
.wz{background:rgba(22,27,68,.6)}
.wzb{background:var(--bg);border-radius:28px}
@media(max-width:600px){.wzb{border-radius:0}}
.wzt{border:0;padding:20px 20px 10px}.wzt small{font-weight:800;color:var(--mute)}.wzt h2{font-size:clamp(22px,5.4vw,28px);margin-top:4px}
.wzt i{height:6px;background:#fff}.wzt u{background:var(--ink)}
.wzm{padding:8px 20px 18px;gap:14px}
.wzk{border:0;padding:12px 20px 18px;background:var(--bg)}
.wzh3{font-family:Overpass,sans-serif;font-size:16px;font-weight:800;margin:6px 0 -4px}
.wzg{display:grid;grid-template-columns:repeat(auto-fill,minmax(102px,1fr));gap:8px}
.wzp{display:grid;gap:6px;align-content:start}
.wza{display:grid;justify-items:center;gap:1px;padding:10px 6px 9px;border-radius:18px;border:2px solid transparent;background:#fff;cursor:pointer;text-align:center;font-weight:800;font-size:14px;line-height:1.2;color:var(--ink);width:100%;min-height:118px}
.wza svg{width:60px;height:52px}
.wza small{font-weight:600;font-size:12px;color:var(--mute)}
.wzp.sel .wza{border-color:var(--ink);background:#fff1bf}
.wzp .wzst{justify-self:center;background:#fff;border:0}.wzp .wzst button{width:38px;height:38px;background:#fff;font-size:20px}.wzp .wzst b{min-width:28px;font-size:16px}
.wzd{background:#fff;border-radius:18px;padding:4px 14px}.wzd summary{cursor:pointer;font-weight:800;min-height:48px;display:flex;align-items:center}
.wzd[open]{padding-bottom:14px}
.wzi{background:var(--bg);border:0}
.wzr label{background:#fff;border:2px solid transparent;border-radius:18px;padding:14px}
.wzr label:has(input:checked){border-color:var(--ink);background:#fff1bf;box-shadow:none}
.wzr input{accent-color:var(--ink)}
.wzm select,.wzm input[type=number],.wzh input{background:#fff;border:2px solid var(--line);border-radius:12px;height:48px}
.wzm > label{font-size:15px;color:var(--ink)}
.wzk .btn:not(.wzgo){background:transparent}
`;
document.head.append(css);

render();
if(a.done){build(false);if(!location.hash)A.go('plan',true)}else if(!a.skip)open(0);
})();
