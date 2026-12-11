(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fail(e){console.error('Decision deck:',e);var d=document.createElement('div');d.setAttribute('style','position:fixed;left:0;top:0;right:0;z-index:999;background:#1a0b10;color:#ffd9e2;padding:24px;font:14px/1.5 monospace');d.textContent='Decision deck content error: '+(e&&e.message||e);document.body.appendChild(d)}
const MD=window.DD_MODEL;
if(!MD)return;
try{
const D={meta:{illustrative:MD.illustrative,storageKey:MD.storageKey},format:MD.format,ui:MD.ui,model:MD.model};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const INK='#eef0f6',MUTE='#8d93a5',DIM='#4b5060',WARN='#ffb23f',BG='#05060a',GREY='#6b7186';
const need=(c,m)=>{if(!c)throw new Error(m)};

/* ================= UI STRINGS ================= */
const UI=Object.assign({
  hintOr:'or',hintSpace:'space',hintBegin:'to begin',hintOverview:'overview',hintKeys:'all keys',
  keysHud:'? keys',auto:'AUTO',paused:'PAUSED',laser:'LASER',
  slideOf:'Slide {i} of {n}',stepOf:' · step {s}/{m}',nextUp:'Next: ',endOfDeck:'End of deck',
  reset:'Reset to defaults',resetDone:'Defaults restored',undo:'Undo',saved:'Assumption updated · autosaved',
  whatIf:'What-if: ',autoOn:'Auto-play on',autoOff:'Auto-play off',loopsPaused:'Loops paused',loopsRunning:'Loops running',
  still:'Still mode: everything visible',motion:'Motion on',noFullscreen:'Fullscreen not available',
  demoTitle:'Live demo link',demoText:'Opens in a new window; the deck stays on this slide. Stored only in this browser. Shift + D edits it later.',
  cancel:'Cancel',saveOpen:'Save and open',popup:'Pop-up blocked: allow pop-ups for this file',demoOpened:'Demo opened · deck holds slide {i}',demoBad:'Enter an http(s) or file link',
  keysTitle:'Keys',close:'Close',
  keyList:[['→ space','next build step / slide'],['← ⇧space','back'],['O','overview grid'],['N','speaker notes'],['L','laser pointer'],['P','pause loops'],['A','auto-play'],['F','fullscreen'],['1 2 3','what-if option 1 / 2 / 3'],['W','cycle what-if'],['D','open demo link'],['⇧D','edit demo link'],['S','still mode'],['Home End','first / last']],
  thrStay:'for {name} to stay cheaper',thrBecome:'for {name} to become cheaper',weAssume:'we assume',
  tagClose:'close call',tagMargin:'comfortable margin',tagNoFlip:'no flip in plausible range',tagNoEffect:'no effect',
  anyValue:'any value',never:'never',na:'n/a',minus:'minus',costDrivers:'Cost drivers: ',
  start:'start',month:'month',breakEvenAt:'break-even · month',
  notesPage:'Speaker notes',openDeck:'open deck',slidesWord:'slides'
},D.ui||{});

/* ================= STORAGE ================= */
const P=(D.meta&&D.meta.storageKey)||'deck';
const store={get(k){try{return localStorage.getItem(P+'.'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem(P+'.'+k,v)}catch(e){}}};

/* ================= MODEL ================= */
const M=D.model,F=D.format||{};
const IN=M.inputs,DER=M.derived||[],OUT=M.outputs||[],CAT=M.categories,OPD=M.options;
const CUR=F.currency||'$',LOC=F.locale||'en-US';
need(OPD.length===3,'model.options must hold exactly three options');
const OID=OPD.map(o=>o.id),OIDX=Object.fromEntries(OID.map((id,i)=>[id,i]));
need(new Set(OID).size===3,'model.options ids must be unique');
const INID=Object.fromEntries(IN.map(i=>[i.id,i]));
need(INID[M.horizon],'model.horizon must name an input id');
need(INID[M.perUnit.count],'model.perUnit.count must name an input id');
const CMP=M.compare;
need(CMP&&OIDX[CMP.from]!==undefined&&OIDX[CMP.to]!==undefined,'model.compare.from and .to must be option ids');
const RESERVED=['annual','once','upfront','credit','tco','gross','perUnit'];
CAT.forEach(c=>need(!RESERVED.includes(c.id),'category id "'+c.id+'" is reserved'));
const NAMES=[...IN.map(i=>i.id),...DER.map(d=>d.id),...OUT.map(o=>o.id),...OID];
need(new Set(NAMES).size===NAMES.length,'input, derived, output and option ids must all be different');
function compile(expr,where){
  let f;try{f=parseExpr(expr)}catch(e){throw new Error(where+': '+e.message+' in "'+expr+'"')}
  return (...v)=>{const ctx={};NAMES.forEach((n,k)=>ctx[n]=v[k]);try{return f(ctx)}catch(e){throw new Error(where+': '+e.message+' in "'+expr+'"')}};
}
DER.forEach(d=>d.f=compile(d.expr,'model.derived.'+d.id));
OUT.forEach(o=>o.f=compile(o.expr,'model.outputs.'+o.id));
OPD.forEach(o=>{o.cf={};Object.keys(o.costs||{}).forEach(k=>{need(CAT.some(c=>c.id===k),'option '+o.id+' costs.'+k+' is not a category');o.cf[k]=compile(o.costs[k],'option '+o.id+'.costs.'+k)});
  o.onceF=o.once?compile(o.once,'option '+o.id+'.once'):null;o.upF=o.upfront?compile(o.upfront,'option '+o.id+'.upfront'):null});
const OC=OPD.map(o=>o.color);
['--o1','--o2','--o3'].forEach((v,i)=>document.documentElement.style.setProperty(v,OC[i]));
const CATCOL=Object.fromEntries(CAT.map(c=>[c.id,c.color]));
const DEF={};IN.forEach(i=>DEF[i.id]=i.value);
let A=Object.assign({},DEF);
try{const s=JSON.parse(store.get('model')||'null');if(s)for(const k in DEF)if(typeof s[k]==='number'&&isFinite(s[k]))A[k]=s[k];}catch(e){}
const MU=F.monthShort||'mo',MP=F.monthPrefix||'M';

function core(a){
  const v=Object.assign({},a),vals=()=>NAMES.map(n=>v[n]);
  DER.forEach(d=>{v[d.id]=d.f(...vals())});
  const Y=a[M.horizon],cnt=a[M.perUnit.count],res={};
  OPD.forEach(o=>{
    const r={};CAT.forEach(c=>{r[c.id]=o.cf[c.id]?o.cf[c.id](...vals()):0});
    r.annual=CAT.reduce((t,c)=>t+r[c.id],0);
    r.once=o.onceF?o.onceF(...vals()):0;r.upfront=o.upF?o.upF(...vals()):r.once;
    r.credit=CAT.reduce((t,c)=>t+(c.credit?r[c.id]:0),0);
    r.tco=r.annual*Y+r.once;r.gross=r.tco-r.credit*Y;r.perUnit=r.tco/(cnt*Y*12);
    res[o.id]=r;v[o.id]=r;
  });
  OUT.forEach(o=>{v[o.id]=o.f(...vals())});
  const R=Object.assign({in:a,d:{}},res);
  DER.forEach(d=>R.d[d.id]=v[d.id]);OUT.forEach(o=>R[o.id]=v[o.id]);
  const b=res[CMP.from],t=res[CMP.to],dl=b.annual-t.annual,od=t.once-b.once;
  R.save=b.tco-t.tco;R.monthlySave=dl/12;
  R.payback=dl>0?Math.max(0,od/dl*12):(dl===0&&od<=0?0:Infinity);
  R.paybackMonth=isFinite(R.payback)?Math.max(1,Math.ceil(R.payback)):0;
  R.extra=od;R.costOnly=R.save-(b.credit-t.credit)*Y;
  R.years=Y;R.yearsLabel=(M.horizonLabel||'{n}-year').replace('{n}',Y);
  return R;
}
function calc(a){
  const R=core(a);
  if(M.lever&&INID[M.lever]){
    const s1=core(Object.assign({},a,{[M.lever]:a[M.lever]+1})).save-R.save;
    R.leverBE=s1?a[M.lever]-R.save/s1:NaN;
    R.leverPilot=isFinite(R.leverBE)?Math.max(1,Math.ceil(R.leverBE)):1;
  }else{R.leverBE=NaN;R.leverPilot=1}
  return R;
}
let R=calc(A),sel=parseInt(store.get('sel')||'1',10);if(!(sel>=0&&sel<3))sel=1;
const saveModel=()=>store.set('model',JSON.stringify(A));

/* ================= FORMAT ================= */
const MN='−';
const nf=(v,d=0)=>v.toLocaleString(LOC,{minimumFractionDigits:d,maximumFractionDigits:d});
function money(v){const s=v<0?MN:'';v=Math.abs(v);if(v>=1e6)return s+CUR+nf(v/1e6,2)+'M';if(v>=1e4)return s+CUR+Math.round(v/1e3)+'k';return s+CUR+nf(Math.round(v))}
const FMT={
  plain:v=>String(v),text:v=>String(v),money,money0:v=>(v<0?MN:'')+CUR+nf(Math.round(Math.abs(v))),
  moneys:v=>(v>=0?'+':'')+money(v),int:v=>nf(Math.round(v)),dec1:v=>nf(v,1),dec2:v=>nf(v,2),
  pct:v=>Math.round(v*100)+'%',pct0:v=>Math.round(v)+'%',cur2:v=>CUR+nf(v,2),curM:v=>CUR+nf(v,2)+'M',
  months:v=>isFinite(v)?(v<1?(F.lessThanMonth||'< 1 '+MU):Math.ceil(v)+' '+MU):(F.never||'never'),
  monthsBig:v=>isFinite(v)?MP+Math.max(1,Math.ceil(v)):(F.none||'none')
};
const fmtIn=(def,v)=>(FMT[def.fmt||'plain']||FMT.plain)(v)+(def.suffix||'');
function getPath(p){
  const parts=p.split('.');let o;
  if(parts[0]==='S')o=R[OID[sel]];else o=R;
  for(const q of (parts[0]==='S'?parts.slice(1):parts))o=o==null?undefined:o[q];
  return o;
}
/* plain text with {{path|fmt}} values filled in, for SVG labels */
const plain=s=>String(s==null?'':s).replace(/\{\{([^}|]+)(?:\|([^}|]*))?(?:\|[^}]*)?\}\}/g,(m,p,f)=>{const v=getPath(p.trim());return typeof v==='number'||typeof v==='string'?(FMT[f]||FMT.plain)(v):''});
/* inline markup: **bold**, ==accent==, [[tok:text]], {{path|fmt|class}}, \n */
function T(s){
  s=esc(s);
  s=s.replace(/\{\{([^}|]+)(?:\|([^}|]*))?(?:\|([^}|]*))?\}\}/g,(m,p,f,c)=>`<span data-bind="${p.trim()}" data-fmt="${f||''}" class="${c||''}"></span>`);
  s=s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/==(.+?)==/g,'<em>$1</em>').replace(/\[\[(\w+):(.+?)\]\]/g,'<span class="c-$1">$2</span>').replace(/\n/g,'<br>');
  return s;
}
const col=t=>t==null||t===''?INK:({'1':OC[0],'2':OC[1],'3':OC[2],w:WARN,m:MUTE,d:DIM})[t]||t;
const cls=t=>t?'c-'+t:'';
/* a number, bound to the model or fixed: {bind,fmt} | {val,fmt} | {text}; shared, suffix */
function stat(st,o={}){
  const at=[];
  if(st.shared)at.push(`data-shared="${esc(st.shared)}"`);
  if(st.bind)at.push(`data-bind="${esc(st.bind)}"`);
  if(st.val!=null)at.push(`data-val="${esc(st.val)}"`);
  if(st.fmt)at.push(`data-fmt="${esc(st.fmt)}"`);
  const body=st.bind||st.val!=null?'':esc(st.text);
  const c=[o.cls||'',st.color?cls(st.color):'',(o.count&&(st.bind||st.val!=null))?'count':'',st.glow?'glow-'+st.glow:''].filter(Boolean).join(' ');
  const tag=o.tag||'div',stl=o.style?` style="${o.style}"`:'';
  if(st.suffix)return `<${tag} class="${c}"${stl}><span ${at.join(' ')}>${body}</span>${esc(st.suffix)}</${tag}>`;
  return `<${tag} class="${c}" ${at.join(' ')}${stl}>${body}</${tag}>`;
}
const illus=()=>`<span class="illus">${esc(D.meta.illustrative||'illustrative')}</span>`;
const lcFirst=s=>s.charAt(0).toLowerCase()+s.slice(1),ucFirst=s=>s.charAt(0).toUpperCase()+s.slice(1);
const optName=id=>OPD[OIDX[id]];
const rise=(d,i)=>`class="rise" style="--d:${d}s"`;

/* ================= CHARTS ================= */
const DRAW={};
const sv=(w,h,inner)=>`<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%">${inner}</svg>`;
const BI=OIDX[CMP.from],TI=OIDX[CMP.to],CB=OC[BI],CT=OC[TI],OB=OPD[BI],OT=OPD[TI];

DRAW.bars=d=>{
  const c=d,it=c.items,mx=c.max||Math.max(...it.map(x=>x.value)),f=FMT[c.fmt||'plain'];
  const X0=Math.min(430,Math.max(300,Math.max(...it.map(x=>x.label.length))*13)),W=1080,bw=W-X0-130,rh=Math.min(104,Math.floor(620/it.length)),bh=Math.round(rh*.46);
  let s=`<text x="${X0}" y="18" fill="${MUTE}" font-size="16" letter-spacing="2">${esc(c.caption||'')}</text>`;
  it.forEach((x,i)=>{const y=50+i*rh,w=Math.max(2,x.value/mx*bw),hi=i===c.highlight,cl=hi?OC[1]:(x.color?col(x.color):GREY);
    s+=`<text x="${X0-20}" y="${y+bh*.7}" text-anchor="end" fill="${hi?INK:MUTE}" font-size="21" font-family="system-ui">${esc(x.label)}</text>`;
    s+=`<rect class="growx" style="--d:${.2+i*.1}s" x="${X0}" y="${y+4}" width="${w}" height="${bh}" rx="6" fill="${cl}"/>`;
    s+=`<text class="fade" style="--d:${.6+i*.1}s" x="${X0+w+14}" y="${y+bh*.72}" fill="${hi?OC[1]:INK}" font-size="24" font-weight="700">${esc(f(x.value))}</text>`});
  return sv(W,50+it.length*rh,s);
};
DRAW.span=d=>{
  const sp=d;
  const W=1680,H=230,x0=40,x1=W-40,yr=sp.axisMax||5,sx=v=>x0+(x1-x0)*v/yr,yo=b=>typeof b.years==='number'?b.years:getPath(b.years);let s='';
  s+=`<rect x="${x0}" y="70" width="${x1-x0}" height="46" rx="23" fill="rgba(255,255,255,.05)"/>`;
  (sp.bars||[]).forEach((b,k)=>{const y=k?132+(k-1)*26:70,h=k?16:46,c=col(b.color||'1'),yv=yo(b);
    s+=`<rect class="growx" style="--d:${k?.9:.5}s" x="${x0}" y="${y}" width="${sx(yv)-x0}" height="${h}" rx="${h/2}" fill="${c}" fill-opacity=".85"/>`;
    if(b.text){if(k){const short=sx(yv)-x0<560;s+=`<text x="${short?sx(yv)+12:sx(yv)-10}" y="${short?y+14:y+44}" text-anchor="${short?'start':'end'}" fill="${c}" font-size="18">${esc(plain(b.text))}</text>`}
      else s+=`<text class="fade" style="--d:1.1s" x="${x0+24}" y="101" fill="${BG}" font-size="20" font-weight="700">${esc(plain(b.text))}</text>`}});
  for(let i=0;i<=yr;i++)s+=`<line x1="${sx(i)}" x2="${sx(i)}" y1="60" y2="166" stroke="rgba(255,255,255,.15)"/><text x="${sx(i)}" y="218" text-anchor="${i===0?'start':i===yr?'end':'middle'}" fill="${MUTE}" font-size="20">${i===0?esc(sp.startLabel||UI.start):esc((sp.axisWord||'')+' '+i)}</text>`;
  const mk=sp.marker&&(typeof sp.marker.at==='number'?sp.marker.at:getPath(sp.marker.at));
  if(sp.marker)s+=`<g class="fade" style="--d:1.3s"><line x1="${sx(mk)}" x2="${sx(mk)}" y1="30" y2="166" stroke="${WARN}" stroke-width="2.5" stroke-dasharray="6 6"/><text x="${mk>yr*.7?sx(mk)-12:sx(mk)+12}" y="40" text-anchor="${mk>yr*.7?'end':'start'}" fill="${WARN}" font-size="20">${esc(plain(sp.marker.label))}</text></g>`;
  if(sp.title)s+=`<text x="${x0}" y="40" fill="${col((sp.bars[0]||{}).color||'1')}" font-size="20">${esc(plain(sp.title))}</text>`;
  return sv(W,H,s);
};
DRAW.breakdown=(d,el)=>{
  const r=R[d.option],parts=d.parts.map(p=>Object.assign({v:r[p.cat]},p)),tot=parts.reduce((t,p)=>t+p.v,0)||1,rad=220,c=2*Math.PI*rad;let off=0,s='';
  s+=`<circle cx="300" cy="300" r="${rad}" fill="none" stroke="rgba(255,255,255,.05)" stroke-width="70"/>`;
  parts.forEach((p,i)=>{const len=Math.max(0,p.v/tot*c-6);
    s+=`<circle class="seg" style="--d:${.2+i*.25}s" cx="300" cy="300" r="${rad}" fill="none" stroke="${CATCOL[p.cat]}" stroke-width="70" stroke-dasharray="${len} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 300 300)"/>`;off+=p.v/tot*c});
  const hl=parts.find(p=>p.cat===d.highlight)||parts[0];
  s+=`<text x="300" y="292" text-anchor="middle" fill="${INK}" font-size="70" font-weight="800" font-family="system-ui">${FMT.pct(hl.v/tot)}</text><text x="300" y="336" text-anchor="middle" fill="${MUTE}" font-size="17" letter-spacing="2">${esc(d.centerLabel||'')}</text>`;
  $('.dd-legend',el).innerHTML=parts.map((p,i)=>`<div class="it rise" style="--d:${.4+i*.15}s"><span class="sw" style="background:${CATCOL[p.cat]}"></span><span>${esc(p.label)}<small>${esc(plain(p.detail))}</small></span><span class="v">${money(p.v)}</span></div>`).join('');
  return sv(600,600,s);
};
DRAW.waterfall=()=>{
  const Y=R.years,b=R[CMP.from],t=R[CMP.to],items=[{l:OB.short,v:b.tco,t:1,c:CB}];
  CAT.filter(c=>!c.credit&&(b[c.id]||t[c.id])).forEach(c=>items.push({l:c.label,v:(t[c.id]-b[c.id])*Y}));
  if(b.once||t.once)items.push({l:M.onceLabel||'One-time',v:t.once-b.once});
  CAT.filter(c=>c.credit).forEach(c=>items.push({l:c.label,v:(t[c.id]-b[c.id])*Y}));
  items.push({l:OT.short,v:t.tco,t:1,c:CT});
  let run=0;const bars=items.map(it=>{if(it.t){run=it.v;return Object.assign({a:0,b:it.v},it)}const a=run;run+=it.v;return Object.assign({a,b:run},it)});
  const mx=Math.max(...bars.map(x=>Math.max(x.a,x.b)))*1.14,mn=Math.min(0,...bars.map(x=>Math.min(x.a,x.b)));
  const W=1680,H=640,top=50,bot=540,sy=v=>bot-(v-mn)/(mx-mn)*(bot-top),n=bars.length,slot=(W-20)/n,bw=slot*.6;let s='';
  for(let g=0;g<=4;g++){const v=mn+(mx-mn)*g/4;s+=`<line x1="0" x2="${W}" y1="${sy(v)}" y2="${sy(v)}" stroke="rgba(255,255,255,.06)"/>`}
  bars.forEach((x,i)=>{const px=10+i*slot+(slot-bw)/2,y1=sy(Math.max(x.a,x.b)),y2=sy(Math.min(x.a,x.b)),h=Math.max(2,y2-y1);
    const cl=x.t?x.c:(x.v>0?CB:CT),dl=(.15+i*.12).toFixed(2);
    s+=`<rect class="growy ${!x.t&&x.v<0?'top':''}" style="--d:${dl}s" x="${px}" y="${y1}" width="${bw}" height="${h}" rx="5" fill="${cl}" fill-opacity="${x.t?1:.82}"/>`;
    if(i<n-1){const nx=10+(i+1)*slot+(slot-bw)/2;s+=`<line class="fade" style="--d:${(+dl+.4).toFixed(2)}s" x1="${px+bw}" x2="${nx}" y1="${sy(x.b)}" y2="${sy(x.b)}" stroke="rgba(255,255,255,.35)" stroke-dasharray="3 4"/>`}
    const lab=x.t?money(x.v):(x.v>0?'+':'')+money(x.v);
    s+=`<text class="fade" style="--d:${(+dl+.35).toFixed(2)}s" x="${px+bw/2}" y="${y1-14}" text-anchor="middle" fill="${x.t?cl:INK}" font-size="${x.t?30:23}" font-weight="700">${lab}</text>`;
    const w=x.l.split(' ');s+=`<text x="${px+bw/2}" y="${bot+36}" text-anchor="middle" fill="${x.t?INK:MUTE}" font-size="19" font-family="system-ui" ${x.t?'font-weight="700"':''}>${w.length>1&&x.l.length>11?`<tspan x="${px+bw/2}">${esc(w[0])}</tspan><tspan x="${px+bw/2}" dy="23">${esc(w.slice(1).join(' '))}</tspan>`:esc(x.l)}</text>`});
  return sv(W,H,s);
};
DRAW.breakeven=()=>{
  const Y=R.years,Mo=Y*12,b=R[CMP.from],t=R[CMP.to],W=1180,H=720,x0=110,x1=W-30,top=40,bot=650;
  const endB=b.once+b.annual*Y,endT=t.once+t.annual*Y,mx=Math.max(endB,endT,b.once,t.once)*1.1||1;
  const sx=m=>x0+(x1-x0)*m/Mo,sy=v=>bot-(v/mx)*(bot-top);let s='';
  for(let g=0;g<=4;g++){const v=mx*g/4;s+=`<line x1="${x0}" x2="${x1}" y1="${sy(v)}" y2="${sy(v)}" stroke="rgba(255,255,255,.06)"/><text x="${x0-16}" y="${sy(v)+6}" text-anchor="end" fill="${GREY}" font-size="17">${money(v)}</text>`}
  for(let y=0;y<=Y;y++)s+=`<text x="${sx(y*12)}" y="${bot+34}" text-anchor="middle" fill="${MUTE}" font-size="16">${y===0?esc(UI.start):esc(UI.month)+' '+y*12}</text>`;
  const pb=R.payback,cross=isFinite(pb)&&pb<=Mo;
  if(cross)s+=`<path class="be-area" d="M${sx(pb)} ${sy(t.once+t.annual*pb/12)} L${x1} ${sy(endB)} L${x1} ${sy(endT)} Z" fill="url(#gArea)"/>`;
  const lB=Math.hypot(x1-x0,sy(b.once)-sy(endB)),lT=Math.hypot(x1-x0,sy(t.once)-sy(endT));
  s+=`<line class="draw" style="--len:${lB.toFixed(0)};--d:.2s" x1="${x0}" y1="${sy(b.once)}" x2="${x1}" y2="${sy(endB)}" stroke="${CB}" stroke-width="5" stroke-linecap="round"/>`;
  s+=`<line class="draw" style="--len:${lT.toFixed(0)};--d:.5s" x1="${x0}" y1="${sy(t.once)}" x2="${x1}" y2="${sy(endT)}" stroke="${CT}" stroke-width="5" stroke-linecap="round"/>`;
  s+=`<text class="fade" style="--d:1.6s" x="${x1-6}" y="${sy(endB)+(endB>endT?-18:34)}" text-anchor="end" fill="${CB}" font-size="22" font-weight="700">${esc(OB.id+' · '+OB.short)} ${money(endB)}</text>`;
  s+=`<text class="fade" style="--d:1.8s" x="${x1-6}" y="${sy(endT)+(endT>endB?-18:50)}" text-anchor="end" fill="${CT}" font-size="22" font-weight="700">${esc(OT.id+' · '+OT.short)} ${money(endT)}</text>`;
  if(cross){const cx=sx(pb),cy=sy(b.once+b.annual*pb/12);
    s+=`<line class="fade" style="--d:1.9s" x1="${cx}" x2="${cx}" y1="${cy}" y2="${bot}" stroke="${INK}" stroke-opacity=".35" stroke-dasharray="4 6"/>`;
    s+=`<g class="pop" style="--d:1.9s"><circle class="pulse" cx="${cx}" cy="${cy}" r="12" fill="none" stroke="${CT}" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="11" fill="${BG}" stroke="${CT}" stroke-width="4"/></g>`;
    s+=`<text class="fade" style="--d:2.1s" x="${Math.min(cx+26,x1-330)}" y="${cy+52}" fill="${INK}" font-size="22" font-weight="700">${esc(UI.breakEvenAt)} ${R.paybackMonth}</text>`}
  return sv(W,H,s);
};
DRAW.tornado=(d)=>{
  const P=d.params,base=R.save;
  const rows=P.map(p=>{const lo=calc(Object.assign({},A,{[p.input]:p.lo})).save,hi=calc(Object.assign({},A,{[p.input]:p.hi})).save;return{p,lo,hi,sw:Math.abs(hi-lo)}}).sort((a,b)=>b.sw-a.sw).slice(0,d.top||9);
  const fm=(p,v)=>fmtIn(Object.assign({},INID[p.input],p),v);
  R.top=ucFirst(rows[0].p.short||rows[0].p.label);$$('.dd-b').forEach(e=>{if(e._p==='top')setNum(e,R.top)});
  const vals=rows.flatMap(r=>[r.lo,r.hi]).concat(base,0),mn=Math.min(...vals),mx=Math.max(...vals),pad=(mx-mn)*.12||1;
  const W=1680,X0=440,X1=W-40,sx=v=>X0+(v-(mn-pad))/((mx+pad)-(mn-pad))*(X1-X0),rh=66;let s='';
  s+=`<line x1="${sx(0)}" x2="${sx(0)}" y1="10" y2="${30+rows.length*rh}" stroke="rgba(255,255,255,.18)"/><text x="${sx(0)}" y="${54+rows.length*rh}" text-anchor="middle" fill="${MUTE}" font-size="16">${esc(d.zeroLabel||'0')}</text>`;
  s+=`<line x1="${sx(base)}" x2="${sx(base)}" y1="10" y2="${30+rows.length*rh}" stroke="${INK}" stroke-width="2" stroke-dasharray="3 5"/><text x="${sx(base)}" y="${80+rows.length*rh}" text-anchor="middle" fill="${INK}" font-size="16">${esc(d.todayLabel||'today')} ${money(base)}</text>`;
  rows.forEach((r,i)=>{const y=24+i*rh,dl=(.15+i*.08).toFixed(2);
    s+=`<text x="${X0-24}" y="${y+33}" text-anchor="end" fill="#c9cdd8" font-size="21" font-family="system-ui">${esc(r.p.label)}</text>`;
    [[r.lo,r.p.lo],[r.hi,r.p.hi]].forEach(([v,inp])=>{const a=Math.min(sx(v),sx(base)),w=Math.abs(sx(v)-sx(base)),good=v>base;
      s+=`<rect class="growx ${v<base?'rt':''}" style="--d:${dl}s" x="${a}" y="${y+8}" width="${Math.max(1,w)}" height="38" rx="4" fill="${good?CT:CB}" fill-opacity="${good?.85:.8}"/>`;
      const tx=v<base?a-10:a+w+10;s+=`<text class="fade" style="--d:${(+dl+.5).toFixed(2)}s" x="${tx}" y="${y+33}" text-anchor="${v<base?'end':'start'}" fill="${MUTE}" font-size="16">${esc(fm(r.p,inp))}</text>`})});
  return sv(W,100+rows.length*rh,s);
};
DRAW.thresholds=d=>{
  const nm=OT.short;
  return d.items.map((it,i)=>{
    const k=it.input,def=Object.assign({},INID[k],it),s0=R.save,s1=calc(Object.assign({},A,{[k]:A[k]+1})).save,sl=s1-s0;
    const thr=sl!==0?A[k]-s0/sl:NaN,cheaper=s0>0,dir=sl>0?'≥':'≤',rg=it.range||[-Infinity,Infinity];
    const pl=isFinite(thr)&&thr>=rg[0]&&thr<=rg[1],neverNeg=rg[0]>=0&&isFinite(thr)&&thr<0;
    const tag=!isFinite(thr)?[UI.tagNoEffect,DIM]:pl?(Math.abs(thr-A[k])/Math.max(1e-9,Math.abs(A[k]))<.35?[UI.tagClose,WARN]:[UI.tagMargin,OC[2]]):[UI.tagNoFlip,'#7c8294'];
    const shown=!isFinite(thr)?UI.na:neverNeg?(sl>0?UI.anyValue:UI.never):dir+' '+fmtIn(def,thr);
    return `<div class="card ${i<3?'rise':'dd-s1'}" ${i<3?`style="--d:${.1+i*.1}s"`:''}><div class="q">${esc(it.question)}</div>
      <div class="thr" style="color:${cheaper?CT:CB}">${esc(shown)}</div>
      <div class="now">${esc((cheaper?UI.thrStay:UI.thrBecome).replace('{name}',nm))} · ${esc(UI.weAssume)} ${esc(fmtIn(INID[k],A[k]))}</div>
      <span class="tagp" style="background:${tag[1]}22;color:${tag[1]};border:1px solid ${tag[1]}66">${esc(tag[0])}</span></div>`}).join('');
};
DRAW.multiples=(d,el,hostEl)=>{
  const rw=d.rows,cl=d.cols,Mo=R.years*12;
  hostEl.style.gridTemplateColumns=`150px repeat(${cl.values.length},1fr)`;
  const ch=Math.min(212,Math.floor((690-(rw.values.length-1)*14)/rw.values.length));
  let h='<div></div>'+cl.values.map(v=>`<div class="hd">${esc((cl.label||'{v}').replace('{v}',fmtIn(Object.assign({},INID[cl.input],cl),v)))}</div>`).join('');
  rw.values.forEach((p,ri)=>{h+=`<div class="rh"><b>${esc(fmtIn(Object.assign({},INID[rw.input],rw),p))}</b>${esc(rw.label||'')}</div>`;
    cl.values.forEach((t,ci)=>{const r=calc(Object.assign({},A,{[cl.input]:t,[rw.input]:p})),dl=(r[CMP.from].annual-r[CMP.to].annual)/12,pts=[];
      for(let m=0;m<=Mo;m++)pts.push(dl*m-r.extra);
      const mn=Math.min(0,...pts),mx=Math.max(0,...pts),W=380,H=200,pd=22,sy=v=>H-pd-(v-mn)/((mx-mn)||1)*(H-2*pd-22),sx=m=>pd+(W-2*pd)*m/Mo;
      const end=pts[Mo],c=end>=0?CT:CB,path=pts.map((v,m)=>(m?'L':'M')+sx(m).toFixed(1)+' '+sy(v).toFixed(1)).join(' ');
      const len=Math.hypot(W,H)*1.1,dd=(.15+(ri*cl.values.length+ci)*.07).toFixed(2);
      h+=`<div class="mcell" style="height:${ch}px"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="${pd}" x2="${W-pd}" y1="${sy(0)}" y2="${sy(0)}" stroke="rgba(255,255,255,.18)" stroke-dasharray="3 4"/>
        <path d="${path} L${sx(Mo)} ${sy(0)} L${sx(0)} ${sy(0)} Z" fill="${c}" fill-opacity=".08" class="fade" style="--d:${dd}s"/>
        <path class="draw" style="--len:${len.toFixed(0)};--d:${dd}s" d="${path}" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
        <text x="${W-pd}" y="30" text-anchor="end" fill="${c}" font-size="26" font-weight="800">${end>=0?'+':''}${money(end)}</text></svg></div>`})});
  return h;
};
DRAW.matrix=(d,el)=>{
  const cr=d.criteria,tot=OPD.map((o,j)=>cr.reduce((t,c)=>t+c.weight/100*c.scores[j],0));
  let h=`<thead><tr><th>${esc(d.criterionLabel||'')}</th><th>${esc(d.weightLabel||'')}</th>${OPD.map(o=>`<th style="color:${o.color}">${esc(o.id+' · '+o.short)}</th>`).join('')}</tr></thead><tbody>`;
  cr.forEach((c,i)=>{h+=`<tr class="rise" style="--d:${.05+i*.06}s"><td>${esc(c.label)}</td><td class="w">${c.weight}%</td>${c.scores.map((v,j)=>`<td><span class="pips" style="color:${OC[j]}">${[1,2,3,4,5].map(k=>`<i class="${k<=v?'f':''}"></i>`).join('')}</span></td>`).join('')}</tr>`});
  h+=`</tbody><tfoot><tr><td style="font-weight:700">${esc(d.scoreLabel||'')}</td><td class="w">100%</td>${tot.map((t,j)=>`<td><div class="tot"><div class="bar growx" style="--d:${.6+j*.15}s;width:${(t/5*150).toFixed(0)}px;background:${OC[j]}"></div><b style="color:${OC[j]}">${t.toFixed(2)}</b></div></td>`).join('')}</tr></tfoot>`;
  const ml=$('.dd-mx-label',el);if(ml)ml.textContent=d.scoreLabel||'';const rs=$('.dd-recscore',el);if(rs)rs.textContent=tot[OIDX[d.recommend]!=null?OIDX[d.recommend]:2].toFixed(2)+' / 5';
  return h;
};


/* ================= SAFE EXPRESSIONS ================= */
/* Closed grammar: numbers, references (a, A.fees), + - * / ( ), and the functions min max ceil floor round abs. */
function parseExpr(src){
  const FUNCS={min:Math.min,max:Math.max,ceil:Math.ceil,floor:Math.floor,round:Math.round,abs:Math.abs};
  src=String(src).trim();const toks=[];
  const re=/\s*(?:(\d+\.?\d*|\.\d+)|([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)|(\S))/y;
  while(re.lastIndex<src.length){const m=re.exec(src);if(!m)break;
    if(m[1]!==undefined)toks.push({t:'n',v:parseFloat(m[1])});else if(m[2]!==undefined)toks.push({t:'i',v:m[2]});
    else if('+-*/(),'.includes(m[3]))toks.push({t:m[3]});else throw new Error('unexpected "'+m[3]+'"')}
  let p=0;const peek=()=>toks[p],eat=t=>{if(!toks[p]||toks[p].t!==t)throw new Error('expected "'+t+'"');return toks[p++]};
  function primary(){
    const k=peek();if(!k)throw new Error('unexpected end');
    if(k.t==='n'){p++;return()=>k.v}
    if(k.t==='('){p++;const e=sum();eat(')');return e}
    if(k.t==='i'){p++;
      if(peek()&&peek().t==='('){
        if(!FUNCS[k.v])throw new Error('unknown function "'+k.v+'"');
        p++;const args=[sum()];while(peek()&&peek().t===','){p++;args.push(sum())}eat(')');
        const fn=FUNCS[k.v];return c=>fn(...args.map(a=>a(c)));
      }
      const path=k.v.split('.');
      return c=>{let o=c;for(const q of path){if(o==null||!(q in Object(o)))throw new Error('unknown name "'+k.v+'"');o=o[q]}
        if(typeof o!=='number')throw new Error('"'+k.v+'" is not a number');return o};
    }
    throw new Error('unexpected "'+k.t+'"');
  }
  function unary(){const k=peek();if(k&&(k.t==='-'||k.t==='+')){p++;const e=unary();return k.t==='-'?c=>-e(c):e}return primary()}
  function prod(){let l=unary();while(peek()&&(peek().t==='*'||peek().t==='/')){const op=toks[p++].t,r=unary(),a=l;l=op==='*'?c=>a(c)*r(c):c=>a(c)/r(c)}return l}
  function sum(){let l=prod();while(peek()&&(peek().t==='+'||peek().t==='-')){const op=toks[p++].t,r=prod(),a=l;l=op==='+'?c=>a(c)+r(c):c=>a(c)-r(c)}return l}
  const e=sum();if(p<toks.length)throw new Error('unexpected "'+toks[p].t+'"');return e;
}

/* ================= DECK PAGE ================= */
const stage=$('.pnx-stage');
const slides=stage?$$('.pnx-slide',stage):[];
const ddSlides=slides.filter(s=>(s.dataset.layout||'').startsWith('dd-'));
if(!stage||!ddSlides.length)return;
const root=document.documentElement;
const isStill=()=>root.classList.contains('pnx-static')||root.classList.contains('pnx-print')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const lay=n=>slides.filter(s=>s.dataset.layout===n);
const pad2=n=>String(n).padStart(2,'0');
const toast=m=>{};
const Q=(sel,r)=>$(sel,r||stage);

/* ---- bindings ---- */
const BRE=/\{(=?[\w.]+)(?:\|(\w*))?(?:\|([\w-]*))?\}/g;
function bindText(rootEl){
  const w=document.createTreeWalker(rootEl,NodeFilter.SHOW_TEXT),nodes=[];
  while(w.nextNode())nodes.push(w.currentNode);
  nodes.forEach(n=>{
    const s=n.nodeValue;BRE.lastIndex=0;if(!BRE.test(s))return;BRE.lastIndex=0;
    const frag=document.createDocumentFragment();let last=0,m;
    while((m=BRE.exec(s))){if(m.index>last)frag.append(s.slice(last,m.index));
      const sp=document.createElement('span');sp.className='dd-b'+(m[3]?' '+m[3]:'');sp.dataset.p=m[1];sp.dataset.f=m[2]||'';frag.append(sp);last=BRE.lastIndex}
    if(last<s.length)frag.append(s.slice(last));n.replaceWith(frag);
  });
}
const valOf=el=>{const p=el.dataset.p;return p[0]==='='?parseFloat(p.slice(1)):getPath(p)};
const fmtEl=(el,v)=>{if(typeof v==='string')return v;const f=FMT[el.dataset.f];return f?f(v):String(v)};
function setNum(el,v){el.textContent=v==null?'':fmtEl(el,v);el._v=v}
function tween(el,to,dur,from){
  if(typeof to!=='number'||!isFinite(to)||isStill()){setNum(el,to);return}
  const f0=from!==undefined?from:(typeof el._v==='number'&&isFinite(el._v)?el._v:0);
  if(f0===to){setNum(el,to);return}
  const t0=performance.now(),id=(el._tid=(el._tid||0)+1);
  const f=t=>{if(el._tid!==id)return;const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=fmtEl(el,f0+(to-f0)*e);el._v=f0+(to-f0)*e;if(k<1)requestAnimationFrame(f);else setNum(el,to)};
  requestAnimationFrame(f);
}
function fillBinds(r){$$('.dd-b',r).forEach(el=>setNum(el,valOf(el)))}
function refreshBinds(animate){
  const act=Q('.pnx-slide.is-active');
  $$('.dd-b',stage).forEach(el=>{const v=valOf(el);if(animate&&act&&act.contains(el))tween(el,v,800);else setNum(el,v)});
}
ddSlides.forEach(bindText);

/* ---- colours ---- */
['--o1','--o2','--o3'].forEach((v,i)=>stage.style.setProperty(v,OC[i]));

/* ---- background, grain, vignette: full-bleed behind the stage, so letterbox bars match ---- */
const vp=stage.parentElement;
const bgCss=document.createElement('style');
bgCss.textContent='.dd-bg{position:absolute;inset:-6%;pointer-events:none;z-index:0;background:var(--pnx-bg,#05060a)}.dd-bg .layer{position:absolute;inset:0;will-change:transform;transition:transform 1.2s cubic-bezier(.2,.8,.2,1)}.dd-bg .grid{background-size:calc(96px*var(--pnx-scale,1)) calc(96px*var(--pnx-scale,1));opacity:.45;mask-image:radial-gradient(ellipse 70% 60% at 50% 45%,#000 30%,transparent 80%);-webkit-mask-image:radial-gradient(ellipse 70% 60% at 50% 45%,#000 30%,transparent 80%)}.dd-bg .glow1{background:radial-gradient(circle at 18% 22%,color-mix(in srgb,var(--dd-o2) 13%,transparent),transparent 32%),radial-gradient(circle at 85% 78%,color-mix(in srgb,var(--dd-o1) 13%,transparent),transparent 34%)}.dd-bg .glow2{background:radial-gradient(circle at 70% 18%,color-mix(in srgb,var(--dd-o3) 10%,transparent),transparent 28%)}.dd-bg .glyphs{font:800 calc(520px*var(--pnx-scale,1))/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:rgba(255,255,255,.018);display:flex;align-items:center;justify-content:flex-end;padding-right:4%;letter-spacing:-.06em}.dd-grain{position:absolute;inset:-50%;pointer-events:none;z-index:50;opacity:.045;will-change:transform;animation:dd-grain 1.2s steps(6) infinite}@keyframes dd-grain{0%{transform:translate(0,0)}20%{transform:translate(-3%,2%)}40%{transform:translate(2%,-3%)}60%{transform:translate(-2%,-1%)}80%{transform:translate(3%,3%)}100%{transform:translate(0,0)}}.dd-vignette{position:absolute;inset:0;pointer-events:none;z-index:40;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.55))}html.pnx-static .dd-grain,html.pnx-print .dd-grain{display:none}';
document.head.appendChild(bgCss);
vp.style.setProperty('--dd-o1',OC[0]);vp.style.setProperty('--dd-o2',OC[1]);vp.style.setProperty('--dd-o3',OC[2]);
const bg=document.createElement('div');bg.className='dd-bg';bg.setAttribute('aria-hidden','true');
bg.innerHTML='<div class="layer glow1" data-depth="10"></div><div class="layer grid" data-depth="22"></div><div class="layer glyphs" data-depth="40"><span class="dd-glyph">01</span></div><div class="layer glow2" data-depth="60"></div>';
vp.insertBefore(bg,vp.firstChild);
$('.grid',bg).style.backgroundImage='linear-gradient(rgba(255,255,255,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.09) 1px,transparent 1px)';
stage.insertAdjacentHTML('beforebegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CT}" stop-opacity=".35"/><stop offset="1" stop-color="${CT}" stop-opacity="0"/></linearGradient></defs></svg>`);
const grain=document.createElement('div');grain.className='dd-grain';grain.setAttribute('aria-hidden','true');
const vig=document.createElement('div');vig.className='dd-vignette';vig.setAttribute('aria-hidden','true');
grain.style.backgroundImage="url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";
vp.append(grain,vig);
let mx=0,my=0;
function parallax(){const i=Math.max(0,slides.indexOf(Q('.pnx-slide.is-active')));$$('.layer',bg).forEach(l=>{const d=+l.dataset.depth;l.style.transform=`translate3d(${(-mx*d)-i*d*.6}px,${-my*d}px,0)`;l.dataset.at='1'})}
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;if(!isStill())parallax()});

/* ---- seeded random for the split text and the particles ---- */
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
function split(el){
  const text=el.textContent;el.textContent='';el.classList.add('split');let i=0;
  text.split(' ').forEach((w,wi,arr)=>{const ws=document.createElement('span');ws.className='w';
    for(const c of w){const s=document.createElement('span');s.className='ch';s.textContent=c;
      s.style.setProperty('--i',i++);s.style.setProperty('--dx',((rnd()-.5)*900).toFixed(0)+'px');
      s.style.setProperty('--dy',((rnd()-.5)*700).toFixed(0)+'px');s.style.setProperty('--r',((rnd()-.5)*160).toFixed(0)+'deg');ws.appendChild(s)}
    el.appendChild(ws);if(wi<arr.length-1)el.appendChild(document.createTextNode(' '))});
}
$$('.dd-split',stage).forEach(el=>{if(el.tagName==='H1'){const fs=Math.min(250,Math.floor(1060/(Math.max(el.textContent.length,1)*.68)));el.style.fontSize=fs+'px'}split(el)});
$$('.pnx-slide[data-layout="dd-hero"] h2.act',stage).forEach(split);

/* ---- title art ---- */
lay('dd-title').forEach(sl=>{
  const svg=$('.dd-titleart',sl);if(!svg)return;
  const cap=($('.dd-caption',sl)||{}).textContent||'';
  const circles=[[430,290,120],[315,325,85],[545,320,92],[365,240,78],[480,225,96]];
  let h=`<g class="orbit" fill="none" stroke="${OC[1]}" stroke-opacity=".18"><ellipse cx="430" cy="300" rx="330" ry="120" stroke-dasharray="2 10"/><ellipse cx="430" cy="300" rx="260" ry="250" stroke-dasharray="1 14" stroke="${OC[2]}"/></g>`;
  h+=`<g fill="none" stroke="${OC[1]}" stroke-opacity=".22" stroke-width="2">${circles.map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]+18}"/>`).join('')}</g>`;
  h+=`<path class="beam" d="M430 600 L430 420" stroke="${OC[1]}" stroke-width="2" stroke-dasharray="4 8" fill="none"/>`;
  h+=`<g fill="none" stroke="${OC[0]}" stroke-width="3" stroke-linejoin="round"><rect x="250" y="560" width="360" height="240" rx="12"/><path d="M280 590h120M280 614h70" stroke-opacity=".5"/></g>`;
  if(cap)h+=`<text x="430" y="850" text-anchor="middle" fill="${DIM}" font-size="15" letter-spacing="4">${esc(cap)}</text>`;
  svg.innerHTML=h;
  const inC=(x,y)=>circles.some(c=>(x-c[0])**2+(y-c[1])**2<c[2]*c[2]);let px='';
  for(let r=0;r<10;r++)for(let c=0;c<16;c++){const sx=286+c*18,sy=640+r*16;let tx,ty;do{tx=200+rnd()*460;ty=120+rnd()*320}while(!inC(tx,ty));
    px+=`<i style="left:${sx}px;top:${sy}px;--tx:${(tx-sx).toFixed(0)}px;--ty:${(ty-sy).toFixed(0)}px;--dl:${(-(c+r*0.6)*0.045).toFixed(2)}s"></i>`}
  $('.dd-px',sl).innerHTML=px;
});

/* ---- options cards ---- */
function genericArt(i,color,caption){
  const c=color,g=[
    `<g fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"><rect x="90" y="30" width="240" height="170" rx="10"/><path class="draw" style="--len:140;--d:.4s" d="M120 70h120M120 100h160M120 130h80M120 160h130"/></g><g fill="${c}"><circle cx="300" cy="62" r="5"><animate attributeName="opacity" values="1;.2;1" dur="1.4s" repeatCount="indefinite"/></circle></g>`,
    `<g fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"><rect x="110" y="40" width="200" height="42" rx="8"/><rect x="110" y="98" width="200" height="42" rx="8"/><rect x="110" y="156" width="200" height="42" rx="8"/></g><g fill="${c}"><circle cx="286" cy="61" r="4"><animate attributeName="opacity" values="1;.1;1" dur=".9s" repeatCount="indefinite"/></circle><circle cx="286" cy="119" r="4"><animate attributeName="opacity" values=".2;1;.2" dur="1.3s" repeatCount="indefinite"/></circle><circle cx="286" cy="177" r="4"><animate attributeName="opacity" values="1;.3;1" dur="1.1s" repeatCount="indefinite"/></circle></g>`,
    `<g fill="none" stroke-width="3"><circle cx="165" cy="118" r="62" stroke="${OC[0]}"/><circle cx="255" cy="118" r="62" stroke="${OC[1]}"/><path d="M210 30v176" stroke="${c}" stroke-dasharray="4 8"/></g>`];
  return `<svg viewBox="0 0 420 250" aria-hidden="true">${g[i]}${caption?`<text x="210" y="244" text-anchor="middle" fill="${MUTE}" font-size="14" letter-spacing="2">${esc(caption)}</text>`:''}</svg>`;
}
lay('dd-options').forEach(sl=>{
  $$('#dd-options > .card',sl).forEach((card,k)=>{const o=OPD[k];
    card.innerHTML=`<span class="badge" style="background:${o.color}">${esc(o.id)}</span>${o.art&&o.art.svg?`<svg viewBox="0 0 420 250" aria-hidden="true">${o.art.svg}</svg>`:genericArt(k,o.color,o.art&&o.art.caption)}<h3 class="c-${k+1}">${esc(o.name)}</h3><p>${esc(o.desc)}</p><div class="drivers">${esc(UI.costDrivers)}${esc(o.drivers||'')}</div>`});
});

/* ---- plan: phase positions and week labels ---- */
lay('dd-plan').forEach(sl=>{
  const W=parseInt(($('.dd-wk',sl)||{}).textContent,10)||13,wk=$('.dd-weeks',sl);
  wk.innerHTML=Array.from({length:W},(_,k)=>`<span>W${k+1}</span>`).join('');
  $$('.dd-ph',sl).forEach(p=>{const f=+$('.dd-from',p).textContent,t=+$('.dd-to',p).textContent;
    p.style.left=((f-1)/W*100).toFixed(2)+'%';p.style.width=((t-f+1)/W*100-1).toFixed(2)+'%'});
});

/* ---- ask: button, seal ---- */
lay('dd-ask').forEach(sl=>{
  const seal=$('.dd-seal',sl),stamp=($('.dd-stamp',sl)||{}).textContent||'',host=$('.dd-approve-host',sl);
  let rays='';for(let k=0;k<24;k++){const a=k/24*Math.PI*2,r1=250,x=280+Math.cos(a)*r1,y=280+Math.sin(a)*r1;
    rays+=`<line class="ray" style="--k:${k};--rx:${(Math.cos(a)*60).toFixed(0)}px;--ry:${(Math.sin(a)*60).toFixed(0)}px" x1="${x}" y1="${y}" x2="${280+Math.cos(a)*(r1+30)}" y2="${280+Math.sin(a)*(r1+30)}" stroke="${k%2?OC[2]:OC[1]}" stroke-width="5" stroke-linecap="round"/>`}
  seal.innerHTML=`<g>${rays}</g><circle class="ring" cx="280" cy="280" r="230" fill="none" stroke="${OC[1]}" stroke-width="6"/><circle cx="280" cy="280" r="200" fill="none" stroke="${OC[1]}" stroke-opacity=".25" stroke-width="2" stroke-dasharray="3 9"/><path class="tick" d="M180 290l70 70 140-160" fill="none" stroke="${OC[1]}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><g class="stamp"><rect x="150" y="410" width="260" height="64" rx="8" fill="${BG}" stroke="${OC[1]}" stroke-width="4"/><text x="280" y="454" text-anchor="middle" fill="${OC[1]}" font-size="34" font-weight="800" letter-spacing="8">${esc(stamp)}</text></g>`;
  const btn=document.createElement('button');btn.className='btn dd-approve';btn.textContent=($('.dd-button',sl)||{}).textContent||'';btn.setAttribute('data-no-advance','');host.appendChild(btn);
  btn.addEventListener('click',e=>{e.stopPropagation();seal.classList.remove('go');void seal.getBoundingClientRect();seal.classList.add('go');
    if(isStill())return;const b=btn.getBoundingClientRect(),st=stage.getBoundingClientRect(),sc=st.width/1920;
    for(let k=0;k<26;k++){const d=document.createElement('div');d.className='shard';d.style.background=[OC[1],OC[2],OC[0],WARN][k%4];
      d.style.left=((b.left-st.left)/sc+b.width/(2*sc))+'px';d.style.top=((b.top-st.top)/sc)+'px';sl.appendChild(d);
      const ang=-Math.PI/2+(rnd()-.5)*2.2,dist=240+rnd()*320;
      d.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${Math.cos(ang)*dist}px,${Math.sin(ang)*dist+260}px) rotate(${(rnd()-.5)*720}deg)`,opacity:0}],{duration:1300+rnd()*500,easing:'cubic-bezier(.2,.7,.4,1)'}).onfinish=()=>d.remove()}});
});

/* ---- charts ---- */
const KIND={donut:'breakdown'};
function drawHost(sl,host,animate){
  const k=[...host.classList].find(c=>c.startsWith('dd-k-'));if(!k)return;
  const kind=k.slice(5),fn=DRAW[KIND[kind]||kind];if(!fn)return;
  const cfg=MD.charts[KIND[kind]||kind];
  if(kind==='thresholds')host.classList.add('mbt');if(kind==='multiples')host.classList.add('mult');
  host.innerHTML=fn(cfg,sl,host);host.classList.toggle('noanim',!animate);
  const lg=$('.dd-legend',sl);if(lg)lg.classList.toggle('noanim',!animate);
  if(kind==='thresholds'||kind==='matrix')applySteps(sl,stepOf(sl));
}
function drawSlide(sl,animate){$$('.dd-host',sl).forEach(h=>drawHost(sl,h,animate))}

/* ---- scenario stack, comparison and toggle ---- */
const SEG=[...OPD.map((o,k)=>[k,o])];
lay('dd-whatif').forEach(sl=>{const seg=$('.dd-k-seg',sl);seg.innerHTML=OPD.map((o,k)=>`<button data-s="${k}" data-no-advance>${esc(o.id)} · ${esc(o.name)}</button>`).join('')});
function drawScenario(){
  const sl=lay('dd-whatif')[0];if(!sl)return;
  const o=R[OID[sel]],Y=R.years,segs=CAT.filter(c=>!c.credit).map(c=>c.id).concat(['once']),cr=CAT.filter(c=>c.credit);
  const lab=k=>k==='once'?(M.onceLabel||'One-time'):CAT.find(c=>c.id===k).label,colr=k=>k==='once'?GREY:CATCOL[k],val=k=>k==='once'?o.once:o[k]*Y;
  const maxG=Math.max(...OID.map(i=>R[i].gross)),st=$('.dd-stack',sl);
  if(!st.children.length)st.innerHTML=segs.map(k=>`<div data-k="${k}" title="${esc(lab(k))}" style="width:0;background:${colr(k)}"></div>`).join('');
  segs.forEach(k=>{st.querySelector(`[data-k="${k}"]`).style.width=(val(k)/maxG*100).toFixed(2)+'%'});
  const cm=$('.dd-cmp',sl),mxp=Math.max(...OID.map(i=>R[i].perUnit)),suf=($('.dd-cmpsuffix',sl)||{}).textContent||'';
  if(!cm.children.length){cm.innerHTML=OPD.map((o2,k)=>`<div class="c" data-s="${k}" data-no-advance><div class="t"><span>${esc(o2.id+' · '+o2.short.toUpperCase())} · ${esc(suf)}</span><b style="color:${o2.color}"></b></div><div class="bar" style="width:0;background:${o2.color}"></div></div>`).join('');
    cm.addEventListener('click',e=>{const c=e.target.closest('.c');if(c){e.stopPropagation();setSel(+c.dataset.s)}})}
  OPD.forEach((o2,k)=>{const c=cm.querySelector(`[data-s="${k}"]`);c.classList.toggle('on',k===sel);c.querySelector('b').textContent=FMT.money0(R[o2.id].perUnit);c.querySelector('.bar').style.width=(R[o2.id].perUnit/mxp*100).toFixed(1)+'%'});
  $('.dd-credit',sl).style.width=(-o.credit*Y/maxG*100).toFixed(2)+'%';
  $('.dd-stackleg',sl).innerHTML=segs.map(k=>`<span><i style="background:${colr(k)}"></i>${esc(lab(k))} ${money(val(k))}</span>`).join('')+cr.map(c=>`<span style="color:var(--o2)"><i style="background:repeating-linear-gradient(135deg,${CT} 0 3px,transparent 3px 6px)"></i>${esc(UI.minus)} ${esc(lcFirst(c.label))} ${money(-o[c.id]*Y)}</span>`).join('');
}
function setSel(s){
  sel=s;store.set('sel',String(s));stage.dataset.sel=String(s);
  $$('.dd-k-seg button,.dd-hudseg button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===s)));
  $$('.dd-b',stage).forEach(el=>{if(el.dataset.p.startsWith('S.'))tween(el,valOf(el),900)});
  drawScenario();
}
stage.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.dd-k-seg button');if(b){e.stopPropagation();setSel(+b.dataset.s)}},true);

/* ---- break-even title ---- */
function beTitle(){
  const hv=Q('.kpi.hero .v');if(hv)hv.style.color=R.save<0?'var(--o1)':'';
  lay('dd-breakeven').forEach(sl=>{const ok=isFinite(R.payback)&&R.payback<=R.years*12,el=$('.dd-be-title',sl);
    el.innerHTML=$(ok?'.dd-v-cross':'.dd-v-none',sl).innerHTML;fillBinds(el)});
}

/* ---- model: sliders and fields ---- */
const SLI=IN.filter(i=>i.slider),FLD=IN.filter(i=>!i.slider);
lay('dd-model').forEach(sl=>{
  $('.dd-k-sliders',sl).innerHTML=SLI.map(i=>`<div class="sl"><div class="top"><span>${esc(i.label)}</span><span class="v" id="dd-v-${i.id}"></span></div><input type="range" data-k="${i.id}" min="${i.min}" max="${i.max}" step="${i.step||1}" aria-label="${esc(i.label)}" data-no-advance></div>`).join('');
  $('.dd-k-fields',sl).innerHTML=FLD.map(i=>`<label>${esc(i.short||i.label)}<input type="number" data-k="${i.id}" step="any" data-no-advance></label>`).join('');
  const rb=document.createElement('button');rb.className='btn';rb.id='dd-reset';rb.textContent=UI.reset;rb.setAttribute('data-no-advance','');
  $('.dd-reset-host',sl).appendChild(rb);
  rb.addEventListener('click',e=>{e.stopPropagation();A=Object.assign({},DEF);modelChanged()});
  $('.dd-k-sliders',sl).addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;A[k]=parseFloat(e.target.value);modelChanged()});
  $('.dd-k-fields',sl).addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;let v=parseFloat(e.target.value);
    if(!isFinite(v)){e.target.value=A[k];return}const i=INID[k];if(i.min!=null)v=Math.max(i.min,v);if(i.max!=null)v=Math.min(i.max,v);A[k]=v;modelChanged()});
});
function syncInputs(){
  SLI.forEach(i=>{const e=Q(`.dd-k-sliders input[data-k="${i.id}"]`);if(!e)return;e.value=A[i.id];e.style.setProperty('--p',((A[i.id]-i.min)/(i.max-i.min)*100)+'%');Q('#dd-v-'+i.id).textContent=fmtIn(i,A[i.id])});
  FLD.forEach(i=>{const e=Q(`.dd-k-fields input[data-k="${i.id}"]`);if(e&&document.activeElement!==e)e.value=A[i.id]});
}
let redrawT=0;
function modelChanged(){
  R=calc(A);saveModel();syncInputs();refreshBinds(true);beTitle();drawScenario();
  clearTimeout(redrawT);redrawT=setTimeout(()=>{ddSlides.forEach(sl=>drawSlide(sl,false));refreshBinds(false)},120);
}

/* ---- build steps ---- */
const stepOf=sl=>+(sl.dataset.pnxStep||0);
function applySteps(sl,step){
  const still=isStill();
  $$('.dd-s1',sl).forEach(e=>e.classList.toggle('on',still||step>=1));
  const a=$('.be-area',sl);if(a){a.style.transition='opacity .8s';a.style.opacity=(still||step>=1)?1:0}
  const seal=$('.dd-seal',sl);if(seal){seal.classList.toggle('still',still);if(still||step>=1)seal.classList.add('go')}
}

/* ---- shared numbers fly between neighbouring slides ---- */
function flight(from,to){
  if(isStill()||!from||!to||from===to)return;
  const st=stage.getBoundingClientRect(),sc=st.width/1920;
  $$('.dd-sh',from).forEach(a=>{const key=[...a.classList].find(c=>c.startsWith('dd-sh-'));const b=key&&$('.'+key,to);if(!b)return;
    const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();if(!ra.width||!rb.width)return;
    const cl=a.cloneNode(true),cs=getComputedStyle(a);
    Object.assign(cl.style,{position:'absolute',left:(ra.left-st.left)/sc+'px',top:(ra.top-st.top)/sc+'px',margin:0,font:cs.font,color:getComputedStyle(b).color,transformOrigin:'0 0',whiteSpace:'nowrap',letterSpacing:cs.letterSpacing,zIndex:30,pointerEvents:'none'});
    stage.appendChild(cl);b.style.opacity=0;
    const k=rb.height/ra.height,dx=(rb.left-ra.left)/sc,dy=(rb.top-ra.top)/sc;
    const an=cl.animate([{transform:'translate(0,0) scale(1)'},{transform:`translate(${dx}px,${dy}px) scale(${k})`}],{duration:1000,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'});
    an.onfinish=()=>{b.style.opacity='';cl.remove()};
  });
}

/* ---- entering a slide ---- */
let prevEl=null;
function onEnter(ev){
  const sl=ev.element;if(!sl||!(sl.dataset.layout||'').startsWith('dd-'))return;
  const first=prevEl===null;
  if(prevEl&&prevEl!==sl&&Math.abs(slides.indexOf(prevEl)-slides.indexOf(sl))===1)flight(prevEl,sl);
  if(prevEl!==sl){
    $$('.dd-seal',sl).forEach(s=>{s.classList.remove('go')});
    drawSlide(sl,true);if(sl.dataset.layout==='dd-whatif')drawScenario();
    $$('.dd-count .dd-b',sl).forEach(el=>{const v=valOf(el);if(!first||true)tween(el,v,1300,0)});
  }
  applySteps(sl,ev.step||0);
  const g=$('.dd-glyph');if(g)g.textContent=pad2(slides.indexOf(sl)+1);
  parallax();prevEl=sl;
}

/* ---- HUD: the what-if switch ---- */
const hudCss=document.createElement('style');
hudCss.textContent='.dd-hudseg{position:fixed;left:18px;bottom:14px;z-index:60;display:inline-flex;gap:2px;border:1px solid rgba(255,255,255,.09);border-radius:999px;padding:3px;background:rgba(5,6,10,.6);backdrop-filter:blur(6px);font:600 12px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.06em}.dd-hudseg button{border:0;background:transparent;color:#8d93a5;border-radius:999px;padding:5px 11px;cursor:pointer;font:inherit}.dd-hudseg button[aria-pressed=true]{color:#05060a;background:var(--dd-sel,#b8ff3c)}html.pnx-print .dd-hudseg,html.pnx-overview .dd-hudseg{display:none}';
document.head.appendChild(hudCss);
const hud=document.createElement('div');hud.className='dd-hudseg';hud.title=(UI.whatIf||'').trim()+' (Alt+1 2 3)';
hud.innerHTML=OPD.map((o,k)=>`<button data-s="${k}" data-no-advance>${esc(o.id+' '+o.short.toUpperCase())}</button>`).join('');
document.body.appendChild(hud);
hud.addEventListener('click',e=>{const b=e.target.closest('button');if(b){e.stopPropagation();setSel(+b.dataset.s)}});
addEventListener('keydown',e=>{if(!e.altKey||e.metaKey||e.ctrlKey)return;const m=/^Digit([123])$/.exec(e.code||'');if(m){e.preventDefault();setSel(+m[1]-1)}});

/* ================= INIT ================= */
syncInputs();refreshBinds(false);
ddSlides.forEach(sl=>drawSlide(sl,false));
beTitle();refreshBinds(false);
setSel(sel);
ddSlides.forEach(sl=>applySteps(sl,0));
const cur=Q('.pnx-slide.is-active')||slides[0];
window.pnyx.onSlideActivate(onEnter);
onEnter({element:cur,step:stepOf(cur),index:slides.indexOf(cur)});
window.__dd={calc,get R(){return R},A,setSel};
}catch(e){fail(e)}
})();
