/* StayOn feedback: thumbs up or down plus a note, sent to the address set in config.js. Nothing is sent until Send is pressed. */
(function(){
const A=App,$=id=>document.getElementById(id),cfg=(window.STAYON_CONFIG||{}),fb=cfg.feedback||{};
const up='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M2 10h4v11H2zM8 21h9.2a2 2 0 0 0 1.9-1.5l1.8-6.5A2 2 0 0 0 19 10.5h-5l.7-4.2A2 2 0 0 0 12.8 4L8 10z" fill="currentColor"/></svg>';
$('fbk').innerHTML=`<style>
.fbk{margin-top:14px;padding:12px 14px;max-width:760px}
.fbh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fbh b{font-size:15px;margin-right:auto}
.fbh button{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px;border:2px solid var(--line);background:var(--card);font-weight:700;font-size:14px;cursor:pointer;color:var(--ink)}
.fbh button[aria-pressed=true]{border-color:var(--bat);background:color-mix(in srgb,var(--bat) 12%,var(--card))}
.fbh button.dn svg{transform:rotate(180deg)}.fbh button.dn[aria-pressed=true]{border-color:#c0392b;background:color-mix(in srgb,#c0392b 10%,var(--card))}
#fbX{margin-top:10px;display:grid;gap:8px}#fbX[hidden]{display:none}
.fbk textarea,.fbk input[type=email]{font:inherit;font-size:16px;width:100%;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--bg);color:var(--ink)}
.fbr{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.fbr .ck{display:flex;gap:8px;align-items:center;font-size:14px;margin-right:auto}.fbr .ck input{width:20px;height:20px;accent-color:var(--bat)}
.fbk .hp{position:absolute;left:-9999px}
#fbS{font-weight:600;font-size:14px}#fbS:empty{display:none}#fbS{margin-top:8px}
</style>
<div class="card fbk">
 <div class="fbh" role="group" aria-label="Did this help you"><b>Did this help you?</b><button data-h="1" aria-pressed="false">${up}Yes</button><button class="dn" data-h="0" aria-pressed="false">${up}No</button></div>
 <div id="fbX" hidden>
  <textarea id="fbM" rows="2" maxlength="1500" aria-label="What should be better" placeholder="What should be better? (optional)"></textarea>
  <input type="email" id="fbE" maxlength="120" autocomplete="email" aria-label="Your email, only if you would like a reply" placeholder="Your email, if you want a reply (optional)">
  <div class="fbr"><label class="ck"><input type="checkbox" id="fbP" checked> Include my plan</label><button class="btn wzgo" id="fbGo">Send</button></div>
  <input class="hp" id="fbB" tabindex="-1" autocomplete="off" aria-hidden="true">
 </div>
 <div id="fbS" role="status" aria-live="polite"></div>
</div>`;
let helped=null,busy=false;
const say=(t,bad)=>{const s=$('fbS');s.textContent=t;s.style.color=bad?'#c0392b':''};
const open=()=>{$('fbX').hidden=false;if($('fbS').textContent.startsWith('Sent'))say('')};
const done=t=>{say(t);$('fbM').value='';$('fbX').hidden=true};
$('fbk').addEventListener('click',e=>{
 const b=e.target.closest('[data-h]');
 if(b){helped=b.dataset.h==='1';for(const x of $('fbk').querySelectorAll('[data-h]'))x.setAttribute('aria-pressed',x===b);open();return}
 if(!e.target.closest('#fbGo')||busy)return;
 const msg=$('fbM').value.trim(),mail=$('fbE').value.trim();
 if(helped===null&&!msg){say('Tap Yes or No, or write a note first.',true);return}
 if($('fbB').value)return;                                   /* a filled hidden field means a robot */
 const plan=$('fbP').checked&&A.planSummary?A.planSummary():'';
 const verdict=helped===null?'no verdict':helped?'it helped':'it did not help';
 const text=`Verdict: ${verdict}\n\n${msg||'(no note)'}${mail?'\n\nReply to: '+mail:''}${plan?'\n\n----\n'+plan:''}`;
 if(fb.endpoint){
  busy=true;say('Sending…');
  fetch(fb.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(Object.assign({subject:'StayOn feedback: '+verdict,from_name:'StayOn feedback',verdict,message:text,email:mail||undefined},fb.fields||{}))})
   .then(r=>r.json().catch(()=>({})).then(j=>{busy=false;if(!r.ok||j.success===false)throw 0;done('Sent. Thank you.');window.stayonTrack&&window.stayonTrack(helped===false?'feedback-not-helped':'feedback-helped')}))
   .catch(()=>{busy=false;say('It could not be sent just now. Please try again in a moment.',true)});
 }else if(fb.email){
  const a=document.createElement('a');a.href='mailto:'+fb.email+'?subject='+encodeURIComponent('StayOn feedback: '+verdict)+'&body='+encodeURIComponent(text);a.click();
  say('Your email app should open with the message ready to send. If it does not, write to '+fb.email+'.');
 }else say('Feedback is not connected on this copy yet.',true);
});
if(cfg.credit){const f=document.querySelector('footer .wrap'),s=document.createElement('div');s.textContent=String(cfg.credit).slice(0,160);s.style.marginTop='6px';f.append(s)}
const fl=document.createElement('button');fl.className='btn';fl.textContent='Give feedback';fl.style.marginTop='12px';
fl.addEventListener('click',()=>{A.go('plan');open();setTimeout(()=>$('fbk').scrollIntoView({behavior:'smooth',block:'center'}),50)});
document.querySelector('footer .wrap').append(document.createElement('br'),fl);
})();
