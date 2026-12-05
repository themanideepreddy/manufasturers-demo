/* ===== Manufasturers demo: helpers + costing (v8 = Google Sheet logic) =====
   Quote tab → calc(part, qty). Same order as the Sheet:
   material (B16) + operations (G21:G28) + job charges (B33) → subtotal → ÷(1−rejection) → ×(1+markup) → MROUND. */

/* ----- helpers ----- */
const $ = s => document.querySelector(s);
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const inr2 = n => '₹' + n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const deep = o => JSON.parse(JSON.stringify(o));
const getPath = (o,p) => p.split('.').reduce((a,k)=>a?.[k], o);
function setPath(o,p,v){const k=p.split('.');let x=o;for(let i=0;i<k.length-1;i++)x=x[k[i]];x[k[k.length-1]]=v;}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),2600);}
function fy(){const d=new Date();const y=d.getMonth()>=3?d.getFullYear():d.getFullYear()-1;return `${y%100}-${(y+1)%100}`;}
const qno = () => `QT/${fy()}/${String(S.seq).padStart(4,'0')}`;
const initials = n => n.split(' ').filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const isoDays = s => { if(!s) return null; const t=new Date(s+'T00:00:00'); return isNaN(t)?null:Math.floor((Date.now()-t)/864e5); };
const mround = (x,r) => r>0 ? Math.round(x/r)*r : x;

/* ----- amount in words (Indian: lakh / crore) ----- */
const A=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const B=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
const two = n => n<20 ? A[n] : B[Math.floor(n/10)] + (n%10 ? ' '+A[n%10] : '');
const three = n => { const h=Math.floor(n/100), r=n%100; return (h ? A[h]+' Hundred'+(r?' ':'') : '') + (r ? two(r) : ''); };
function words(n){ n=Math.round(n); if(n===0) return 'Zero'; let s='';
  const cr=Math.floor(n/1e7); n%=1e7; const l=Math.floor(n/1e5); n%=1e5; const th=Math.floor(n/1000); n%=1000;
  if(cr) s+=words(cr)+' Crore '; if(l) s+=two(l)+' Lakh '; if(th) s+=two(th)+' Thousand '; if(n) s+=three(n);
  return s.trim(); }

/* ----- lookups (Materials and Rates tabs) ----- */
const curPart = () => S.draft.parts[S.draft.active] || S.draft.parts[0];
const matOf = name => S.rates.materials.find(m=>m.name===name) || {name:name||'—', density:0, rate:0, scrap:0, date:'', missing:true};
const opNames = () => [...new Set(S.rates.ops.map(r=>r.op).filter(Boolean))];
const opName = (re, fallback) => opNames().find(n=>re.test(n)) || fallback;
/* first matching row: same operation, material or "Any", thickness inside from–to (like the Sheet's FILTER + INDEX 1) */
function rateIdx(name, matName, t){
  return S.rates.ops.findIndex(r=>r.op===name && (r.mat===matName || r.mat==='Any') && t>=(+r.from||0) && t<=(+r.to||0));
}
/* setup ₹ per job is charged once per quote for parts that use the same rate row, split equally */
function setupSharers(idx){
  return Math.max(1, S.draft.parts.filter(p=>p.ops.some(o=>o.op && rateIdx(o.op,p.mat,+p.t||0)===idx)).length);
}
const jobCharges = () => (+S.draft.inspection||0) + (+S.draft.packing||0) + (+S.draft.transport||0);
const jobShare = () => jobCharges() / Math.max(1, S.draft.parts.length);   // split equally across parts

/* Quote!B15: weight per piece */
function weightKg(p, dens){
  const L=+p.L||0, W=+p.W||0, t=+p.t||0;
  if(p.shape==='Round bar') return Math.PI/4*W*W*L*dens/1e6;
  if(p.shape==='Pipe') return Math.PI/4*(W*W-(W-2*t)**2)*L*dens/1e6;
  return L*W*t*dens/1e6;
}

/* ----- one part at quantity q ----- */
function calc(p, q){
  const d=S.draft, R=S.rates, m=matOf(p.mat);
  q=Math.max(1, q||1);
  const kg=weightKg(p, m.density);                                  // B15
  const mat=kg*(1+(+m.scrap||0)/100)*(+m.rate||0);                  // B16
  const ops=p.ops.map(o=>{
    if(!o.op) return {op:'', q:0, unit:'', rate:0, run:0, setup:0, setupJob:0, sharers:1, min:0, found:false, pc:0, minApplied:false};
    const idx=rateIdx(o.op, m.name, +p.t||0), r=idx>=0?R.ops[idx]:null;
    const qty=+o.q||0, rate=r?+r.rate||0:0, setupJob=r?+r.setup||0:0, min=r?+r.min||0:0;
    const sharers=(r&&setupJob)?setupSharers(idx):1, setup=setupJob/sharers;
    const run=qty*rate;                                              // D21
    const job=run*q+setup, total=Math.max(job,min);                  // G21 = MAX(D*qty+E, F)/qty
    return {op:o.op, q:qty, unit:r?r.unit:'', rate, run, setup, setupJob, sharers, min, found:!!r, pc:total/q, minApplied:min>0&&job<min};
  });
  const opsPc=ops.reduce((a,o)=>a+o.pc,0);                         // B36
  const jobPc=jobShare()/q;                                          // B33
  const sub=mat+opsPc+jobPc;                                         // B38
  const rej=Math.min(99, +R.rejection||0);
  const per=sub/(1-rej/100);                                         // B39 cost per piece (floor)
  const price=mround(per*(1+(+d.markup||0)/100), +R.rounding||0);   // B41
  return {m, kg, mat, ops, opsPc, jobPc, sub, per, price};
}

/* ----- whole quote ----- */
function gstType(){
  const cu=S.customers[S.draft.cust];
  const a=String(cu&&cu.state||'').trim().toLowerCase(), b=String(S.shop.state||'').trim().toLowerCase();
  return (!a || a===b) ? 'CGST + SGST' : 'IGST';                    // B47
}
function totals(){
  const d=S.draft;
  const lines=d.parts.map(p=>{ const c=calc(p,p.qty); return {p, c, amt:c.price*p.qty}; });
  const sub=lines.reduce((a,l)=>a+l.amt,0);                          // B42
  const gst=sub*(+d.gst||0)/100;                                     // B43
  const cost=lines.reduce((a,l)=>a+l.c.per*l.p.qty,0);
  const profit=sub-cost;                                             // B45
  return {lines, sub, gst, grand:sub+gst, profit, margin:sub?profit/sub:0, type:gstType()};
}
const deliveryText = () => (S.draft.delivery||'').trim() || S.rates.delivery;

/* ----- warnings ----- */
function lastWon(p){
  const cu=S.customers[S.draft.cust]; if(!cu||!p.part) return null;
  const name=p.part.toLowerCase();
  for(const q of S.quotes){
    if(q.cust!==cu.name || q.status!=='Won' || !q.d || !q.d.parts) continue;
    const hit=q.d.parts.find(x=>(x.part||'').toLowerCase()===name);
    if(hit){ const pc=hit.price ?? (q.d.parts.length===1?q.pc:null); if(pc) return {pc, date:q.date, no:q.no}; }
  }
  return null;
}
function guards(t){
  const d=S.draft, R=S.rates, w=[], multi=d.parts.length>1, seen={};
  if((+d.markup||0)<R.minMargin) w.push(`Markup ${d.markup}% is below your minimum ${R.minMargin}%.`);
  t.lines.forEach((l,i)=>{
    const tag=multi?`Part ${i+1} (${esc(l.p.part||'unnamed')}): `:'', m=l.c.m;
    if(m.missing) w.push(`${tag}Material "${esc(l.p.mat)}" is not in your Rate card, so material cost is ₹0.`);
    else if(!seen[m.name]){
      seen[m.name]=1; const age=isoDays(m.date);
      if(age===null) w.push(`${esc(m.name)} has no price date. Add it in Rate card → Materials.`);
      else if(age>R.warnDays) w.push(`Steel price for ${esc(m.name)} is ${age} days old. Update it in Rate card.`);
    }
    l.c.ops.forEach(o=>{ if(o.op && !o.found) w.push(`${tag}No rate for "${esc(o.op)}" with ${esc(m.name)} ${l.p.t} mm, so it is priced at ₹0. Add a row in Rate card.`); });
    const lw=lastWon(l.p);
    if(lw){
      const diff=(l.c.price-lw.pc)/lw.pc*100;
      if(diff<-8) w.push(`${tag}${Math.round(-diff)}% below the ${inr(lw.pc)}/pc this customer accepted on ${esc(lw.date)}. You may be leaving money on the table.`);
      else if(diff>15) w.push(`${tag}${Math.round(diff)}% above the ${inr(lw.pc)}/pc accepted on ${esc(lw.date)}. Risk of losing the order.`);
    }
  });
  return w;
}

/* ----- MachineRate tab ----- */
function mhrTotal(){
  const m=S.mhr;
  const fixed=(+m.emi||0)+(+m.rent||0)+(+m.salaries||0)+(+m.maint||0);           // B15
  const hours=(+m.shifts||0)*(+m.hours||0)*(+m.days||0)*(+m.eff||0)/100;          // B16
  const fixedHr=fixed/Math.max(1,hours);                                          // B17
  const varHr=(+m.kw||0)*(+m.load||0)*(+m.unit||0)+(+m.cons||0);                  // B18
  const total=fixedHr+varHr;                                                      // B19
  return {fixed, hours, fixedHr, varHr, total, perM:total/(Math.max(0.01,+m.speed||0)*60)};
}

/* ----- formula check: your Sheet's test case on the sample rates ----- */
function selfTest(){
  const keepR=S.rates, keepD=S.draft, out=[];
  try{
    S.rates=defaultRates();
    S.draft=blankDraft();
    Object.assign(S.draft,{cust:null, inspection:0, packing:0, transport:1000, markup:20, gst:18});
    const p=S.draft.parts[0];
    Object.assign(p,{mat:'MS', shape:'Sheet/Plate', L:500, W:300, t:3, qty:50,
      ops:[{op:'Laser cutting',q:1.6},{op:'Bending',q:4},{op:'Drilling',q:4},{op:'Powder coating',q:0.3}]});
    const c=calc(p,50), t=totals();
    const chk=(name,got,want)=>out.push({name, got, want, ok:got===want});
    chk('Weight (kg)', c.kg.toFixed(2), '3.53');
    chk('Cost per piece (₹)', c.per.toFixed(2), '438.57');
    chk('Price per piece (₹)', String(c.price), '526');
    chk('Amount before GST (₹)', String(Math.round(t.sub)), '26300');
    chk('GST (₹)', String(Math.round(t.gst)), '4734');
    chk('Total (₹)', String(Math.round(t.grand)), '31034');
    [[10,766],[25,586],[50,526],[100,496]].forEach(([q,w])=>chk(`Break ${q} pcs (₹/pc)`, String(calc(p,q).price), String(w)));
  } finally { S.rates=keepR; S.draft=keepD; }
  return out;
}