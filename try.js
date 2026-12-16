/* StayOn "Try it": the house, the battery and one big switch. Reads the live simulator through App.live() */
(function(){
const A=App,E=A.E,$=id=>document.getElementById(id),esc=A.fmt.esc,W=E.W,hm=A.fmt.hm;
const root=$('tryit');if(!root)return;
const FAST=1200;
let key='',lastFast=-1;

/* ---------- the scene ---------- */
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function skyAt(hr,C,wx){
 const r=C.pv.rise,s=C.pv.set,edge=1.2;
 let top,bot,light;
 const NIGHT=['#121641','#2a3170'],DUSK=['#3b4a8f','#f7a86b'],DAY=['#7cc3f2','#d9efff'];
 if(hr<r-edge||hr>s+edge){top=NIGHT[0];bot=NIGHT[1];light=0}
 else if(hr<r+edge){const t=(hr-(r-edge))/(2*edge);top=t<.5?mix(NIGHT[0],DUSK[0],t*2):mix(DUSK[0],DAY[0],t*2-1);bot=t<.5?mix(NIGHT[1],DUSK[1],t*2):mix(DUSK[1],DAY[1],t*2-1);light=t}
 else if(hr>s-edge){const t=(hr-(s-edge))/(2*edge);top=t<.5?mix(DAY[0],DUSK[0],t*2):mix(DUSK[0],NIGHT[0],t*2-1);bot=t<.5?mix(DAY[1],DUSK[1],t*2):mix(DUSK[1],NIGHT[1],t*2-1);light=1-t}
 else{top=DAY[0];bot=DAY[1];light=1}
 if(wx==='cloud'&&light>0){top=mix(top,'#8d9bb0',.6*light);bot=mix(bot,'#c9d0da',.6*light)}
 if(wx==='haze'&&light>0){top=mix(top,'#d8c8a2',.45*light);bot=mix(bot,'#efe2c2',.5*light)}
 return{top,bot,light};
}
const STARS=[[30,26],[72,48],[118,18],[160,40],[205,22],[248,52],[290,16],[338,34],[372,60],[52,82],[230,78],[356,96]];
function panels(C){return Math.max(1,Math.min(6,Math.round(C.pv.W/550)||1))}
function scene(L){
 const{F,S,C}=L,hr=(S.t/3600)%24,wx=C.env.weather,sk=skyAt(hr,C,wx),night=sk.light<.35;
 const nepaLive=!!S.nepa,genRun=!!S.gen,feed=F.src;
 const lit=F.from&&C.dev.some(d=>d.g==='e'&&F.run[d.id]>0);
 const allLit=!!feed;
 /* sun or moon along an arc */
 const r=C.pv.rise,s=C.pv.set;let body='';
 if(hr>r&&hr<s){const f=(hr-r)/(s-r),x=36+f*328,y=150-118*Math.sin(Math.PI*f);
  body=`<g class="sun" data-act="wx" role="button" tabindex="0" aria-label="Change the weather"><circle cx="${x}" cy="${y}" r="26" fill="#fff" opacity="${wx==='clear'?.25:.12}"/><circle cx="${x}" cy="${y}" r="15" fill="${wx==='cloud'?'#f3e3a6':'#ffd34d'}"/></g>`}
 else{const span=24-(s-r),f=((hr-s+24)%24)/span,x=36+f*328,y=140-100*Math.sin(Math.PI*f);
  body=`<g class="sun" data-act="wx" role="button" tabindex="0" aria-label="Change the weather"><circle cx="${x}" cy="${y}" r="12" fill="#e9ecff"/><circle cx="${x+5}" cy="${y-4}" r="10" fill="${sk.top}"/></g>`}
 const stars=night?STARS.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1.2:1.7}" fill="#fff" opacity="${.5+.5*((i*7)%3)/2}"/>`).join(''):'';
 const clouds=wx==='cloud'||wx==='haze'?`<g fill="#fff" opacity="${wx==='cloud'?.8:.35}"><ellipse cx="96" cy="58" rx="40" ry="13"/><ellipse cx="118" cy="48" rx="24" ry="14"/><ellipse cx="300" cy="44" rx="36" ry="11"/><ellipse cx="318" cy="36" rx="20" ry="12"/></g>`:'';
 const grass=night?'#24413a':'#5e9d4f',earth=night?'#3b3247':'#c98a52';
 const wall=night?'#8b8aa6':'#f4e4c4',roof=night?'#5b3550':'#b4462b',glass=night?'#1d2350':'#9cc7de';
 const win=allLit||lit?'#ffd45c':glass,winGlow=(allLit||lit)&&sk.light<.8;
 const n=panels(C),pv=[],per=Math.min(3,n),rows=Math.ceil(n/3);for(let i=0;i<n;i++){const k=i%3,row=Math.floor(i/3),cnt=row<rows-1?3:n-3*(rows-1),w=32,gap=4,x0=219-(cnt*w+(cnt-1)*gap)/2+k*(w+gap),y0=(rows>1?78:88)+row*20;pv.push(`<g><rect x="${x0}" y="${y0}" width="${w}" height="17" rx="1.5" fill="${night?'#1c2452':'#26387a'}" stroke="${night?'#3a4688':'#8fb2ff'}" stroke-width="1"/><path d="M${x0+w/2} ${y0}v17M${x0} ${y0+8.5}h${w}" stroke="${night?'#3a4688':'#5f7fd6'}" stroke-width=".8"/></g>`)}
 const sunOnPv=F.pvPot>0;
 const wireN=`<path class="wire${feed==='NEPA'?' live':''}" d="M44 66 Q90 98 132 126" stroke="${nepaLive?'#2459d6':'#8c90a8'}"/>`;
 const wireG=genRun?`<path class="wire${feed==='GEN'?' live':''}" d="M330 196 Q312 190 300 184" stroke="#ee7a14"/>`:'';
 return`<svg class="scn" viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Your house. ${nepaLive?'NEPA is on':'NEPA is off'}${genRun?', the generator is running':''}${lit?', lights on from the battery':''}.">
 <defs><linearGradient id="tsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk.top}"/><stop offset="1" stop-color="${sk.bot}"/></linearGradient>
 <radialGradient id="tglow"><stop offset="0" stop-color="#ffd45c" stop-opacity=".75"/><stop offset="1" stop-color="#ffd45c" stop-opacity="0"/></radialGradient></defs>
 <rect width="400" height="250" fill="url(#tsky)"/>${stars}${body}${clouds}
 <rect y="204" width="400" height="46" fill="${grass}"/><rect y="226" width="400" height="24" fill="${earth}"/>
 <g class="pole" data-act="nepa" role="button" tabindex="0" aria-label="${nepaLive?'Take light':'Bring light back'}"><rect x="8" y="40" width="70" height="172" fill="transparent"/>
  <path d="M42 56 V210" stroke="${night?'#6b5a52':'#7a5a3e'}" stroke-width="6" stroke-linecap="round"/><path d="M24 66 H60" stroke="${night?'#6b5a52':'#7a5a3e'}" stroke-width="5" stroke-linecap="round"/>
  <circle cx="26" cy="62" r="3.5" fill="${nepaLive?'#2459d6':'#9aa0b8'}"/><circle cx="58" cy="62" r="3.5" fill="${nepaLive?'#2459d6':'#9aa0b8'}"/>
  <text class="tap" x="42" y="238" text-anchor="middle">${nepaLive?'Tap: take light':'Tap: bring light'}</text></g>
 ${wireN}
 ${winGlow?'<circle cx="172" cy="156" r="44" fill="url(#tglow)"/><circle cx="268" cy="156" r="44" fill="url(#tglow)"/>':''}
 <rect x="124" y="122" width="190" height="84" fill="${wall}"/>
 <path d="M108 126 L158 70 H280 L330 126 Z" fill="${roof}"/>${pv.join('')}
 ${sunOnPv?'<path d="M196 84 l5 -5 M244 84 l5 -5" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>':''}
 <rect x="150" y="140" width="44" height="34" rx="3" fill="${win}"/><path d="M172 140 V174 M150 157 H194" stroke="${wall}" stroke-width="3"/>
 <rect x="246" y="140" width="44" height="34" rx="3" fill="${win}"/><path d="M268 140 V174 M246 157 H290" stroke="${wall}" stroke-width="3"/>
 <rect x="206" y="150" width="28" height="56" rx="2" fill="${night?'#4a3340':'#8a4b2f'}"/><circle cx="228" cy="180" r="2" fill="#ffd45c"/>
 <g class="gen" data-act="gen" role="button" tabindex="0" aria-label="${genRun?'Stop the generator':'Start the generator'}"><rect x="318" y="150" width="80" height="78" fill="transparent"/>
  <g class="${genRun?'shake':''}"><rect x="328" y="180" width="54" height="30" rx="6" fill="${night?'#8a5a2c':'#ee7a14'}"/><rect x="334" y="186" width="20" height="12" rx="2" fill="${night?'#3d2f45':'#5b3a1c'}"/><circle cx="337" cy="212" r="5" fill="#2b2f4a"/><circle cx="373" cy="212" r="5" fill="#2b2f4a"/></g>
  ${genRun?'<circle class="puff" cx="384" cy="176" r="5" fill="#b9bcc9"/><circle class="puff p2" cx="384" cy="176" r="5" fill="#b9bcc9"/>':''}
  <text class="tap" x="356" y="238" text-anchor="middle">${genRun?'Tap: stop':'Tap: start'}</text></g>
 ${wireG}
 </svg>`;
}

/* ---------- words ---------- */
const nice=n=>/^[A-Z]{2}/.test(n)?n:n[0].toLowerCase()+n.slice(1);
function untilT(L){const{proj,S}=L;if(!isFinite(proj.end))return null;const d=Math.floor(proj.end/86400)-Math.floor(S.t/86400);return E.hhmm(proj.end)+(d===1?' tomorrow':d===2?' the day after tomorrow':d>2?' in '+d+' days':'')}
function words(L){
 const{F,S,C,proj}=L,soc=S.batWh/C.bat.capWh*100,ess=C.dev.filter(d=>d.g==='e'&&d.on);
 const carried=ess.filter(d=>F.run[d.id]>0||(F.from&&E.inUse(d,S.t))).map(d=>nice(d.n.split(' (')[0]));
 const list=carried.length?carried.slice(0,3).join(', ')+(carried.length>3?' and '+(carried.length-3)+' more':''):'';
 const full=proj.full,chg=F.net>0&&soc<99.5?(full!=null&&isFinite(full)?`Charging. Full by about ${E.hhmm(full)}.`:'Charging slowly.'):soc>=99.5?'Battery full and ready.':'';
 if(S.trip)return{h:'Tripped. Too much was switched on.',s:'The inverter cut out to protect itself.',l:'Switch something off below, then reset the inverter.',trip:1};
 if(F.from==='INV'){
  const u=untilT(L),solar=F.pvLoad>1;
  return{h:(S.nepa?'Running on the battery.':'No light. ')+(solar?'The sun and battery have it.':S.nepa?'':'The battery has it.'),
   s:proj.why==='overload'||proj.why==='surge'?'It would trip if everything came on together.':u?`Stays on until about ${u}`:'Stays on right through, as things are.',
   l:(u?`That is ${hm(Math.max(0,(proj.end-S.t)/3600))} from now. `:'')+(list?`Carrying your ${list}.`:'')};
 }
 if(S.lock)return{h:'The battery is resting to protect itself.',s:'Your appliances come back when NEPA, the generator or the sun returns.',l:chg};
 if(F.from==='PASS'||F.from==='BYP'){
  const g=F.src==='GEN';
  return{h:g?'On the generator.':'Light is on.',s:chg||'Everything you switched on is running.',l:g?`About ${hm(S.fuel/Math.max(.01,C.gen.lph*(.35+.65*Math.min(1,F.main/C.gen.W))))} of petrol left in the tank.`:isFinite(proj.h)&&proj.h>0?`If the light goes now, your things stay on about ${hm(proj.h)}${F.pvPot>0||proj.h>14?', with help from the sun':''}.`:!isFinite(proj.h)?'If the light goes now, the sun and battery keep your things on.':''};
 }
 const H=A.headline();return{h:H?H.t:'No power.',s:H?H.b:'',l:''};
}

/* ---------- appliance chips ---------- */
function chip(L,d){
 const{F,S}=L,live=d.g==='h'?!!F.src:!!F.from,run=F.run[d.id]>0,use=E.inUse(d,S.t),ic=A.ICON[d.ic]||A.ICON.socket;
 const st=!d.on?['off','Switched off']:!use?['off','Not in use now']:!live?['off',d.g==='h'?'Needs NEPA':'No power']:run?['on','On']:['on','Resting'];
 return`<button class="tch ${st[0]}" data-dev="${esc(d.id)}" aria-pressed="${d.on}"><svg viewBox="${ic.x-62} 772 124 108" aria-hidden="true">${ic.s}</svg>${esc(d.n.split(' (')[0])}${d.q>1?' ×'+d.q:''}<small>${st[1]}</small></button>`;
}

/* ---------- draw ---------- */
function draw(force){
 const L=A.live();if(!L.F)return;
 const{F,S,C,speed}=L,soc=S.batWh/C.bat.capWh*100,r=Math.round(soc);
 document.body.classList.toggle('night',skyAt((S.t/3600)%24,C,C.env.weather).light<.35);
 const w=words(L),hr=(S.t/3600)%24;
 const k=JSON.stringify([w,Math.floor(hr*12),r,speed,C.env.weather,S.nepa,S.gen,F.from,F.src,C.dev.map(d=>[d.on,F.run[d.id]>0,E.inUse(d,S.t)]),document.body.classList.contains('inst')]);
 const ck=root.querySelector('.tclk');if(ck&&ck.textContent!==E.hhmm(S.t))ck.textContent=E.hhmm(S.t);
 if(!force&&k===key)return;key=k;
 const fast=speed>1,e=C.dev.filter(d=>d.g==='e'),h=C.dev.filter(d=>d.g==='h');
 const circ=2*Math.PI*46,col=soc>50?'#16a05a':soc>25?'#e8a317':'#d93a2b';
 const back=!S.nepa;
 root.innerHTML=`<div class="ty">
 <div class="tys">${scene(L)}<span class="tclk${fast?' fast':''}">${E.hhmm(S.t)}</span></div>
 <div class="tyb" aria-live="polite">
  <p class="tyh">${esc(w.h)}</p>
  <div class="tyr"><div class="ring" role="img" aria-label="Battery ${r}% full"><svg viewBox="0 0 104 104"><g transform="rotate(-90 52 52)"><circle class="tr" cx="52" cy="52" r="46"/><circle class="pg" cx="52" cy="52" r="46" stroke="${col}" stroke-dasharray="${circ}" stroke-dashoffset="${circ*(1-Math.min(100,Math.max(0,soc))/100)}"/></g><text x="52" y="53" text-anchor="middle" dominant-baseline="central" font-size="${r>=100?17:r>=10?21:23}">${r}%</text></svg></div>
  <div class="tyl"><strong>${esc(w.s)}</strong>${w.l?`<span>${esc(w.l)}</span>`:''}</div></div>
  ${w.trip?'<div class="tyt">The inverter tripped. Tap an appliance below to switch it off, then reset.</div>':''}
  <div class="tya">
   ${w.trip?'<button class="reset" data-act="reset">Reset the inverter</button>':''}
   <button class="big${back?' back':''}" data-act="nepa">${back?'Bring light back':'Take light'}</button>
   <button data-act="gen">${S.gen?'Stop generator':'Start generator'}</button>
   <button data-act="speed" aria-pressed="${fast}">${fast?'Back to real time':'Speed up time'}</button>
  </div>
 </div><div class="tyd">
  ${e.length?`<div class="tyc"><h3>Kept on when the light goes. Tap to switch one off.</h3><div class="tyg">${e.map(d=>chip(L,d)).join('')}</div></div>`:''}
  ${h.length?`<div class="tyc"><h3>Only on NEPA or the generator</h3><div class="tyg">${h.map(d=>chip(L,d)).join('')}</div></div>`:''}
  <p class="tyx"><button class="lnk" data-act="inst">${document.body.classList.contains('inst')?'Hide the wiring drawing':'For installers: the wiring drawing and live figures'}</button></p>
 </div></div>`;
}
root.addEventListener('click',e=>{
 const t=e.target.closest('[data-act],[data-dev]');if(!t)return;
 if(t.dataset.dev){A.act.dev(t.dataset.dev);return}
 const a=t.dataset.act;
 if(a==='nepa')A.act.nepa();else if(a==='gen')A.act.gen();else if(a==='reset')A.act.reset();else if(a==='wx')A.act.wx();
 else if(a==='speed'){if(A.live().speed>1)A.toRealTime();else A.setSpeed(FAST)}
 else if(a==='inst'){const on=!document.body.classList.contains('inst');document.body.classList.toggle('inst',on);A.setView('full');draw(true);if(on)setTimeout(()=>document.getElementById('dia').scrollIntoView({behavior:'smooth',block:'start'}),60)}
 draw(true);
});
root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('svg [data-act]')){e.preventDefault();e.target.closest('[data-act]').dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
A.hooks.render.push(()=>draw());
A.hooks.fast.push(()=>draw());
draw(true);
})();
