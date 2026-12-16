/* StayOn engine — a pure, time-stepped household power model. No DOM.
   Powers are watts, energy is watt-hours, time is seconds since midnight of day 1. */
(function(root){
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const W=n=>Math.round(n).toLocaleString('en-US')+' W';
const hhmm=t=>{const m=Math.floor(t/60)%1440,h=Math.floor(m/60);return(h%12||12)+':'+String(m%60).padStart(2,'0')+(h<12?' am':' pm')};

const CHEM={lfp:{n:'Lithium (LiFePO4)',dod:90,chgEff:96},tub:{n:'Tubular lead-acid',dod:50,chgEff:85},agm:{n:'AGM / gel lead-acid',dod:50,chgEff:85}};
const WEATHER={clear:{n:'Bright and clear',k:1.4},typ:{n:'Typical day',k:1},haze:{n:'Harmattan haze',k:.75},cloud:{n:'Cloudy or rainy',k:.4}};
const PLACES={lagos:{n:'Lagos',psh:4.3},ibadan:{n:'Ibadan',psh:4.6},ph:{n:'Port Harcourt',psh:4.0},enugu:{n:'Enugu',psh:4.8},abuja:{n:'Abuja',psh:5.4},kaduna:{n:'Kaduna',psh:5.8},kano:{n:'Kano',psh:6.1},maid:{n:'Maiduguri',psh:6.3}};
/* when in the day an appliance is in use; windows past 24 wrap into the next morning */
const SCH={all:{n:'All day and night',w:[0,24]},day:{n:'Daytime',w:[8,18]},eve:{n:'Evenings',w:[18,23]},evn:{n:'Evening and night',w:[18,30]},night:{n:'Nights',w:[21,30]},brief:{n:'A short while each day',w:[19,19.5]}};
const inUse=(d,t)=>{const s=SCH[d.sch];if(!s||d.sch==='all')return true;const h=(t/3600)%24,a=s.w[0],b=s.w[1];return(h>=a&&h<b)||(b>24&&h<b-24)};
const SHAPE=0.5564; /* mean of sin^1.5 over half a wave */

function defaults(){return{
 bat:{chem:'lfp',capWh:2000,dod:90,chgEff:96,maxChg:1000},
 inv:{W:1000,surge:2,idle:15,eff:88},
 pv:{W:1200,eff:80,mppt:1200,rise:6.5,set:18.75},
 env:{place:'lagos',psh:4.3,weather:'typ'},
 grid:{tariff:225,follow:false,hours:[1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1]},
 gen:{W:2000,lph:1.2,tank:15,price:1250,auto:false,from:18,to:23},
 chg:{prio:'solar',acW:500,grid:true,gen:true,sbuBack:60},
 sim:{start:19,soc:80},
 cost:{equip:0},
 dev:[
  {id:'a',g:'e',n:'Fridge',w:150,q:1,duty:40,cyc:30,surge:5,on:true,ic:'freezer'},
  {id:'b',g:'e',n:'TV',w:100,q:1,duty:100,cyc:0,surge:1,on:true,ic:'tv'},
  {id:'c',g:'e',n:'Decoder',w:20,q:1,duty:100,cyc:0,surge:1,on:true,ic:'socket'},
  {id:'d',g:'e',n:'Standing fan',w:60,q:2,duty:100,cyc:0,surge:2,on:true,ic:'fan'},
  {id:'e',g:'e',n:'LED bulbs',w:9,q:6,duty:100,cyc:0,surge:1,on:true,ic:'bulb'},
  {id:'f',g:'e',n:'Laptop',w:65,q:1,duty:60,cyc:0,surge:1,on:true,ic:'laptop'},
  {id:'g',g:'e',n:'Router',w:12,q:1,duty:100,cyc:0,surge:1,on:true,ic:'router'},
  {id:'h',g:'e',n:'Phone chargers',w:15,q:2,duty:50,cyc:0,surge:1,on:true,ic:'phone'},
  {id:'i',g:'h',n:'Air conditioner',w:900,q:1,duty:70,cyc:20,surge:3,on:true,ic:'ac'},
  {id:'j',g:'h',n:'Pressing iron',w:1000,q:1,duty:100,cyc:0,surge:1,on:false,ic:'iron'},
  {id:'k',g:'h',n:'Electric kettle',w:1800,q:1,duty:100,cyc:0,surge:1,on:false,ic:'kettle'},
  {id:'l',g:'h',n:'Pumping machine',w:750,q:1,duty:100,cyc:0,surge:3,on:false,ic:'socket'}]
}}

function init(C,o){
 return Object.assign({t:C.sim.start*3600,nepa:1,gen:0,co1:'NEPA',co2:'INV',inv:1,batWh:C.bat.capWh*C.sim.soc/100,fuel:C.gen.tank,
  trip:null,lock:0,sbuGrid:0,genTrip:0,was:{},log:[],quiet:false,bat0:null,
  L:{grid:0,gen:0,pv:0,curt:0,ess:0,hv:0,conv:0,idle:0,chg:0,fuel:0,down:0,want:0}},o||{});
}
function log(S,k,m){if(S.quiet){if(k==='trip')S.log.push({t:S.t,k,m});return}S.log.push({t:S.t,k,m});if(S.log.length>60)S.log.shift()}

/* solar power available at the inverter's DC side right now */
function pvNow(t,C){
 const hr=(t/3600)%24,a=C.pv.rise,b=C.pv.set;
 if(hr<=a||hr>=b||C.pv.W<=0)return 0;
 const shape=Math.pow(Math.sin(Math.PI*(hr-a)/(b-a)),1.5);
 const peak=Math.min(1,C.env.psh/((b-a)*SHAPE)*(WEATHER[C.env.weather]||WEATHER.typ).k);
 return Math.min(C.pv.W*C.pv.eff/100*peak*shape,C.pv.mppt);
}
/* what one device draws at this instant if it has supply */
function devRun(d,t,i){
 if(!d.on||d.w<=0||d.q<=0||d.duty<=0||!inUse(d,t))return 0;
 if(d.cyc>0&&d.duty<100){const T=d.cyc*60;return((t+i*137)%T)/T<d.duty/100?d.w*d.q:0}
 return d.w*d.q*d.duty/100;
}
const avgW=d=>{const s=SCH[d.sch]||SCH.all;return d.on?d.w*d.q*d.duty/100*(s.w[1]-s.w[0])/24:0};

/* instantaneous power flows; also applies protective trips to the state */
function flows(S,C,h){
 const B=C.bat,I=C.inv,minWh=B.capWh*(1-B.dod/100),eff=I.eff/100,ce=B.chgEff/100;
 const src=S.co1==='NEPA'&&S.nepa?'NEPA':S.co1==='GEN'&&S.gen?'GEN':null;
 const acIn=!!src&&!!S.inv;
 if(acIn){if(S.trip){S.trip=null;log(S,'info','Supply reached the inverter input again, so it reset itself and passed that supply through.')}S.lock=0}
 else if(S.lock&&S.batWh>=minWh+B.capWh*.05){S.lock=0;log(S,'info','The battery recovered to its restart level, so the inverter output came back.')}
 if(C.chg.prio==='sbu'){if(S.batWh<=minWh+1e-6)S.sbuGrid=1;else if(S.sbuGrid&&S.batWh>=B.capWh*C.chg.sbuBack/100)S.sbuGrid=0}else S.sbuGrid=0;
 let hv=0,ess=0,extra=0,from=null;const run={},starting=[];
 C.dev.forEach((d,i)=>{run[d.id]=devRun(d,S.t,i)});
 if(S.co2==='BYP')from=src?'BYP':null;
 else if(S.co2==='INV'&&S.inv){
  if(acIn&&!(C.chg.prio==='sbu'&&!S.sbuGrid))from='PASS';
  else from=S.trip||S.lock?null:'INV';
 }
 const want=C.dev.some(d=>d.g==='e'&&d.on&&d.w*d.q>0&&inUse(d,S.t));
 for(const d of C.dev){
  const w=run[d.id];
  if(d.g==='h'){if(src)hv+=w;else run[d.id]=0}
  else if(from&&w>0){ess+=w;if(!S.was[d.id]&&d.surge>1){extra+=d.w*d.q*(d.surge-1);starting.push(d.n)}}
 }
 if(from==='INV'){
  let why=null;
  if(ess>I.W+1e-6)why={type:'overload',m:`Overload. The chosen appliances were drawing ${W(ess)}, but this inverter can supply only ${W(I.W)} continuously, so it shut its output to protect itself. Switch something off, then reset it.`};
  else if(ess+extra>I.W*I.surge+1e-6)why={type:'surge',m:`Start-up surge. ${starting.join(' and ')} starting at the same moment needed about ${W(ess+extra)} for an instant; this inverter's surge limit is ${W(I.W*I.surge)}. Motors and compressors pull several times their running power when they start. Switch one off, reset, then start them one at a time.`};
  if(why){
   if(acIn){S.sbuGrid=1;from='PASS';log(S,'warn','The load was too much for the inverter, so it handed the chosen appliances to the incoming supply.')}
   else{S.trip=Object.assign({t:S.t},why);log(S,'trip',why.m);from=null}
  }
 }
 if(!from){ess=0;for(const d of C.dev)if(d.g==='e')run[d.id]=0}
 let pvPot=S.inv?pvNow(S.t,C):0,pvLoad=0,pvBat=0,acBat=0,batOut=0,conv=0,idle=0,acUnit=0,mode='off';
 const capChg=Math.min(B.maxChg,Math.max(0,(B.capWh-S.batWh)/(ce*h)));
 const avail=Math.max(0,(S.batWh-minWh)/h);
 if(S.inv){
  if(from==='INV'||!acIn){
   const dcLoad=from==='INV'?ess/eff:0;let need=dcLoad+(S.lock?0:I.idle);
   pvLoad=Math.min(pvPot,need);batOut=need-pvLoad;
   if(batOut>avail+1e-9){
    if(from==='INV'){
     if(acIn){S.sbuGrid=1;return flows(S,C,h)}
     S.lock=1;log(S,'trip',`Low battery. The battery reached its ${Math.round(100-B.dod)}% protection level, so the inverter switched the chosen appliances off to avoid damaging it. They return when NEPA, the generator or enough sun comes back.`);
     return flows(S,C,h);
    }
    batOut=avail;need=pvLoad+batOut;
   }
   conv=from==='INV'?dcLoad-ess:0;idle=need-dcLoad;
   pvBat=Math.min(pvPot-pvLoad,capChg);mode=from==='INV'?'inv':'standby';
  }else{
   idle=I.idle;
   if(from==='PASS'&&C.chg.prio!=='grid'){const a=Math.min(ess,pvPot*eff);pvLoad=a/eff;conv=pvLoad-a}
   pvBat=Math.min(pvPot-pvLoad,capChg);
   const ok=(src==='NEPA'?C.chg.grid:C.chg.gen)&&(C.chg.prio!=='sbu'||S.sbuGrid);
   acBat=ok?Math.max(0,Math.min(C.chg.acW,capChg-pvBat)):0;
   acUnit=(from==='PASS'?ess-(pvLoad-conv):0)+acBat+idle;mode='pass';
  }
 }
 const main=hv+(from==='BYP'?ess:0)+acUnit;
 if(src==='GEN'&&main>C.gen.W+1e-6){
  S.gen=0;S.genTrip=1;
  log(S,'trip',`Generator overload. ${W(main)} was switched onto a generator rated ${W(C.gen.W)}, so it tripped and stopped. Switch heavy appliances off before restarting it.`);
  return flows(S,C,h);
 }
 return{src,from,want,ess,hv,pvPot,pvLoad,pvBat,acBat,batOut,conv,idle,acUnit,main,mode,run,starting,
  curt:pvPot-pvLoad-pvBat,batIn:pvBat+acBat,net:(pvBat+acBat)*ce-batOut,minWh};
}
function commit(S,C,F){for(const d of C.dev)S.was[d.id]=F.run[d.id]>0}
/* settle the state without moving the clock (used after a switch is flipped) */
function settle(S,C){schedule(S,C);const F=flows(S,C,1/3600);commit(S,C,F);return F}

function schedule(S,C){
 const hr=Math.floor(S.t/3600)%24;
 if(C.grid.follow){
  const on=C.grid.hours[hr]?1:0;
  if(on!==S.nepa){S.nepa=on;log(S,on?'info':'warn',on?'NEPA brought light.':'NEPA took light.')}
  if(C.gen.auto){
   const inWin=C.gen.from<=C.gen.to?hr>=C.gen.from&&hr<C.gen.to:hr>=C.gen.from||hr<C.gen.to;
   if(!S.nepa&&inWin&&S.fuel>0&&!S.genTrip){if(!S.gen||S.co1!=='GEN'){S.gen=1;S.co1='GEN';log(S,'info','Generator started for the evening outage.')}}
   else if(S.co1==='GEN'){S.gen=0;S.co1='NEPA';log(S,'info',S.nepa?'Generator stopped; changeover back to NEPA.':'Generator stopped.')}
  }
 }
}
function step(S,C,dt){
 let left=dt,F=null;
 while(left>1e-9){
  const d=Math.min(left,30),h=d/3600;
  schedule(S,C);
  F=flows(S,C,h);
  const L=S.L;if(S.bat0==null)S.bat0=S.batWh;
  S.batWh=clamp(S.batWh+F.net*h,0,C.bat.capWh);
  if(F.src==='NEPA')L.grid+=F.main*h;
  else if(F.src==='GEN'){
   L.gen+=F.main*h;
   const use=C.gen.lph*(.35+.65*Math.min(1,F.main/Math.max(1,C.gen.W)))*h;
   L.fuel+=Math.min(use,S.fuel);S.fuel=Math.max(0,S.fuel-use);
   if(S.fuel<=0){S.gen=0;log(S,'trip','The generator ran out of fuel and stopped.')}
  }
  L.pv+=(F.pvLoad+F.pvBat)*h;L.curt+=F.curt*h;L.ess+=F.ess*h;L.hv+=F.hv*h;L.conv+=F.conv*h;L.idle+=F.idle*h;L.chg+=F.batIn*(1-C.bat.chgEff/100)*h;
  if(F.want){L.want+=d;if(!F.from)L.down+=d}
  commit(S,C,F);S.t+=d;left-=d;
 }
 return F||settle(S,C);
}
/* energy that came in, minus energy that went out, minus what the battery kept: should be zero */
const residual=S=>{const L=S.L;return L.grid+L.gen+L.pv-(L.ess+L.hv+L.conv+L.idle+L.chg)-(S.batWh-(S.bat0==null?S.batWh:S.bat0))};
const clone=S=>{const c=JSON.parse(JSON.stringify(S));c.log=[];c.quiet=true;return c};
const resetTrip=S=>{S.trip=null;S.was={}};

/* how long the chosen appliances stay on if every outside supply were lost now */
function backup(S,C,maxH){
 const c=clone(S),K=Object.assign({},C,{grid:Object.assign({},C.grid,{follow:false})});
 c.nepa=0;c.gen=0;c.co2='INV';c.trip=null;maxH=maxH||36;
 if(!c.inv)return{h:0,why:'off'};
 let F=settle(c,K);
 if(!F.want)return{h:Infinity,why:'noload'};
 if(!F.from)return{h:0,why:c.trip?c.trip.type:'lowbatt'};
 for(let t=0;t<maxH*3600;t+=60){F=step(c,K,60);if(!F.from)return{h:(t+60)/3600,why:c.trip?c.trip.type:'lowbatt'}}
 return{h:Infinity,why:'ok'};
}
/* when the battery will be full if things carry on as they are, following the sun's curve rather than the present rate */
function fullIn(S,C,maxH){
 const c=clone(S);maxH=maxH||24;
 if(c.batWh>=C.bat.capWh-1)return 0;
 for(let t=0;t<maxH*3600;t+=60){step(c,C,60);if(c.batWh>=C.bat.capWh-1)return(t+60)/3600}
 return Infinity;
}
/* run the model forward and sample it for charts and totals */
function forecast(S,C,hours,every){
 const c=clone(S);c.L=init(C).L;c.bat0=null;hours=hours||24;every=every||600;
 const pts=[];let F=settle(c,C);
 let e0=0,d0=0;
 const snap=first=>{const dt=every/3600;pts.push({t:c.t,soc:c.batWh/C.bat.capWh*100,pv:F.pvPot,ess:first?F.ess:(c.L.ess-e0)/dt,src:F.src,from:first?F.from:(c.L.down-d0>0?null:F.from||'x'),want:F.want});e0=c.L.ess;d0=c.L.down};
 snap(true);
 for(let t=0;t<hours*3600;t+=every){F=step(c,C,every);snap()}
 return{pts,L:c.L,trips:c.log,end:c,residual:residual(c),minSoc:Math.min(...pts.map(p=>p.soc))};
}

/* ---------- scenario test suite: fixed inputs, so results do not depend on the user's settings ---------- */
function selfTest(){
 const out=[];
 function run(name,fn){
  const C=defaults(),S=init(C);S.quiet=true;const bad=[];let F=null;
  const check=()=>{
   if(!(S.batWh>=-1e-6&&S.batWh<=C.bat.capWh+1e-6))bad.push('battery outside 0..capacity');
   for(const k in S.L)if(!(S.L[k]>=-1e-6)||!isFinite(S.L[k]))bad.push('negative or invalid '+k);
   if(F)for(const k of['ess','hv','pvPot','pvLoad','pvBat','acBat','batOut','conv','idle','curt','main'])if(!(F[k]>=-1e-6))bad.push('negative flow '+k);
   const tot=S.L.grid+S.L.gen+S.L.pv;if(Math.abs(residual(S))>1e-6*(1+tot))bad.push('energy not conserved');
  };
  const adv=sec=>{for(let t=0;t<sec;t+=30){F=step(S,C,30);check()}return F};
  let note='',ok=false;
  try{const r=fn(C,S,adv,()=>{F=settle(S,C);check();return F});ok=r[0];note=r[1]}catch(e){note='error: '+e.message}
  const u=[...new Set(bad)];
  out.push({name,pass:ok&&!u.length,note:note+(u.length?' · '+u.join(', '):''),residual:residual(S)});
 }
 const pc=(S,C)=>Math.round(S.batWh/C.bat.capWh*100);
 const heavyOff=C=>C.dev.forEach(d=>{if(d.g==='h')d.on=false});
 run('NEPA on, essential loads only',(C,S,adv)=>{heavyOff(C);const b=S.batWh;const F=adv(3600);
  return[F.from==='PASS'&&F.hv===0&&S.L.ess>0&&S.batWh>=b&&S.L.down===0,`essentials on NEPA for 1 h, battery ${pc(S,C)}%, ${Math.round(S.L.grid)} Wh from the grid`]});
 run('NEPA goes off suddenly, essentials stay up',(C,S,adv)=>{adv(600);S.nepa=0;const b=S.batWh;const F=adv(1800);
  return[F.from==='INV'&&!S.trip&&S.L.down===0&&S.batWh<b&&F.hv===0,`inverter carried ${Math.round(F.ess)} W with no drop-out; heavy loads off`]});
 run('NEPA returns and the battery charges',(C,S,adv)=>{S.nepa=0;adv(3600);const b=S.batWh;S.nepa=1;const F=adv(3600);
  return[F.from==='PASS'&&S.batWh>b&&S.L.down===0,`battery rose from ${Math.round(b/C.bat.capWh*100)}% to ${pc(S,C)}% in 1 h`]});
 run('Generator starts while NEPA is off',(C,S,adv)=>{heavyOff(C);S.nepa=0;adv(1800);const b=S.batWh,f=S.fuel;S.gen=1;S.co1='GEN';const F=adv(3600);
  return[F.src==='GEN'&&F.from==='PASS'&&S.batWh>b&&S.fuel<f&&S.L.down===0,`essentials on generator, battery charging, ${(f-S.fuel).toFixed(2)} L of fuel in 1 h`]});
 run('Generator stops unexpectedly',(C,S,adv)=>{heavyOff(C);S.nepa=0;S.gen=1;S.co1='GEN';adv(1800);S.gen=0;const F=adv(600);
  return[F.src===null&&F.from==='INV'&&!S.trip&&S.L.down===0,'inverter took over from the generator with no drop-out']});
 run('Load exceeds the inverter and it trips',(C,S,adv,now)=>{S.nepa=0;adv(300);C.dev.push({id:'x',g:'e',n:'Electric kettle',w:1800,q:1,duty:100,cyc:0,surge:1,on:true,ic:'kettle'});
  let F=now();const tripped=S.trip&&S.trip.type==='overload'&&S.trip.m.length>40&&!F.from;adv(120);
  C.dev.find(d=>d.id==='x').on=false;resetTrip(S);F=now();
  return[!!tripped&&F.from==='INV'&&!S.trip,'tripped with an explanation; came back after the kettle was switched off and the inverter reset']});
 run('Freezer, laptop and lights for 6 h with solar',(C,S,adv)=>{
  C.dev=[{id:'a',g:'e',n:'Freezer',w:105,q:1,duty:50,cyc:30,surge:5,on:true,ic:'freezer'},{id:'b',g:'e',n:'Laptop',w:65,q:1,duty:60,cyc:0,surge:1,on:true,ic:'laptop'},{id:'c',g:'e',n:'LED bulbs',w:9,q:6,duty:100,cyc:0,surge:1,on:true,ic:'bulb'}];
  S.nepa=0;S.t=10*3600;S.batWh=C.bat.capWh*.5;adv(6*3600);
  return[S.L.down===0&&S.L.pv>0&&!S.trip,`stayed on from 10 am to 4 pm; solar gave ${Math.round(S.L.pv)} Wh, battery ended at ${pc(S,C)}%, ${Math.round(S.L.curt)} Wh of sun unused`]});
 run('A start-up surge trips the inverter',(C,S,adv,now)=>{C.inv.W=2000;C.inv.surge=1.2;S.nepa=0;adv(300);
  C.dev.push({id:'p',g:'e',n:'Pumping machine',w:750,q:1,duty:100,cyc:0,surge:3,on:true,ic:'socket'});const F=now();
  return[!!S.trip&&S.trip.type==='surge'&&!F.from&&/Pumping machine/.test(S.trip.m),'running load was within the rating, but the pump\'s start-up pushed it past the surge limit']});
 run('Battery hits its cut-off, then recovers with the sun',(C,S,adv)=>{S.nepa=0;S.t=4*3600;S.batWh=C.bat.capWh*.12;const min=C.bat.capWh*(1-C.bat.dod/100);let lo=1e9;
  for(let i=0;i<16;i++){adv(1800);lo=Math.min(lo,S.batWh)}const F=adv(60);
  return[S.L.down>0&&lo>=min-1e-6&&F.from==='INV'&&S.batWh>min,`off for ${Math.round(S.L.down/60)} min overnight, never below the ${Math.round(100-C.bat.dod)}% cut-off, back on by midday at ${pc(S,C)}%`]});
 run('An overloaded generator trips; the inverter covers the essentials',(C,S,adv,now)=>{S.nepa=0;adv(300);C.dev.forEach(d=>{if(d.g==='h')d.on=true});S.gen=1;S.co1='GEN';const F=now();adv(300);
  return[S.gen===0&&S.genTrip===1&&F.from==='INV'&&S.L.down===0&&S.log.some(e=>/Generator overload/.test(e.m)),'generator stopped with an explanation; chosen appliances never lost power']});
 run('A timetable day with the generator covering the evening outage',(C,S,adv)=>{heavyOff(C);C.grid.follow=true;C.gen.auto=true;C.grid.hours=C.grid.hours.map((_,i)=>i<6?1:0);
  S.t=17*3600;adv(3*3600);const a=S.gen===1&&S.co1==='GEN';adv(3.5*3600);const b=S.gen===0&&S.co1==='NEPA'&&S.nepa===0;const F=adv(3600);
  return[a&&b&&F.src==='NEPA'&&S.L.fuel>0&&S.L.down===0,`generator ran from 6 pm to 11 pm on ${S.L.fuel.toFixed(1)} L, battery bridged to midnight, then NEPA took over`]});
 run('Solar-then-battery priority falls back to NEPA when the battery is low',(C,S,adv)=>{C.chg.prio='sbu';S.t=20*3600;S.batWh=C.bat.capWh*.3;
  let F=adv(600);const a=F.from==='INV'&&F.src==='NEPA';let pass=false,back=false;for(let i=0;i<36;i++){F=adv(600);if(F.from==='PASS')pass=true;else if(pass&&F.from==='INV')back=true}
  return[a&&pass&&back&&S.L.down===0&&S.L.grid>0,'ran on battery with NEPA present, handed over at the cut-off without a drop, recharged, then went back to battery']});
 /* ---- arithmetic checked against hand formulas ---- */
 const near=(a,b,tol)=>Math.abs(a-b)<=tol;
 run('Sums: battery runtime equals usable energy ÷ (load ÷ efficiency + standby)',(C,S,adv)=>{
  C.dev=[{id:'a',g:'e',n:'Steady load',w:300,q:1,duty:100,cyc:0,surge:1,on:true,ic:'socket'}];C.pv.W=0;S.nepa=0;
  const want=(S.batWh-C.bat.capWh*(1-C.bat.dod/100))/(300/(C.inv.eff/100)+C.inv.idle),t0=S.t;let F=adv(30);while(F.from&&S.t-t0<12*3600)F=adv(30);
  const got=(S.t-t0)/3600;return[near(got,want,.02),`by hand ${want.toFixed(2)} h, simulated ${got.toFixed(2)} h`]});
 run('Sums: a cycling fridge uses watts × share of time running',(C,S,adv)=>{
  C.dev=[{id:'a',g:'e',n:'Fridge',w:150,q:1,duty:40,cyc:30,surge:5,on:true,ic:'freezer'}];adv(24*3600);
  return[near(S.L.ess,150*.4*24,150*.4*24*.01),`by hand ${150*.4*24} Wh a day, simulated ${Math.round(S.L.ess)} Wh`]});
 run('Sums: charging time equals energy missing ÷ (charger power × charging efficiency)',(C,S,adv)=>{
  C.dev=[];C.pv.W=0;C.inv.idle=0;S.batWh=C.bat.capWh*.5;
  const want=C.bat.capWh*.5/(C.chg.acW*C.bat.chgEff/100),t0=S.t;while(S.batWh<C.bat.capWh-.5&&S.t-t0<12*3600)adv(30);
  const got=(S.t-t0)/3600,pred=fullIn(Object.assign(init(C),{batWh:C.bat.capWh*.5}),C);return[near(got,want,.02)&&near(pred,want,.03),`by hand ${want.toFixed(2)} h, simulated ${got.toFixed(2)} h, forecast ${pred.toFixed(2)} h`]});
 run('Sums: a day of sun gives array size × system efficiency × peak sun hours',(C,S)=>{
  let e=0;for(let t=0;t<86400;t+=60)e+=pvNow(t,C)/60;const want=C.pv.W*C.pv.eff/100*C.env.psh;
  return[near(e,want,want*.01),`by hand ${Math.round(want)} Wh, simulated ${Math.round(e)} Wh`]});
 run('Sums: the countdown agrees with what then happens',(C,S,adv)=>{
  S.nepa=0;adv(60);const b=backup(S,C),t0=S.t;let F=adv(30);while(F.from&&S.t-t0<36*3600)F=adv(30);
  const got=(S.t-t0)/3600;return[near(got,b.h,.05),`countdown said ${b.h.toFixed(2)} h, appliances actually went off after ${got.toFixed(2)} h`]});
 return out;
}

const API={fullIn,SCH,inUse,CHEM,WEATHER,PLACES,defaults,init,flows,settle,step,pvNow,devRun,avgW,residual,clone,resetTrip,backup,forecast,selfTest,hhmm,W};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Engine=API;
})(typeof self!=='undefined'?self:this);
