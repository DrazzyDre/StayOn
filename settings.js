/* StayOn settings and assumptions: every figure the model uses, where it came from, and a way back to the default. */
(function(){
const A=App,E=A.E,$=id=>document.getElementById(id);
const sel=o=>Object.entries(o).map(([k,v])=>[k,v.n]);
const GROUPS=[
 {t:'Battery',f:[['bat.chem','Chemistry','sel',sel(E.CHEM)],['bat.capWh','Capacity','Wh',50,2e5,50],['bat.dod','Usable depth of discharge','%',10,100,1,'The inverter cuts off once this much has been used.'],['bat.chgEff','Charging efficiency','%',50,100,1],['bat.maxChg','Fastest charge it accepts','W',0,1e5,50]]},
 {t:'Inverter',f:[['inv.W','Continuous output','W',50,1e5,50],['inv.surge','Surge tolerance','× output',1,5,.1,'How far above its rating it can go for an instant.'],['inv.idle','Standby consumption','W',0,500,1],['inv.eff','Conversion efficiency','%',50,100,1]]},
 {t:'Solar panels',f:[['pv.W','Array size','W',0,1e5,50],['pv.eff','System efficiency','%',30,100,1,'What is left after heat, dust, cable and controller losses.'],['pv.mppt','Charge controller limit','W',0,1e5,50],['pv.rise','Sunrise','h',4,9,.25],['pv.set','Sunset','h',16,21,.25]]},
 {t:'Location and weather',f:[['env.place','Location','sel',sel(E.PLACES).concat([['custom','Somewhere else']])],['env.psh','Peak sun hours a day','h',1,8,.1,'Yearly average for the location; an estimate.'],['env.weather','Weather today','sel',sel(E.WEATHER)]]},
 {t:'NEPA',hours:1,f:[['grid.tariff','Tariff','₦/kWh',0,5000,1,'Band A level from news reports, December 2026. Check your own bill.'],['grid.follow','Follow the timetable','tog']]},
 {t:'Generator',f:[['gen.W','Rated output','W',100,1e5,50],['gen.lph','Fuel use at full load','L/h',0,20,.1],['gen.tank','Tank size','L',0,500,1],['gen.price','Petrol price','₦/L',0,2e4,10,'Around pump prices reported in December 2026.'],['gen.auto','Run it during timetable outages','tog'],['gen.from','From','h',0,23,1],['gen.to','Until','h',0,24,1]]},
 {t:'Charging',f:[['chg.prio','Priority','sel',[['solar','Solar first, supply covers the rest'],['grid','Supply first, solar only charges'],['sbu','Solar, then battery, then supply']]],['chg.acW','Charger power','W',0,1e5,50],['chg.grid','Charge from NEPA','tog'],['chg.gen','Charge from the generator','tog'],['chg.sbuBack','Go back to battery at','%',20,100,5,'Only used with solar, then battery, then supply.']]},
 {t:'Starting point and costs',restart:1,f:[['sim.start','Starting time','h',0,23.75,.25],['sim.soc','Starting battery','%',0,100,1],['cost.equip','What the system cost','₦',0,1e9,10000,'Optional. Used for a rough payback figure.']]}
];
const get=p=>{const[g,f]=p.split('.');return A.C[g][f]},put=(p,v)=>{const[g,f]=p.split('.');A.C[g][f]=v};
const def=p=>{const[g,f]=p.split('.'),s=A.SYS[A.sys].set[g];return s&&f in s?s[f]:E.defaults()[g][f]};
const CHOICE=['bat.chem','env.place','env.weather','chg.prio','sim.start','sim.soc','cost.equip','gen.from','gen.to'];
const kind=p=>A.edited[p]?['you','Yours']:CHOICE.includes(p)?['def','Default']:(A.SYS[A.sys].listed||[]).includes(p)?['lst','Listed']:['est','Estimate'];
const FIELDS={};GROUPS.forEach(g=>g.f.forEach(x=>FIELDS[x[0]]=x));

$('settings').innerHTML=`<style>
.setg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px;align-items:start}
.set{padding:14px 16px}
.set summary{font-size:18px;font-weight:800;cursor:pointer;min-height:32px}
.set .row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:end;margin-top:12px}
.set .row small{grid-column:1/-1;font-size:12px;color:var(--mute)}
.set .rs{width:44px;height:44px;border-radius:9px;border:1px solid var(--line);background:none;cursor:pointer;font-size:18px;color:var(--mute)}
.set .rs[hidden]{visibility:hidden;display:block}
.set .tg{display:flex;gap:10px;align-items:center;font-size:15px;font-weight:600;color:var(--ink)}
.hrs{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px;margin-top:6px}
.hrs button{height:36px;border-radius:6px;border:1px solid var(--line);background:var(--bg);font-size:12px;font-weight:600;cursor:pointer;padding:0;color:var(--mute)}
.hrs button[aria-pressed=true]{background:var(--nepa);border-color:var(--nepa);color:#fff}
.quick{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.quick button{min-height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:none;font-size:13px;font-weight:600;cursor:pointer}
.key{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:14px;color:var(--mute);margin:0 0 14px}
.asm{margin-top:12px;padding:14px 18px}.asm summary{font-weight:800;cursor:pointer}.asm li{margin:6px 0;font-size:15px}
</style>
<div class="wrap">
 <h2>Settings and assumptions</h2>
 <p>Every figure the model uses is here and can be changed. The tag shows where each one came from; the arrow puts a changed figure back.</p>
 <div class="key"><span><span class="tag lst">Listed</span> published by resellers for that product, not checked against a manufacturer datasheet</span><span><span class="tag est">Estimate</span> a typical value chosen for this simulator</span><span><span class="tag def">Default</span> a starting choice, not a measurement</span><span><span class="tag you">Yours</span> you entered it</span><span>No figure on this page is manufacturer-verified.</span></div>
 <div class="setg" id="setg"></div>
 <details class="card asm"><summary>Decisions the model makes for you</summary><ul>
  <li>An overload or surge trip latches until you reset the inverter, or until NEPA or the generator reaches its input again.</li>
  <li>After a low-battery cut-off the output returns when the battery is 5 points above its cut-off level, or when supply returns.</li>
  <li>Start-up surge is counted when an appliance starts on the inverter or a compressor cycle begins. A switch-over from NEPA to battery does not count as a restart.</li>
  <li>When supply is present the inverter passes it straight through, with no power limit of its own; the generator's rating still applies.</li>
  <li>Solar output follows a smooth daytime curve scaled to the location's peak sun hours and the weather you pick. Passing clouds are not simulated.</li>
  <li>Generator fuel use rises in a straight line from 35% of the full-load figure with nothing connected to 100% at rated load.</li>
  <li>A switched-off inverter does nothing at all: no charging and no solar.</li>
  <li>Charging runs at constant power until full; the slow final top-up of real batteries is not modelled.</li>
 </ul></details>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="cpSet">Copy my setup</button><button class="btn" id="ldSet">Load a setup</button><button class="btn" id="rsAll">Reset every setting and appliance</button></div>
 <div class="card" id="ioBox" style="display:none;margin-top:12px;padding:14px 16px"><label for="ioTxt" style="display:block;font-weight:600;margin-bottom:6px" id="ioLab"></label><textarea id="ioTxt" rows="5" style="width:100%;font:13px/1.4 ui-monospace,monospace;border:1px solid var(--line);border-radius:9px;padding:8px;background:var(--bg);color:var(--ink)"></textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="ioGo">Load it</button><button class="btn" id="ioX">Close</button></div></div>
</div>`;

function fieldHTML(x){
 const[p,l,u]=x,id='s-'+p.replace('.','-');
 if(u==='tog')return`<div class="row" data-p="${p}"><label class="tg"><button class="sw" role="switch" id="${id}" aria-checked="false" aria-label="${l}"></button>${l}</label><span></span></div>`;
 const ctl=u==='sel'?`<select id="${id}">${x[3].map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select>`:`<input type="number" inputmode="decimal" id="${id}" min="${x[3]}" max="${x[4]}" step="${x[5]}">`;
 return`<div class="row" data-p="${p}"><label for="${id}"><span>${l}${u==='sel'?'':' ('+u+')'} <span class="tag"></span></span>${ctl}</label><button class="rs" aria-label="Reset ${l}" title="Back to the default" hidden>↺</button>${x[6]?`<small>${x[6]}</small>`:''}</div>`;
}
$('setg').innerHTML=GROUPS.map(g=>`<details class="card set" open><summary>${g.t}</summary>${g.f.map(fieldHTML).join('')}${g.hours?`<div class="row" style="grid-template-columns:minmax(0,1fr)"><label>Hours NEPA usually supplies (tap to change)</label><div class="hrs" id="hrs">${Array.from({length:24},(_,i)=>`<button data-h="${i}" aria-pressed="false" aria-label="${i}:00">${i}</button>`).join('')}</div><div class="quick"><button data-q="20">About 20 h</button><button data-q="12">About 12 h</button><button data-q="6">About 6 h</button><button data-q="eve">Evenings and nights</button></div><small id="hrsN"></small></div>`:''}${g.restart?'<button class="btn" id="restart" style="margin-top:14px">Restart the simulation from here</button>':''}</details>`).join('');

function fill(){
 for(const row of document.querySelectorAll('#setg .row[data-p]')){
  const p=row.dataset.p,x=FIELDS[p],el=row.querySelector('input,select,.sw'),v=get(p);
  if(x[2]==='tog')el.setAttribute('aria-checked',!!v);
  else if(document.activeElement!==el)el.value=v;
  const tg=row.querySelector('.tag');if(tg){const k=kind(p);tg.className='tag '+k[0];tg.textContent=k[1]}
  const rs=row.querySelector('.rs');if(rs)rs.hidden=!A.edited[p];
 }
 for(const b of $('hrs').children)b.setAttribute('aria-pressed',!!A.C.grid.hours[+b.dataset.h]);
 const n=A.C.grid.hours.reduce((a,b)=>a+b,0);$('hrsN').textContent=`${n} hours of supply a day in this timetable. ${A.C.grid.follow?'The clock is following it.':'Switch on "Follow the timetable" to use it.'}`;
}
function set(p,v){
 put(p,v);A.edited[p]=1;
 if(p==='bat.chem'){const c=E.CHEM[v];A.C.bat.dod=c.dod;A.C.bat.chgEff=c.chgEff;delete A.edited['bat.dod'];delete A.edited['bat.chgEff']}
 if(p==='env.place'&&E.PLACES[v]){A.C.env.psh=E.PLACES[v].psh;delete A.edited['env.psh']}
 if(p==='env.psh')A.C.env.place='custom';
 A.configChanged();
}
$('setg').addEventListener('input',e=>{
 const row=e.target.closest('.row[data-p]');if(!row||e.target.matches('.sw'))return;
 const p=row.dataset.p,x=FIELDS[p];
 if(x[2]==='sel')set(p,e.target.value);
 else{const v=parseFloat(e.target.value);if(isFinite(v))set(p,Math.min(x[4],Math.max(x[3],v)))}
});
$('setg').addEventListener('click',e=>{
 const row=e.target.closest('.row[data-p]');
 if(row&&e.target.closest('.sw')){set(row.dataset.p,!get(row.dataset.p));return}
 if(row&&e.target.closest('.rs')){const p=row.dataset.p;put(p,def(p));delete A.edited[p];A.configChanged();return}
 const h=e.target.closest('[data-h]');if(h){A.C.grid.hours[+h.dataset.h]=A.C.grid.hours[+h.dataset.h]?0:1;A.edited['grid.hours']=1;A.configChanged();return}
 const q=e.target.closest('[data-q]');
 if(q){const on={20:i=>i<2||i>=6,12:i=>i>=18||i<6,6:i=>i>=19||i<1,eve:i=>i>=18||i<6}[q.dataset.q];A.C.grid.hours=A.C.grid.hours.map((_,i)=>on(i)?1:0);A.C.grid.follow=true;A.edited['grid.follow']=1;A.configChanged();A.toast('Timetable set and switched on.')}
});
$('restart').addEventListener('click',()=>{A.restart();A.toast('Simulation restarted at the starting time and battery level.')});
let armed=0;
$('rsAll').addEventListener('click',e=>{
 if(Date.now()-armed<4000){A.resetAll();e.target.textContent='Reset every setting and appliance';armed=0;A.toast('Everything is back to the starting defaults.')}
 else{armed=Date.now();e.target.textContent='Tap again to confirm the reset';setTimeout(()=>{if(armed){e.target.textContent='Reset every setting and appliance';armed=0}},4000)}
});
const io=(lab,txt,load)=>{$('ioBox').style.display='';$('ioLab').textContent=lab;$('ioTxt').value=txt;$('ioGo').style.display=load?'':'none';$('ioTxt').focus();if(!load)$('ioTxt').select()};
$('cpSet').addEventListener('click',async()=>{const t=A.exportSetup();try{await navigator.clipboard.writeText(t);A.toast('Setup copied. Paste it into a message or file to share it.')}catch(e){io('Copy this text to share or keep your setup:',t,false)}});
$('ldSet').addEventListener('click',()=>io('Paste a setup that was copied from StayOn:','',true));
$('ioX').addEventListener('click',()=>{$('ioBox').style.display='none'});
$('ioGo').addEventListener('click',()=>{if(A.importSetup($('ioTxt').value)){$('ioBox').style.display='none';A.toast('Setup loaded.')}else A.toast('That text is not a StayOn setup.')});
A.hooks.config.push(fill);fill();
})();
