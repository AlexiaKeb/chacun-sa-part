import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {getFirestore,doc,getDoc,setDoc,updateDoc,deleteDoc,collection,onSnapshot,increment} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import {getAuth,signInAnonymously,onAuthStateChanged,sendSignInLinkToEmail,isSignInWithEmailLink,signInWithEmailLink,linkWithCredential,EmailAuthProvider} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
const ARR={h:location.hash,q:location.search,r:(document.referrer||'').toLowerCase(),ua:navigator.userAgent};
if(/[?&]u=/.test(location.search))history.replaceState(null,'',location.pathname+location.hash);

const $=i=>document.getElementById(i);
const eur=n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rid=(n=8)=>{const a=crypto.getRandomValues(new Uint8Array(n));return Array.from(a,b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('')};
const fp=v=>String(v).replace('.',',');
const pad=n=>String(n).padStart(2,'0');
const today=(o=0)=>{const d=new Date();d.setDate(d.getDate()+o);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const PAL=['#12b886','#7950f2','#4c6ef5','#fd7e14','#e64980','#15aabf','#fab005','#495057'];
const GCOL=['#ff6b6b','#12b886','#4c6ef5','#7950f2','#fd7e14','#1b1f3b'];
const ini=n=>String(n).trim().split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase();
const P=(n,p)=>({id:rid(),name:n,parts:p});

// Ce téléphone : groupes rejoints et prénom choisi dans chacun
const LS='bande-v1';
let local;try{local=JSON.parse(localStorage.getItem(LS))}catch(e){}
if(!local||!local.groups)local={groups:{}};if(!local.arch||typeof local.arch!=='object')local.arch={};
const START_HREF=location.href;
const saveLS=()=>{try{localStorage.setItem(LS,JSON.stringify(local))}catch(e){}};
const saveLocal=()=>{saveLS();syncUser()};
let AUTH=null,USUB=null;

const cfg=window.FIREBASE_CONFIG;
let fs=null,ME=null,GROUPS={},MISSING={},EXP={},ITEMS={},SUBS={},gid=null,tab='ops',F=null,PH;

const toast=t=>{const d=$('toast');d.textContent=t;d.hidden=false;d.scrollIntoView({block:'start'});clearTimeout(d._t);d._t=setTimeout(()=>d.hidden=true,6000)};
const W=p=>p.catch(e=>{console.error(e);toast('Enregistrement impossible. Vérifiez votre connexion internet et réessayez.')});
const G=()=>GROUPS[gid];const NPW={};
const myPid=g=>{const l=local.groups[g.id];if(l&&g.people.some(p=>p.id===l))return l;return Object.keys(g.claims||{}).find(k=>g.claims[k]===ME&&g.people.some(p=>p.id===k))};
const nm=(g,id)=>(g.people.find(p=>p.id===id)||{name:'?'}).name;
const col=(g,id)=>PAL[Math.max(0,g.people.findIndex(p=>p.id===id))%PAL.length];
let PROFILES={},PPH;
const uidOf=(g,pid)=>(g.claims||{})[pid];
const PT=p=>typeof p.parts==='number'&&p.parts>=0?p.parts:1;
const profOf=(g,pid)=>PROFILES[pid===myPid(g)?ME:uidOf(g,pid)]||null;
const okW=s=>typeof s==='string'&&/^[+0-9 .]{6,20}$/.test(s.trim());
const weroOf=(g,pid)=>{const p=profOf(g,pid);return p&&okW(p.wero)?p.wero.trim():''};
const weroLines=(g,tr)=>{const L=[...new Set(tr.map(t=>t.t))].filter(id=>weroOf(g,id)).map(id=>`- ${nm(g,id)} : ${weroOf(g,id)}`);return L.length?'\n\nPour rembourser par Wero :\n'+L.join('\n'):''};
const ALLG=()=>list();
function debtsSheet(kind){const rows=[];ALLG().forEach(g=>{const me=myPid(g);if(!me)return;calc(g).tr.forEach(t=>{if(kind==='due'?t.t===me:t.f===me)rows.push({g,t})})});
  const tot=rows.reduce((s,r)=>s+r.t.c,0)/100;
  sheet(`<h1 class="P" style="font-size:24px;text-align:center">${kind==='due'?'On vous doit':'Vous devez'}</h1><p style="text-align:center" class="mute">Total : ${eur(tot)}</p>`+(rows.length?rows.map(({g,t})=>{const o=kind==='due'?t.f:t.t;return `<button class="op" data-go="${esc(g.id)}"><div class="row">${av(g,o)}<div class="grow"><b>${kind==='due'?esc(nm(g,t.f))+' vous doit':'Vous devez à '+esc(nm(g,t.t))}</b><div class="mute">${esc(g.name)} ›</div></div><span class="amt">${eur(t.c/100)}</span></div></button>`}).join(''):`<p class="mute" style="text-align:center;padding:16px 0">${kind==='due'?'Personne ne vous doit rien.':'Vous ne devez rien à personne.'}</p>`))}

function syncUser(){if(!fs||!ME)return;const g={};for(const k in local.groups)g[k]=local.groups[k]||null;const ar={};for(const k in local.arch)if(local.arch[k])ar[k]=true;W(setDoc(doc(fs,'users',ME),{groups:g,arch:ar,at:Date.now()},{mergeFields:['groups','arch','at']}))}
function watchUser(uid){if(USUB)USUB();USUB=onSnapshot(doc(fs,'users',uid),s=>{const g=(s.exists()&&s.data().groups)||{};let add=false,push=false;
  for(const k in g)if(/^[a-z0-9]{10,40}$/.test(k)&&!(k in local.groups)){local.groups[k]=typeof g[k]==='string'?g[k]:null;add=true}
  for(const k in local.groups)if(!(k in g)||(local.groups[k]||null)!==(g[k]||null))push=true;
  {const sa=s.exists()&&s.data().arch;if(sa&&typeof sa==='object'){const na={};for(const k in sa)if(sa[k]===true)na[k]=true;if(JSON.stringify(na)!==JSON.stringify(local.arch)){local.arch=na;saveLS();if(!add)render()}}else if(Object.keys(local.arch).length)push=true}
  if(add){saveLS();Object.keys(local.groups).forEach(watch);render()}if(push)syncUser()},e=>console.error(e))}
let PENDING_LINK=null,ARCH_OPEN=false;
document.addEventListener('toggle',e=>{if(e.target.id==='archv'){ARCH_OPEN=e.target.open;const sp=e.target.querySelector('summary .mute');if(sp)sp.textContent=ARCH_OPEN?'Masquer':'Afficher'}},true);
function shareApp(){const url='https://chacunsapart-app.fr/?utm_source=app_share',txt='Je te conseille Chacun sa part : l\'appli gratuite pour faire les comptes entre amis (et savoir qui amène quoi). Pas de compte à créer 👉 '+url,enc=encodeURIComponent(txt);
  sheet(`<h1 class="P" style="font-size:24px;text-align:center">Faire découvrir l'appli</h1><p class="mute" style="text-align:center">Envoyez Chacun sa part à vos amis, votre famille, vos collègues…</p>
  <a href="https://wa.me/?text=${enc}" target="_blank" rel="noopener" class="go" style="display:flex;align-items:center;justify-content:center;text-decoration:none;min-height:52px;margin-top:14px">Envoyer sur WhatsApp</a>
  <a href="sms:?&body=${enc}" style="display:flex;align-items:center;justify-content:center;text-decoration:none;border-radius:12px;min-height:52px;margin-top:8px;background:var(--soft);color:var(--green);font-weight:500">Envoyer par SMS</a>
  <div style="display:flex;gap:8px;margin-top:8px"><button id="sashare" style="flex:1;background:var(--soft);color:var(--green)">Autre…</button><button id="sacopy" style="flex:1;background:var(--soft);color:var(--green)">Copier le lien</button></div>`);
  $('sashare').onclick=async()=>{try{await navigator.share({title:'Chacun sa part',text:txt.replace(' 👉 '+url,''),url})}catch(e){}};
  $('sacopy').onclick=async()=>{try{await navigator.clipboard.writeText(txt);toast('Lien copié !')}catch(e){toast(url)}}}
async function finishEmailLink(href){const pasted=!!href;href=href||START_HREF;if(!isSignInWithEmailLink(AUTH,href)){if(pasted)toast('Ce n\'est pas un lien de connexion valide. Copiez bien le lien reçu par e-mail.');return false}if(!pasted)history.replaceState(null,'',location.pathname+location.hash);
  const email=local.pendingEmail;if(email)return completeLink(email,href);
  PENDING_LINK=href;sheet(`<h1 class="P" style="font-size:24px;text-align:center">Confirmez votre e-mail</h1><p class="mute" style="text-align:center">Pour votre sécurité, indiquez l'adresse à laquelle vous avez reçu le lien. Votre téléphone vous la propose au-dessus du clavier.</p><form id="cef"><input id="cem" type="email" inputmode="email" autocomplete="email" required placeholder="votre@email.fr" aria-label="Adresse e-mail"><p id="cemm" style="color:var(--red)"></p><button class="go">Retrouver mes événements</button></form>`);setTimeout(()=>{try{$('cem').focus()}catch(e){}},300);return null}
async function completeLink(email,href){
  try{const cur=AUTH.currentUser,oldUid=cur&&cur.uid,oldP={...(PROFILES[oldUid]||{})};
    if(cur&&cur.isAnonymous){try{await linkWithCredential(cur,EmailAuthProvider.credentialWithLink(email,href))}catch(e){if(['auth/email-already-in-use','auth/credential-already-in-use','auth/provider-already-linked'].includes(e.code))await signInWithEmailLink(AUTH,email,href);else throw e}}
    else await signInWithEmailLink(AUTH,email,href);
    const nu=AUTH.currentUser&&AUTH.currentUser.uid;
    if(nu&&nu!==oldUid){try{const snap=await getDoc(doc(fs,'profiles',nu)),np=snap.exists()?snap.data():{},add={};
      ['name','photo','wero'].forEach(k=>{if(oldP[k]&&!np[k])add[k]=oldP[k]});if(Object.keys(add).length)await setDoc(doc(fs,'profiles',nu),{...add,at:Date.now()},{merge:true})}catch(e){console.error(e)}
      saveLocal()}
    delete local.pendingEmail;saveLS();toast('C\'est bon : vos événements sont sauvegardés et retrouvés avec '+email+'.');return true}
  catch(e){console.error(e);if(e.code==='auth/invalid-email'){toast('Cette adresse ne correspond pas au lien reçu. Vérifiez-la.');return false}toast('Ce lien a expiré ou a déjà servi. Redemandez-en un depuis Mon profil.');return false}}
const backupHtml=()=>{const m=AUTH&&AUTH.currentUser&&AUTH.currentUser.email;return '<h3>Retrouver mes événements</h3>'+(m?`<p class="mute">Sauvegardé avec <b>${esc(m)}</b>. Sur un autre téléphone, entrez cette adresse dans Mon profil pour tout retrouver.</p>`:`<p class="mute">Pour retrouver vos événements sur un autre téléphone, recevez un lien par e-mail. Pas de mot de passe.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="sem" type="email" inputmode="email" autocomplete="email" placeholder="votre@email.fr" style="flex:2 1 12em" aria-label="Adresse e-mail"><button type="button" class="go" id="sendlink" style="width:auto;flex:1 1 8em">Recevoir le lien</button></div><p id="semm" class="mute"></p><details style="margin-top:6px"><summary class="mute" style="cursor:pointer">Le lien s'ouvre dans un autre navigateur ?</summary><p class="mute">Dans l'e-mail, appuyez longuement sur le lien, choisissez « Copier », puis collez-le ici :</p><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="plk" placeholder="Collez le lien ici" style="flex:2 1 12em" aria-label="Lien reçu par e-mail"><button type="button" class="go" id="uselink" style="width:auto;flex:1 1 6em">Valider</button></div></details>`)};
function joinSheet(){sheet(`<h1 class="P" style="font-size:24px;text-align:center">Rejoindre un événement</h1><p class="mute">Dans le message reçu (WhatsApp, SMS…), appuyez longuement sur le lien d'invitation, choisissez « Copier », puis collez-le ici.</p><input id="jlk" placeholder="Collez le lien d'invitation" aria-label="Lien d'invitation"><div style="display:flex;gap:8px;margin-top:10px"><button type="button" id="jpaste" style="flex:1;background:var(--soft);color:var(--green)">Coller</button><button type="button" class="go" id="jgo" style="flex:2">Rejoindre</button></div><p id="jmsg" class="mute"></p>`)}
function joinLink(v){const m=String(v).match(/#g=([a-z0-9]{10,40})/)||String(v).trim().match(/^([a-z0-9]{10,40})$/);if(!m)return false;const id=m[1];if(!(id in local.groups)){local.groups[id]=null;saveLocal()}gid=id;tab='ops';if(fs&&ME)watch(id);return true}
function profileSheet(){const P=PROFILES[ME]||{};PPH=P.photo;
  sheet(`<h1 class="P" style="font-size:24px;text-align:center">Mon profil</h1><p class="mute" style="text-align:center">Votre photo et votre prénom apparaissent dans tous vos événements.</p>
  <label class="avp" style="width:112px;margin:12px auto;position:relative" aria-label="Choisir ma photo"><span id="pprev" class="av" style="width:112px;height:112px;font-size:36px;${okAv(PPH)?`background:#ddd url('${PPH}') center/cover`:'background:var(--green)'}">${okAv(PPH)?'':esc(ini(P.name||myName()||'?'))}</span><input type="file" accept="image/*" id="pph" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden"></label>
  <p class="mute" style="text-align:center;margin-top:0">Touchez le rond pour choisir une photo</p>
  <form id="prf"><label for="pnm">Prénom</label><input id="pnm" maxlength="40" required value="${esc(P.name||myName())}" placeholder="Ex. Céline"><label for="pwe">Numéro de téléphone Wero (facultatif)</label><input id="pwe" inputmode="tel" placeholder="06 12 34 56 78" value="${okW(P.wero)?esc(P.wero):''}"><p class="mute" style="margin:4px 0 0">Il apparaîtra dans les rappels pour qu'on puisse vous rembourser facilement.</p>${backupHtml()}<button class="go" style="margin-top:14px">Enregistrer</button>${okAv(PPH)?'<button type="button" id="pdel" style="width:100%;margin-top:8px;color:var(--red)">Retirer la photo</button>':''}</form>${STANDALONE()?'':'<button type="button" class="link" data-inst="1" style="display:block;margin:16px auto 0">📲 Mettre l\'appli sur l\'écran d\'accueil</button>'}<p style="text-align:center;margin-top:18px"><a href="/presentation/" target="_blank" rel="noopener" style="color:var(--green);font-weight:600">À propos de l\'appli</a> · <a href="mailto:contact@chacunsapart-app.fr?subject=CHACUN%20SA%20PART%20-%20Demande%20d%E2%80%99informations" style="color:var(--green);font-weight:600">Nous contacter</a></p><p class="mute" style="text-align:center;margin-top:6px"><a href="/mentions-legales/" target="_blank" rel="noopener" style="color:inherit">Mentions légales</a> · <a href="/confidentialite/" target="_blank" rel="noopener" style="color:inherit">Confidentialité</a> · <a href="/cgu/" target="_blank" rel="noopener" style="color:inherit">CGU</a></p>`)}
function whoBtn(){const P=PROFILES[ME]||{},n=P.name||myName();$('who').innerHTML=(okAv(P.photo)?`<span class="av" style="width:36px;height:36px;background:#ddd url('${P.photo}') center/cover"></span>`:`<span class="av" style="width:36px;height:36px;font-size:13px;background:var(--green)">${esc(ini(n||'?'))}</span>`)+esc(n||'Mon profil')}
const okRc=u=>typeof u==='string'&&u.length<900000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u);
const rcPrev=()=>F&&okRc(F.receipt)?`<img src="${F.receipt}" alt="Photo du ticket" style="width:100%;max-height:240px;object-fit:contain;border-radius:12px;background:var(--bg);margin-top:6px"><button type="button" id="rcdel" style="color:var(--red);padding:0">Retirer la photo</button>`:'';
const TPL={'Raclette':['Fromage à raclette','Pommes de terre','Charcuterie','Cornichons et oignons','Salade','Pain','Vin blanc','Dessert'],
 'Barbecue':['Viandes et saucisses','Pain','Salades','Chips','Sauces','Boissons','Charbon','Dessert'],
 'Apéro':['Chips et biscuits apéro','Légumes et dips','Charcuterie','Fromage','Bières','Vin','Softs','Glaçons'],
 'Repas de Noël':['Apéritif','Entrée','Plat','Fromage','Bûche','Champagne','Vin','Pain'],
 'Pique-nique':['Sandwichs','Salade composée','Fruits','Gâteau','Boissons','Gobelets et serviettes','Nappe']};
const DEFCATS=['Apéro','Entrée','Plat','Accompagnement','Fromage','Dessert','Boisson','Pain','Matériel'];
const CATS=g=>Array.isArray(g.cats)?g.cats.filter(c=>typeof c==='string'&&c):DEFCATS;
const TPLCAT={'Fromage à raclette':'Plat','Pommes de terre':'Accompagnement','Charcuterie':'Plat','Cornichons et oignons':'Accompagnement','Salade':'Accompagnement','Pain':'Pain','Vin blanc':'Boisson','Dessert':'Dessert','Viandes et saucisses':'Plat','Salades':'Accompagnement','Chips':'Apéro','Sauces':'Accompagnement','Boissons':'Boisson','Charbon':'Matériel','Chips et biscuits apéro':'Apéro','Légumes et dips':'Apéro','Fromage':'Fromage','Bières':'Boisson','Vin':'Boisson','Softs':'Boisson','Glaçons':'Boisson','Apéritif':'Apéro','Entrée':'Entrée','Plat':'Plat','Bûche':'Dessert','Champagne':'Boisson','Sandwichs':'Plat','Salade composée':'Entrée','Fruits':'Dessert','Gâteau':'Dessert','Gobelets et serviettes':'Matériel','Nappe':'Matériel'};
let LASTCAT='';
function itemCatSheet(id){const g=G(),i=(ITEMS[g.id]||[]).find(x=>x.id===id);if(!i)return;sheet(`<h1 class="P" style="font-size:24px;text-align:center">Catégorie de « ${esc(i.label)} »</h1><div class="tg" style="justify-content:center;margin-top:12px">${CATS(g).map(c=>`<button type="button" data-setcat="${esc(id)}|${esc(c)}" aria-pressed="${i.cat===c}">${esc(c)}</button>`).join('')}<button type="button" data-setcat="${esc(id)}|" aria-pressed="${!CATS(g).includes(i.cat)}">Sans catégorie</button></div><button type="button" class="link" data-catm="1" style="display:block;margin:16px auto 0">Gérer les catégories</button>`)}
function catSheet(){const g=G(),c=CATS(g);sheet(`<h1 class="P" style="font-size:24px;text-align:center">Catégories</h1><p class="mute" style="text-align:center">Elles servent à ranger ce que chacun apporte.</p>${c.map(x=>`<div class="row"><span class="grow">${esc(x)}</span><button class="x" data-catx="${esc(x)}" aria-label="Supprimer ${esc(x)}">✕</button></div>`).join('')||'<p class="mute">Aucune catégorie.</p>'}<form id="catf" style="display:flex;gap:8px;margin-top:14px"><input id="catn" maxlength="30" placeholder="Nouvelle catégorie" required><button class="go" style="width:auto;flex:none">Ajouter</button></form><button type="button" class="link" data-catreset="1" style="margin-top:14px">Remettre les catégories par défaut</button>`)}
const tplRow=o=>`<details${o?' open':''} style="margin-top:14px;background:#f4f0ff;border:1px solid #e4dafe;border-radius:14px;padding:12px 14px"><summary style="cursor:pointer;font-size:15px;color:var(--green);list-style:none;font-weight:700">💡 Besoin d'idées ? Listes toutes prêtes <span style="float:right">⌄</span></summary><div class="mute" style="font-size:13px;margin:6px 0 8px">Touchez une liste pour ajouter tous ses articles d'un coup.</div><div class="tg">${Object.keys(TPL).map(k=>`<button type="button" data-tpl="${esc(k)}">${esc(k)}</button>`).join('')}</div></details>`;
const okD=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s),okT=s=>typeof s==='string'&&/^\d{2}:\d{2}$/.test(s);
const whenText=g=>{let t='';if(okD(g.when)){const [y,m,d]=g.when.split('-').map(Number);t=new Date(y,m-1,d).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})}if(okT(g.time))t+=(t?' à ':'')+g.time.replace(':','h');return [t,typeof g.place==='string'?g.place:''].filter(Boolean).join(' · ')};
const okAv=u=>typeof u==='string'&&u.length<60000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u);
function shrinkAv(file){return new Promise((ok,ko)=>{const im=new Image();im.onerror=ko;im.onload=()=>{const s=Math.min(im.width,im.height),cv=document.createElement('canvas');cv.width=cv.height=160;cv.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,160,160);ok(cv.toDataURL('image/jpeg',.72))};im.src=URL.createObjectURL(file)})}
const av=(g,id)=>{const p=g.people.find(x=>x.id===id),pr=profOf(g,id),ph=pr&&okAv(pr.photo)?pr.photo:p&&okAv(p.photo)?p.photo:'';return ph?`<span class="av" style="background:#ddd url('${ph}') center/cover"></span>`:`<span class="av" style="background:${col(g,id)}">${esc(ini(nm(g,id)))}</span>`};
const who=(g,id)=>id===myPid(g)?nm(g,id)+' (moi)':nm(g,id);
const okPh=u=>typeof u==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u)?u:'';
const PIEW=encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M46,54 L80.6,34 A40,40 0 1,1 46,14 Z" fill="#fff" fill-opacity=".22"/><path d="M53,47 L53,7 A40,40 0 0,1 87.6,27 Z" fill="#ff5ca8" fill-opacity=".75"/></svg>');
const ban=(c,ph,dark)=>(ph=okPh(ph))?`background:linear-gradient(rgba(0,0,0,${dark?.38:0}),rgba(0,0,0,${dark?.22:0}) 45%,rgba(0,0,0,${dark?.62:0})),url('${ph}') center/cover`:`background:url('data:image/svg+xml,${PIEW}') right -26px bottom -40px/170px 170px no-repeat,linear-gradient(160deg,${/^#[0-9a-f]{6}$/i.test(c)?c:'#12b886'},#1b1f3b)`;
function shrink(file){return new Promise((ok,ko)=>{const im=new Image();im.onerror=ko;im.onload=()=>{const s=Math.min(1,900/im.width),cv=document.createElement('canvas');cv.width=im.width*s;cv.height=im.height*s;cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);let q=.7,u=cv.toDataURL('image/jpeg',q);while(u.length>600000&&q>.3){q-=.1;u=cv.toDataURL('image/jpeg',q)}ok(u)};im.src=URL.createObjectURL(file)})}

// Remboursements : le moins de virements possible.
// On cherche le plus grand nombre de petits groupes qui s'équilibrent entre eux (somme nulle) ;
// chaque groupe de k personnes se règle en k-1 virements.
function settle(net){
  const L=Object.entries(net).map(([id,v])=>({id,v,c:Math.round(v*100)}));
  let r=L.reduce((s,x)=>s+x.c,0);if(r&&L.length){const R=L.map(x=>({x,f:x.v*100-x.c})).sort((a,b)=>r>0?a.f-b.f:b.f-a.f);for(let k=0;r&&k<R.length*3;k++){const e=R[k%R.length].x,d=r>0?1:-1;e.c-=d;r-=d}}
  const B=L.filter(x=>x.c).map(({id,c})=>({id,c})),n=B.length,tr=[];
  const chain=(db,cr)=>{const D=db.map(x=>({...x})),C=cr.map(x=>({...x})),o=[];for(let i=0,j=0;i<D.length&&j<C.length;){const m=Math.min(D[i].c,C[j].c);if(m)o.push({f:D[i].id,t:C[j].id,c:m});D[i].c-=m;C[j].c-=m;if(!D[i].c)i++;if(!C[j].c)j++}return o};
  const score=o=>{let s=0,mn=1e12;for(const x of o){if(x.c<200)s+=1e6;else if(x.c<500)s+=1e3;if(x.c<mn)mn=x.c}return o.length*1e9+s-Math.min(mn,1e5)/1e5};
  const perms=a=>a.length<=1?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
  const pay=G=>{const cr=G.filter(x=>x.c>0).map(x=>({...x})).sort((a,b)=>b.c-a.c||(a.id<b.id?-1:1)),db=G.filter(x=>x.c<0).map(x=>({id:x.id,c:-x.c})).sort((a,b)=>b.c-a.c||(a.id<b.id?-1:1));
    let best=chain(db,cr),bs=score(best);const f=n=>{let r=1;for(let k=2;k<=n;k++)r*=k;return r};
    const tryo=(d,c)=>{const o=chain(d,c),s=score(o);if(s<bs-1e-9){best=o;bs=s}};
    if(f(db.length)*f(cr.length)<=5040){const PD=perms(db),PC=perms(cr);for(const d of PD)for(const c of PC)tryo(d,c)}
    else{let sd=12345;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,sh=a=>{const b=a.slice();for(let k=b.length-1;k>0;k--){const r=Math.floor(rnd()*(k+1));[b[k],b[r]]=[b[r],b[k]]}return b};for(let k=0;k<3000;k++)tryo(sh(db),sh(cr))}
    tr.push(...best)};
  if(!n)return tr;if(n>16){pay(B);return tr}
  const N=1<<n,sum=new Int32Array(N),dp=new Int8Array(N);
  for(let m=1;m<N;m++){const i=31-Math.clz32(m&-m);sum[m]=sum[m&(m-1)]+B[i].c;let best=0;for(let k=0;k<n;k++)if(m>>k&1){const v=dp[m^(1<<k)];if(v>best)best=v}dp[m]=best+(sum[m]===0?1:0)}
  const seq=[];for(let m=N-1;m;){const z=sum[m]===0?1:0;for(let k=0;k<n;k++)if(m>>k&1&&dp[m^(1<<k)]+z===dp[m]){seq.push(k);m^=1<<k;break}}
  seq.reverse();let grp=[],acc=0;for(const k of seq){grp.push(B[k]);acc+=B[k].c;if(acc===0){pay(grp);grp=[]}}if(grp.length)pay(grp);
  return tr}
function calc(g){
  const net={},paid={},cost={};g.people.forEach(p=>{net[p.id]=0;paid[p.id]=0;cost[p.id]=0});
  let total=0;
  (EXP[g.id]||[]).forEach(e=>{const sh=e.shares||{},ids=Object.keys(sh).filter(i=>i in net&&sh[i]>0),t=ids.reduce((s,i)=>s+sh[i],0),a=+e.amount||0;
    if(!t||!(e.payer in net))return;net[e.payer]+=a;
    ids.forEach(i=>{const v=a*sh[i]/t;net[i]-=v;if(!e.rmb)cost[i]+=v});
    if(!e.rmb){paid[e.payer]+=a;total+=a}});
  return {tr:settle(net),paid,cost,total};
}
const mine=g=>{const me=myPid(g),{tr}=calc(g);let owe=0,due=0;tr.forEach(t=>{if(t.f===me)owe+=t.c;if(t.t===me)due+=t.c});return {owe:owe/100,due:due/100,me}};
const gKey=g=>{if(okD(g.when))return g.when+'T'+(okT(g.time)?g.time:'99:99');const t=+g.at||0;if(!t)return '0000';const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'T99:99'};
const list=()=>Object.values(GROUPS).sort((a,b)=>gKey(b).localeCompare(gKey(a))||(b.at||0)-(a.at||0));

const STANDALONE=()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches}catch(e){return false}};
const IOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const INAPP=/FBAN|FBAV|Instagram|WhatsApp|Line\/|Snapchat|GSA\//i.test(navigator.userAgent);
let BIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e;render()});
const instOff=()=>{try{return localStorage.getItem('csp-inst-off')==='1'}catch(e){return false}};
const instBanner=()=>STANDALONE()||instOff()?'':`<div class="card" style="display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;margin:16px 0 0;background:#f4f0ff;border:1px solid #e4dafe"><span style="font-size:22px">📲</span><button type="button" data-inst="1" style="flex:1;text-align:left;padding:0;background:none;color:var(--ink);font-size:15px;min-height:40px"><b>Gardez l'appli à portée de main</b><br><span style="color:var(--green);font-size:14px">Voir comment l'ajouter sur l'écran d'accueil ›</span></button><button type="button" class="x" data-instoff="1" aria-label="Masquer">✕</button></div>`;
function instSheet(){const st=(n,t)=>`<div style="display:flex;gap:12px;align-items:flex-start;margin:10px 0"><span style="flex:none;width:28px;height:28px;border-radius:50%;background:var(--green);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px">${n}</span><span style="padding-top:3px">${t}</span></div>`;
  const ios=`<h3>Sur iPhone</h3>${INAPP?st('!','Vous êtes dans WhatsApp ou une autre appli : touchez ••• ou l\'icône de boussole, puis <b>Ouvrir dans Safari</b>.'):''}${st(1,'Ouvrez <b>chacunsapart-app.fr</b> dans <b>Safari</b>.')}${st(2,'Touchez le bouton <b>Partager</b> <span style="font-size:18px">⬆️</span> (en bas, ou en haut à côté de l\'adresse).')}${st(3,'Faites défiler et touchez <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b>.')}`;
  const and=`<h3>Sur Android</h3>${BIP?'<button class="go" data-instgo="1" style="margin:10px 0">Installer l\'appli</button>':''}${st(1,'Ouvrez <b>chacunsapart-app.fr</b> dans <b>Chrome</b>.')}${st(2,'Touchez le menu <b>⋮</b> en haut à droite.')}${st(3,'Touchez <b>Ajouter à l\'écran d\'accueil</b> (ou <b>Installer l\'application</b>), puis confirmez.')}`;
  sheet(`<h1 class="P" style="font-size:24px;text-align:center">L'appli sur votre écran d'accueil</h1><p class="mute" style="text-align:center">Une icône comme une vraie appli, toujours à portée de main. Gratuit et sans téléchargement.</p>${IOS?ios+and:and+ios}<p class="mute" style="margin-top:14px">Ensuite, ouvrez toujours l\'appli depuis cette icône. Sur iPhone, si un événement n\'y apparaît pas, copiez son lien d\'invitation et collez-le dans « Rejoindre un événement avec un lien ».</p>`)}
// Statistiques anonymes pour l'administratrice : dernière visite par compte, visites par jour (1 par appareil et par jour)
function isAdmDev(){try{if(/[?&]nostat\b/.test(location.search))localStorage.setItem('csp-adm','1');if(localStorage.getItem('csp-adm')==='1')return true}catch(e){}const u=AUTH&&AUTH.currentUser;return !!(u&&u.email&&u.email.toLowerCase()==='ce.levrat@gmail.com')}
function srcOf(){const u=(new URLSearchParams(ARR.q).get('utm_source')||'').toLowerCase(),r=ARR.r,ua=ARR.ua;
  if(/[#&]g=/.test(ARR.h))return 'invite';
  if(u){if(/share|ami/.test(u))return 'invite';if(/insta|^ig/.test(u))return 'insta';if(/face|^fb/.test(u))return 'fb';if(/whats|^wa/.test(u))return 'wa';if(/google/.test(u))return 'google';return 'other'}
  if(/Instagram/i.test(ua)||r.includes('instagram'))return 'insta';
  if(/FBAN|FBAV|FB_IAB/i.test(ua)||/facebook\.|\/\/(l\.|m\.)?fb\.|fb\.me/.test(r))return 'fb';
  if(/WhatsApp/i.test(ua)||r.includes('whatsapp'))return 'wa';
  if(/google\.|bing\.|qwant\.|duckduckgo\.|ecosia\.|yahoo\./.test(r))return 'google';
  if(r.includes('/presentation'))return 'site';
  if(r&&!r.includes(location.host))return 'other';
  return STANDALONE()?'app':'direct'}
function ping(){try{if(isAdmDev()){setDoc(doc(fs,'users',ME),{adm:true,seen:0,first:0},{merge:true}).catch(()=>{});return}const t=today(),o={seen:Date.now()};let f=null,dd=null;try{f=localStorage.getItem('csp-f');dd=localStorage.getItem('csp-day')}catch(e){}
  const src=srcOf(),isNew=!f;
  if(isNew){o.first=Date.now();o.src=src;try{localStorage.setItem('csp-f','1')}catch(e){}}
  if(dd!==t)o.days=increment(1);
  setDoc(doc(fs,'users',ME),o,{merge:true}).catch(()=>{});
  if(dd!==t){const I=increment(1),dev=/android/i.test(ARR.ua)?'and':IOS?'ios':'desk',s={v:I,['s_'+src]:I,['d_'+dev]:I,['m_'+(STANDALONE()?'app':'web')]:I,['h_'+String(new Date().getHours()).padStart(2,'0')]:I};
    if(isNew){s.n=I;s['ns_'+src]=I}else s.r=I;
    setDoc(doc(fs,'stats',t),s,{merge:true}).then(()=>{try{localStorage.setItem('csp-day',t)}catch(e){}}).catch(()=>{})}}catch(e){console.error(e)}}
function render(){if(!$('ov').hidden)return;gid&&G()?group():home()}
function home(){
  $('home').hidden=false;whoBtn();$('group').hidden=true;$('fab').hidden=!fs;$('fab').setAttribute('aria-label','Nouveau groupe');
  let o=0,d=0;list().forEach(g=>{const m=mine(g);o+=m.owe;d+=m.due});
  $('hOwe').textContent=eur(o);$('hDue').textContent=eur(d);
  if(!fs)return;
  const waiting=Object.keys(local.groups).filter(k=>!GROUPS[k]&&!MISSING[k]).length;
  const noProf=ME&&PLOAD[ME]&&!(PROFILES[ME]&&(PROFILES[ME].name||PROFILES[ME].photo));
  $('welcome').innerHTML=(noProf?`<div class="card" style="padding:16px 18px;margin:16px 0 0"><b class="P">Bienvenue !</b><p class="mute" style="margin:4px 0 10px">Créez votre profil (prénom, photo, Wero). Vous l'avez déjà créé sur un autre téléphone ou dans un autre navigateur ? Retrouvez-le avec votre e-mail dans Mon profil.</p><button class="go" id="who2">Mon profil</button></div>`:'')+instBanner();
  const isA=g=>!!local.arch[g.id],act=list().filter(g=>!isA(g)),arc=list().filter(isA);
  const card=g=>{const m=mine(g),s=KIND(g)==='amene'&&!g.share?itemsLine(g):!m.me?'<span class="mute">Touchez pour dire qui vous êtes</span>':m.due?`On vous doit <span class="pill">${eur(m.due)}</span>`:m.owe?`Vous devez <span class="pill">${eur(m.owe)}</span>`:'Vous êtes quitte';
    return `<button class="card gc" data-open="${esc(g.id)}"><div class="ban" style="${ban(g.color,g.photo)}"><span class="badge">${g.people.length} participant${g.people.length>1?'s':''}</span><span class="kb kb-${KIND(g)}">${{comptes:'Qui doit quoi ?',amene:'Qui amène quoi ?'}[KIND(g)]}</span>${g.closed?'<span class="kb" style="top:auto;bottom:12px;background:#1b1838">Terminé</span>':''}</div>
    <div style="padding:16px 20px;display:flex;align-items:center"><div class="grow"><div class="P" style="font-size:19px">${esc(g.name)}</div>${whenText(g)?`<div class="mute" style="margin-top:2px">${esc(whenText(g))}</div>`:''}<div style="margin-top:4px">${s}</div></div><span style="color:var(--green);font-size:28px">›</span></div></button>`};
  $('groups').innerHTML=act.map(card).join('')
    +(arc.length?`<details id="archv"${ARCH_OPEN?' open':''} style="margin:4px 0 14px"><summary style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:0 16px;border-radius:14px;background:var(--card);box-shadow:0 4px 18px rgba(27,31,59,.07);font-weight:500"><span>🗂️ Événements archivés (${arc.length})</span><span class="mute" style="font-size:13px">${ARCH_OPEN?'Masquer':'Afficher'}</span></summary><div style="margin-top:10px;opacity:.92">${arc.map(card).join('')}</div></details>`:'')
    +(waiting?'<p class="mute">Chargement…</p>':'')+'<button id="joinbtn" style="width:100%;margin:4px 0 12px;background:var(--soft);color:var(--green);font-weight:500">Rejoindre un événement avec un lien</button>'+'<button id="shareapp" style="width:100%;margin:0 0 12px;background:var(--soft);color:var(--green);font-weight:500">📣 Faire découvrir l\'appli à un ami</button>'+(!act.length&&!arc.length&&!waiting?'<p class="mute">Aucun groupe pour l\'instant. Appuyez sur + pour créer le premier, ou ouvrez le lien d\'invitation qu\'un ami vous a envoyé.</p>':'');
}

const TABS=[['ops','Opérations'],['qdq','Qui doit quoi ?'],['amn','Qui amène quoi ?'],['ppl','Participants'],['st','Stats']];
const KIND=g=>g.kind==='amene'?'amene':'comptes';
const S_merge=(p,o)=>setDoc(doc(fs,...p),o,{merge:true});
const S_set=(p,o)=>setDoc(doc(fs,...p),o),S_upd=(p,o)=>updateDoc(doc(fs,...p),o),S_del=p=>deleteDoc(doc(fs,...p));
const DEFTAGS=['Alimentation','Boissons','Cadeaux','Transport','Logement','Activités'];
const allTags=g=>[...new Set([...DEFTAGS,...(Array.isArray(g.tags)?g.tags:[]),...(EXP[g.id]||[]).map(e=>e.tag).filter(t=>typeof t==='string'&&t)])];
const tagPicker=(g,cur)=>`<div class="tg" id="tgs">${allTags(g).map(t=>`<button type="button" data-tg="${esc(t)}" aria-pressed="${t===cur}">${esc(t)}</button>`).join('')}</div><input id="tgn" placeholder="Nouvelle étiquette (ex. Cadeau papa)" style="margin-top:8px" aria-label="Nouvelle étiquette">`;
const tagVal=()=>($('tgn').value.trim()||($('tgs').querySelector('[aria-pressed=true]')||{dataset:{}}).dataset.tg||'').slice(0,40);
const saveTag=(g,t)=>{if(t&&!allTags(g).includes(t))W(S_upd(['groups',g.id],{tags:[...(Array.isArray(g.tags)?g.tags:[]),t]}))};
const tagStats=g=>{const m={};let T=0;(EXP[g.id]||[]).forEach(e=>{if(e.rmb)return;const k=e.tag||'Sans étiquette',a=+e.amount||0;m[k]=(m[k]||0)+a;T+=a});const L=Object.entries(m).sort((a,b)=>b[1]-a[1]);if(!T)return'';
  return '<h3>Dépenses par étiquette</h3>'+L.map(([k,v],i)=>`<div style="padding:8px 0"><div style="display:flex;justify-content:space-between;gap:8px"><span>${esc(k)}</span><b>${eur(v)} <span class="mute">${Math.round(v/T*100)} %</span></b></div><div style="height:10px;border-radius:5px;background:var(--soft);margin-top:4px"><div style="height:100%;width:${v/T*100}%;border-radius:5px;background:${PAL[i%PAL.length]}"></div></div></div>`).join('')};
const LINK=g=>'\n\nDétail : '+link(g.id);
const recapText=g=>{const {tr,total}=calc(g);return `${g.name} : c'est terminé, merci à tous !\nTotal dépensé : ${eur(total)}\n\n`+(tr.length?'Qui doit à qui :\n'+tr.map(t=>`- ${nm(g,t.f)} doit ${eur(t.c/100)} à ${nm(g,t.t)}`).join('\n')+weroLines(g,tr):'Tout le monde est quitte.')+LINK(g)};
const remindText=(g,t)=>`Coucou ${nm(g,t.f)}, petit rappel pour « ${g.name} » : il reste ${eur(t.c/100)} à rembourser à ${nm(g,t.t)}${weroOf(g,t.t)?` (Wero : ${weroOf(g,t.t)})`:''}. Merci !`+LINK(g);
const closeBar=g=>g.closed?`<div class="mine" style="margin-top:16px"><b class="P" style="font-size:18px">Événement terminé</b><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="go" style="width:auto;flex:1 1 10em" id="recap">Renvoyer les comptes</button><button id="reopen" style="flex:1 1 6em;background:var(--card);color:var(--green)">Rouvrir</button></div>${local.arch[g.id]?'':'<button id="arch" style="width:100%;margin-top:8px;background:var(--card);color:var(--green)">🗂️ Archiver l\'événement</button>'}</div>`:`<button class="go" id="finish" style="margin-top:16px">Terminer l'événement et envoyer les comptes</button>`;
function msgSheet(title,text){sheet(`<h1 class="P" style="font-size:24px;text-align:center">${esc(title)}</h1><label for="mtx">Message (modifiable)</label><textarea id="mtx" rows="8" style="width:100%;font:inherit;font-size:16px;border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--bg);color:inherit">${esc(text)}</textarea><a class="go" id="mwa" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;text-decoration:none;border-radius:12px;min-height:44px;margin-top:12px">Envoyer sur WhatsApp</a><button class="go" id="mshare" style="margin-top:8px">Envoyer par SMS ou autre</button><button id="mcopy" style="width:100%;margin-top:8px;background:var(--soft);color:var(--green)">Copier le message</button><p id="mmsg" class="mute"></p>`)}
async function copyMsg(){try{await navigator.clipboard.writeText($('mtx').value);$('mmsg').textContent='Message copié : collez-le dans un SMS ou WhatsApp.'}catch(e){$('mtx').select();$('mmsg').textContent='Sélectionnez le texte ci-dessus et copiez-le.'}}
function priceSheet(i){const g=G();sheet(`<h1 class="P" style="font-size:24px;text-align:center">Prix : ${esc(i.label)}</h1><form id="pf" data-it="${esc(i.id)}"><label for="pa">Montant payé (€)</label><input id="pa" inputmode="decimal" placeholder="0,00" value="${i.price?esc(String(i.price).replace('.',',')):''}"><label for="pw">Payé par</label><select id="pw">${g.people.map(p=>`<option value="${esc(p.id)}"${p.id===(i.who||myPid(g))?' selected':''}>${esc(who(g,p.id))}</option>`).join('')}</select><label>Étiquette</label>${tagPicker(g,i.tag||'')}<p class="mute">La somme est partagée selon les parts habituelles de chacun. Laissez le montant vide pour retirer le prix.</p><button class="go">Enregistrer</button></form>`)}

const KINDS=[['comptes','Qui doit quoi ?','On partage les dépenses'],['amene','Qui amène quoi ?','Chacun apporte quelque chose']];
const tabsFor=g=>KIND(g)==='amene'?TABS.filter(([k])=>k==='amn').concat(TABS.filter(([k])=>k==='ppl'||(g.share&&(k==='qdq'||k==='st')))):TABS.filter(([k])=>k!=='amn');
const itemsLine=g=>{const it=ITEMS[g.id]||[],n=it.length,t=it.filter(i=>!i.who||!g.people.some(p=>p.id===i.who)).length;return n?`${n} chose${n>1?'s':''} prévue${n>1?'s':''}${t?` · <span class="pill">${t} sans personne</span>`:''}`:'<span class="mute">Rien de prévu pour l\'instant</span>'};
function group(){
  const g=G(),{tr,paid,cost,total}=calc(g),me=myPid(g);if(me&&ME&&(g.claims||{})[me]!==ME&&local.groups[g.id]===me){const cl={...(g.claims||{})};for(const k in cl)if(cl[k]===ME)delete cl[k];cl[me]=ME;g.claims=cl;W(updateDoc(gRef(g.id),{claims:g.claims}))}if(me&&g.np!==g.people.length&&!NPW[g.id]){NPW[g.id]=1;updateDoc(gRef(g.id),{np:g.people.length}).then(()=>{NPW[g.id]=0}).catch(()=>{})}if(!tabsFor(g).some(([k])=>k===tab))tab=tabsFor(g)[0][0];
  $('home').hidden=true;$('group').hidden=false;$('fab').hidden=!me||KIND(G())==='amene'||tab!=='ops';$('fab').setAttribute('aria-label','Ajouter une dépense');
  $('gban').style.cssText=ban(g.color,g.photo,1);$('gban').classList.toggle('hasph',!!okPh(g.photo));$('gname').textContent=g.name;{const w=whenText(g);$('gwhen').innerHTML=okD(g.when)||okT(g.time)||g.place?esc(whenText({when:g.when,time:g.time}))+(g.place&&typeof g.place==='string'?`${okD(g.when)||okT(g.time)?' · ':''}${esc(g.place)}`:''):''}$('gtot').style.fontSize=KIND(g)==='amene'?'24px':'';$('gtot').style.lineHeight=KIND(g)==='amene'?'1.3':'';$('gtot').innerHTML=KIND(g)==='amene'?(g.share?eur(total)+' · ':'')+itemsLine(g).replace(/<[^>]+>/g,''):eur(total);
  $('tabs').innerHTML=tabsFor(g).map(([k,l])=>`<button role="tab" aria-selected="${k===tab}" data-tab="${k}">${l}</button>`).join('');
  let h=instBanner()+`<button class="go" id="invite" style="margin-top:16px">Partager l'événement</button>`;
  if(local.arch[g.id])h=`<div class="card" style="display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;margin:16px 0 0"><span aria-hidden="true">🗂️</span><span class="grow" style="font-weight:500">Événement archivé</span><button id="unarch" style="width:auto;background:var(--soft);color:var(--green);font-weight:500">Sortir des archives</button></div>`+h;
  if(!me){h=`<div class="mine" style="background:var(--soft)"><b class="P" style="font-size:18px">Qui êtes-vous dans ce groupe ?</b><div class="mute" style="margin:4px 0 10px">Touchez votre prénom. Ensuite vous pourrez ajouter vos dépenses.</div>${sugBtn(g)}<div style="display:flex;flex-wrap:wrap;gap:8px">${g.people.map(p=>`<button class="go" style="width:auto;border-radius:12px;padding:0 18px" data-me="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div><form id="np" style="display:flex;gap:8px;margin-top:12px"><input id="npn" maxlength="40" placeholder="Pas dans la liste ? Votre prénom" value="${sugBtn(g)?'':esc(myName())}"><button class="go" style="width:auto">Ajouter</button></form></div>`}
  if(tab==='ops'){
    const by={};(EXP[g.id]||[]).filter(e=>!e.rmb).sort((a,b)=>String(b.date).localeCompare(a.date)||(b.at||0)-(a.at||0)).forEach(e=>(by[e.date]=by[e.date]||[]).push(e));
    h+=Object.entries(by).map(([d,es])=>{const [y,m,dd]=String(d).split('-').map(Number);
      const t=d===today()?'Aujourd\'hui':d===today(-1)?'Hier':new Date(y,m-1,dd).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
      return `<h3>${esc(t.charAt(0).toUpperCase()+t.slice(1))}</h3>`+es.map(e=>{const n=Object.values(e.shares||{}).filter(v=>v>0).length;
        return `<button class="op" data-op="${esc(e.id)}"><div class="row">${av(g,e.payer)}<div class="grow"><b class="P">${esc(e.label)}</b>${e.tag?` <span class="tgp">${esc(e.tag)}</span>`:''}<div class="mute">${e.rmb?'remboursement de '+esc(who(g,e.payer))+' à '+esc(who(g,Object.keys(e.shares||{})[0])):'payé par '+esc(who(g,e.payer))+' · '+n+' participant'+(n>1?'s':'')+(okRc(e.receipt)?' · ticket joint':'')}</div></div><span class="amt">${eur(+e.amount||0)}</span></div></button>`}).join('')}).join('')||'<p class="mute" style="padding:20px 0">Aucune dépense. Appuyez sur + pour en ajouter une.</p>';
  }
  if(tab==='qdq'){
    const T=t=>`<div class="tr"><div>${av(g,t.f)}<b>${esc(who(g,t.f))}</b></div><div><div class="mute">doit à</div><div class="P" style="color:var(--green);font-size:22px">›››</div><b>${eur(t.c/100)}</b></div><div>${av(g,t.t)}<b>${esc(who(g,t.t))}</b></div></div><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:2px 20px;padding-bottom:12px;border-bottom:1px solid var(--line)"><button class="link" data-paid="${esc(t.f+'|'+t.t+'|'+t.c)}">C'est déjà remboursé ?</button><button class="link" data-rem="${esc(t.f+'|'+t.t+'|'+t.c)}">Envoyer un rappel</button>${weroOf(g,t.t)?`<div class="mute" style="margin-top:4px">Wero de ${esc(nm(g,t.t))} : ${esc(weroOf(g,t.t))} · <button class="link" style="font-size:14px;padding:0" data-cw="${esc(weroOf(g,t.t))}">Copier</button></div>`:''}</div>`;
    const a=tr.filter(t=>me&&t.t===me),b=tr.filter(t=>me&&t.f===me),c=tr.filter(t=>!me||(t.t!==me&&t.f!==me));
    h+=(((a.length?'<h3>On vous doit</h3>'+a.map(T).join(''):'')+(b.length?'<h3>Vous devez</h3>'+b.map(T).join(''):'')+(c.length?`<h3>${me?'Autres participants':'Remboursements'}</h3>`+c.map(T).join(''):''))||'<p class="mute" style="padding:20px 0">Tout le monde est quitte.</p>')
    const rb=(EXP[g.id]||[]).filter(e=>e.rmb).sort((x,y)=>String(y.date).localeCompare(x.date)||(y.at||0)-(x.at||0));
    if(rb.length)h+='<h3 style="margin-top:26px">Remboursements déjà faits</h3><p class="mute" style="margin:2px 0 6px;font-size:13px">Touchez une ligne pour la voir ou l\'annuler.</p>'+rb.map(e=>{const [y,m,dd]=String(e.date).split('-').map(Number),dt=y?new Date(y,m-1,dd).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'';
      return `<button class="op" data-op="${esc(e.id)}"><div class="row">${av(g,e.payer)}<div class="grow"><b class="P">${esc(who(g,e.payer))} → ${esc(who(g,Object.keys(e.shares||{})[0]))}</b><div class="mute">✓ remboursé${dt?' le '+esc(dt):''}</div></div><span class="amt">${eur(+e.amount||0)}</span></div></button>`}).join('');
    h+=`<div style="margin-top:28px">${closeBar(g)}</div>`;
  }

  if(tab==='amn'){const it=(ITEMS[g.id]||[]).slice().sort((a,b)=>(a.at||0)-(b.at||0)),todo=it.filter(i=>!i.who||!g.people.some(p=>p.id===i.who)).length,pl=it.length>1?'s':'';
    h+=`<h3 style="margin-top:18px">Qu'est-ce que vous apportez ?</h3><form id="itf" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px"><input id="itl" maxlength="100" placeholder="Ex. tarte, vin, chaises…" style="flex:2 1 12em" required aria-label="Quoi"><select id="itc" style="flex:1 1 9em" aria-label="Catégorie"><option value="">Catégorie…</option>${CATS(g).map(c=>`<option${c===LASTCAT?' selected':''}>${esc(c)}</option>`).join('')}</select><select id="itw" style="flex:1 1 9em" aria-label="Qui"><option value="">Personne pour l'instant</option>${g.people.map(p=>`<option value="${esc(p.id)}"${p.id===me?' selected':''}>${esc(who(g,p.id))}</option>`).join('')}</select><button class="go" style="flex:1 1 6em;width:auto">Ajouter</button></form><button type="button" class="link" data-catm="1" style="font-size:14px;margin-top:6px">Gérer les catégories</button>`+tplRow(!it.length)+
    (it.length?`<h3>${it.length} chose${pl} prévue${pl}${todo?` · ${todo} sans personne`:''}</h3>`+(()=>{const C=CATS(g),grp=[...C.map(c=>[c,it.filter(i=>i.cat===c)]),['Autres',it.filter(i=>!C.includes(i.cat))]].filter(x=>x[1].length);return grp.map(([c,L])=>`<div style="font-weight:700;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:var(--mute);margin:16px 0 2px">${esc(c)} · ${L.length}</div>`+L.map(i=>{const ok=i.who&&g.people.some(p=>p.id===i.who);
      return `<div class="row"><button class="ck" data-itd="${esc(i.id)}" aria-pressed="${!!i.done}" aria-label="Marquer comme prêt">${i.done?'✓':''}</button><div class="grow"><b style="${i.done?'text-decoration:line-through;opacity:.55':''}">${esc(i.label)}</b> <button type="button" data-itc="${esc(i.id)}" style="min-height:24px;padding:0 8px;font-size:12px;border-radius:999px;background:#f4f0ff;color:var(--green);vertical-align:2px" aria-label="Changer la catégorie">${C.includes(i.cat)?esc(i.cat):'+ catégorie'} ✎</button><div class="mute">${ok?'Apporté par '+esc(who(g,i.who)):'<button class="link" style="font-size:14px;padding:0;min-height:30px" data-itme="'+esc(i.id)+'">Je m\'en occupe</button>'}</div></div>${g.share?`<button class="mini" data-ite="${esc(i.id)}" aria-label="Prix">${i.price?eur(+i.price):'Prix'}</button>`:''}<button class="x" data-itx="${esc(i.id)}" aria-label="Supprimer">✕</button></div>`}).join('')).join('')})()
    :'<p class="mute" style="padding:20px 0">Rien pour l\'instant. Ajoutez ce qu\'il faut apporter : entrée, dessert, vin, pain… Chacun peut cocher ce qu\'il prend.</p>')+(g.share?'<p class="mute">Touchez « Prix » pour indiquer ce que vous avez payé : la dépense s\'ajoute toute seule dans « Qui doit quoi ? ».</p>':'');
  }
  if(tab==='ppl'){
    h+='<h3>Participants et parts par défaut</h3><p class="mute" style="margin:8px 0 0">Touchez votre rond pour mettre votre photo de profil : elle apparaîtra dans tous vos événements. Mettez 0 part à quelqu\'un qui ne participe pas aux dépenses par défaut.</p>'+g.people.map(p=>{const cl=(g.claims||{})[p.id];return `<div class="row">${p.id===me?`<label class="avp" aria-label="Ma photo de profil">${av(g,p.id)}<input type="file" accept="image/*" data-avp="1" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden"></label>`:av(g,p.id)}<div class="grow"><input value="${esc(p.name)}" data-rn="${esc(p.id)}" aria-label="Nom"><div class="mute">${p.id===me?'C\'est vous':cl?'A rejoint le groupe':'<button class="link" style="font-size:14px;padding:0;min-height:32px" data-me="'+esc(p.id)+'">C\'est moi ?</button>'}</div></div><div class="st"><button data-pp="${esc(p.id)}|-1" aria-label="Moins">−</button><b>${fp(PT(p))}</b><button data-pp="${esc(p.id)}|1" aria-label="Plus">+</button></div>${g.people.length>1?`<button class="x" data-px="${esc(p.id)}" aria-label="Retirer ${esc(p.name)}">✕</button>`:''}</div>`}).join('')+
      (me?`<form id="np" style="display:flex;gap:8px;margin-top:14px"><input id="npn" maxlength="40" placeholder="Prénom"><button class="go" style="width:auto">Ajouter</button></form>`:'');
  }
  if(tab==='st'){
    const r=15.9,C=2*Math.PI*r;let acc=0;
    const seg=g.people.filter(p=>paid[p.id]>0).map(p=>{const f=total?paid[p.id]/total:0,s=`<circle r="${r}" cx="21" cy="21" fill="none" stroke="${col(g,p.id)}" stroke-width="6" stroke-dasharray="${Math.max(0,f*C-.8)} ${C}" stroke-dashoffset="${-acc*C}" transform="rotate(-90 21 21)"/>`;
      const mid=(acc+f/2)*2*Math.PI-Math.PI/2;acc+=f;return s+(f>.06?`<text x="${21+r*Math.cos(mid)}" y="${21+r*Math.sin(mid)+1.1}" font-size="3" fill="#fff" text-anchor="middle">${Math.round(f*100)}%</text>`:'')}).join('');
    h+=(me?`<div class="mine">Mon coût personnel<b>${eur(cost[me])}</b></div>`:'')+`<h3>Dépensé par participant</h3><svg viewBox="0 0 42 42" style="width:min(300px,80%);display:block;margin:16px auto" role="img" aria-label="Répartition des dépenses">${seg}</svg>`+
      g.people.slice().sort((a,b)=>paid[b.id]-paid[a.id]).map(p=>`<div class="row"><span class="av" style="background:${col(g,p.id)};width:22px;height:22px"></span><span class="grow P">${esc(who(g,p.id))}</span><span class="amt">${eur(paid[p.id])}</span></div>`).join('')+
      tagStats(g)+'<h3>Coût par participant</h3>'+g.people.map(p=>`<div class="row"><span class="grow">${esc(who(g,p.id))}</span><span>${eur(cost[p.id])}</span></div>`).join('');
  }
  const ae=document.activeElement;if(ae&&ae.tagName==='INPUT'&&ae.type!=='file'&&$('gbody').contains(ae))return;
  $('gbody').innerHTML=h;
}

function sheet(html){$('sheet').innerHTML='<button type="button" class="grab" id="shx">‹ Retour</button>'+html;$('home').hidden=$('group').hidden=$('fab').hidden=true;$('ov').hidden=false;scrollTo(0,0)}
const close=()=>{$('ov').hidden=true;F=null;render();scrollTo(0,0)};
const gRef=id=>doc(fs,'groups',id);
const expRef=(g,id)=>doc(fs,'groups',g,'exp',id);
const link=id=>location.origin+location.pathname+'#g='+id;

let INV=null;
function inviteSheet(o){const g=o||G();INV={id:g.id,name:g.name};const u=link(g.id),txt=`Rejoins « ${g.name} » sur Chacun sa part : `+u,enc=encodeURIComponent(txt);
  sheet(`<h1 class="P" style="font-size:24px;text-align:center">Partager « ${esc(g.name)} »</h1>
  <p class="mute" style="text-align:center">Vos amis touchent le lien, choisissent leur prénom et ajoutent leurs dépenses. Pas de compte à créer.</p>
  <a class="go" href="https://wa.me/?text=${enc}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;text-decoration:none;border-radius:12px;min-height:52px;margin-top:12px;font-size:17px">Envoyer sur WhatsApp</a>
  <a href="sms:?&body=${enc}" style="display:flex;align-items:center;justify-content:center;text-decoration:none;border-radius:12px;min-height:52px;margin-top:8px;background:var(--soft);color:var(--green);font-weight:500;font-size:17px">Envoyer par SMS</a>
  <div style="display:flex;gap:8px;margin-top:8px"><button id="ishare" style="flex:1;background:var(--soft);color:var(--green)">Autre…</button><button id="icopy" style="flex:1;background:var(--soft);color:var(--green)">Copier le lien</button></div>
  <input id="ilink" readonly value="${esc(u)}" aria-label="Lien d'invitation" style="margin-top:12px;font-size:14px">
  <p id="imsg" class="mute"></p>
  <p class="mute">Ne l'envoyez qu'aux participants : toute personne qui a ce lien peut voir et modifier l'événement.</p>`)}
function opSheet(id){const g=G(),e=(EXP[g.id]||[]).find(x=>x.id===id);if(!e)return;const sh=e.shares||{},ids=Object.keys(sh).filter(i=>sh[i]>0),t=ids.reduce((s,i)=>s+sh[i],0);
  const cents=splitC(e.amount,ids,sh);
  sheet(`<div style="text-align:center"><h1 class="P" style="font-size:24px">${esc(e.label)}</h1><div>${e.rmb?esc(who(g,e.payer))+' a remboursé '+esc(who(g,ids[0]||''))+' · '+eur(+e.amount):'payé par '+esc(who(g,e.payer))+' · '+eur(+e.amount)}</div>${e.byName?`<div class="mute">Saisi par ${esc(e.byName)}</div>`:''}</div>
  ${okRc(e.receipt)?`<h3>Ticket</h3><img src="${e.receipt}" alt="Photo du ticket" style="width:100%;border-radius:12px;margin-top:8px">`:''}${e.rmb?'':'<h3>Répartition</h3>'+ids.map((i,k)=>`<div class="row"><span class="grow">${esc(who(g,i))}${e.rmb?'':` (${fp(sh[i])} part${sh[i]>1?'s':''})`}</span><b>${eur(cents[k]/100)}</b></div>`).join('')}
  <div style="display:flex;gap:10px;margin-top:18px">${e.rmb||e.fromItem?'':`<button class="go" style="flex:2;width:auto;margin:0" data-edit="${esc(e.id)}">Modifier</button>`}<button style="color:var(--red);flex:1;min-width:0;width:auto;margin:0;background:var(--bg)" data-del="${esc(e.id)}">${e.rmb?'Annuler ce remboursement':'Supprimer'}</button></div>`)}

function form(e,pre){const g=G();if(!g.people.length)return;
  F=e?{...e,shares:{...e.shares}}:{label:'',amount:'',payer:myPid(g)||g.people[0].id,date:today(),shares:Object.fromEntries(g.people.map(p=>[p.id,PT(p)])),...(pre||{})};
  g.people.forEach(p=>{if(!(p.id in F.shares))F.shares[p.id]=0});
  sheet(`<h1 class="P" style="font-size:24px;text-align:center">${e?'Modifier la dépense':'Nouvelle dépense'}</h1>
  <form id="ef"><label for="fl">Titre</label><input id="fl" maxlength="100" required placeholder="Ex. Huîtres" value="${esc(F.label)}">
  <label for="fa">Montant (€)</label><input id="fa" inputmode="decimal" required placeholder="0,00" value="${F.amount===''?'':esc(String(F.amount).replace('.',','))}">
  <div style="display:flex;gap:10px"><div class="grow"><label for="fp">Payé par</label><select id="fp">${g.people.map(p=>`<option value="${esc(p.id)}"${p.id===F.payer?' selected':''}>${esc(who(g,p.id))}</option>`).join('')}</select></div>
  <div class="grow"><label for="fd">Date</label><input id="fd" type="date" value="${esc(F.date)}"></div></div>
  <label>Étiquette</label>${tagPicker(g,F.tag||'')}
  <label for="frc">Photo du ticket (facultatif)</label><div id="rcp">${rcPrev()}</div><input id="frc" type="file" accept="image/*" style="padding:8px;margin-top:6px">
  <h3>Répartition <span class="mute">(0 = ne participe pas)</span></h3><div id="fs"></div>
  <p id="fe" style="color:var(--red)"></p><button class="go">${e?'Enregistrer':'Ajouter'}</button></form>`);
  shares();}
function splitC(amount,ids,sh){const t=ids.reduce((s,i)=>s+(sh[i]||0),0),tot=Math.round((+amount||0)*100);if(!t)return ids.map(()=>0);const ex=ids.map(i=>tot*(sh[i]||0)/t),c=ex.map(x=>Math.floor(x+1e-9));let r=tot-c.reduce((s,x)=>s+x,0);ex.map((x,k)=>[x-c[k],k]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).forEach(([,k])=>{if(r>0&&sh[ids[k]]>0){c[k]++;r--}});return c}
function shares(){const g=G(),a=parseFloat(String($('fa').value).replace(/\s/g,'').replace(',','.'))||0,t=Object.values(F.shares).reduce((s,v)=>s+v,0),pids=g.people.map(p=>p.id),cc=splitC(a,pids,F.shares);
  $('fs').innerHTML=g.people.map((p,k)=>{const v=F.shares[p.id];return `<div class="row"><span class="grow">${esc(who(g,p.id))}<div class="mute">${t&&a&&v?eur(cc[k]/100):'—'}</div></span><div class="st"><button type="button" data-fs="${esc(p.id)}|-1" aria-label="Moins">−</button><b>${fp(v)}</b><button type="button" data-fs="${esc(p.id)}|1" aria-label="Plus">+</button></div></div>`}).join('')}

const myName0=()=>{if(local.name)return local.name;for(const g of list()){const p=myPid(g);if(p)return nm(g,p)}return ''};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const sugBtn=g=>{const n=norm(myName()),p=n&&g.people.find(x=>norm(x.name)===n);return p?`<button class="go" style="margin-bottom:10px" data-me="${esc(p.id)}">C'est moi : ${esc(p.name)}</button><div class="mute" style="margin-bottom:8px">Ou choisissez un autre prénom :</div>`:''};
const SAVENAME=n=>{local.name=n;saveLocal()};
const myName=()=>(PROFILES[ME]&&PROFILES[ME].name)||myName0();
function groupForm(g){const c=g?g.color:GCOL[list().length%GCOL.length];PH=g?g.photo:undefined;
  sheet(`<h1 class="P" style="font-size:24px;text-align:center">${g?'Modifier le groupe':'Nouveau groupe'}</h1><form id="gf">
  <label for="gn">Nom du groupe</label><input id="gn" maxlength="80" required placeholder="Ex. Repas copains Noël 2026" value="${g?esc(g.name):''}">
  ${g?'':`<label for="gm">Votre prénom</label><input id="gm" maxlength="40" required placeholder="Ex. Céline" value="${esc(myName())}"><label for="go">Les autres participants (séparés par des virgules)</label><input id="go" maxlength="400" placeholder="Corinne, Marine, Maïté">`}
  <div style="display:flex;gap:10px"><div class="grow"><label for="gd">Date</label><input id="gd" type="date" value="${g&&okD(g.when)?g.when:''}"></div><div class="grow"><label for="gt">Heure</label><input id="gt" type="time" value="${g&&okT(g.time)?g.time:''}"></div></div>
  <label for="gl">Lieu</label><input id="gl" maxlength="120" placeholder="Ex. Chez Corinne, Lyon" value="${g&&typeof g.place==='string'?esc(g.place):''}">
  <label>Type d'événement</label><div class="kd" id="gk">${KINDS.map(([k,l,d])=>`<button type="button" data-gk="${k}" aria-pressed="${k===(g?KIND(g):'comptes')}"><b>${l}</b><span class="mute">${d}</span></button>`).join('')}</div>
  <button type="button" class="kd1" id="gsh" aria-pressed="${!!(g&&g.share)}" ${(g?KIND(g):'comptes')==='amene'?'':'hidden'}>On partage les frais <span class="mute">: chacun peut indiquer le prix de ce qu'il apporte</span></button>
  <label for="gph">Photo de l'événement</label>
  <div id="gprev" class="ban" style="height:120px;border-radius:14px;${ban(c,PH)}"></div>
  <input id="gph" type="file" accept="image/*" style="padding:8px;margin-top:8px"><p id="gphm" class="mute"></p>
  <label>Couleur du bandeau (si pas de photo)</label><div class="cols" id="gc">${GCOL.map(x=>`<button type="button" data-gc="${x}" aria-pressed="${x===c}" style="background:${x}" aria-label="Couleur"></button>`).join('')}</div>
  <button class="go" style="margin-top:18px" id="gsub">${g?'Enregistrer':'Créer le groupe'}</button>
  ${g?`<button type="button" id="gleave" style="width:100%;margin-top:8px;background:var(--bg)">Retirer ce groupe de mon téléphone</button>${g.by===ME?'<button type="button" id="gdel" style="color:var(--red);width:100%;margin-top:8px">Supprimer ce groupe pour tout le monde</button>':'<p class="mute" style="text-align:center">Seule la personne qui a créé l\'événement peut le supprimer pour tout le monde.</p>'}`:''}</form>`)}

function claim(pid){try{const g0=G(),k='csp-j-'+gid;if(fs&&ME&&g0&&g0.by!==ME&&!isAdmDev()&&!localStorage.getItem(k)){localStorage.setItem(k,'1');setDoc(doc(fs,'stats',today()),{j:increment(1)},{merge:true}).catch(()=>{});setDoc(doc(fs,'users',ME),{jn:increment(1)},{merge:true}).catch(()=>{})}}catch(e){}local.name=nm(G(),pid);local.groups[gid]=pid;if(fs&&ME&&!(PROFILES[ME]&&PROFILES[ME].name))W(S_merge(['profiles',ME],{name:nm(G(),pid),at:Date.now()}));saveLocal();const g=G(),cl={...(g.claims||{})};for(const k in cl)if(cl[k]===ME)delete cl[k];cl[pid]=ME;W(updateDoc(gRef(gid),{claims:cl}));render()}

document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset,g=G();
  if(d.open){gid=d.open;tab='ops';group();scrollTo(0,0)}
  if(d.tab){tab=d.tab;group()}
  if(d.op)opSheet(d.op);
  if(d.edit)form((EXP[gid]||[]).find(e=>e.id===d.edit));
  if(d.del){if(b.dataset.sure){W(deleteDoc(expRef(gid,d.del)));close()}else{b.dataset.sure=1;b.textContent='Confirmer la suppression'}}
  if(d.fs){const [id,s]=d.fs.split('|');F.shares[id]=Math.max(0,Math.round((F.shares[id]+s*.5)*2)/2);shares()}
  if(d.pp){const [id,s]=d.pp.split('|');W(updateDoc(gRef(gid),{people:g.people.map(p=>p.id===id?{...p,parts:Math.max(0,Math.round((PT(p)+s*.5)*2)/2)}:p)}))}
  if(d.px){const id=d.px,E=EXP[gid]||[],n=nm(g,id);
    if(E.some(e=>e.payer===id)){toast(n+' a payé des dépenses : supprimez-les ou changez qui a payé avant de retirer cette personne.');return}
    if(E.some(e=>{const sh=e.shares||{};return sh[id]>0&&!Object.keys(sh).some(k=>k!==id&&sh[k]>0)})){toast(n+' est le seul concerné par une dépense ou un remboursement : supprimez-le d\'abord.');return}
    if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Retirer ?';b.style.width='auto';b.style.color='var(--red)';return}
    E.forEach(e=>{const sh=e.shares||{};if(id in sh){const ns={...sh};delete ns[id];W(updateDoc(expRef(gid,e.id),{shares:ns}))}});
    (ITEMS[gid]||[]).forEach(i=>{if(i.who===id)W(updateDoc(doc(fs,'groups',gid,'items',i.id),{who:null}))});
    const cl={...(g.claims||{})};delete cl[id];W(updateDoc(gRef(gid),{people:g.people.filter(p=>p.id!==id),claims:cl}));
    if(local.groups[gid]===id){local.groups[gid]=null;saveLocal()}
    toast(n+' ne fait plus partie du groupe. Les comptes sont recalculés.');return}
  if(d.inst){instSheet();return}
  if(d.instoff){try{localStorage.setItem('csp-inst-off','1')}catch(e){}render();toast('Vous retrouverez la procédure dans Mon profil.');return}
  if(d.instgo&&BIP){BIP.prompt();BIP=null;close();return}
  if(d.catm){catSheet();return}
  if(d.itc){itemCatSheet(d.itc);return}
  if(d.setcat!==undefined){const k=d.setcat.indexOf('|'),id=d.setcat.slice(0,k),c=d.setcat.slice(k+1);W(updateDoc(doc(fs,'groups',gid,'items',id),{cat:c||null}));close();return}
  if(d.catx){W(updateDoc(gRef(gid),{cats:CATS(g).filter(x=>x!==d.catx)}));if(LASTCAT===d.catx)LASTCAT='';setTimeout(catSheet,300);return}
  if(d.catreset){W(updateDoc(gRef(gid),{cats:DEFCATS}));setTimeout(catSheet,300);return}
  if(d.me)claim(d.me);
  if(d.paid){const [f,t,c]=d.paid.split('|');W(setDoc(expRef(gid,rid(12)),{label:'Remboursement',amount:+c/100,payer:f,shares:{[t]:1},date:today(),rmb:true,by:ME,byName:nm(g,myPid(g)||''),at:Date.now()}))}
  if(d.gk){$('gk').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('gsh').hidden=d.gk!=='amene'}
  if(d.gc){$('gc').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(!okPh(PH))$('gprev').style.cssText='height:120px;border-radius:14px;'+ban(d.gc)}
  if(d.itd){const i=(ITEMS[gid]||[]).find(x=>x.id===d.itd);if(i)W(updateDoc(doc(fs,'groups',gid,'items',d.itd),{done:!i.done}))}
  if(d.itme){const m=myPid(g);if(!m){toast('Choisissez d\'abord votre prénom dans le groupe.');return}W(updateDoc(doc(fs,'groups',gid,'items',d.itme),{who:m}))}
  if(d.itx&&b.dataset.sure)W(S_del(['groups',gid,'exp','it'+d.itx]));
  if(d.itx){if(b.dataset.sure)W(deleteDoc(doc(fs,'groups',gid,'items',d.itx)));else{b.dataset.sure=1;b.textContent='Sûr ?';b.style.width='auto'}}
  if(d.tg){const on=b.getAttribute('aria-pressed')!=='true';$('tgs').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b&&on))}
  if(b.id==='gsh')b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
  if(d.ite){const i=(ITEMS[gid]||[]).find(x=>x.id===d.ite);if(i)priceSheet(i);return}
  if(false&&d.ite){const i=(ITEMS[gid]||[]).find(x=>x.id===d.ite);if(i)form(null,{label:i.label,...(i.who&&g.people.some(p=>p.id===i.who)?{payer:i.who}:{})})}
  if(b.id==='finish'){W(S_upd(['groups',gid],{closed:true}));msgSheet('Envoyer les comptes',recapText(g))}
  if(b.id==='recap')msgSheet('Envoyer les comptes',recapText(g));
  if(b.id==='reopen')W(S_upd(['groups',gid],{closed:false}));
  if(d.rem){const [f,t,c]=d.rem.split('|');msgSheet('Rappel à '+nm(g,f),remindText(g,{f,t,c:+c}))}
  if(b.id==='mshare'){try{await navigator.share({text:$('mtx').value})}catch(e){if(e.name!=='AbortError')copyMsg()}}
  if(b.id==='mcopy')copyMsg();
  if(b.id==='who'||b.id==='who2')profileSheet();
  if(b.id==='pdel'){PPH=null;W(S_merge(['profiles',ME],{photo:null,at:Date.now()}));close()}
  if(b.id==='rcdel'){F.receipt=null;$('rcp').innerHTML=''}
  if(d.tpl&&TPL[d.tpl]){const have=new Set((ITEMS[gid]||[]).map(i=>norm(i.label)));let n=0;TPL[d.tpl].forEach((l,k)=>{if(!have.has(norm(l))){n++;W(S_set(['groups',gid,'items',rid(12)],{label:l,who:null,cat:TPLCAT[l]||null,done:false,by:ME,at:Date.now()+k}))}});toast(n?n+' article'+(n>1?'s':'')+' ajouté'+(n>1?'s':'')+'. Chacun peut toucher « Je m\'en occupe ».':'Tout est déjà dans la liste.')}
  if(d.cw){try{await navigator.clipboard.writeText(d.cw);toast('Numéro Wero copié : collez-le dans votre appli Wero ou bancaire.')}catch(x){toast('Numéro Wero : '+d.cw)}}
  if(d.debts)debtsSheet(d.debts);
  if(d.go){gid=d.go;tab='qdq';close();return}
  if(b.id==='sendlink'){const em=$('sem').value.trim();if(!/^\S+@\S+\.\S+$/.test(em)){$('semm').textContent='Adresse e-mail invalide.';return}b.disabled=true;$('semm').textContent='Envoi…';
    try{await sendSignInLinkToEmail(AUTH,em,{url:location.origin+location.pathname,handleCodeInApp:true});local.pendingEmail=em;saveLS();$('semm').textContent='E-mail envoyé ! Ouvrez le lien reçu sur ce téléphone (regardez aussi dans les spams).'}catch(e){console.error(e);$('semm').textContent='Envoi impossible pour le moment. Réessayez plus tard.'}b.disabled=false;return}
  if(b.id==='uselink'){const v=$('plk').value.trim();if(!v)return;b.disabled=true;const ok=await finishEmailLink(v);b.disabled=false;if(ok)close();return}
  if(b.id==='joinbtn')joinSheet();
  if(b.id==='jpaste'){try{$('jlk').value=await navigator.clipboard.readText()}catch(e){$('jmsg').textContent='Collage automatique impossible : appuyez longuement dans la case puis « Coller ».'}return}
  if(b.id==='jgo'){if(joinLink($('jlk').value)){close();toast('Événement ajouté ! Touchez votre prénom pour commencer.')}else $('jmsg').textContent='Ce lien ne ressemble pas à une invitation Chacun sa part.';return}
  if(b.id==='shx')close();
  if(b.id==='back'){gid=null;home();scrollTo(0,0)}
  if(b.id==='arch'){local.arch[gid]=true;saveLS();syncUser();gid=null;home();scrollTo(0,0);toast('Événement archivé. Retrouvez-le en bas de « Mes groupes ».')}
  if(b.id==='unarch'){delete local.arch[gid];saveLS();syncUser();render();toast('Événement sorti des archives.')}
  if(b.id==='shareapp')shareApp();
  if(b.id==='gmore')groupForm(g);
  if(b.id==='invite'||b.id==='gshare')inviteSheet();
  if(b.id==='ishare'){try{await navigator.share({title:INV.name,text:`Rejoins « ${INV.name} » sur Chacun sa part :`,url:link(INV.id)})}catch(e){if(e.name!=='AbortError'){$('icopy').click()}}}
  if(b.id==='icopy'){try{await navigator.clipboard.writeText(link(INV.id));$('imsg').textContent='Lien copié. Collez-le dans un SMS ou WhatsApp.'}catch(e){$('ilink').select();$('imsg').textContent='Sélectionnez le lien ci-dessus et copiez-le.'}}
  if(b.id==='fab'){gid&&g?form():groupForm()}
  if(b.id==='gleave'){delete local.groups[gid];saveLocal();if(SUBS[gid]){SUBS[gid].forEach(u=>u());delete SUBS[gid]}delete GROUPS[gid];gid=null;close()}
  if(b.id==='gdel'){if(b.dataset.sure){const id=gid;(EXP[id]||[]).forEach(e=>W(deleteDoc(expRef(id,e.id))));(ITEMS[id]||[]).forEach(i=>W(deleteDoc(doc(fs,'groups',id,'items',i.id))));W(deleteDoc(gRef(id)));delete local.groups[id];saveLocal();gid=null;close()}else{b.dataset.sure=1;b.textContent='Confirmer : supprimer le groupe et ses dépenses pour tous'}}
});
document.addEventListener('input',e=>{if(e.target.id==='mtx')$('mwa').href='https://wa.me/?text='+encodeURIComponent(e.target.value);if(e.target.id==='fa')shares()});
document.addEventListener('change',async e=>{
  if(e.target.id==='frc'&&e.target.files[0]){const bt=$('ef').querySelector('.go');bt.disabled=true;try{F.receipt=await shrink(e.target.files[0])}catch(x){toast('Cette photo ne peut pas être lue.')}bt.disabled=false;$('rcp').innerHTML=rcPrev();return}
  if((e.target.dataset.avp||e.target.id==='pph')&&e.target.files[0]){try{const u=await shrinkAv(e.target.files[0]);if(e.target.id==='pph'){PPH=u;W(S_merge(['profiles',ME],{photo:u,at:Date.now()}).then(()=>toast('Photo de profil enregistrée.')));$('pprev').style.cssText=`width:112px;height:112px;background:#ddd url('${u}') center/cover`;$('pprev').textContent=''}else W(S_merge(['profiles',ME],{photo:u,at:Date.now()}))}catch(x){toast('Cette photo ne peut pas être lue.')}return}
  if(e.target.id==='gph'&&e.target.files[0]){$('gsub').disabled=true;$('gphm').textContent='Préparation de la photo…';
    try{PH=await shrink(e.target.files[0]);$('gprev').style.cssText='height:120px;border-radius:14px;'+ban('',PH);$('gphm').textContent=''}catch(x){$('gphm').textContent='Cette photo ne peut pas être lue.'}
    $('gsub').disabled=false;return}
  const id=e.target.dataset.rn;if(id){const g=G();W(updateDoc(gRef(gid),{people:g.people.map(p=>p.id===id?{...p,name:e.target.value.trim()||'Sans nom'}:p)}))}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,g=G();document.activeElement?.blur?.();
  if(f.id==='cef'){const em=$('cem').value.trim();if(!/^\S+@\S+\.\S+$/.test(em)){$('cemm').textContent='Indiquez une adresse e-mail valide.';return}f.querySelector('.go').disabled=true;const ok=await completeLink(em,PENDING_LINK);f.querySelector('.go').disabled=false;if(ok){PENDING_LINK=null;close()}else $('cemm').textContent='Connexion impossible avec cette adresse.';return}
  if(f.id==='prf'){const n=$('pnm').value.trim();if(!n)return;SAVENAME(n);W(S_merge(['profiles',ME],{name:n,wero:okW($('pwe').value)?$('pwe').value.trim():null,at:Date.now()}));close();return}
  if(f.id==='pf'){const id=f.dataset.it,i=(ITEMS[gid]||[]).find(x=>x.id===id);if(!i)return;const a=Math.round(parseFloat(($('pa').value||'').replace(/\s/g,'').replace(',','.'))*100)/100,w=$('pw').value,t=tagVal();
    if(a>0){W(S_upd(['groups',gid,'items',id],{price:a,who:w,tag:t||null}));W(S_set(['groups',gid,'exp','it'+id],{label:i.label,amount:a,payer:w,shares:Object.fromEntries(g.people.map(p=>[p.id,PT(p)])),date:today(),tag:t||null,fromItem:id,by:ME,at:Date.now()}));saveTag(g,t)}
    else{W(S_upd(['groups',gid,'items',id],{price:null}));W(S_del(['groups',gid,'exp','it'+id]))}
    close();return}
  if(f.id==='itf'){const l=$('itl').value.trim();if(!l)return;LASTCAT=$('itc').value;W(setDoc(doc(fs,'groups',gid,'items',rid(12)),{label:l,who:$('itw').value||null,cat:LASTCAT||null,done:false,by:ME,at:Date.now()}));$('itl').value='';return}
  if(f.id==='catf'){const n=$('catn').value.trim().slice(0,30);if(!n)return;const c=CATS(g);if(!c.some(x=>norm(x)===norm(n))&&c.length<30)W(updateDoc(gRef(gid),{cats:[...c,n]}));$('catn').value='';setTimeout(catSheet,300);return}
  if(f.id==='ef'){const a=Math.round(parseFloat($('fa').value.replace(/\s/g,'').replace(',','.'))*100)/100;
    if(!(a>0)){$('fe').textContent='Indiquez un montant valide.';return}
    if(!Object.values(F.shares).some(v=>v>0)){$('fe').textContent='Au moins une personne doit avoir une part.';return}
    const o={label:$('fl').value.trim(),amount:a,payer:$('fp').value,date:$('fd').value||today(),shares:F.shares,tag:tagVal()||null,receipt:okRc(F.receipt)?F.receipt:null};saveTag(g,o.tag);
    if(F.id)W(updateDoc(expRef(gid,F.id),o));else W(setDoc(expRef(gid,rid(12)),{...o,by:ME,byName:nm(g,myPid(g)||''),at:Date.now()}));const np=g.people.map(p=>F.shares[p.id]>0&&F.shares[p.id]!==p.parts?{...p,parts:F.shares[p.id]}:p);if(np.some((p,i)=>p!==g.people[i]))W(updateDoc(gRef(gid),{people:np}));close();tab='ops';render()}
  if(f.id==='gf'){const c=$('gc').querySelector('[aria-pressed=true]').dataset.gc,n=$('gn').value.trim(),ph=okPh(PH)||null,k=($('gk').querySelector('[aria-pressed=true]')||{dataset:{}}).dataset.gk||'comptes';
    if(g){W(updateDoc(gRef(g.id),{name:n,color:c,photo:ph,when:okD($('gd').value)?$('gd').value:null,time:okT($('gt').value)?$('gt').value:null,place:$('gl').value.trim().slice(0,120)||null,kind:k,share:k==='amene'&&$('gsh').getAttribute('aria-pressed')==='true'}));close();return}
    local.name=$('gm').value.trim();saveLocal();const me=P($('gm').value.trim(),1),ps=[me,...$('go').value.split(',').map(x=>x.trim()).filter(Boolean).map(x=>P(x,1))],id=rid(20);
    local.groups[id]=me.id;saveLocal();
    W(setDoc(gRef(id),{name:n,color:c,photo:ph,when:okD($('gd').value)?$('gd').value:null,time:okT($('gt').value)?$('gt').value:null,place:$('gl').value.trim().slice(0,120)||null,kind:k,share:k==='amene'&&$('gsh').getAttribute('aria-pressed')==='true',people:ps,claims:{[me.id]:ME},by:ME,np:ps.length,at:Date.now()}));if(!isAdmDev())setDoc(doc(fs,'users',ME),{cr:increment(1),crd:true},{merge:true}).catch(()=>{});gid=id;tab='ops';watch(id);inviteSheet({id,name:n});return;close()}
  if(f.id==='np'){const n=$('npn').value.trim();if(!n)return;const p=P(n,1);W(updateDoc(gRef(gid),{people:[...g.people,p]}).then(()=>{if(!myPid(G()))claim(p.id)}))}
});

const PSUB={},PLOAD={};
function watchProf(u){if(!u||PSUB[u])return;PSUB[u]=onSnapshot(doc(fs,'profiles',u),s=>{PLOAD[u]=1;if(s.exists())PROFILES[u]=s.data();else delete PROFILES[u];render()},e=>console.error(e))}
function watch(id){if(SUBS[id])return;
  SUBS[id]=[onSnapshot(gRef(id),s=>{if(s.exists()){const d=s.data();GROUPS[id]={id,people:[],claims:{},...d};Object.values(GROUPS[id].claims||{}).forEach(watchProf);if(!Array.isArray(GROUPS[id].people))GROUPS[id].people=[];delete MISSING[id]}else{delete GROUPS[id];MISSING[id]=1}render()},e=>{console.error(e);MISSING[id]=1;render()}),
    onSnapshot(collection(fs,'groups',id,'exp'),s=>{EXP[id]=s.docs.map(x=>({id:x.id,...x.data()}));render()},e=>console.error(e)),
    onSnapshot(collection(fs,'groups',id,'items'),s=>{ITEMS[id]=s.docs.map(x=>({id:x.id,...x.data()}));render()},e=>console.error(e))]}

function joinFromHash(){const m=location.hash.match(/^#g=([a-z0-9]{10,40})$/);if(!m)return;const id=m[1];
  if(!(id in local.groups)){local.groups[id]=null;saveLocal()}
  history.replaceState(null,'',location.pathname);gid=id;tab='ops';if(fs&&ME)watch(id);render()}
addEventListener('hashchange',joinFromHash);

if(!cfg||!cfg.apiKey||cfg.apiKey.includes('A_REMPLIR')){
  $('groups').innerHTML='<div class="card" style="padding:18px"><b class="P">Configuration à terminer</b><p class="mute" style="margin:6px 0 0">Le fichier config.js doit contenir la configuration Firebase du projet.</p></div>';
}else{
  const app=initializeApp(cfg);fs=getFirestore(app);const auth=getAuth(app);auth.languageCode='fr';
  joinFromHash();
  AUTH=auth;let linkDone=false;
  onAuthStateChanged(auth,u=>{if(!u){signInAnonymously(auth).catch(e=>{console.error(e);$('groups').innerHTML='<p class="mute">Connexion impossible. Vérifiez votre connexion internet puis rechargez la page.</p>'});return}
    ME=u.uid;ping();watchProf(ME);watchUser(ME);Object.keys(local.groups).forEach(watch);render();if(!linkDone){linkDone=true;finishEmailLink()}});
}
home();

// Mise à jour automatique (utile surtout pour l'appli installée sur l'écran d'accueil)
const MYV=(()=>{try{return new URL(import.meta.url).searchParams.get('v')||''}catch(e){return ''}})();
async function checkUpd(){try{if(!MYV)return;const r=await fetch('/version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const {v}=await r.json();
  if(!v||v===MYV)return;let tried=null;try{tried=sessionStorage.getItem('csp-upd')}catch(e){}if(tried===v)return;
  const ov=document.getElementById('ov'),busy=ov&&!ov.hidden,ae=document.activeElement;if(busy||(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)))return;
  try{sessionStorage.setItem('csp-upd',v)}catch(e){}location.replace(location.pathname+'?u='+v+location.hash)}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpd()});
addEventListener('pageshow',e=>{if(e.persisted)checkUpd()});
setTimeout(checkUpd,2500);setInterval(()=>{if(document.visibilityState==='visible')checkUpd()},5*60*1000);
/* Pop-up Agent Estimation (univers du site agent-estimation.fr) : 1 fois par jour, jamais pendant une saisie, pas à la 1re ouverture d'un lien d'invitation */
(function(){
  const URL_AE='https://agent-estimation.fr/?utm_source=chacunsapart&utm_medium=popup&utm_campaign=app';
  const B='#2B4BFF',Y='#FFD60A',K='#0B0F1F',C='#FFF7E6';
  const day=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
  const force=/[?&]pub\b/.test(ARR.q);
  function can(){
    if(force)return true;
    try{if(localStorage.getItem('csp-ad')===day())return false}catch(e){}
    if(/[#&]g=/.test(ARR.h))return false;
    const ov=document.getElementById('ov');if(ov&&!ov.hidden)return false;
    const ae=document.activeElement;if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))return false;
    return true}
  const robot=`<svg class="ae-rb" viewBox="0 0 200 250" aria-hidden="true"><g class="ae-ant" style="transform-origin:100px 46px"><line x1="100" y1="46" x2="100" y2="22" stroke="${K}" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="16" r="11" fill="${Y}" stroke="${K}" stroke-width="5"/></g><rect x="22" y="76" width="20" height="38" rx="9" fill="${Y}" stroke="${K}" stroke-width="5"/><rect x="158" y="76" width="20" height="38" rx="9" fill="${Y}" stroke="${K}" stroke-width="5"/><rect x="40" y="46" width="120" height="98" rx="28" fill="${B}" stroke="${K}" stroke-width="6"/><rect x="58" y="64" width="84" height="58" rx="18" fill="${K}"/><g class="ae-eyes" style="transform-origin:100px 92px"><rect x="73" y="80" width="17" height="22" rx="8" fill="${Y}"/><rect x="110" y="80" width="17" height="22" rx="8" fill="${Y}"/></g><path d="M86 110 Q100 119 114 110" fill="none" stroke="${Y}" stroke-width="5" stroke-linecap="round"/><rect x="56" y="154" width="88" height="72" rx="22" fill="${B}" stroke="${K}" stroke-width="6"/><circle class="ae-pulse" cx="100" cy="190" r="13" fill="${Y}" stroke="${K}" stroke-width="4" style="transform-origin:100px 190px"/><rect x="22" y="164" width="34" height="16" rx="8" fill="${Y}" stroke="${K}" stroke-width="5"/><g class="ae-wave" style="transform-origin:148px 172px"><rect x="144" y="164" width="34" height="16" rx="8" fill="${Y}" stroke="${K}" stroke-width="5"/></g><rect x="70" y="226" width="22" height="16" rx="6" fill="${K}"/><rect x="108" y="226" width="22" height="16" rx="6" fill="${K}"/></svg>`;
  const human=`<div class="ae-hu"><svg viewBox="0 0 200 250" aria-hidden="true"><path d="M24 250 Q24 160 100 160 Q176 160 176 250 Z" fill="${Y}" stroke="${K}" stroke-width="6" stroke-linejoin="round"/><path d="M78 160 L100 196 L122 160" fill="${C}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/></svg><div class="ae-ph"><picture><source srcset="/ae/celine.webp" type="image/webp"><img src="/ae/celine.jpg" alt="Céline LEVRAT, conseillère immobilière" width="480" height="480"></picture></div></div>`;
  const spark=`<svg class="ae-sp" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 2 L36 24 L58 30 L36 36 L30 58 L24 36 L2 30 L24 24 Z" fill="${Y}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/></svg>`;
  const pin=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
  function show(){
    if(!can()||document.getElementById('aepop'))return;
    try{localStorage.setItem('csp-ad',day())}catch(e){}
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
<div class="rw"><div class="vis">${robot}<span class="fc"><picture><source srcset="/ae/celine.webp" type="image/webp"><img src="/ae/celine.jpg" alt="Céline LEVRAT" width="480" height="480"></picture></span></div>
<div><div class="ttl" id="aeT" role="heading" aria-level="2">Quelle est la <span>valeur réelle</span> de votre bien&nbsp;?</div><div class="sub">Estimation en 2 min · Rendez-vous offert</div></div></div>
<div class="bt"><a class="cta" href="${URL_AE}" target="_blank" rel="noopener">Estimer mon bien <span aria-hidden="true">→</span></a><a class="tel" href="tel:+33603580316" aria-label="Appeler Céline au 06 03 58 03 16"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg></a></div></div>`;
    const prev=document.activeElement;
    const close=()=>{w.remove();st.remove();document.removeEventListener('keydown',esc);try{prev&&prev.focus&&prev.focus()}catch(e){}};
    const esc=e=>{if(e.key==='Escape')close()};
    w.addEventListener('click',e=>{if(e.target===w||e.target.closest('.x,a'))setTimeout(close,0)});
    document.addEventListener('keydown',esc);
    document.body.appendChild(w);
  }
  setTimeout(()=>{if(can())show();else if(!force){let n=0;const t=setInterval(()=>{if(++n>20||document.getElementById('aepop')){clearInterval(t);return}try{if(localStorage.getItem('csp-ad')===day()){clearInterval(t);return}}catch(e){}if(/[#&]g=/.test(ARR.h)){clearInterval(t);return}if(can()){clearInterval(t);show()}},3000)}},3000);
})();
