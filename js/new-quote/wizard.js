/* ===== New quote: the 6-step wizard =====
   Step bar, Back / Next, the banner that says where the details came from,
   and the live price panel on the right (updates while you type). */

const TITLES=['Customer','Parts & material','Operations','Quantities & terms','Review price','Send quote'];
const STEPS=[stepCustomer, stepPart, stepOperations, stepTerms, stepReview, stepDocument];
const FROMTXT={mail:'Pre-filled by AI from email.', wa:'Pre-filled by AI from WhatsApp.', drawing:'Pre-filled by AI from your drawing (demo).',
  voice:'Filled from your typed description.', dxf:'Measured from your DXF file.', step:'Measured from your STEP 3D model.'};

/* ----- moving through the steps ----- */
function startNew(){ S.draft=blankDraft(); S.step=1; S.lastSpec=''; go('new'); }
function next(){ if(S.step===1&&S.draft.cust===null){toast('Pick or add a customer');return;} S.step++; render(); window.scrollTo(0,0); }
function back(){ S.step--; render(); window.scrollTo(0,0); }
function jump(n){ if(n>1&&S.draft.cust===null){toast('Pick or add a customer first');return;} S.step=n; render(); }

/* ----- screen ----- */
function scrNew(){
  const d=S.draft, s=S.step;
  return `<div class="noprint">
      <div class="muted">${qno()}</div><h1>New quote</h1><div class="sub">Step ${s} of 6 · ${TITLES[s-1]}</div>
      <div class="steps">${TITLES.map((t,i)=>`<button class="step ${i<s?'on':''} ${i===s-1?'cur':''}" onclick="jump(${i+1})"><i></i>${i+1}. ${t}</button>`).join('')}</div>
      ${d.repeatOf?`<div class="banner">Repeat of ${esc(d.repeatOf)}. Change the quantity and send.</div>`:''}
      ${d.from?`<div class="banner">${FROMTXT[d.from]||''} <b>Orange-outlined fields need your check.</b></div>`:''}
    </div>
    <div class="wiz">
      <div>${STEPS[s-1]()}
        <div class="row noprint" style="margin-top:8px">
          ${s>1?'<button class="btn btn-s" onclick="back()">← Back</button>':''}<div class="grow"></div>
          ${s<6?'<button class="btn btn-p" onclick="next()">Next →</button>':'<button class="btn btn-p" onclick="saveQuote(\'Sent\')">Mark as sent</button>'}
        </div>
      </div>
      <div class="panel noprint" id="panel"></div>
    </div>`;
}

/* ----- live price panel ----- */
function panelHTML(){
  const d=S.draft, R=S.rates, t=totals(), cu=S.customers[d.cust], p=curPart(), c=calc(p,p.qty), q=p.qty, w=guards(t), multi=d.parts.length>1;
  const li=[['Material',c.mat], ...c.ops.filter(o=>o.op).map(o=>[esc(o.op)+(o.found?'':' ⚠'),o.pc]), ['Job charges',c.jobPc]].filter(x=>x[1]>0||String(x[0]).includes('⚠'));
  const hist=cu?S.quotes.filter(x=>x.cust===cu.name).slice(0,3):[];
  const adv=advanceAmount(t);
  return `<div class="card"><div class="row"><div class="muted grow">Live price${multi?` · part ${d.active+1} of ${d.parts.length}`:''}</div><span class="tag t-Draft">${t.type}</span></div>
    <div class="price">${inr(c.price)} <span style="font-size:15px;color:var(--muted)">/ pc</span></div>
    <div class="muted" style="margin:4px 0 12px">${cu?esc(cu.name)+' · ':''}${q} pcs · ${esc(p.part||'Unnamed part')}</div>
    ${li.map(x=>`<div class="li"><span>${x[0]}</span><span>${inr2(x[1])}</span></div>`).join('')}
    ${c.per-c.sub>0.005?`<div class="li"><span>Rejection ${R.rejection}%</span><span>${inr2(c.per-c.sub)}</span></div>`:''}
    <div class="li b"><span>Cost / pc</span><span>${inr2(c.per)}</span></div>
    <div class="li"><span>Markup ${d.markup}% (rounded)</span><span>${inr2(c.price-c.per)}</span></div>
    ${multi?`<div class="b" style="margin-top:14px">All parts</div>${t.lines.map((l,i)=>`<div class="li"><span>${i+1}. ${esc(l.p.part||'Unnamed part')} × ${l.p.qty}</span><span>${inr(l.amt)}</span></div>`).join('')}`:''}
    <div class="li" style="margin-top:10px"><span>Amount before GST</span><span>${inr(t.sub)}</span></div>
    ${t.type==='IGST'?`<div class="li"><span>IGST ${d.gst}%</span><span>${inr2(t.gst)}</span></div>`
      :`<div class="li"><span>CGST ${d.gst/2}%</span><span>${inr2(t.gst/2)}</span></div><div class="li"><span>SGST ${d.gst/2}%</span><span>${inr2(t.gst/2)}</span></div>`}
    <div class="li" style="font-weight:700;font-size:15px"><span>Total</span><span>${inr(t.grand)}</span></div>
    <div class="li"><span>Advance ${S.shop.advPct}%</span><span>${inr(adv)}</span></div>
    <div class="li"><span>Delivery</span><span>${esc(deliveryText())}</span></div>
    <div class="li" style="border:0"><span>Margin on job</span><span class="b">${inr(t.profit)} · ${(t.margin*100).toFixed(1)}%</span></div>
    ${w.map(x=>`<div class="warnbox" style="margin:8px 0 0">⚠ ${x}</div>`).join('')}</div>
    ${hist.length?`<div class="card"><div class="b" style="margin-bottom:6px">History with ${esc(cu.name)}</div>
      ${hist.map(h=>`<div class="li"><span>${esc(h.part)}<br><span class="muted">${esc(h.no)} · ${esc(h.date)}</span></span>
        <span style="text-align:right">${h.pc?inr(h.pc)+'/pc':''}<br><span class="tag t-${h.status}">${h.status}</span></span></div>`).join('')}</div>`:''}`;
}

/* panel, weight per piece and each operation's ₹/pc, refreshed while you type */
function newQuoteLive(){
  const p=curPart(), c=calc(p,p.qty);
  const pn=$('#panel'); if(pn) pn.innerHTML=panelHTML();
  const wt=$('#wt'); if(wt) wt.value=c.kg.toFixed(3)+' kg';
  c.ops.forEach((o,i)=>{ const e=$('#opr-'+i); if(e) e.innerHTML=opInfo(o,p.qty); });
}
