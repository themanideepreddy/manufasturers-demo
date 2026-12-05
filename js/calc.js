/* ===== Manufasturers demo: helpers + costing =====
   Small helpers (₹ format, number to words, quote no.) and ALL price maths.
   v6: calc(part, qty) prices ONE part. totals() adds up all parts.
   v8: replace the DEMO formulas in calc() with the real Google Sheet formulas. */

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

/* ----- amount in words (Indian: lakh / crore) ----- */
const A=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const B=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
const two = n => n<20 ? A[n] : B[Math.floor(n/10)] + (n%10 ? ' '+A[n%10] : '');
const three = n => { const h=Math.floor(n/100), r=n%100; return (h ? A[h]+' Hundred'+(r?' ':'') : '') + (r ? two(r) : ''); };
function words(n){ n=Math.round(n); if(n===0) return 'Zero'; let s='';
  const cr=Math.floor(n/1e7); n%=1e7; const l=Math.floor(n/1e5); n%=1e5; const th=Math.floor(n/1000); n%=1000;
  if(cr) s+=words(cr)+' Crore '; if(l) s+=two(l)+' Lakh '; if(th) s+=two(th)+' Thousand '; if(n) s+=three(n);
  return s.trim(); }

/* ----- parts ----- */
const curPart = () => S.draft.parts[S.draft.active] || S.draft.parts[0];
const transShare = () => S.draft.transport / Math.max(1, S.draft.parts.length);   // transport split equally across parts
const minShare = () => S.rates.minOrder / Math.max(1, S.draft.parts.length);      // minimum order split equally across parts

/* ----- costing (DEMO formulas): one part at quantity q ----- */
function speedFor(t){ let s=S.rates.speeds[0][1]; for(const r of S.rates.speeds){ if(t>=r[0]) s=r[1]; } return s; }
function calc(p, q){
  const d=S.draft, R=S.rates, W=S.wc, m=R.materials[p.mat]||R.materials[0], time=S.mode==='time';
  q=Math.max(1, q||1);
  const trans=transShare(), minVal=minShare();
  const kg = p.L*p.W*p.t*m.density*1e-6;
  const mat = kg*m.rate*(1+R.scrap/100);
  const ops=[];
  if(p.laser.on){
    const pierces=p.laser.holes+1;
    if(time){
      const sp=Math.max(0.1, speedFor(p.t)*m.cutFactor);
      const cyc=p.laser.cut/sp + pierces*W.laser.pierceSec/60 + W.laser.handleMin;
      ops.push({k:'laser',name:'Laser cutting',wc:W.laser.name,setupMin:W.laser.setup,cycleMin:cyc,run:cyc*W.laser.rate/60,setup:W.laser.setup*W.laser.rate/60});
    } else ops.push({k:'laser',name:'Laser cutting',wc:'Rate card',setupMin:0,cycleMin:null,run:p.laser.cut*R.laserPerM+pierces*R.perPierce,setup:0});
  }
  if(p.bend.on && p.bend.n>0){
    const sm=W.brake.setupFirst+W.brake.setupExtra*(p.bend.n-1);
    if(time){
      const cyc=p.bend.n*W.brake.secPerBend/60;
      ops.push({k:'bend',name:'Bending',wc:W.brake.name,setupMin:sm,cycleMin:cyc,run:cyc*W.brake.rate/60,setup:sm*W.brake.rate/60});
    } else ops.push({k:'bend',name:'Bending',wc:'Rate card',setupMin:sm,cycleMin:null,run:p.bend.n*R.perBend,setup:sm*R.shopHr/60});
  }
  if(p.weld.on && p.weld.cm>0){
    if(time){
      const cyc=p.weld.cm/Math.max(0.1,W.weld.cmPerMin);
      ops.push({k:'weld',name:'Welding',wc:W.weld.name,setupMin:W.weld.setup,cycleMin:cyc,run:cyc*W.weld.rate/60,setup:W.weld.setup*W.weld.rate/60});
    } else ops.push({k:'weld',name:'Welding',wc:'Rate card',setupMin:0,cycleMin:null,run:p.weld.cm*R.weldPerCm,setup:0});
  }
  if(p.powder.on && p.powder.area>0) ops.push({k:'powder',name:'Powder coating',wc:'Outside vendor',setupMin:0,cycleMin:null,run:p.powder.area*R.powderPerM2,setup:0});
  if(p.other.on && p.other.amt>0) ops.push({k:'other',name:'Other / bought-out',wc:'Bought-out',setupMin:0,cycleMin:null,run:p.other.amt,setup:0});
  const runSum=ops.reduce((a,o)=>a+o.run,0), setupSum=ops.reduce((a,o)=>a+o.setup,0);
  const per=mat+runSum+(setupSum+trans)/q;
  let price=Math.round(per*(1+d.markup/100)), minApplied=false;
  if(price*q<minVal){ price=Math.ceil(minVal/q); minApplied=true; }
  return {m,kg,mat,ops,setupPc:setupSum/q,transPc:trans/q,trans,per,price,minApplied};
}

/* ----- whole quote: all parts ----- */
function totals(){
  const d=S.draft;
  const lines=d.parts.map(p=>{ const c=calc(p,p.qty); return {p, c, amt:c.price*p.qty}; });
  const sub=lines.reduce((a,l)=>a+l.amt,0), gst=sub*d.gst/100;
  const profit=lines.reduce((a,l)=>a+(l.c.price-l.c.per)*l.p.qty,0);
  return {lines, sub, gst, grand:Math.round(sub+gst), profit};
}

/* ----- lead time ----- */
function partMinutes(p,q){ const c=calc(p,q); return c.ops.reduce((a,o)=>a+o.setupMin+(o.cycleMin||0)*q,0); }
function leadDays(mins,powder){ return Math.ceil(mins/60/(8*0.7)) + (powder?3:0) + 1; }
function lead(p,q){ return leadDays(partMinutes(p,q), p.powder.on); }                 // one part at qty q
function orderLead(){ const d=S.draft; return leadDays(d.parts.reduce((a,p)=>a+partMinutes(p,p.qty),0), d.parts.some(p=>p.powder.on)); }
const deliveryText = () => (S.draft.delivery||'').trim() || `about ${orderLead()} working days`;

/* ----- profit guard ----- */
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
  const d=S.draft, R=S.rates, w=[], multi=d.parts.length>1;
  if(d.markup<R.minMargin) w.push(`Markup ${d.markup}% is below your minimum ${R.minMargin}%.`);
  t.lines.forEach((l,i)=>{
    const tag = multi ? `Part ${i+1} (${esc(l.p.part||'unnamed')}): ` : '';
    if(l.c.minApplied) w.push(`${tag}Minimum order charge applied (${inr(minShare())} ${multi?'for this part':'for the order'}).`);
    const lw=lastWon(l.p);
    if(lw){
      const diff=(l.c.price-lw.pc)/lw.pc*100;
      if(diff<-8) w.push(`${tag}${Math.round(-diff)}% below the ${inr(lw.pc)}/pc this customer accepted on ${esc(lw.date)}. You may be leaving money on the table.`);
      else if(diff>15) w.push(`${tag}${Math.round(diff)}% above the ${inr(lw.pc)}/pc accepted on ${esc(lw.date)}. Risk of losing the order.`);
    }
  });
  return w;
}

/* ----- machine hour rate calculator ----- */
function mhrTotal(){
  const m=S.mhr, H=Math.max(1, m.hours*m.util/100);
  const dep=m.price/(Math.max(1,m.years)*12)/H, power=m.kw*0.7*m.unit, lab=m.operator/H, oth=m.other/H, cons=m.cons;
  return {dep,power,lab,oth,cons,total:dep+power+lab+oth+cons};
}