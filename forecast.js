/* StayOn forecast: runs the engine 24 hours ahead and reports uptime, energy, cost and cautious suggestions. */
(function(){
const A=App,E=A.E,{W,hm,naira,kwh}=A.fmt,$=id=>document.getElementById(id);
$('forecast').innerHTML=`<style>
.fgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
@media(max-width:820px){.fgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.fig{padding:12px 14px}
.fig span{display:block;font-size:13px;font-weight:600;color:var(--mute)}
.fig b{display:block;font-size:clamp(20px,2.6vw,28px);font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums}
.fig small{display:block;font-size:13px;color:var(--mute)}
.fc{padding:14px 14px 10px;position:relative}
.fc svg{display:block;width:100%;outline-offset:4px}
.fc text{font:600 11px Overpass,Arial,sans-serif;fill:var(--mute)}
.fc .ttl{font-weight:800;fill:var(--ink);font-size:12px}
.fkey{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;color:var(--mute);margin-top:8px}
.fkey span{display:inline-flex;align-items:center;gap:6px}
.fkey i{width:18px;height:3px;border-radius:2px;background:var(--c)}.fkey i.bx{height:10px;width:12px;border-radius:2px}
.tip{position:absolute;pointer-events:none;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:13px;box-shadow:0 4px 14px #0002;display:none;min-width:170px;z-index:5}
.tip b{font-size:14px}.tip div{display:flex;justify-content:space-between;gap:12px}.tip div span{color:var(--mute)}.tip div strong{font-variant-numeric:tabular-nums}
.recs{margin:14px 0 0;padding:16px 18px}.recs h3{font-size:18px;font-weight:800;margin-bottom:6px}.recs li{margin:8px 0}
.ftab{margin-top:10px}.ftab summary{cursor:pointer;font-weight:600;font-size:14px;color:var(--mute)}
.ftab table{border-collapse:collapse;width:100%;font-size:13px;margin-top:8px}.ftab th,.ftab td{padding:5px 8px;border-bottom:1px solid var(--line);text-align:end;white-space:nowrap}.ftab th:first-child,.ftab td:first-child{text-align:start}
</style>
<div class="wrap">
 <h2 id="fcH">The next 24 hours</h2>
 <p id="fcP"></p>
 <div class="fgrid" id="fcF"></div>
 <div class="card fc"><svg id="fcS" role="img" tabindex="0" aria-label="Forecast charts: battery charge, supply, and solar against load over 24 hours"></svg><div class="tip" id="fcTip"></div>
  <div class="fkey"><span><i style="--c:var(--c3)"></i>Battery charge</span><span><i style="--c:var(--c1)"></i>Solar available</span><span><i style="--c:var(--c2)"></i>Used by your chosen appliances</span><span><i class="bx" style="--c:#1f6fe5"></i>NEPA</span><span><i class="bx" style="--c:#f07c12"></i>Generator</span><span><i class="bx" style="--c:var(--line)"></i>No supply</span><span><i class="bx" style="--c:#c0392b"></i>Chosen appliances off</span></div>
  <details class="ftab"><summary>Show the numbers hour by hour</summary><div class="scroll"><table id="fcTb"></table></div></details>
 </div>
 <div class="card recs"><h3>What this suggests</h3><ul id="fcR"></ul></div>
 <button class="btn" id="fcGo" style="margin-top:12px">Run the forecast again from now</button>
</div>`;
let f=null,hi=-1;
const svg=$('fcS'),NS='http://www.w3.org/2000/svg';
function run(){
 const C=A.C,S=A.S;f=E.forecast(S,C,24,600);hi=-1;
 const L=f.L,P=f.pts,t0=P[0].t,down=L.down,first=P.find(p=>p.want&&!p.from),low=P.reduce((a,p)=>p.soc<a.soc?p:a,P[0]);
 const cost=L.grid/1000*C.grid.tariff+L.fuel*C.gen.price,worth=L.pv/1000*C.grid.tariff;
 $('fcH').textContent=!L.want?'The next 24 hours':down<60?'The next 24 hours: your chosen appliances stay on throughout':`The next 24 hours: chosen appliances would be off for ${hm(down/3600)}`;
 $('fcP').textContent=`Projected from ${E.hhmm(t0)} on the simulator clock with the switches as they are now. `+(C.grid.follow?`NEPA follows your timetable (${C.grid.hours.reduce((a,b)=>a+b,0)} hours of supply a day)${C.gen.auto?', and the generator runs in outages during its set hours':''}.`:`NEPA is assumed to stay ${S.nepa?'on':'off'} for the whole day; switch on the timetable under Settings to model outages.`);
 const figs=[['Chosen appliances on',L.want?Math.floor((1-down/L.want)*1000)/10+'%':'—',down<60?'no interruption':'first off at '+E.hhmm(first?first.t:t0)],
  ['Lowest battery',Math.round(low.soc)+'%','at '+E.hhmm(low.t)+' · cut-off '+Math.round(100-C.bat.dod)+'%'],
  ['Running cost',naira(cost),`NEPA ${kwh(L.grid)} · petrol ${L.fuel.toFixed(1)} L`],
  ['Solar used',kwh(L.pv),`worth ${naira(worth)} at your tariff`+(C.cost.equip>0&&worth>0?` · rough payback ${(C.cost.equip/(worth*365)).toFixed(1)} years`:'')]];
 $('fcF').innerHTML=figs.map(x=>`<div class="card fig"><span>${x[0]}</span><b>${x[1]}</b><small>${x[2]}</small></div>`).join('');
 /* suggestions */
 const R=[],ess=C.dev.filter(d=>d.g==='e'&&d.on).sort((a,b)=>E.avgW(b)-E.avgW(a)),eP=ess.reduce((a,d)=>a+d.w*d.q,0);
 if(L.want&&down>=60)R.push(`The chosen appliances would be without power for about ${hm(down/3600)}, first at ${E.hhmm(first?first.t:t0)}. The biggest draws are ${ess.slice(0,2).map(d=>d.n).join(' and ')||'none'}: switching one off before the outage stretches the battery furthest. If that is not enough, discuss more battery capacity or panels with an installer.`);
 for(const t of f.trips.filter(x=>/^(Overload|Start-up surge)/.test(x.m)).slice(0,1))R.push(`The inverter would trip at ${E.hhmm(t.t)}. ${t.m.startsWith('Overload')?'Too much was running at once on the circuits for your chosen appliances.':'Motors starting together were too much for it.'} Start large appliances one at a time, and keep kettles, irons, pumps and air conditioners on circuits the inverter does not feed.`);
 if(f.trips.some(x=>x.m.startsWith('Generator overload')))R.push('The generator would be overloaded. Switch heavy appliances off before moving the house onto it.');
 if(L.curt>300&&L.curt>.25*(L.pv+L.curt))R.push(`About ${kwh(L.curt)} of sunshine would go unused because the battery is already full by then. Daytime is the cheapest time for charging laptops and phones and for anything else already on the circuits for your chosen appliances.`);
 if(down<60&&P[P.length-1].soc<P[0].soc-10)R.push(`The battery ends the day about ${Math.round(P[0].soc-P[P.length-1].soc)} points lower than it started. Repeated daily it will not recover without more NEPA hours, generator charging or sun.`);
 if(eP>C.inv.W)R.push(`If every chosen appliance ran at the same moment they would need ${W(eP)}, more than the inverter's ${W(C.inv.W)}. It works while they take turns, but it leaves no margin.`);
 if(!R.length)R.push(`This setup carries the chosen appliances through the next 24 hours with battery to spare: the lowest point is ${Math.round(low.soc)}%.`);
 R.push('These are planning estimates from typical figures. Any change to wiring, changeovers, panels or batteries is a job for a qualified electrician, and an inverter or generator must never be connected through a wall socket.');
 const ul=$('fcR');ul.textContent='';for(const r of R){const li=document.createElement('li');li.textContent=r;ul.append(li)}
 /* table */
 const tb=$('fcTb');tb.textContent='';
 const tr=(cells,h)=>{const r=document.createElement('tr');for(const c of cells){const d=document.createElement(h?'th':'td');d.textContent=c;r.append(d)}tb.append(r)};
 tr(['Time','Battery','Solar','Load','Supply','Appliances'],1);
 P.filter((_,i)=>i%6===0).forEach(p=>tr([E.hhmm(p.t),Math.round(p.soc)+'%',W(p.pv),W(p.ess),p.src==='NEPA'?'NEPA':p.src==='GEN'?'Generator':'None',!p.want?'—':p.from?'On':'Off']));
 draw();
}
function el(n,a,txt){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;svg.append(e);return e}
let G=null;
function draw(){
 if(!f)return;
 const w=svg.clientWidth||600,ml=40,mr=14,pw=w-ml-mr,P=f.pts,t0=P[0].t,C=A.C;
 const y1=22,h1=130,ys=y1+h1+30,y2=ys+54,h2=120,H=y2+h2+26;
 svg.setAttribute('viewBox',`0 0 ${w} ${H}`);svg.setAttribute('height',H);svg.textContent='';
 const X=t=>ml+(t-t0)/86400*pw,max=Math.max(100,...P.map(p=>Math.max(p.pv,p.ess)))*1.1,Y1=v=>y1+h1-v/100*h1,Y2=v=>y2+h2-v/max*h2;
 const grid=(y,l)=>{el('line',{x1:ml,x2:w-mr,y1:y,y2:y,style:'stroke:var(--line)','stroke-width':1});el('text',{x:ml-6,y:y+4,'text-anchor':'end'},l)};
 el('text',{x:ml,y:12,class:'ttl'},'Battery charge (%)');
 for(const v of[0,50,100])grid(Y1(v),v);
 const cut=100-C.bat.dod;el('line',{x1:ml,x2:w-mr,y1:Y1(cut),y2:Y1(cut),style:'stroke:#c0392b','stroke-width':1.5,'stroke-dasharray':'5 4'});el('text',{x:w-mr,y:Y1(cut)-5,'text-anchor':'end'},'cut-off '+Math.round(cut)+'%');
 const line=(fn,c)=>el('path',{d:P.map((p,i)=>(i?'L':'M')+X(p.t).toFixed(1)+' '+fn(p).toFixed(1)).join(''),fill:'none',style:'stroke:'+c,'stroke-width':2,'stroke-linejoin':'round'});
 line(p=>Y1(p.soc),'var(--c3)');
 /* supply and uptime strips */
 el('text',{x:ml,y:ys-6,class:'ttl'},w<520?'Supply (top) · appliances powered (bottom)':'Supply to the house (top) and whether chosen appliances have power (bottom)');
 const strip=(y,fn)=>{let s=0;for(let i=1;i<=P.length;i++)if(i===P.length||fn(P[i])!==fn(P[s])){const a=X(P[s].t),b=X(P[Math.min(i,P.length-1)].t);el('rect',{x:a+1,y,width:Math.max(1,b-a-2),height:10,rx:2,style:'fill:'+fn(P[s])});s=i}};
 strip(ys,p=>p.src==='NEPA'?'#1f6fe5':p.src==='GEN'?'#f07c12':'var(--line)');
 strip(ys+14,p=>!p.want?'var(--line)':p.from?'var(--c3)':'#c0392b');
 el('text',{x:ml,y:y2-8,class:'ttl'},'Solar available, and what your chosen appliances use (W)');
 const st=max>2000?1000:max>800?500:max>300?200:100;for(let v=0;v<=max;v+=st)grid(Y2(v),v);
 line(p=>Y2(p.pv),'var(--c1)');line(p=>Y2(p.ess),'var(--c2)');
 const xs=w<520?21600:10800;for(let h=Math.ceil(t0/xs)*xs;h<=t0+86400;h+=xs)el('text',{x:X(h),y:H-8,'text-anchor':'middle'},(Math.floor(h/3600)%12||12)+(Math.floor(h/3600)%24<12?' am':' pm'));
 G={ml,pw,t0,y1,H,X,cur:el('line',{y1:y1,y2:y2+h2,style:'stroke:var(--ink);display:none','stroke-width':1})};
 if(hi>=0)show(hi);
}
function show(i){
 if(!G||!f)return;hi=Math.max(0,Math.min(f.pts.length-1,i));const p=f.pts[hi],x=G.X(p.t),tip=$('fcTip');
 G.cur.setAttribute('x1',x);G.cur.setAttribute('x2',x);G.cur.style.display='';
 tip.textContent='';const b=document.createElement('b');b.textContent=E.hhmm(p.t);tip.append(b);
 for(const[k,v]of[['Battery',Math.round(p.soc)+'%'],['Solar available',W(p.pv)],['Chosen appliances use',W(p.ess)],['Supply',p.src==='NEPA'?'NEPA':p.src==='GEN'?'Generator':'None'],['Appliances',!p.want?'—':p.from?'On':'Off']]){const d=document.createElement('div'),s=document.createElement('strong'),n=document.createElement('span');s.textContent=v;n.textContent=k;d.append(n,s);tip.append(d)}
 tip.style.display='block';const w=svg.clientWidth;tip.style.left=Math.min(w-180,Math.max(8,x+(x>w/2?-190:16)))+'px';tip.style.top='40px';
}
const hide=()=>{if(G)G.cur.style.display='none';$('fcTip').style.display='none';hi=-1};
svg.addEventListener('pointermove',e=>{if(!G)return;const r=svg.getBoundingClientRect();show(Math.round((e.clientX-r.left-G.ml)/G.pw*(f.pts.length-1)))});
svg.addEventListener('pointerleave',hide);svg.addEventListener('blur',hide);
svg.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show((hi<0?0:hi)+(e.key==='ArrowRight'?1:-1))}});
new ResizeObserver(()=>draw()).observe(svg);
let tm=null,key='';
const later=()=>{clearTimeout(tm);tm=setTimeout(run,500)};
A.hooks.config.push(later);
A.hooks.render.push(()=>{const S=A.S,k=[S.nepa,S.gen,S.co1,S.co2,S.inv,!!S.trip,Math.floor(S.t/3600)].join();if(k!==key){key=k;later()}});
$('fcGo').addEventListener('click',run);
run();
})();
