/* ===== Feature: Quotes (register) =====
   Quote numbers, the register screen with stats and follow-ups, status changes,
   repeat quote, WhatsApp reminder, Excel (CSV) export, and saving a finished quote. */

/* ----- quote number: QT/<financial year>/0042 ----- */
function fy(){ const d=new Date(); const y=d.getMonth()>=3?d.getFullYear():d.getFullYear()-1; return `${y%100}-${(y+1)%100}`; }
const qno = () => `QT/${fy()}/${String(S.seq).padStart(4,'0')}`;

/* ----- screen ----- */
function scrQuotes(){
  const q=S.quotes, won=q.filter(x=>x.status==='Won').length, lost=q.filter(x=>x.status==='Lost').length;
  const open=q.filter(x=>x.status==='Sent'||x.status==='Follow-up').length, val=q.reduce((a,x)=>a+x.amt,0);
  const due=q.map((x,i)=>({x,i})).filter(o=>(o.x.status==='Sent'||o.x.status==='Follow-up')&&o.x.days>=3);
  const fs=['All','Draft','Sent','Follow-up','Won','Lost'];
  const rows=q.map((x,i)=>({x,i})).filter(o=>S.filter==='All'||o.x.status===S.filter).map(({x,i})=>`
    <tr><td class="muted">${esc(x.no)}</td><td class="muted">${esc(x.date)}</td><td class="b">${esc(x.cust)}</td><td>${esc(x.part)}</td>
      <td class="r">${x.qty||''}</td><td class="r">${x.pc?inr(x.pc):''}</td><td class="r amt">${inr(x.amt)}</td>
      <td class="r muted">${x.margin!=null?(x.margin*100).toFixed(1)+'%':''}</td>
      <td class="r"><select class="stsel t-${x.status}" onchange="setStatus(${i},this.value)">${fs.slice(1).map(s=>`<option ${s===x.status?'selected':''}>${s}</option>`).join('')}</select></td>
      <td class="r">${x.d?`<button class="btn btn-s btn-sm" onclick="repeatQuote(${i})">Repeat</button>`:''}</td></tr>`).join('');
  return `<div class="row"><div class="grow"><h1>Quotes</h1><div class="sub">Your quote register</div></div>
      <button class="btn btn-s" onclick="exportCSV()">Export to Excel</button><button class="btn btn-p" onclick="startNew()">+ New quote</button></div>
    <div class="stats">
      <div class="card stat"><div class="v">${inr(val)}</div><div class="l">Total quoted</div></div>
      <div class="card stat"><div class="v">${open}</div><div class="l">Open quotes</div></div>
      <div class="card stat"><div class="v">${won+lost?Math.round(won*100/(won+lost))+'%':'—'}</div><div class="l">Win rate</div></div>
      <div class="card stat"><div class="v" style="color:var(--brand-ink)">${due.length}</div><div class="l">Follow-ups due</div></div>
    </div>
    ${due.length?`<div class="card" style="border-color:var(--brand-line)"><div class="b" style="margin-bottom:6px">Follow-ups due</div>
      ${due.map(({x,i})=>`<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">
        <div class="grow"><b>${esc(x.cust)}</b> · ${esc(x.part)} <span class="muted">· sent ${x.days} days ago · ${inr(x.amt)}</span></div>
        <button class="btn btn-wa btn-sm" onclick="remind(${i})">Remind on WhatsApp</button></div>`).join('')}</div>`:''}
    <div class="chips">${fs.map(f=>`<span class="chip ${S.filter===f?'on':''}" onclick="setFilter('${f}')">${f}</span>`).join('')}</div>
    <div class="card" style="overflow-x:auto">${rows
      ? `<table><tr><th>Quote no.</th><th>Date</th><th>Customer</th><th>Part</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th><th class="r">Margin</th><th class="r">Status</th><th></th></tr>${rows}</table>`
      : '<div class="muted">No quotes here.</div>'}</div>`;
}

/* ----- actions ----- */
function setFilter(f){ S.filter=f; render(); }
function setStatus(i,v){ S.quotes[i].status=v; render(); }

function repeatQuote(i){
  const q=S.quotes[i]; if(!q.d||!q.d.parts) return;
  const d=blankDraft(), {parts, ...rest}=deep(q.d);
  Object.assign(d, rest);
  d.parts=parts.map(p=>{ const x=makePart(p); x.flags=[]; x.assume=[]; x.file=null; x.dxf=null; delete x.price; return x; });
  d.active=0;
  const ci=S.customers.findIndex(c=>c.name===q.cust); d.cust=ci>=0?ci:null; d.repeatOf=q.no;
  if(!('markup' in rest) && ci>=0) d.markup=custMarkup(ci);
  S.draft=d; S.step=2; S.lastSpec=''; go('new'); toast(`Copied ${q.no}. Change the quantity and send.`);
}

function remind(i){
  const q=S.quotes[i], c=S.customers.find(x=>x.name===q.cust);
  if(!c||!c.phone){toast('No WhatsApp number for this customer');return;}
  const msg=`Dear ${q.cust},\nFollowing up on our quotation ${q.no} for ${q.part}${q.pc?` at ${inr(q.pc)}/pc`:''}.\n`+
    `Shall we go ahead? We can start as soon as you confirm.\n\n– ${S.shop.name}, ${S.shop.phone}`;
  openWhatsApp(c.phone, msg);
  q.status='Follow-up'; q.days=0; render(); toast('Reminder opened in WhatsApp');
}

function exportCSV(){
  const rows=[['Quote no','Date','Customer','Part','Qty','Rate per pc','Total incl GST','Margin %','Status','PO']]
    .concat(S.quotes.map(q=>[q.no,q.date,q.cust,q.part,q.qty||'',q.pc||'',Math.round(q.amt),q.margin!=null?(q.margin*100).toFixed(1):'',q.status,q.po||'']));
  const cell=v=>{let s=String(v); if(/^[=+\-@]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"';};   // stops Excel formula injection
  const csv=rows.map(r=>r.map(cell).join(',')).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));
  a.download='quotes.csv'; a.click(); toast('Exported quotes.csv. It opens in Excel.');
}

/* ----- save the quote being made into the register (Register tab) ----- */
function saveQuote(status,po){
  const d=S.draft;
  if(d.cust===null){ toast('Pick a customer first'); S.step=1; go('new'); return; }
  const t=totals(), single=d.parts.length===1;
  const snap=deep({
    parts:t.lines.map(l=>({...l.p, flags:[], assume:[], file:null, dxf:null, price:l.c.price})),
    breaks:d.breaks, inspection:d.inspection, packing:d.packing, transport:d.transport,
    markup:d.markup, gst:d.gst, terms:d.terms, delivery:d.delivery, validity:d.validity});
  S.quotes.unshift({no:qno(), date:new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short'}), days:0,
    cust:S.customers[d.cust].name,
    part: single ? (d.parts[0].part||'Part') : `${d.parts[0].part||'Part 1'} + ${d.parts.length-1} more`,
    qty: single ? d.parts[0].qty : '', pc: single ? t.lines[0].c.price : '',
    amt:t.grand, margin:t.margin, status, po:po||'', d:snap});
  if(d.rfq!==null) S.inbox.splice(d.rfq,1);
  S.seq++; S.draft=blankDraft(); S.step=1; S.filter='All'; S.lastSpec='';
  go('quotes');
  toast(status==='Won'?'Customer accepted. Order created.':status==='Sent'?'Quote saved as sent':'Draft saved');
}
