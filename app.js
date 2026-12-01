const K="piggybank_simple",$=id=>document.getElementById(id);
const peso=n=>"₱"+Number(n).toLocaleString("en-PH",{minimumFractionDigits:2,maximumFractionDigits:2});
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let D={users:{},goals:[],tx:[],notes:{}},S=null;
const load=()=>{try{const r=localStorage.getItem(K);if(r){D=JSON.parse(r);D.notes=D.notes||{}}}catch(e){}};
const save=()=>{try{localStorage.setItem(K,JSON.stringify(D))}catch(e){}};
load();try{S=sessionStorage.getItem(K+"_s")}catch(e){}
const setS=v=>{S=v;try{v?sessionStorage.setItem(K+"_s",v):sessionStorage.removeItem(K+"_s")}catch(e){}};
const H=async(p,s)=>{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s+":"+p));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")};
const say=(id,t,ok)=>{const e=$(id);e.textContent=t;e.className="msg"+(ok?" ok":"")};
const me=()=>D.users[S],partner=()=>Object.values(D.users).find(u=>u.id!==S);
const byEmail=e=>Object.values(D.users).find(u=>u.email===e.trim().toLowerCase());
let today=new Date();let view=new Date(today.getFullYear(),today.getMonth(),1),selDay=iso(today),tt;
const net=f=>D.tx.filter(f).reduce((a,t)=>a+(t.type==="out"?-t.amt:t.amt),0);
function startDay(){const ds=Object.values(D.users).map(u=>u.created?iso(new Date(u.created)):"9999").concat(D.tx.map(t=>t.d));return ds.sort()[0]||"9999"}
function toast(t){$("toast").textContent=t;$("toast").classList.remove("hide");clearTimeout(tt);tt=setTimeout(()=>$("toast").classList.add("hide"),6000)}

/* ---------- AMOUNT INPUTS (1,000 / 100,000) ---------- */
const fmtAmt=el=>{const v=el.value.replace(/[^0-9.]/g,""),p=v.split(".");
  const i=p[0].replace(/^0+(?=\d)/,"").replace(/\B(?=(\d{3})+(?!\d))/g,",");
  el.value=p.length>1?i+"."+p.slice(1).join("").slice(0,2):i};
const num=el=>parseFloat(el.value.replace(/,/g,""));
["gAmt","xAmt"].forEach(id=>$(id).addEventListener("input",e=>fmtAmt(e.target)));

/* ---------- AUTH ---------- */
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{
  document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("on",x===b));
  $("fLogin").classList.toggle("hide",b.dataset.tab!=="login");
  $("fSignup").classList.toggle("hide",b.dataset.tab!=="signup");
  $("fForgot").classList.toggle("hide",b.dataset.tab!=="forgot");say("aMsg","")});
$("fSignup").onsubmit=async e=>{e.preventDefault();load();
  const email=$("sEmail").value.trim().toLowerCase();
  if(byEmail(email))return say("aMsg","An account with that email already exists.");
  if(Object.keys(D.users).length>=2)return say("aMsg","This piggy bank already has two members.");
  const id=uid(),salt=uid();
  D.users[id]={id,created:Date.now(),name:$("sName").value.trim(),email,salt,pw:await H($("sPw").value,salt),q:$("sQ").value,a:await H($("sA").value.trim().toLowerCase(),salt)};
  D.notes[id]=[];const p=partner();save();setS(id);
  if(p){D.notes[p.id].push({id:uid(),ts:Date.now(),text:D.users[id].name+" joined your piggy bank. 🎉",read:false});save()}
  e.target.reset();route()};
$("fLogin").onsubmit=async e=>{e.preventDefault();load();
  const u=byEmail($("lEmail").value);
  if(!u||u.pw!==await H($("lPw").value,u.salt))return say("aMsg","Wrong email or password.");
  setS(u.id);e.target.reset();route();
  const n=(D.notes[u.id]||[]).filter(x=>!x.read).length;if(n)toast("You have "+n+" new notification"+(n>1?"s":"")+" 🔔")};
$("fForgot").onsubmit=async e=>{e.preventDefault();load();
  const u=byEmail($("fEmail").value);
  if($("fStep2").classList.contains("hide")){
    if(!u)return say("aMsg","No account found with that email.");
    $("fQ").textContent=u.q;$("fStep2").classList.remove("hide");$("fA").required=$("fPw").required=true;$("fBtn").textContent="Reset password";say("aMsg","Answer your security question to continue.",1);return}
  if(!u||u.a!==await H($("fA").value.trim().toLowerCase(),u.salt))return say("aMsg","That answer does not match.");
  u.pw=await H($("fPw").value,u.salt);save();
  $("fStep2").classList.add("hide");$("fA").required=$("fPw").required=false;$("fBtn").textContent="Find my account";e.target.reset();
  document.querySelector('[data-tab="login"]').click();say("aMsg","Password updated. You can log in now.",1)};
$("out").onclick=()=>{setS(null);$("notes").classList.add("hide");route()};

/* ---------- NOTIFICATIONS ---------- */
function notify(text){const p=partner();if(p){(D.notes[p.id]=D.notes[p.id]||[]).push({id:uid(),ts:Date.now(),text,read:false})}}
function bell(){const l=D.notes[S]||[],n=l.filter(x=>!x.read).length;
  $("bc").textContent=n;$("bc").classList.toggle("hide",!n);
  $("notes").innerHTML="<h2>Notifications</h2>"+(l.length?l.slice().reverse().slice(0,15).map(x=>`<div class="note ${x.read?"":"new"}">${esc(x.text)}<div class="sub">${new Date(x.ts).toLocaleString("en-PH",{dateStyle:"medium",timeStyle:"short"})}</div></div>`).join(""):'<div class="empty">Nothing yet.</div>')}
$("bell").onclick=()=>{const closed=$("notes").classList.toggle("hide");
  if(!closed){load();bell();(D.notes[S]||[]).forEach(x=>x.read=true);save();$("bc").classList.add("hide")}};
addEventListener("storage",e=>{if(e.key!==K||!S)return;const before=(D.notes[S]||[]).length;load();
  if(!D.users[S])return;const l=D.notes[S]||[];
  if(l.length>before)toast("🔔 "+l[l.length-1].text);render()});

/* ---------- APP ---------- */
let selGoal=null,confirmG=null,confirmT=null,phFor=null;
const shrink=f=>new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const s=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.75))};im.src=r.result};r.readAsDataURL(f)});
$("phIn").onchange=async e=>{const f=e.target.files[0];if(!f||!phFor)return;try{const p=await shrink(f);load();const g=D.goals.find(x=>x.id===phFor);if(g){g.photo=p;save()}}catch(x){}phFor=null;render()};
const P=g=>g&&g.partners?g.partners:["Partner 1","Partner 2"];
const curGoal=()=>D.goals.find(g=>g.id===selGoal)||D.goals[0]||null;
const whoSet=(g,k)=>new Set(D.tx.filter(t=>t.g===g.id&&t.d===k&&t.type==="in"&&(t.who===0||t.who===1)).map(t=>t.who));
function render(){
  const m=me(),p=partner();
  $("who").textContent="Hi "+m.name+(p?" · saving with "+p.name:" · waiting for your partner to sign up");
  const mine=D.tx.filter(t=>t.u===m.id),dep=mine.filter(t=>t.type==="in").reduce((a,t)=>a+t.amt,0),wd=mine.filter(t=>t.type==="out").reduce((a,t)=>a+t.amt,0);
  $("myNet").textContent="₱******";$("myDW").textContent="Deposited ₱**** · Withdrawn ₱****";
  const pc=g=>Math.max(0,Math.min(100,net(t=>t.g===g.id)/g.target*100));
  const tot=D.goals.reduce((a,g)=>a+g.target,0),all=tot?D.goals.reduce((a,g)=>a+Math.min(g.target,Math.max(0,net(t=>t.g===g.id))),0)/tot*100:0;
  $("allPct").textContent=all.toFixed(1)+"%";$("allBar").style.width=all+"%";
  if(!D.goals.find(g=>g.id===selGoal))selGoal=D.goals[0]?D.goals[0].id:null;
  $("goals").innerHTML=D.goals.length?D.goals.map(g=>{const x=pc(g),n=P(g),dl=Math.ceil((new Date(g.date+"T00:00")-new Date(iso(today)+"T00:00"))/864e5);
    return `<div class="goal ${g.id===selGoal?"sel":""} ${x>=100?"done":""}" data-g="${g.id}">${g.photo?`<img class="gph" src="${g.photo}" alt="">`:""}<div class="row"><b>${esc(g.name)}</b><b>${x.toFixed(1)}%</b></div><div class="bar"><i style="width:${x}%"></i></div>
    <div class="sub">${esc(n[0])} &amp; ${esc(n[1])} · ${x>=100?"Goal reached! 🎉":dl<0?"target date passed":dl+" days left"} (${g.date})</div><div class="gact">${confirmG===g.id?`<span class="sub">Remove this goal and all its entries?</span><button class="wd" data-delyes="${g.id}">Yes, remove</button><button class="ghost" data-delno="1">Cancel</button>`:`<button class="ghost" data-ph="${g.id}">${g.photo?"Change photo":"Add photo"}</button>${g.photo?`<button class="ghost" data-phrm="${g.id}">Remove photo</button>`:""}<button class="ghost" data-delg="${g.id}" aria-label="Remove goal ${esc(g.name)}">Remove goal</button>`}</div></div>`}).join(""):'<div class="empty">No goals yet. Add your first one below.</div>';
  $("xGoal").innerHTML=D.goals.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join("");
  if(selGoal)$("xGoal").value=selGoal;
  const old=$("xWho").value,g0=curGoal();
  $("xWho").innerHTML=g0?P(g0).map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join(""):"";if(old!=="")$("xWho").value=old;
  const last=D.goals[D.goals.length-1];if(last&&!$("gP1").value&&!$("gP2").value){$("gP1").value=P(last)[0];$("gP2").value=P(last)[1]}
  cal(m);bell();
}
function stats(g){if(!g||!g.created)return null;const td=iso(today);let miss=0,both=0,part=0,run=0;
  for(let d=new Date(g.created+"T00:00");iso(d)<=td;d.setDate(d.getDate()+1)){const k=iso(d),w=whoSet(g,k).size;
    if(k===td){if(w===2)run++;continue}
    if(w===2){both++;run++}else{if(w===1)part++;else miss++;run=0}}
  return{miss,both,part,streak:run}}
function cal(m){
  const g=curGoal(),names=P(g),td=iso(today);
  $("calGoal").textContent=g?"Calendar for: "+g.name+" ("+names[0]+" & "+names[1]+")":"Add a goal to start tracking your saving days.";
  $("mTitle").textContent=view.toLocaleString("en-US",{month:"long",year:"numeric"});
  $("dows").innerHTML=["S","M","T","W","T","F","S"].map(d=>`<div class="dow">${d}</div>`).join("");
  const first=new Date(view.getFullYear(),view.getMonth(),1).getDay(),n=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
  let h="";for(let i=0;i<first;i++)h+='<div class="day blank"></div>';
  for(let d=1;d<=n;d++){const k=iso(new Date(view.getFullYear(),view.getMonth(),d));let cl="",my=0;
    if(g){const w=whoSet(g,k).size;cl=w===2?"g":w===1?"y":(k<td&&g.created&&k>=g.created?"r":"");
      my=D.tx.filter(t=>t.g===g.id&&t.d===k&&t.type==="in"&&t.u===m.id).reduce((a,t)=>a+t.amt,0)}
    h+=`<button class="day ${cl} ${k===selDay?"sel":""} ${k===td?"today":""}" data-d="${k}">${d}${my>0?`<small>${my>=1000?+(my/1000).toFixed(1)+"k":Math.round(my)}</small>`:""}</button>`}
  $("cal").innerHTML=h;$("dTitle").textContent="Your entries on "+selDay;
  const st=stats(g);$("stats").innerHTML=st?"🔥 Streak: <b>"+st.streak+"</b> day"+(st.streak===1?"":"s")+" · ✅ Both saved: <b>"+st.both+"</b> · 🟡 One saved: <b>"+st.part+"</b> · 🔴 Missed: <b>"+st.miss+"</b>":"";
  if(!g){$("dStatus").textContent="";$("list").innerHTML='<div class="empty">No goal yet.</div>';return}
  const w=whoSet(g,selDay);$("dStatus").textContent=names.map((x,i)=>x+(w.has(i)?" ✓ saved":" ✕ not yet")).join("  ·  ")+(w.size===0&&selDay<td&&g.created&&selDay>=g.created?"  ·  🔴 Nobody saved on this day":"");
  const items=D.tx.filter(t=>t.g===g.id&&t.d===selDay&&t.u===m.id).sort((a,b)=>b.ts-a.ts);
  $("list").innerHTML=items.length?items.map(t=>
    `<div class="tx"><div><b>${esc(names[t.who]!==undefined?names[t.who]:"")}</b><div class="sub">${t.type==="in"?"Deposit":"Withdrawal"}${t.note?" · "+esc(t.note):""}</div></div>
    <div style="text-align:right"><div class="${t.type==="in"?"dep":"out"}">${t.type==="in"?"+":"−"}₱••••</div>${confirmT===t.id?`<button class="ghost wd" data-rmy="${t.id}" style="color:#fff;border:0">Yes, remove</button> <button class="ghost" data-rmn="1">Cancel</button>`:`<button class="ghost" data-rm="${t.id}">Remove</button>`}</div></div>`).join(""):'<div class="empty">No entries of yours for this goal on this day.</div>'}
function addTx(type){
  load();const m=me(),goal=D.goals.find(x=>x.id===$("xGoal").value),amt=num($("xAmt")),d=$("xDate").value,who=parseInt($("xWho").value,10);
  if(!goal)return say("xMsg","Add a savings goal first.");
  if(!(amt>0)||!d||!(who===0||who===1))return say("xMsg","Choose who is contributing, then enter a valid amount and date.");
  if(type==="out"&&amt>net(t=>t.g===goal.id&&t.who===who&&t.u===m.id))return say("xMsg","You can only withdraw up to what you recorded for this person on this goal.");
  D.tx.push({id:uid(),ts:Date.now(),g:goal.id,u:m.id,who,type,amt,d,note:$("xNote").value.trim()});
  const nm=P(goal)[who];
  notify(type==="in"?nm+" added a contribution to “"+goal.name+"” 🐷":nm+" took money out of “"+goal.name+"”.");
  save();selGoal=goal.id;selDay=d;view=new Date(d.slice(0,4),d.slice(5,7)-1,1);$("xAmt").value=$("xNote").value="";
  say("xMsg",(type==="in"?"Deposit":"Withdrawal")+" recorded. Your partner was notified (without the amount).",1);render()}
$("bDep").onclick=()=>addTx("in");$("bWd").onclick=()=>addTx("out");
$("xGoal").onchange=()=>{selGoal=$("xGoal").value;render()};
$("goals").onclick=e=>{const q=e.target.closest("button");if(q){const d=q.dataset;if(d.delg){confirmG=d.delg;render();return}if(d.delno){confirmG=null;render();return}if(d.ph){phFor=d.ph;$("phIn").value="";$("phIn").click();return}if(d.phrm){load();const pg=D.goals.find(y=>y.id===d.phrm);if(pg){pg.photo="";save()}render();return}}const x=e.target.closest("[data-delyes]");
  if(x){load();const g=D.goals.find(y=>y.id===x.dataset.delyes);
    if(g){confirmG=null;D.goals=D.goals.filter(y=>y.id!==g.id);D.tx=D.tx.filter(t=>t.g!==g.id);notify(me().name+" removed the goal “"+g.name+"”");save();render()}return}
  const b=e.target.closest("[data-g]");if(b){selGoal=b.dataset.g;render()}};
$("fGoal").onsubmit=async e=>{e.preventDefault();const pf=$("gPh").files[0];let ph="";if(pf){try{ph=await shrink(pf)}catch(x){}}load();
  const a=$("gP1").value.trim(),b=$("gP2").value.trim(),name=$("gName").value.trim();
  if(!a||!b||a.toLowerCase()===b.toLowerCase())return say("gMsg","Enter two different partner names to complete the goal.");
  const tg=num($("gAmt"));if(!(tg>0))return say("gMsg","Enter a valid target amount.");
  const g={id:uid(),name,target:tg,date:$("gDate").value,partners:[a,b],created:iso(today),photo:ph};
  D.goals.push(g);selGoal=g.id;notify(me().name+" added a new goal: “"+name+"”");save();
  e.target.reset();$("gP1").value=a;$("gP2").value=b;say("gMsg","Goal added.",1);render()};
$("cal").onclick=e=>{const b=e.target.closest("[data-d]");if(b){selDay=b.dataset.d;$("xDate").value=selDay;render()}};
$("list").onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.rm){confirmT=d.rm;render()}
  else if(d.rmy){load();D.tx=D.tx.filter(t=>t.id!==d.rmy);confirmT=null;save();render()}
  else if(d.rmn){confirmT=null;render()}};
$("prev").onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()-1,1);render()};
$("next").onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()+1,1);render()};

function route(){const m=me();document.body.classList.toggle("loggedout",!m);
  $("auth").classList.toggle("hide",!!m);$("app").classList.toggle("hide",!m);
  if(m){$("xDate").value=iso(today);render()}}
if(S&&!D.users[S])setS(null);
setInterval(()=>{const n=new Date();if(iso(n)!==iso(today)){today=n;if(me())render()}},30000);
if(!(window.crypto&&crypto.subtle))document.body.insertAdjacentHTML("afterbegin","<p style='padding:12px'>This page needs a secure (https) connection to protect passwords.</p>");
route();
