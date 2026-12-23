/*!
 * Pub « Agent Estimation » — encart réutilisable
 * Céline LEVRAT · agent-estimation.fr
 *
 * Utilisation : coller cette ligne juste avant </body> dans n'importe quelle page :
 *   <script src="https://chacunsapart-app.fr/ae/pub.js" data-source="nom-de-l-appli" defer></script>
 *
 * Réglages facultatifs (attributs de la balise) :
 *   data-source  nom de l'appli qui affiche la pub (apparaît dans les stats d'agent-estimation.fr). Défaut : le nom du site.
 *   data-delay   délai avant affichage, en secondes (compté seulement quand la page est à l'écran). Défaut : 40.
 *                Laisser vide : le réglage se fait alors ici, pour toutes les applis à la fois.
 *   data-freq    "day" = 1 fois par jour (défaut) · "session" = 1 fois par visite · "always" = à chaque ouverture
 * Pour la voir tout de suite : ajouter ?pub à l'adresse de la page.
 * Une appli peut bloquer la pub à certains moments : window.aePubCan = () => false (ex. écran d'invitation).
 * La pub n'apparaît jamais pendant une saisie ni pendant que la personne touche l'écran : elle attend un moment calme.
 */
(function(){
  if(window.__aePub)return;window.__aePub=1;
  const me=document.currentScript||document.querySelector('script[src*="/ae/pub.js"]');
  const BASE='https://chacunsapart-app.fr';
  const opt=k=>me&&me.getAttribute('data-'+k);
  const SRC=(opt('source')||location.hostname.replace(/^www\./,'')||'site').replace(/[^\w.-]/g,'');
  const DELAY=Math.max(0,parseFloat(opt('delay')||'40'))*1000;
  const IDLE=5000,GIVEUP=180000;
  const FREQ=opt('freq')||'day';
  const URL_AE='https://agent-estimation.fr/?utm_source='+encodeURIComponent(SRC)+'&utm_medium=popup&utm_campaign=app';
  const B='#2B4BFF',Y='#FFD60A',K='#0B0F1F',C='#FFF7E6';
  const day=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
  const force=/[?&]pub\b/.test(location.search);
  const store=FREQ==='session'?sessionStorage:localStorage;
  const mark=FREQ==='session'?'1':day();
  function can(){
    if(force)return true;
    if(FREQ!=='always'){try{if(store.getItem('ae-pub')===mark)return false}catch(e){}}
    const ae=document.activeElement;if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)||ae&&ae.isContentEditable)return false;
    try{if(typeof window.aePubCan==='function'&&!window.aePubCan())return false}catch(e){}
    if(document.querySelector('dialog[open]'))return false;
    return true}
  const robot=`<svg class="ae-rb" viewBox="0 0 200 250" aria-hidden="true"><g class="ae-ant" style="transform-origin:100px 46px"><line x1="100" y1="46" x2="100" y2="22" stroke="${K}" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="16" r="11" fill="${Y}" stroke="${K}" stroke-width="5"/></g><rect x="22" y="76" width="20" height="38" rx="9" fill="${Y}" stroke="${K}" stroke-width="5"/><rect x="158" y="76" width="20" height="38" rx="9" fill="${Y}" stroke="${K}" stroke-width="5"/><rect x="40" y="46" width="120" height="98" rx="28" fill="${B}" stroke="${K}" stroke-width="6"/><rect x="58" y="64" width="84" height="58" rx="18" fill="${K}"/><g class="ae-eyes" style="transform-origin:100px 92px"><rect x="73" y="80" width="17" height="22" rx="8" fill="${Y}"/><rect x="110" y="80" width="17" height="22" rx="8" fill="${Y}"/></g><path d="M86 110 Q100 119 114 110" fill="none" stroke="${Y}" stroke-width="5" stroke-linecap="round"/><rect x="56" y="154" width="88" height="72" rx="22" fill="${B}" stroke="${K}" stroke-width="6"/><circle class="ae-pulse" cx="100" cy="190" r="13" fill="${Y}" stroke="${K}" stroke-width="4" style="transform-origin:100px 190px"/><rect x="22" y="164" width="34" height="16" rx="8" fill="${Y}" stroke="${K}" stroke-width="5"/><g class="ae-wave" style="transform-origin:148px 172px"><rect x="144" y="164" width="34" height="16" rx="8" fill="${Y}" stroke="${K}" stroke-width="5"/></g><rect x="70" y="226" width="22" height="16" rx="6" fill="${K}"/><rect x="108" y="226" width="22" height="16" rx="6" fill="${K}"/></svg>`;
  function show(){
    if(!can()||document.getElementById('aepop'))return;
    if(FREQ!=='always'){try{store.setItem('ae-pub',mark)}catch(e){}}
    const st=document.createElement('style');st.textContent=`
#aepop{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(11,15,31,.35);animation:aeFd .25s ease;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:${K}}
#aepop *{box-sizing:border-box}
#aepop .bx{position:relative;width:100%;max-width:380px;background:${B};border:3px solid ${K};border-radius:20px;box-shadow:5px 5px 0 ${K};padding:12px 14px 14px;animation:aeUp .45s cubic-bezier(.2,1.3,.4,1) both}
#aepop .tag{display:inline-block;background:${C};border:2px solid ${K};border-radius:999px;padding:1px 9px;font-weight:800;font-size:11px;letter-spacing:.02em}
#aepop .x{position:absolute;top:8px;right:8px;width:32px;height:32px;min-width:0;min-height:0;max-height:32px;box-shadow:none;display:flex;align-items:center;justify-content:center;border-radius:50%;border:2px solid ${K};background:#fff;color:${K};font:800 18px/1 'Plus Jakarta Sans',system-ui,sans-serif;cursor:pointer;padding:0}
#aepop .rw{display:flex;align-items:center;gap:10px;margin-top:8px}
#aepop .vis{position:relative;flex:none;width:88px;height:62px}
#aepop .ae-rb{position:absolute;left:0;bottom:-2px;width:44px;animation:aeBob 3.6s ease-in-out infinite}
#aepop .fc{position:absolute;right:0;top:0;width:54px;height:54px;border-radius:50%;overflow:hidden;border:3px solid ${K};background:${Y}}
#aepop .fc img{width:100%;height:100%;object-fit:cover;transform-origin:57% 32%;transform:translate(-7%,18%) scale(2.5);filter:brightness(1.3) contrast(1.08)}
#aepop .ttl{color:#fff;font-weight:800;font-size:17px;line-height:1.15;letter-spacing:-.02em}
#aepop .ttl span{display:inline-block;transform:rotate(-1.5deg);background:${Y};color:${K};border-radius:7px;padding:0 5px}
#aepop .sub{color:#fff;opacity:.9;font-size:12.5px;font-weight:600;margin-top:4px}
#aepop .bt{display:flex;gap:8px;margin-top:12px}
#aepop a.cta{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;border-radius:13px;background:${Y};color:${K};border:2px solid ${K};box-shadow:3px 3px 0 ${K};font-weight:800;font-size:15.5px;text-decoration:none}
#aepop a.tel{flex:none;display:flex;align-items:center;justify-content:center;width:48px;min-height:44px;border-radius:13px;background:#fff;border:2px solid ${K};box-shadow:3px 3px 0 ${K};text-decoration:none}
#aepop .ae-eyes{animation:aeBl 4.5s infinite}#aepop .ae-wave{animation:aeWv 2.2s ease-in-out infinite}#aepop .ae-ant{animation:aeAn 2.4s ease-in-out infinite}#aepop .ae-pulse{animation:aePu 1.6s ease-in-out infinite}
@font-face{font-family:'Plus Jakarta Sans';font-style:normal;font-display:swap;font-weight:200 800;src:url(${BASE}/fonts/jakarta.woff2) format('woff2')}
@keyframes aeUp{0%{opacity:0;transform:scale(.85)}100%{opacity:1;transform:none}}
@keyframes aeFd{from{opacity:0}to{opacity:1}}
@keyframes aeBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes aeBl{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes aeWv{0%,100%{transform:rotate(0)}25%{transform:rotate(-28deg)}75%{transform:rotate(14deg)}}
@keyframes aeAn{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
@keyframes aePu{0%,100%{transform:scale(1)}50%{transform:scale(1.22)}}
@media (prefers-reduced-motion:reduce){#aepop *{animation:none!important}}`;
    document.head.appendChild(st);
    const w=document.createElement('div');w.id='aepop';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','aeT');
    w.innerHTML=`<div class="bx"><button type="button" class="x" aria-label="Fermer"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="display:block"><path d="M5 5L19 19M19 5L5 19" stroke="#0B0F1F" stroke-width="3.2" stroke-linecap="round"/></svg></button>
<span class="tag">Annonce · Agent Estimation</span>
<div class="rw"><div class="vis">${robot}<span class="fc"><picture><source srcset="${BASE}/ae/celine.webp" type="image/webp"><img src="${BASE}/ae/celine.jpg" alt="Céline LEVRAT" width="480" height="480"></picture></span></div>
<div><div class="ttl" id="aeT" role="heading" aria-level="2">Quelle est la <span>valeur réelle</span> de votre bien&nbsp;?</div><div class="sub">Estimation en 2 min · Rendez-vous offert</div></div></div>
<div class="bt"><a class="cta" href="${URL_AE}" target="_blank" rel="noopener">Estimer mon bien <span aria-hidden="true">→</span></a><a class="tel" href="tel:+33603580316" aria-label="Appeler Céline au 06 03 58 03 16"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg></a></div></div>`;
    const close=()=>{w.remove();st.remove();document.removeEventListener('keydown',esc)};
    const esc=e=>{if(e.key==='Escape')close()};
    w.addEventListener('click',e=>{if(e.target===w||e.target.closest('.x,a'))setTimeout(close,0)});
    document.addEventListener('keydown',esc);
    document.body.appendChild(w);
  }
  let last=Date.now();
  ['pointerdown','keydown','scroll','touchstart','input'].forEach(ev=>addEventListener(ev,()=>{last=Date.now()},{passive:true,capture:true}));
  const go=()=>{
    if(force){setTimeout(show,800);return}
    let seen=0,wait=0;
    const t=setInterval(()=>{
      if(document.visibilityState!=='visible')return;
      if(seen<DELAY){seen+=1000;return}
      wait+=1000;
      if(document.getElementById('aepop')||wait>GIVEUP){clearInterval(t);return}
      if(Date.now()-last<IDLE)return;
      if(can()){clearInterval(t);show()}
    },1000);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
