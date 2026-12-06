/* ===== Pricing: ALL costing (v8 = Google Sheet logic) =====
   Quote tab → calc(part, qty). Same order as the Sheet:
   material (B16) + operations (G21:G28) + job charges (B33) → subtotal → ÷(1−rejection) → ×(1+markup) → MROUND.
   Change prices only here, so every screen shows the same numbers. */

/* ----- lookups (Materials and Rates tabs) ----- */
const matOf = name => S.rates.materials.find(m=>m.name===name) || {name:name||'—', density:0, rate:0, scrap:0, date:'', missing:true};
function matByRe(re,fb){ const m=S.rates.materials.find(x=>re.test(x.name)); return m?m.name:fb; }   // first material whose name matches
const opNames = () => [...new Set(S.rates.ops.map(r=>r.op).filter(Boolean))];
const opName = (re, fallback) => opNames().find(n=>re.test(n)) || fallback;
/* the usual operations, by the names used in your Rate card */
const stdOps = () => ({LASER:opName(/laser/i,'Laser cutting'), BEND:opName(/bend/i,'Bending'), DRILL:opName(/drill/i,'Drilling'), PC:opName(/powder|coat/i,'Powder coating')});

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

/* customer markup override, else default (Quote!B40) */
function custMarkup(i){
  const c=S.customers[i];
  return (c && c.markup!=='' && c.markup!=null && !isNaN(+c.markup)) ? +c.markup : S.rates.markup;
}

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
const advanceAmount = t => Math.round(t.grand*S.shop.advPct/100);   // UPI advance on the total incl. GST
const deliveryText = () => (S.draft.delivery||'').trim() || S.rates.delivery;

/* ----- warnings (profit guard) ----- */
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
