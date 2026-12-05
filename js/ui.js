/* ===== Manufasturers demo: screens + rendering =====
   v8: Rate card = Settings + Materials + Rates tabs; Step 3 = operations list (Quote rows 21–28);
   tax shown as CGST + SGST or IGST. dxfPreviewHTML comes from dxf.js. */

/* ----- input fields ----- */
const objFor = o => o==='rates'?S.rates : o==='shop'?S.shop : o==='mhr'?S.mhr : o==='part'?curPart() : S.draft;
function fld(label,k,o='part',text=false){
  const fl = o==='part' && curPart().flags.includes(k);
  const type = text==='date' ? 'type="date"' : text ? 'type="text"' : 'type="number" step="any" inputmode="decimal" data-num';
  return `<div class="fld${fl?' flag':''}"><label class="f">${label}</label>
    <input data-k="${k}" data-o="${o}" ${type} value="${esc(getPath(objFor(o),k))}">
    ${fl?'<div class="flagnote">⚠ Please confirm</div>':''}</div>`;
}
function sel(label,k,o,options){
  const v=getPath(objFor(o),k) ?? '', fl=o==='part'&&curPart().flags.includes(k);
  const list=options.includes(v)?options:[v,...options];
  return `<div class="fld${fl?' flag':''}"><label class="f">${label}</label>
    <select data-k="${k}" data-o="${o}">${list.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>
    ${fl?'<div class="flagnote">⚠ Please confirm</div>':''}</div>`;
}
/* compact cells for the Rate card tables */
const cIn=(k,num)=>`<input data-k="${k}" data-o="rates" ${num?'type="number" step="any" inputmode="decimal" data-num':'type="text"'} value="${esc(getPath(S.rates,k))}" style="height:36px">`;
const cDate=k=>`<input data-k="${k}" data-o="rates" type="date" value="${esc(getPath(S.rates,k))}" style="height:36px">`;
const cSel=(k,opts)=>{ const v=getPath(S.rates,k) ?? '', list=opts.includes(v)?opts:[v,...opts];
  return `<select data-k="${k}" data-o="rates" style="height:36px">${list.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`; };

/* ----- text helpers ----- */
function sizeText(p){
  if(p.shape==='Round bar') return `Ø${p.W} × ${p.L} mm round bar`;
  if(p.shape==='Pipe') return `Ø${p.W} × ${p.t} wall × ${p.L} mm pipe`;
  return `${p.L} × ${p.W} × ${p.t} mm`;
}
function partSpec(p){
  const ops=p.ops.filter(o=>o.op&&(+o.q||0)>0).map(o=>o.op.toLowerCase()).join(', ');
  return `${esc(p.mat)}, ${sizeText(p)}${ops?' · '+esc(ops):''}`;
}
function opBasis(o,q){
  if(!o.found) return '⚠ No rate in Rate card for this operation, material and thickness';
  let s=`${o.q} × ₹${o.rate} ${esc(o.unit)} = ${inr2(o.run)}/pc`;
  if(o.setupJob) s+=` + setup ${inr(o.setupJob)}${o.sharers>1?` ÷ ${o.sharers} parts`:''} ÷ ${q} pcs`;
  if(o.minApplied) s+=` · minimum ${inr(o.min)}/job applied`;
  return s;
}
function opInfo(o,q){ if(!o.op) return 'Pick an operation'; return opBasis(o,q)+(o.found?` → <b>${inr2(o.pc)} / pc</b>`:''); }
function taxRows(t, right){
  const g=+S.draft.gst||0;
  return t.type==='IGST'
    ? `<tr><td>IGST ${g}%</td><td ${right}>${inr2(t.gst)}</td></tr>`
    : `<tr><td>CGST ${g/2}%</td><td ${right}>${inr2(t.gst/2)}</td></tr><tr><td>SGST ${g/2}%</td><td ${right}>${inr2(t.gst/2)}</td></tr>`;
}

/* ----- icons + logo ----- */
const ICON = {
  inbox:'<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
  quotes:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  customers:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a3 3 0 0 1 0 6M22 20c0-3-2-5-4-5"/>',
  machines:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  rates:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'
};
const LOGO = `<svg viewBox="0 0 64 44" height="28" aria-label="Manufasturers logo">
  <path fill="#FF5000" d="M2 42V18l14 8v-8l14 8V4h10v16h22v22z"/>
  <rect x="6" y="31" width="5" height="5" fill="#151515"/><rect x="49" y="26" width="5" height="5" fill="#151515"/><rect x="49" y="34" width="5" height="5" fill="#151515"/>
  <g transform="translate(26 33)" fill="#151515"><circle r="6"/>
    <rect x="-1.5" y="-8.5" width="3" height="17"/><rect x="-1.5" y="-8.5" width="3" height="17" transform="rotate(45)"/>
    <rect x="-1.5" y="-8.5" width="3" height="17" transform="rotate(90)"/><rect x="-1.5" y="-8.5" width="3" height="17" transform="rotate(135)"/>
    <circle r="2.4" fill="#FF5000"/></g></svg>`;

/* ----- screens ----- */
function scrInbox(){
  const rows = S.inbox.map((r,i)=>{
    const nf=r.parts.reduce((a,p)=>a+(p.flags||[]).length,0);
    return `
    <tr class="click" onclick="openRFQ(${i})">
      <td style="width:48px"><span class="src ${r.src==='wa'?'src-wa':''}">${r.src==='wa'?'WA':'@'}</span></td>
      <td><div class="b">${esc(r.from)}</div><div class="muted">${esc(r.subject)}${r.parts.length>1?' · '+r.parts.length+' parts':''}</div></td>
      <td class="muted">${r.time}</td>
      <td><span class="tag ${nf?'t-Follow-up':'t-Won'}">${nf? nf+' fields to check':'Draft ready'}</span></td>
      <td class="r"><button class="btn btn-s btn-sm">Open draft →</button></td>
    </tr>`;}).join('');
  return `<h1>RFQ inbox</h1><div class="sub">Enquiries from email and WhatsApp, pre-read by AI</div>
    <div class="banner"><b>AI reads, you decide.</b> AI only fills in part details. Every rupee comes from your Rate card, and nothing is sent until you check it.</div>
    <div class="card">${S.inbox.length
      ? `<table><tr><th></th><th>From</th><th>Received</th><th>Status</th><th></th></tr>${rows}</table>`
      : '<div class="muted">All caught up. No new enquiries.</div>'}</div>
    <div class="card muted">Forward RFQ emails to <b>rfq-yourshop@manufasturers.in</b> (demo address) or share drawings to your shop's WhatsApp number.</div>`;
}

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

function custForm(){
  return `<details class="card"><summary>+ Add new customer</summary>
    <div class="g3"><div><label class="f">Company name</label><input id="nc_name" type="text"></div>
    <div><label class="f">WhatsApp number (10 digits)</label><input id="nc_phone" type="tel" inputmode="numeric"></div>
    <div><label class="f">City</label><input id="nc_city" type="text"></div>
    <div><label class="f">State (for CGST/SGST or IGST)</label><input id="nc_state" type="text" placeholder="${esc(S.shop.state)}"></div>
    <div><label class="f">GSTIN</label><input id="nc_gstin" type="text"></div>
    <div><label class="f">Markup override % (blank = default)</label><input id="nc_markup" type="number" step="any"></div></div>
    <button class="btn btn-p" style="margin-top:14px" onclick="addCust()">Save customer</button></details>`;
}
function custCards(selectable){
  return S.customers.map((c,i)=>`
    <div class="cust ${selectable&&S.draft.cust===i?'sel':''}" data-name="${esc(c.name.toLowerCase())}" onclick="${selectable?`pickCust(${i})`:`newFor(${i})`}">
      <div class="av">${esc(initials(c.name))}</div>
      <div class="grow"><div class="b">${esc(c.name)}</div>
        <div class="muted">${esc(c.city||'')}${c.state?', '+esc(c.state):''} · ${esc(c.phone||'no number')}${c.markup!==''&&c.markup!=null?' · markup '+esc(c.markup)+'%':''}</div></div>
      ${selectable?'':'<span class="muted">New quote →</span>'}
    </div>`).join('');
}
function scrCustomers(){
  return `<h1>Customers</h1><div class="sub">Click a customer to start a quote</div>
    <input type="search" placeholder="Search customers" onkeyup="filterCust(this.value)" style="margin-bottom:14px;max-width:360px">
    ${custForm()}<div class="custgrid">${custCards(false)}</div>`;
}

function mhrHTML(){
  const r=mhrTotal();
  return [['Fixed cost per month',inr(r.fixed)],['Billable hours per month',r.hours.toFixed(0)+' hrs'],['Fixed cost per hour',inr(r.fixedHr)+'/hr'],['Variable cost per hour',inr(r.varHr)+'/hr']]
    .map(x=>`<div class="li"><span>${x[0]}</span><span>${x[1]}</span></div>`).join('')
    +`<div class="li" style="border:0;font-weight:700;font-size:15px"><span>Machine hour rate</span><span style="color:var(--brand-ink)">${inr(r.total)}/hr</span></div>
      <div class="muted" style="margin-top:6px">At ${esc(S.mhr.speed)} m/min cutting speed, that is ${inr2(r.perM)} per metre of cutting (cost only, before profit, gas and setup).</div>`;
}
function scrMachines(){
  return `<h1>Machine rate</h1><div class="sub">What one running hour of a machine really costs you. Use it to set your ₹ rates in the Rate card.</div>
    <div class="g2" style="gap:0 16px;align-items:start">
      <div class="card"><div class="b">Monthly costs for this machine</div>
        <div class="g2">${fld('EMI (₹/month)','emi','mhr')}${fld('Rent share (₹/month)','rent','mhr')}${fld('Salaries (₹/month)','salaries','mhr')}${fld('Maintenance (₹/month)','maint','mhr')}</div>
        <div class="b" style="margin-top:14px">Running cost</div>
        <div class="g2">${fld('Machine kW','kw','mhr')}${fld('Load factor (e.g. 0.7)','load','mhr')}${fld('₹ per unit of electricity','unit','mhr')}${fld('Consumables ₹ per hour','cons','mhr')}</div>
        <div class="b" style="margin-top:14px">Working time</div>
        <div class="g2">${fld('Shifts per day','shifts','mhr')}${fld('Hours per shift','hours','mhr')}${fld('Working days per month','days','mhr')}${fld('Efficiency (%)','eff','mhr')}</div></div>
      <div class="card"><div class="b" style="margin-bottom:6px">Result</div><div id="mhrOut"></div>
        ${fld('Cutting speed for the ₹/metre check (m/min)','speed','mhr')}</div>
    </div>`;
}

function scrRates(){
  const R=S.rates, mats=['Any',...R.materials.map(m=>m.name)];
  return `<h1>Rate card</h1><div class="sub">Your shop details, prices and rules. Same logic as your Google Sheet. The AI never changes these.</div>
    <div class="g2" style="gap:0 16px;align-items:start">
      <div class="card"><div class="b">Shop</div>${fld('Shop name','name','shop',true)}${fld('Address','address','shop',true)}
        <div class="g2">${fld('Phone','phone','shop',true)}${fld('GSTIN','gstin','shop',true)}
        ${fld('State','state','shop',true)}${fld('UPI ID for advance','upi','shop',true)}
        ${fld('Advance (%)','advPct','shop')}${fld('Bank name','bank','shop',true)}
        ${fld('Account number','account','shop',true)}${fld('IFSC','ifsc','shop',true)}</div></div>
      <div class="card"><div class="b">Pricing rules</div>
        <div class="g2">${fld('Default markup (%)','markup','rates')}${fld('GST (%)','gst','rates')}
        ${fld('Round price to nearest ₹','rounding','rates')}${fld('Rejection allowance (%)','rejection','rates')}
        ${fld('Steel price warning (days)','warnDays','rates')}${fld('Warn if markup below (%)','minMargin','rates')}
        ${fld('Quote validity (days)','validity','rates')}</div>
        ${fld('Payment terms','payment','rates',true)}${fld('Delivery terms','delivery','rates',true)}
        <div class="muted" style="margin-top:8px">New quotes start with these. A customer's markup override replaces the default markup.</div></div>
    </div>
    <div class="card"><div class="row" style="flex-wrap:wrap"><div class="grow"><div class="b">Materials</div>
        <div class="muted">You get a warning when a price date is older than ${esc(R.warnDays)} days.</div></div>
        <input id="bulk" type="number" step="any" placeholder="+2 or -1.5" style="max-width:140px">
        <button class="btn btn-s" onclick="applyBulk()">Change all ₹/kg</button></div>
      <div style="overflow-x:auto;margin-top:10px"><table style="min-width:820px">
        <tr><th>Material</th><th>Density g/cm³</th><th>Rate ₹/kg</th><th>Price date</th><th>Scrap %</th><th>Supplier</th><th></th></tr>
        ${R.materials.map((m,i)=>`<tr><td>${cIn('materials.'+i+'.name')}</td><td>${cIn('materials.'+i+'.density',1)}</td><td>${cIn('materials.'+i+'.rate',1)}</td>
          <td>${cDate('materials.'+i+'.date')}</td><td>${cIn('materials.'+i+'.scrap',1)}</td><td>${cIn('materials.'+i+'.supplier')}</td>
          <td class="r"><button class="btn btn-s btn-sm" onclick="delMat(${i})">✕</button></td></tr>`).join('')}</table></div>
      <button class="btn btn-s" style="margin-top:12px" onclick="addMat()">+ Add material</button></div>
    <div class="card"><div class="b">Operation rates</div>
      <div class="muted">The first matching row is used, so keep rows for a specific material above "Any" rows. Use 0 to 999 when thickness does not matter.</div>
      <div style="overflow-x:auto;margin-top:10px"><table style="min-width:1000px">
        <tr><th>Operation</th><th>Material</th><th>Thk from</th><th>Thk to</th><th>Unit</th><th>Rate ₹</th><th>Setup ₹/job</th><th>Min ₹/job</th><th></th></tr>
        ${R.ops.map((r,i)=>`<tr><td>${cIn('ops.'+i+'.op')}</td><td>${cSel('ops.'+i+'.mat',mats)}</td><td>${cIn('ops.'+i+'.from',1)}</td><td>${cIn('ops.'+i+'.to',1)}</td>
          <td>${cSel('ops.'+i+'.unit',UNITS)}</td><td>${cIn('ops.'+i+'.rate',1)}</td><td>${cIn('ops.'+i+'.setup',1)}</td><td>${cIn('ops.'+i+'.min',1)}</td>
          <td class="r" style="white-space:nowrap"><button class="btn btn-s btn-sm" onclick="moveRate(${i},-1)">↑</button>
            <button class="btn btn-s btn-sm" onclick="moveRate(${i},1)">↓</button>
            <button class="btn btn-s btn-sm" onclick="delRate(${i})">✕</button></td></tr>`).join('')}</table></div>
      <button class="btn btn-s" style="margin-top:12px" onclick="addRate()">+ Add rate row</button></div>
    <div class="card"><div class="row" style="flex-wrap:wrap"><div class="grow"><div class="b">Formula check</div>
        <div class="muted">Runs your Google Sheet test case (MS 500 × 300 × 3, qty 50) on the sample rates. Expected: cost ₹438.57, price ₹526, total ₹31,034.</div></div>
        <button class="btn btn-p" onclick="runTest()">Run test</button></div><div id="testOut"></div></div>
    <div class="card"><div class="b">Demo data</div><div class="muted">Everything you enter is saved in this browser on this device only.</div>
      <button class="btn btn-s" style="margin-top:12px" onclick="resetDemo()">Reset to sample data</button></div>`;
}

/* ----- new quote wizard ----- */
const TITLES=['Customer','Parts & material','Operations','Quantities & terms','Review price','Send quote'];
const FROMTXT={mail:'Pre-filled by AI from email.', wa:'Pre-filled by AI from WhatsApp.', drawing:'Pre-filled by AI from your drawing (demo).', voice:'Filled from your spoken or typed description.', dxf:'Measured from your DXF file.'};
function partTabs(){
  const d=S.draft;
  return `<div class="card"><div class="row" style="flex-wrap:wrap;gap:8px">
      <div class="b grow">Parts in this quote (${d.parts.length})</div>
      <button class="btn btn-s btn-sm" onclick="addPart()">+ Add part</button>
      <button class="btn btn-s btn-sm" onclick="dupPart()">Duplicate</button>
      ${d.parts.length>1?'<button class="btn btn-s btn-sm" onclick="delPart()">Remove</button>':''}</div>
    <div class="chips" style="margin:12px 0 0">${d.parts.map((p,i)=>`<span class="chip ${i===d.active?'on':''}" onclick="selPart(${i})">${i+1}. ${esc(p.part||'Unnamed part')} · ${p.qty} pcs${p.flags.length?' ⚠':''}</span>`).join('')}</div>
    ${d.parts.length>1?'<div class="muted" style="margin-top:8px">Click a part to edit it. ⚠ = fields to check.</div>':''}</div>`;
}
const STEPS=[
  ()=>`<div class="card"><input type="search" placeholder="Search customers" onkeyup="filterCust(this.value)" style="margin-bottom:12px">
       <div class="custgrid">${custCards(true)}</div></div>${custForm()}`,
  ()=>{const p=curPart();
       return `${partTabs()}
       <div class="card"><div class="b">Speak or type the part</div>
         <div class="muted">Example: MS 3 mm, 500 by 300, 4 bends, 4 holes, 50 pieces, powder coat</div>
         <div class="row" style="margin-top:10px;flex-wrap:wrap">
           <input id="vtext" type="text" value="${esc(S.lastSpec)}" placeholder="MS 3 mm 500 by 300 4 bends 4 holes 50 pieces powder coat" style="flex:1;min-width:240px">
           <select id="vlang" style="width:120px"><option value="en-IN">English</option><option value="hi-IN">हिन्दी</option></select>
           <button class="btn btn-s" id="micBtn" onclick="startVoice()">● Speak</button>
           <button class="btn btn-p" onclick="applySpec()">Fill fields</button></div></div>
       ${S.reading?`<div class="card"><div class="b">Reading ${esc(S.reading)}…</div>
         <div class="muted">Finding size, cut length, holes and bends</div><div class="bar"><i></i></div></div>`:''}
       <div class="card">
         <div class="g2">${fld('Part name','part','part',true)}${fld('Drawing no. / rev','drawing','part',true)}</div>
         <label class="f">Drawing file (DXF, PDF, STEP or photo)</label>
         <input type="file" accept=".dxf,.dwg,.pdf,.step,.stp,image/*" onchange="aiRead(this)">
                  <div class="muted" style="margin-top:6px">${p.file?'Attached: '+esc(p.file):'Upload a DXF or STEP to measure the part for real. PDF or photo: AI reading is a demo.'}</div>${dxfPreviewHTML(p)}${stepPreviewHTML(p)}
         <div class="g3">${sel('Material','mat','part',S.rates.materials.map(m=>m.name))}${sel('Shape','shape','part',SHAPES)}${fld('Quantity (pcs)','qty')}</div>
         <div class="g4">${fld('Length (mm)','L')}${fld(p.shape==='Sheet/Plate'?'Width (mm)':'Diameter (mm)','W')}${fld(p.shape==='Pipe'?'Wall (mm)':'Thickness (mm)','t')}
           <div><label class="f">Weight per piece</label><input id="wt" disabled></div></div>
       </div>
       ${p.assume.length?`<div class="card"><div class="b" style="margin-bottom:6px">What was read, and from where</div>
         <table><tr><th>Value</th><th>Source</th></tr>${p.assume.map(a=>`<tr><td>${esc(a[0])}</td><td class="muted">${esc(a[1])}</td></tr>`).join('')}</table></div>`:''}`;},
  ()=>{const p=curPart(), c=calc(p,p.qty), names=opNames();
       return `${partTabs()}<div class="card"><div class="b">Operations for this part</div>
         <div class="muted">Pick an operation and enter the quantity per piece (metres, bends, holes, m² …). Rates come from your Rate card.</div>
         ${p.ops.map((o,i)=>`<div class="g3" style="align-items:end;border-bottom:1px solid var(--line);padding-bottom:10px">
           ${sel('Operation','ops.'+i+'.op','part',names)}${fld('Qty per piece','ops.'+i+'.q')}
           <div class="row" style="padding-bottom:6px"><div class="muted grow" id="opr-${i}">${opInfo(c.ops[i],p.qty)}</div>
             <button class="btn btn-s btn-sm" onclick="delOp(${i})">✕</button></div></div>`).join('')}
         <button class="btn btn-s" style="margin-top:14px" onclick="addOp()">+ Add operation</button></div>`;},
  ()=>{const d=S.draft, cu=S.customers[d.cust], ov=cu&&cu.markup!==''&&cu.markup!=null;
       return `<div class="card"><div class="b">Quantity breaks</div>
         <div class="muted">Prices at these quantities are shown for each part on the Review step.</div>
         <div class="g4">${[0,1,2,3].map(i=>fld('Break '+(i+1)+' (pcs)','breaks.'+i,'draft')).join('')}</div></div>
       <div class="card"><div class="b">Job charges (whole order)</div>
         <div class="g3">${fld('Inspection ₹','inspection','draft')}${fld('Packing ₹','packing','draft')}${fld('Transport ₹','transport','draft')}</div>
         <div class="muted" style="margin-top:8px">Split equally across the parts, then over each part's quantity.</div></div>
       <div class="card"><div class="b">Price and tax</div>
         <div class="g2">${fld('Markup (%)','markup','draft')}${fld('GST (%)','gst','draft')}</div>
         <div class="muted" style="margin-top:8px">Markup started at ${ov?`this customer's override (${esc(cu.markup)}%)`:`your default (${S.rates.markup}%)`}. Tax: ${gstType()}${cu&&cu.state?` (customer in ${esc(cu.state)}, shop in ${esc(S.shop.state)})`:''}.</div></div>
       <div class="card"><div class="b">Terms</div>
         <div class="g3">${fld('Payment terms','terms','draft',true)}${fld('Delivery','delivery','draft',true)}${fld('Validity (days)','validity','draft')}</div></div>`;},
  ()=>{const d=S.draft, R=S.rates, t=totals(), p=curPart(), c=calc(p,p.qty), q=p.qty, w=guards(t), adv=Math.round(t.grand*S.shop.advPct/100), multi=d.parts.length>1;
       return `${w.map(x=>`<div class="warnbox">⚠ ${x}</div>`).join('')}
       <div class="card"><div class="b" style="margin-bottom:6px">Parts in this quote</div><table>
         <tr><th>#</th><th>Part</th><th class="r">Qty</th><th class="r">Cost / pc</th><th class="r">Price / pc</th><th class="r">Amount</th></tr>
         ${t.lines.map((l,i)=>`<tr class="click" onclick="selPart(${i})"><td${i===d.active?' style="color:var(--brand-ink);font-weight:700"':''}>${i+1}</td>
           <td><div class="b">${esc(l.p.part||'Unnamed part')}</div><div class="muted">${partSpec(l.p)}</div></td>
           <td class="r">${l.p.qty}</td><td class="r">${inr2(l.c.per)}</td><td class="r b">${inr(l.c.price)}</td><td class="r">${inr(l.amt)}</td></tr>`).join('')}
         <tr class="tot"><td></td><td>Amount before GST</td><td></td><td></td><td></td><td class="r">${inr(t.sub)}</td></tr></table>
         ${multi?'<div class="muted" style="margin-top:8px">Click a part to see its cost breakdown and quantity breaks below.</div>':''}</div>
       <div class="card"><div class="b" style="margin-bottom:6px">Cost per piece${multi?` · Part ${d.active+1}: ${esc(p.part||'Unnamed part')}`:''}</div><table>
         <tr><th>Item</th><th>How it is worked out</th><th class="r">₹ / pc</th></tr>
         <tr><td>Material</td><td class="muted">${c.kg.toFixed(3)} kg × (1 + ${c.m.scrap}% scrap) × ₹${c.m.rate}/kg${c.m.missing?' · ⚠ material not in Rate card':''}</td><td class="r">${inr2(c.mat)}</td></tr>
         ${c.ops.filter(o=>o.op).map(o=>`<tr><td>${esc(o.op)}</td><td class="muted">${opBasis(o,q)}</td><td class="r">${inr2(o.pc)}</td></tr>`).join('')}
         <tr><td>Job charges</td><td class="muted">${inr(jobCharges())}${multi?` ÷ ${d.parts.length} parts`:''} ÷ ${q} pcs</td><td class="r">${inr2(c.jobPc)}</td></tr>
         <tr><td class="b">Subtotal</td><td></td><td class="r b">${inr2(c.sub)}</td></tr>
         ${(+R.rejection||0)?`<tr><td>Rejection allowance</td><td class="muted">subtotal ÷ (1 − ${R.rejection}%)</td><td class="r">${inr2(c.per-c.sub)}</td></tr>`:''}
         <tr><td class="b">Cost per piece</td><td></td><td class="r b">${inr2(c.per)}</td></tr>
         <tr><td>Markup ${d.markup}%</td><td class="muted">rounded to nearest ₹${R.rounding}</td><td class="r">${inr2(c.price-c.per)}</td></tr>
         <tr class="tot"><td>Price per piece</td><td></td><td class="r" style="color:var(--brand-ink)">${inr(c.price)}</td></tr></table></div>
       <div class="g2" style="gap:0 14px;align-items:start">
         <div class="card"><div class="b" style="margin-bottom:6px">Quantity breaks${multi?` · Part ${d.active+1}`:''}</div>
           <table><tr><th>Qty</th><th class="r">Price/pc</th><th class="r">Total</th></tr>
           ${d.breaks.filter(x=>x>0).map(x=>{const b=calc(p,x);return `<tr><td>${x}</td><td class="r b">${inr(b.price)}</td><td class="r">${inr(b.price*x)}</td></tr>`;}).join('')}</table>
           <div class="muted" style="margin-top:10px">Setup and job charges spread over more pieces, so bigger quantities get a lower price.</div></div>
         <div class="card"><table>
           <tr><td>Amount before GST</td><td class="r">${inr(t.sub)}</td></tr>
           ${taxRows(t,'class="r"')}
           <tr class="tot"><td>Total</td><td class="r">${inr2(t.grand)}</td></tr>
           <tr><td>Advance ${S.shop.advPct}%</td><td class="r">${inr(adv)}</td></tr>
           <tr><td>Margin on job</td><td class="r">${inr(t.profit)} (${(t.margin*100).toFixed(1)}%)</td></tr></table>
           <div class="muted" style="margin-top:6px">Rupees ${words(t.grand)} only</div></div>
       </div>`;},
  ()=>{const d=S.draft, t=totals(), cu=S.customers[d.cust]||{name:'—',city:'',state:'',gstin:''}, adv=Math.round(t.grand*S.shop.advPct/100), single=d.parts.length===1, p0=d.parts[0], sh=S.shop, R='style="text-align:right"';
       return `<div class="paper">
         <div class="qp-h"><div><div class="qp-shop">${esc(sh.name)}</div><div class="pm">${esc(sh.address)}</div><div class="pm">Phone: ${esc(sh.phone)} · GSTIN: ${esc(sh.gstin)}</div></div>
           <div style="text-align:right"><div style="color:#C23D00;font-weight:700;letter-spacing:.5px">QUOTATION</div><div>${qno()}</div>
             <div class="pm">Date: ${new Date().toLocaleDateString('en-IN')}</div><div class="pm">Valid for ${d.validity} days</div></div></div>
         <div style="margin-bottom:12px"><b>To:</b> ${esc(cu.name)}${cu.city?', '+esc(cu.city):''}${cu.state?', '+esc(cu.state):''}${cu.gstin?`<div class="pm">GSTIN: ${esc(cu.gstin)}</div>`:''}</div>
         <table><tr><th>#</th><th>Part and specification</th><th ${R}>Qty</th><th ${R}>Rate ₹</th><th ${R}>Amount ₹</th></tr>
           ${t.lines.map((l,i)=>`<tr><td>${i+1}</td><td><b>${esc(l.p.part||'Part '+(i+1))}</b>${l.p.drawing?` <span class="pm">(Dwg ${esc(l.p.drawing)})</span>`:''}<div class="pm">${partSpec(l.p)}</div></td>
             <td ${R}>${l.p.qty}</td><td ${R}>${inr(l.c.price)}</td><td ${R}>${inr(l.amt)}</td></tr>`).join('')}</table>
         ${single?`<div class="pm" style="margin-top:12px">Price at other quantities</div>
           <table><tr><th>Quantity</th><th ${R}>Rate / pc</th><th ${R}>Amount</th></tr>
           ${d.breaks.filter(x=>x>0).map(x=>{const b=calc(p0,x);return `<tr><td>${x} pcs</td><td ${R}>${inr(b.price)}</td><td ${R}>${inr(b.price*x)}</td></tr>`;}).join('')}</table>`:''}
         <table style="margin-top:12px"><tr><td>Subtotal</td><td ${R}>${inr2(t.sub)}</td></tr>
           ${taxRows(t,R)}
           <tr class="tot"><td>Total</td><td ${R}>${inr2(t.grand)}</td></tr></table>
         <div class="pm">Rupees ${words(t.grand)} only</div>
         <div style="margin-top:14px"><b>Payment:</b> ${esc(d.terms)}<br><b>Delivery:</b> ${esc(deliveryText())}<br><span class="pm">Prices are based on today's steel rates.</span></div>
         ${sh.bank||sh.account?`<div class="pm" style="margin-top:8px">Bank: ${esc(sh.bank)} · A/c: ${esc(sh.account)} · IFSC: ${esc(sh.ifsc)}</div>`:''}
         ${sh.upi?`<div style="display:flex;gap:14px;align-items:center;margin-top:14px;border:1px solid #E5E5E5;border-radius:8px;padding:10px">
           <div id="qr"></div><div><b>Advance ${sh.advPct}%: ${inr(adv)}</b><div class="pm">Scan with any UPI app, or pay to ${esc(sh.upi)}</div></div></div>`:''}
         <div style="margin-top:28px;text-align:right">For ${esc(sh.name)}<br><span class="pm">Authorised signatory</span></div>
         <div class="made">Made with MANUFASTURERS</div></div>
       <div class="row noprint" style="flex-wrap:wrap">
         <button class="btn btn-wa" onclick="shareWA()">Share on WhatsApp</button>
         <button class="btn btn-s" onclick="window.print()">Download PDF</button>
         <button class="btn btn-s" onclick="openBuyer()">Preview customer page</button>
         <button class="btn btn-s" onclick="saveQuote('Draft')">Save as draft</button></div>`;}
];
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
function panelHTML(){
  const d=S.draft, R=S.rates, t=totals(), cu=S.customers[d.cust], p=curPart(), c=calc(p,p.qty), q=p.qty, w=guards(t), multi=d.parts.length>1;
  const li=[['Material',c.mat], ...c.ops.filter(o=>o.op).map(o=>[esc(o.op)+(o.found?'':' ⚠'),o.pc]), ['Job charges',c.jobPc]].filter(x=>x[1]>0||String(x[0]).includes('⚠'));
  const hist=cu?S.quotes.filter(x=>x.cust===cu.name).slice(0,3):[];
  const adv=Math.round(t.grand*S.shop.advPct/100);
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

function scrBuyer(){
  const d=S.draft, cu=S.customers[d.cust]||{name:'Customer'}, single=d.parts.length===1;
  let body='';
  if(single){
    const p=d.parts[0];
    const br=[...new Set([...d.breaks.filter(x=>x>0), p.qty])].sort((a,b)=>a-b);
    body=`<div class="muted" style="margin:14px 0">${esc(p.part||'Part')} · ${partSpec(p)}</div>
      <div class="b" style="margin-bottom:8px">Choose quantity</div>
      ${br.map(x=>{const c=calc(p,x);return `<div class="cust ${x===S.buyQty?'sel':''}" style="margin-bottom:8px" onclick="S.buyQty=${x};render()">
        <div class="grow"><div class="b">${x} pcs</div><div class="muted">${inr(c.price)} / pc + GST</div></div>
        <div class="amt">${inr(c.price*x*(1+(+d.gst||0)/100))}</div></div>`;}).join('')}`;
  } else {
    const t=totals();
    body=`<div class="b" style="margin:14px 0 8px">${d.parts.length} parts</div>
      <table>${t.lines.map((l,i)=>`<tr><td>${i+1}. <b>${esc(l.p.part||'Part '+(i+1))}</b><div class="muted">${partSpec(l.p)}</div></td>
        <td class="r">${l.p.qty} × ${inr(l.c.price)}</td><td class="r amt">${inr(l.amt)}</td></tr>`).join('')}
        <tr class="tot"><td>Total incl. GST ${d.gst}%</td><td></td><td class="r">${inr(t.grand)}</td></tr></table>`;
  }
  return `<div class="row noprint"><button class="btn btn-s" onclick="go('new')">← Back to quote</button>
      <span class="muted">This is what your customer sees when they open the quote link (demo).</span></div>
    <div class="card" style="max-width:720px;margin-top:14px">
      <div class="row"><div class="grow"><div class="qp-shop">${esc(S.shop.name)}</div><div class="muted">Quotation ${qno()} · for ${esc(cu.name)}</div></div>
        <span class="tag t-Sent">Valid ${d.validity} days</span></div>
      ${body}
      <div class="muted" style="margin-top:8px">Delivery: ${esc(deliveryText())}</div>
      <div class="g2"><div><label class="f">Your PO number</label><input id="po" type="text" placeholder="PO-2026-118"></div>
        <div><label class="f">Attach PO (optional)</label><input type="file"></div></div>
      <button class="btn btn-p" style="margin-top:16px;width:100%" onclick="buyerAccept()">Accept quote</button>
      <div class="muted" style="margin-top:10px;text-align:center">Prices include GST ${d.gst}% · ${esc(d.terms)}</div>
    </div>`;
}

/* ----- render ----- */
const SCREENS={inbox:scrInbox, quotes:scrQuotes, new:scrNew, customers:scrCustomers, machines:scrMachines, rates:scrRates, buyer:scrBuyer};
function renderAside(){
  const items=[['inbox','RFQ inbox'],['quotes','Quotes'],['customers','Customers'],['rates','Rate card'],['machines','Machine rate']];
    $('#aside').innerHTML=`<a class="brand" href="index.html" style="text-decoration:none">${LOGO}<span class="wm">MANU<b>FAST</b>URERS</span></a>
    <button class="btn btn-p newbtn" onclick="startNew()">+ New quote</button>
    ${items.map(([k,l])=>`<button class="nav ${S.screen===k?'on':''}" onclick="go('${k}')"><svg viewBox="0 0 24 24">${ICON[k]}</svg>${l}${k==='inbox'&&S.inbox.length?`<span class="cnt">${S.inbox.length}</span>`:''}</button>`).join('')}
    <div class="aside-foot muted">Demo version. Prices use sample rates.</div>`;
}
function render(){
  renderAside();
  $('#topTitle').textContent=S.shop.name;
  $('#topSub').textContent=S.shop.gstin;
  $('#main').innerHTML=SCREENS[S.screen]();
  bind(); updateLive(); drawQR(); saveState();
}
function bind(){
  document.querySelectorAll('[data-k]').forEach(el=>{
    el.oninput=()=>{
      const o=objFor(el.dataset.o);
      const v=('num' in el.dataset)?(parseFloat(el.value)||0):el.value;
      setPath(o,el.dataset.k,v);
      if(el.dataset.o==='part'){
        const p=curPart();
        if(p.flags.includes(el.dataset.k)){
          p.flags=p.flags.filter(f=>f!==el.dataset.k);
          const w=el.closest('.fld'); if(w){ w.classList.remove('flag'); w.querySelector('.flagnote')?.remove(); }
        }
        if(el.dataset.k==='shape'){ render(); return; }     // labels change with shape
      }
      if(o===S.shop){ $('#topTitle').textContent=S.shop.name; $('#topSub').textContent=S.shop.gstin; }
      updateLive(); saveState();
    };
  });
}
function updateLive(){
  if(S.screen==='machines'){ const o=$('#mhrOut'); if(o) o.innerHTML=mhrHTML(); return; }
  if(S.screen!=='new') return;
  const p=curPart(), c=calc(p,p.qty);
  const pn=$('#panel'); if(pn) pn.innerHTML=panelHTML();
  const wt=$('#wt'); if(wt) wt.value=c.kg.toFixed(3)+' kg';
  c.ops.forEach((o,i)=>{ const e=$('#opr-'+i); if(e) e.innerHTML=opInfo(o,p.qty); });
}
function drawQR(){
  const el=$('#qr'); if(!el) return;
  if(!window.QRCode){ el.style.display='none'; return; }
  const t=totals(), adv=Math.round(t.grand*S.shop.advPct/100);
  const pa=String(S.shop.upi).replace(/[^a-zA-Z0-9.@_-]/g,'');
  const link=`upi://pay?pa=${pa}&pn=${encodeURIComponent(S.shop.name)}&am=${adv}&cu=INR&tn=${encodeURIComponent(qno())}`;
  el.innerHTML=''; new QRCode(el,{text:link,width:96,height:96,colorDark:'#000000',colorLight:'#ffffff'});
}