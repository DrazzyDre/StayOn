/* StayOn visit counting (optional). Put your GoatCounter code in config.js under analytics.goatcounter.
   No cookies. Nothing is loaded while the code is empty, on a local copy, or when the page is embedded in another page. */
(function(){
const code=String(((window.STAYON_CONFIG||{}).analytics||{}).goatcounter||'').trim().toLowerCase();
const q=[];let on=false,top=false;
try{top=window.top===window.self}catch(e){}
/* stayonTrack('plan-made') records a named event next to the page views */
window.stayonTrack=function(name){
 if(!on)return;
 const g=window.goatcounter;
 if(g&&g.count)g.count({path:name,title:name,event:true});else if(q.length<20)q.push(name);
};
if(!/^[a-z0-9][a-z0-9-]{0,62}$/.test(code)||location.protocol!=='https:'||!top)return;
on=true;
const s=document.createElement('script');s.async=true;s.src='https://gc.zgo.at/count.js';
s.setAttribute('data-goatcounter','https://'+code+'.goatcounter.com/count');
s.onload=()=>{for(const n of q.splice(0))window.stayonTrack(n)};
document.body.appendChild(s);
const f=document.querySelector('footer .wrap');
if(f){const d=document.createElement('div');d.textContent='Visits to this page are counted without cookies or personal details.';d.style.marginTop='6px';f.appendChild(d)}
})();
