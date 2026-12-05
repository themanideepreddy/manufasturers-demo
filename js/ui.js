/* ===== Manufasturers demo: screens + rendering =====
   Every screen's HTML, the sidebar, live price panel, and render/bind.
   v6: part fields use data-o="part" (the part being edited); quote fields use data-o="draft".
   v7: Step 2 shows the DXF preview card (dxfPreviewHTML comes from dxf.js). */

/* ----- input fields ----- */
const objFor = o => o==='rates'?S.rates : o==='shop'?S.shop : o==='wc'?S.wc : o==='mhr'?S.mhr : o==='part'?curPart() : S.draft;
function fld(label,k,o='part',text=false){
  const fl = o==='part' && curPart().flags.includes(k);
  return `<div class="fld${fl?' flag':''}"><label class="f">${label}</label>
    <input data-k="${k}" data-o="${o}" ${text?'type="text"':'type="number" step="any" inputmode="decimal" data-num'} value="${esc(getPath(objFor(o),k))}">
    ${fl?'<div class="flagnote">⚠ AI read this — please confirm</div>':''}</div>`;
}
function partSpec(p){
  const m=S.rates.materials[p.mat]||S.rates.materials[0];
  const ops=[p.laser.on&&'laser cutting', p.bend.on&&p.bend.n>0&&`bending (${p.bend.n})`, p.weld.on&&'welding', p.powder.on&&'powder coating', p.other.on&&'bought-out items'].filter(Boolean).join(', ');
  return `${esc(m.name)}, ${p.t} mm, ${p.L} × ${p.W} mm${ops?' · '+ops:''}`;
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
    <div class="banner"><b>AI reads, you decide.</b> AI only fills in part details. Every rupee comes from your machines and rate card, and nothing is sent until you check it.</div>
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
    <div class="card">${rows
      ? `<table><tr><th>Quote no.</th><th>Date</th><th>Customer</th><th>Part</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th><th class="r">Status</th><th></th></tr>${rows}</table>`
      : '<div class="muted">No quotes here.</div>'}</div>`;
}

function custForm(){
  return `<details class="card"><summary>+ Add new customer</summary>
    <div class="g3"><div><label class="f">Company name</label><input id="nc_name" type="text"></div>
    <div><label class="f">WhatsApp number</label><input id="nc_phone" type="tel" inputmode="numeric"></div>
    <div><label class="f">City</label><input id="nc_city" type="text"></div></div>
    <button class="btn btn-p" style="margin-top:14px" onclick="addCust()">Save customer</button></details>`;
}
function custCards(selectable){
  return S.customers.map((c,i)=>`
    <div class="cust ${selectable&&S.draft.cust===i?'sel':''}" data-name="${esc(c.name.toLowerCase())}" onclick="${selectable?`pickCust(${i})`:`newFor(${i})`}">
      <div class="av">${esc(initials(c.name))}</div>
      <div class="grow"><div class="b">${esc(c.name)}</div><div class="muted">${esc(c.city)} · ${esc(c.phone||'no number')}</div></div>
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
  return [['Machine cost (depreciation)',r.dep],['Electricity',r.power],['Gas and consumables',r.cons],['Operator',r.lab],['Rent and other',r.oth]]
    .map(x=>`<div class="li"><span>${x[0]}</span><span>${inr(x[1])}/hr</span></div>`).join('')
    +`<div class="li" style="border:0;font-weight:700;font-size:15px"><span>Cost per running hour</span><span style="color:var(--brand-ink)">${inr(r.total)}/hr</span></div>`;
}
function scrMachines(){
  const R=S.rates;
  return `<h1>Machines</h1><div class="sub">Your work centers. Price = setup minutes + cycle minutes × machine hour rate.</div>
    <div class="card row" style="flex-wrap:wrap">
      <div class="grow"><div class="b">Costing method</div><div class="muted">Machine time is more accurate. Simple ₹ rates suit very small shops.</div></div>
      <span class="chip ${S.mode==='time'?'on':''}" onclick="setMode('time')">Machine time</span>
      <span class="chip ${S.mode==='simple'?'on':''}" onclick="setMode('simple')">Simple ₹ rates</span></div>
    <div class="g2" style="gap:0 16px;align-items:start">
      <div>
        <div class="card"><div class="b">Laser</div>${fld('Name','laser.name','wc',true)}
          <div class="g2">${fld('Hour rate (₹/hr)','laser.rate','wc')}${fld('Setup per batch (min)','laser.setup','wc')}
          ${fld('Pierce time (sec)','laser.pierceSec','wc')}${fld('Load / unload per part (min)','laser.handleMin','wc')}</div></div>
        <div class="card"><div class="b">Cut speed for MS (metres per minute)</div>
          <div class="muted">SS and aluminium use the cut speed factor in Rate card → Materials</div>
          <div class="g3">${R.speeds.map((s,i)=>fld('From '+s[0]+' mm','speeds.'+i+'.1','rates')).join('')}</div></div>
      </div>
      <div>
        <div class="card"><div class="b">Press brake</div>${fld('Name','brake.name','wc',true)}
          <div class="g2">${fld('Hour rate (₹/hr)','brake.rate','wc')}${fld('Seconds per bend','brake.secPerBend','wc')}
          ${fld('Setup, first bend (min)','brake.setupFirst','wc')}${fld('Setup, each extra bend (min)','brake.setupExtra','wc')}</div></div>
        <div class="card"><div class="b">Welding</div>${fld('Name','weld.name','wc',true)}
          <div class="g3">${fld('Hour rate (₹/hr)','weld.rate','wc')}${fld('Setup (min)','weld.setup','wc')}${fld('Weld cm per minute','weld.cmPerMin','wc')}</div></div>
        <div class="card"><div class="b">Machine hour rate calculator</div><div class="muted">What one running hour really costs you</div>
          <div class="g2">${fld('Machine price (₹)','price','mhr')}${fld('Life (years)','years','mhr')}${fld('Power load (kW)','kw','mhr')}
          ${fld('Electricity (₹/unit)','unit','mhr')}${fld('Gas and consumables (₹/hr)','cons','mhr')}${fld('Operator salary (₹/month)','operator','mhr')}
          ${fld('Rent and other (₹/month)','other','mhr')}${fld('Working hours / month','hours','mhr')}${fld('Utilisation (%)','util','mhr')}</div>
          <div id="mhrOut" style="margin-top:12px"></div>
          <div class="row" style="margin-top:12px"><select id="mhrTarget" style="width:auto">
            <option value="laser">Laser</option><option value="brake">Press brake</option><option value="weld">Welding</option></select>
            <button class="btn btn-p" onclick="applyMHR()">Use this rate</button></div></div>
      </div>
    </div>`;
}

function scrRates(){
  const R=S.rates;
  return `<h1>Rate card</h1><div class="sub">Your prices and rules. The AI never changes these.</div>
    <div class="g2" style="gap:0 16px;align-items:start">
      <div>
        <div class="card"><div class="b">Shop</div>${fld('Shop name','name','shop',true)}
          <div class="g2">${fld('Phone','phone','shop',true)}${fld('GSTIN','gstin','shop',true)}
          ${fld('UPI ID for advance','upi','shop',true)}${fld('Advance (%)','advPct','shop')}</div></div>
        <div class="card"><div class="b">Pricing rules</div>
          <div class="g2">${fld('Minimum order value (₹)','minOrder','rates')}${fld('Minimum markup (%)','minMargin','rates')}</div>
          <div class="muted" style="margin-top:8px">Small jobs are charged at least the minimum order value (split equally across parts). You get a warning when markup drops below your minimum.</div></div>
        <div class="card"><div class="b">Simple mode rates</div><div class="muted">Used only when the costing method is "Simple ₹ rates" (Machines screen)</div>
          <div class="g2">${fld('Laser ₹ per metre','laserPerM','rates')}${fld('Laser ₹ per pierce','perPierce','rates')}
          ${fld('₹ per bend','perBend','rates')}${fld('Shop hour rate for setup (₹/hr)','shopHr','rates')}${fld('Welding ₹ per cm','weldPerCm','rates')}</div></div>
      </div>
      <div>
        <div class="card"><div class="b">Materials</div>
          ${R.materials.map((m,i)=>`<div class="g3">${fld(esc(m.name)+' ₹/kg','materials.'+i+'.rate','rates')}${fld('Density','materials.'+i+'.density','rates')}${fld('Cut speed factor','materials.'+i+'.cutFactor','rates')}</div>`).join('')}
          ${fld('Scrap / wastage (%)','scrap','rates')}
          <div class="row" style="margin-top:14px"><input id="bulk" type="number" step="any" placeholder="+2 or -1.5" style="max-width:160px">
            <button class="btn btn-s" onclick="applyBulk()">Change all ₹/kg</button></div>
          <div class="muted" style="margin-top:6px">Steel price moved? Update every material rate in one go.</div></div>
        <div class="card"><div class="b">Outside vendors</div>${fld('Powder coating ₹ per m²','powderPerM2','rates')}</div>
        <div class="card"><div class="b">Demo data</div><div class="muted">Everything you enter is saved in this browser on this device only.</div><button class="btn btn-s" style="margin-top:12px" onclick="resetDemo()">Reset to sample data</button></div>
      </div>
    </div>`;
}

/* ----- new quote wizard ----- */
const TITLES=['Customer','Parts & material','Operations','Quantities & terms','Review price','Send quote'];
const FROMTXT={mail:'Pre-filled by AI from email.', wa:'Pre-filled by AI from WhatsApp.', drawing:'Pre-filled by AI from your drawing (demo).', voice:'Filled from your spoken or typed description.', dxf:'Measured from your DXF file.'};
const OPS=[
  ['laser','Laser cutting',[['Cut length (m)','laser.cut'],['Holes / cut-outs','laser.holes']]],
  ['bend','Bending',[['No. of bends','bend.n']]],
  ['weld','Welding',[['Weld length (cm)','weld.cm']]],
  ['powder','Powder coating',[['Area per piece (m²)','powder.area']]],
  ['other','Other / bought-out',[['₹ per piece','other.amt']]]
];
function opInfo(k,c,q){
  if(!curPart()[k].on) return 'Off';
  const o=c.ops.find(x=>x.k===k); if(!o) return '₹0.00 / pc';
  let s=inr2(o.run+o.setup/q)+' / pc';
  if(o.cycleMin!=null) s+=` · ${o.cycleMin.toFixed(2)} min/pc`;
  if(o.setupMin) s+=` + ${Math.round(o.setupMin)} min setup`;
  return s+` · ${esc(o.wc)}`;
}
function partTabs(){
  const d=S.draft;
  return `<div class="card"><div class="row" style="flex-wrap:wrap;gap:8px">
      <div class="b grow">Parts in this quote (${d.parts.length})</div>
      <button class="btn btn-s btn-sm" onclick="addPart()">+ Add part</button>
      <button class="btn btn-s btn-sm" onclick="dupPart()">Duplicate</button>
      ${d.parts.length>1?'<button class="btn btn-s btn-sm" onclick="delPart()">Remove</button>':''}</div>
    <div class="chips" style="margin:12px 0 0">${d.parts.map((p,i)=>`<span class="chip ${i===d.active?'on':''}" onclick="selPart(${i})">${i+1}. ${esc(p.part||'Unnamed part')} · ${p.qty} pcs${p.flags.length?' ⚠':''}</span>`).join('')}</div>
    ${d.parts.length>1?'<div class="muted" style="margin-top:8px">Click a part to edit it. ⚠ = fields the AI wants you to check.</div>':''}</div>`;
}
const STEPS=[
  ()=>`<div class="card"><input type="search" placeholder="Search customers" onkeyup="filterCust(this.value)" style="margin-bottom:12px">
       <div class="custgrid">${custCards(true)}</div></div>${custForm()}`,
  ()=>{const p=curPart(), fl=p.flags.includes('mat');
       return `${partTabs()}
       <div class="card"><div class="b">Speak or type the part</div>
         <div class="muted">Example: MS 3 mm, 500 by 300, 4 bends, 4 holes, 50 pieces, powder coat</div>
         <div class="row" style="margin-top:10px;flex-wrap:wrap">
           <input id="vtext" type="text" value="${esc(S.lastSpec)}" placeholder="MS 3 mm 500 by 300 4 bends 50 pieces" style="flex:1;min-width:240px">
           <select id="vlang" style="width:120px"><option value="en-IN">English</option><option value="hi-IN">हिन्दी</option></select>
           <button class="btn btn-s" id="micBtn" onclick="startVoice()">● Speak</button>
           <button class="btn btn-p" onclick="applySpec()">Fill fields</button></div></div>
       ${S.reading?`<div class="card"><div class="b">Reading ${esc(S.reading)}…</div>
         <div class="muted">Finding size, cut length, holes and bends</div><div class="bar"><i></i></div></div>`:''}
       <div class="card">
         <div class="g2">${fld('Part name','part','part',true)}
           <div><label class="f">Drawing (DXF, PDF, STEP or photo)</label>
           <input type="file" accept=".dxf,.dwg,.pdf,.step,.stp,image/*" onchange="aiRead(this)"></div></div>
         <div class="muted" style="margin-top:6px">${p.file?'Attached: '+esc(p.file):'Upload a DXF to measure size, cut length and holes for real. PDF, STEP or photo: AI reading is a demo.'}</div>${dxfPreviewHTML(p)}
         <div class="g2"><div class="fld${fl?' flag':''}"><label class="f">Material</label>
           <select data-k="mat" data-o="part" data-num>${S.rates.materials.map((m,i)=>`<option value="${i}" ${i==p.mat?'selected':''}>${esc(m.name)} — ₹${m.rate}/kg</option>`).join('')}</select>
           ${fl?'<div class="flagnote">⚠ Please confirm</div>':''}</div>
           ${fld('Quantity (pcs)','qty')}</div>
         <div class="g4">${fld('Thickness (mm)','t')}${fld('Length (mm)','L')}${fld('Width (mm)','W')}
           <div><label class="f">Blank weight</label><input id="wt" disabled></div></div>
       </div>
       ${p.assume.length?`<div class="card"><div class="b" style="margin-bottom:6px">What was read, and from where</div>
         <table><tr><th>Value</th><th>Source</th></tr>${p.assume.map(a=>`<tr><td>${esc(a[0])}</td><td class="muted">${esc(a[1])}</td></tr>`).join('')}</table></div>`:''}`;},
  ()=>{const p=curPart(), c=calc(p,p.qty);
       return partTabs() + OPS.map(([k,name,fs])=>`
       <div class="op ${p[k].on?'on':''}">
         <div class="op-h" onclick="toggleOp('${k}')"><div><div class="b">${name}</div>
           <div class="muted" id="opc-${k}">${opInfo(k,c,p.qty)}</div></div><div class="sw"></div></div>
         ${p[k].on?`<div class="op-b"><div class="g2">${fs.map(f=>fld(f[0],f[1])).join('')}</div></div>`:''}
       </div>`).join('')
       +`<div class="muted">${S.mode==='time'?'Machine-time costing: setup and cycle minutes come from your Machines screen.':'Simple costing: ₹ rates from your Rate card.'}</div>`;},
  ()=>`<div class="card"><div class="b">Quantity breaks</div>
         <div class="muted">Prices at these quantities are shown for each part on the Review step.</div>
         <div class="g4">${[0,1,2,3].map(i=>fld('Break '+(i+1)+' (pcs)','breaks.'+i,'draft')).join('')}</div>
         <div class="g3">${fld('Transport (₹, whole order)','transport','draft')}${fld('Markup (%)','markup','draft')}${fld('GST (%)','gst','draft')}</div>
         <div class="muted" style="margin-top:8px">Transport is split equally across the parts. Each part's quantity is set on the Parts step.</div></div>
       <div class="card"><div class="b">Terms</div>
         <div class="g3">${fld('Payment terms','terms','draft',true)}${fld('Delivery (empty = auto estimate)','delivery','draft',true)}${fld('Validity (days)','validity','draft')}</div></div>`,
  ()=>{const d=S.draft, t=totals(), p=curPart(), c=calc(p,p.qty), q=p.qty, w=guards(t), adv=Math.round(t.grand*S.shop.advPct/100), multi=d.parts.length>1;
       return `${w.map(x=>`<div class="warnbox">⚠ ${x}</div>`).join('')}
       <div class="card"><div class="b" style="margin-bottom:6px">Parts in this quote</div><table>
         <tr><th>#</th><th>Part</th><th class="r">Qty</th><th class="r">Cost / pc</th><th class="r">Price / pc</th><th class="r">Amount</th></tr>
         ${t.lines.map((l,i)=>`<tr class="click" onclick="selPart(${i})"><td${i===d.active?' style="color:var(--brand-ink);font-weight:700"':''}>${i+1}</td>
           <td><div class="b">${esc(l.p.part||'Unnamed part')}</div><div class="muted">${partSpec(l.p)}</div></td>
           <td class="r">${l.p.qty}</td><td class="r">${inr2(l.c.per)}</td><td class="r b">${inr(l.c.price)}</td><td class="r">${inr(l.amt)}</td></tr>`).join('')}
         <tr class="tot"><td></td><td>Subtotal</td><td></td><td></td><td></td><td class="r">${inr(t.sub)}</td></tr></table>
         ${multi?'<div class="muted" style="margin-top:8px">Click a part to see its routing and quantity breaks below.</div>':''}</div>
       <div class="card"><div class="b" style="margin-bottom:6px">Routing and cost per piece${multi?` · Part ${d.active+1}: ${esc(p.part||'Unnamed part')}`:''}</div><table>
         <tr><th>Operation</th><th>Work center</th><th class="r">Setup min / batch</th><th class="r">Cycle min / pc</th><th class="r">₹ / pc</th></tr>
         <tr><td>Material<div class="muted">${c.kg.toFixed(2)} kg × ₹${c.m.rate}/kg + ${S.rates.scrap}% scrap</div></td><td class="muted">${esc(c.m.name)}</td><td class="r">—</td><td class="r">—</td><td class="r">${inr2(c.mat)}</td></tr>
         ${c.ops.map(o=>`<tr><td>${o.name}</td><td class="muted">${esc(o.wc)}</td><td class="r">${o.setupMin?Math.round(o.setupMin):'—'}</td><td class="r">${o.cycleMin!=null?o.cycleMin.toFixed(2):'—'}</td><td class="r">${inr2(o.run+o.setup/q)}</td></tr>`).join('')}
         <tr><td>Transport<div class="muted">₹${Math.round(c.trans)} shared over ${q} pcs${multi?` (₹${d.transport} split across ${d.parts.length} parts)`:''}</div></td><td></td><td class="r">—</td><td class="r">—</td><td class="r">${inr2(c.transPc)}</td></tr>
         <tr><td class="b">Total cost</td><td></td><td></td><td></td><td class="r b">${inr2(c.per)}</td></tr>
         <tr><td>Markup ${d.markup}%${c.minApplied?' (minimum order applied)':''}</td><td></td><td></td><td></td><td class="r">${inr2(c.price-c.per)}</td></tr>
         <tr class="tot"><td>Price per piece</td><td></td><td></td><td></td><td class="r" style="color:var(--brand-ink)">${inr(c.price)}</td></tr></table></div>
       <div class="g2" style="gap:0 14px;align-items:start">
         <div class="card"><div class="b" style="margin-bottom:6px">Quantity breaks${multi?` · Part ${d.active+1}`:''}</div>
           <table><tr><th>Qty</th><th class="r">Price/pc</th><th class="r">Total</th><th class="r">Lead time</th></tr>
           ${d.breaks.filter(x=>x>0).map(x=>{const b=calc(p,x);return `<tr><td>${x}</td><td class="r b">${inr(b.price)}</td><td class="r">${inr(b.price*x)}</td><td class="r muted">${lead(p,x)} days</td></tr>`;}).join('')}</table>
           <div class="muted" style="margin-top:10px">Setup and transport spread over more pieces, so bigger quantities get a lower price.</div></div>
         <div class="card"><table>
           <tr><td>Subtotal (${multi?d.parts.length+' parts':q+' × '+inr(c.price)})</td><td class="r">${inr(t.sub)}</td></tr>
           <tr><td>GST ${d.gst}%</td><td class="r">${inr(t.gst)}</td></tr>
           <tr class="tot"><td>Grand total</td><td class="r">${inr(t.grand)}</td></tr>
           <tr><td>Advance ${S.shop.advPct}%</td><td class="r">${inr(adv)}</td></tr></table>
           <div class="muted" style="margin-top:6px">Rupees ${words(t.grand)} only</div></div>
       </div>`;},
  ()=>{const d=S.draft, t=totals(), cu=S.customers[d.cust]||{name:'—',city:''}, adv=Math.round(t.grand*S.shop.advPct/100), single=d.parts.length===1, p0=d.parts[0];
       return `<div class="paper">
         <div class="qp-h"><div><div class="qp-shop">${esc(S.shop.name)}</div><div class="pm">${esc(S.shop.phone)} · ${esc(S.shop.gstin)}</div></div>
           <div style="text-align:right"><div style="color:#C23D00;font-weight:700;letter-spacing:.5px">QUOTATION</div><div>${qno()}</div><div class="pm">${new Date().toLocaleDateString('en-IN')}</div></div></div>
         <div style="margin-bottom:12px"><b>To:</b> ${esc(cu.name)}, ${esc(cu.city)}</div>
         <table><tr><th>#</th><th>Part and specification</th><th style="text-align:right">Qty</th><th style="text-align:right">Rate / pc</th><th style="text-align:right">Amount</th></tr>
           ${t.lines.map((l,i)=>`<tr><td>${i+1}</td><td><b>${esc(l.p.part||'Part '+(i+1))}</b><div class="pm">${partSpec(l.p)}</div></td>
             <td style="text-align:right">${l.p.qty}</td><td style="text-align:right">${inr(l.c.price)}</td><td style="text-align:right">${inr(l.amt)}</td></tr>`).join('')}</table>
         ${single?`<div class="pm" style="margin-top:12px">Price at other quantities</div>
           <table><tr><th>Quantity</th><th style="text-align:right">Rate / pc</th><th style="text-align:right">Amount</th><th style="text-align:right">Delivery</th></tr>
           ${d.breaks.filter(x=>x>0).map(x=>{const b=calc(p0,x);return `<tr><td>${x} pcs</td><td style="text-align:right">${inr(b.price)}</td><td style="text-align:right">${inr(b.price*x)}</td><td style="text-align:right">${lead(p0,x)} days</td></tr>`;}).join('')}</table>`:''}
         <table style="margin-top:12px"><tr><td>Subtotal</td><td style="text-align:right">${inr(t.sub)}</td></tr>
           <tr><td>GST ${d.gst}%</td><td style="text-align:right">${inr(t.gst)}</td></tr>
           <tr class="tot"><td>Total</td><td style="text-align:right">${inr(t.grand)}</td></tr></table>
         <div class="pm">Rupees ${words(t.grand)} only</div>
         <div style="margin-top:14px"><b>Terms:</b> ${esc(d.terms)}. Delivery ${esc(deliveryText())}. Valid for ${d.validity} days.</div>
         ${S.shop.upi?`<div style="display:flex;gap:14px;align-items:center;margin-top:14px;border:1px solid #E5E5E5;border-radius:8px;padding:10px">
           <div id="qr"></div><div><b>Advance ${S.shop.advPct}%: ${inr(adv)}</b><div class="pm">Scan with any UPI app, or pay to ${esc(S.shop.upi)}</div></div></div>`:''}
         <div style="margin-top:28px;text-align:right">For ${esc(S.shop.name)}<br><span class="pm">Authorised signatory</span></div>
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
      ${d.from?`<div class="banner">${FROMTXT[d.from]} <b>Orange-outlined fields need your check.</b></div>`:''}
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
  const d=S.draft, t=totals(), cu=S.customers[d.cust], p=curPart(), c=calc(p,p.qty), q=p.qty, w=guards(t), multi=d.parts.length>1;
  const li=[['Material',c.mat], ...c.ops.map(o=>[o.name,o.run+o.setup/q]), ['Transport share',c.transPc]].filter(x=>x[1]>0);
  const hist=cu?S.quotes.filter(x=>x.cust===cu.name).slice(0,3):[];
  const adv=Math.round(t.grand*S.shop.advPct/100);
  return `<div class="card"><div class="row"><div class="muted grow">Live price${multi?` · part ${d.active+1} of ${d.parts.length}`:''}</div><span class="tag t-Draft">${S.mode==='time'?'Machine time':'Simple rates'}</span></div>
    <div class="price">${inr(c.price)} <span style="font-size:15px;color:var(--muted)">/ pc</span></div>
    <div class="muted" style="margin:4px 0 12px">${cu?esc(cu.name)+' · ':''}${q} pcs · ${esc(p.part||'Unnamed part')}</div>
    ${li.map(x=>`<div class="li"><span>${x[0]}</span><span>${inr2(x[1])}</span></div>`).join('')}
    <div class="li b"><span>Cost / pc</span><span>${inr2(c.per)}</span></div>
    <div class="li"><span>Markup ${d.markup}%</span><span>${inr2(c.price-c.per)}</span></div>
    ${multi?`<div class="b" style="margin-top:14px">All parts</div>${t.lines.map((l,i)=>`<div class="li"><span>${i+1}. ${esc(l.p.part||'Unnamed part')} × ${l.p.qty}</span><span>${inr(l.amt)}</span></div>`).join('')}`:''}
    <div class="li" style="margin-top:10px"><span>Subtotal</span><span>${inr(t.sub)}</span></div>
    <div class="li"><span>GST ${d.gst}%</span><span>${inr(t.gst)}</span></div>
    <div class="li" style="font-weight:700;font-size:15px"><span>Total</span><span>${inr(t.grand)}</span></div>
    <div class="li"><span>Advance ${S.shop.advPct}%</span><span>${inr(adv)}</span></div>
    <div class="li"><span>Lead time</span><span>${esc(deliveryText())}</span></div>
    <div class="li" style="border:0"><span>Profit on order</span><span class="b">${inr(t.profit)}</span></div>
    ${w.map(x=>`<div class="warnbox" style="margin:8px 0 0">⚠ ${x}</div>`).join('')}</div>
    ${hist.length?`<div class="card"><div class="b" style="margin-bottom:6px">History with ${esc(cu.name)}</div>
      ${hist.map(h=>`<div class="li"><span>${esc(h.part)}<br><span class="muted">${esc(h.no)} · ${esc(h.date)}</span></span>
        <span style="text-align:right">${h.pc?inr(h.pc)+'/pc':''}<br><span class="tag t-${h.status}">${h.status}</span></span></div>`).join('')}</div>`:''}`;
}

function scrBuyer(){
  const d=S.draft, cu=S.customers[d.cust]||{name:'Customer'}, single=d.parts.length===1;
  let body='';
  if(single){
    const p=d.parts[0], m=calc(p,p.qty).m;
    const br=[...new Set([...d.breaks.filter(x=>x>0), p.qty])].sort((a,b)=>a-b);
    body=`<div class="muted" style="margin:14px 0">${esc(p.part||'Part')} · ${esc(m.name)}, ${p.t} mm, ${p.L} × ${p.W} mm</div>
      <div class="b" style="margin-bottom:8px">Choose quantity</div>
      ${br.map(x=>{const c=calc(p,x);return `<div class="cust ${x===S.buyQty?'sel':''}" style="margin-bottom:8px" onclick="S.buyQty=${x};render()">
        <div class="grow"><div class="b">${x} pcs</div><div class="muted">${inr(c.price)} / pc · about ${lead(p,x)} working days</div></div>
        <div class="amt">${inr(Math.round(c.price*x*(1+d.gst/100)))}</div></div>`;}).join('')}`;
  } else {
    const t=totals();
    body=`<div class="b" style="margin:14px 0 8px">${d.parts.length} parts</div>
      <table>${t.lines.map((l,i)=>`<tr><td>${i+1}. <b>${esc(l.p.part||'Part '+(i+1))}</b><div class="muted">${partSpec(l.p)}</div></td>
        <td class="r">${l.p.qty} × ${inr(l.c.price)}</td><td class="r amt">${inr(l.amt)}</td></tr>`).join('')}
        <tr class="tot"><td>Total incl. GST ${d.gst}%</td><td></td><td class="r">${inr(t.grand)}</td></tr></table>
      <div class="muted" style="margin-top:6px">Delivery ${esc(deliveryText())}</div>`;
  }
  return `<div class="row noprint"><button class="btn btn-s" onclick="go('new')">← Back to quote</button>
      <span class="muted">This is what your customer sees when they open the quote link (demo).</span></div>
    <div class="card" style="max-width:720px;margin-top:14px">
      <div class="row"><div class="grow"><div class="qp-shop">${esc(S.shop.name)}</div><div class="muted">Quotation ${qno()} · for ${esc(cu.name)}</div></div>
        <span class="tag t-Sent">Valid ${d.validity} days</span></div>
      ${body}
      <div class="g2"><div><label class="f">Your PO number</label><input id="po" type="text" placeholder="PO-2026-118"></div>
        <div><label class="f">Attach PO (optional)</label><input type="file"></div></div>
      <button class="btn btn-p" style="margin-top:16px;width:100%" onclick="buyerAccept()">Accept quote</button>
      <div class="muted" style="margin-top:10px;text-align:center">Prices include GST ${d.gst}% · ${esc(d.terms)}</div>
    </div>`;
}

/* ----- render ----- */
const SCREENS={inbox:scrInbox, quotes:scrQuotes, new:scrNew, customers:scrCustomers, machines:scrMachines, rates:scrRates, buyer:scrBuyer};
function renderAside(){
  const items=[['inbox','RFQ inbox'],['quotes','Quotes'],['customers','Customers'],['machines','Machines'],['rates','Rate card']];
  $('#aside').innerHTML=`<div class="brand">${LOGO}<span class="wm">MANU<b>FAST</b>URERS</span></div>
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
  OPS.forEach(([k])=>{const e=$('#opc-'+k); if(e) e.innerHTML=opInfo(k,c,p.qty);});
}
function drawQR(){
  const el=$('#qr'); if(!el) return;
  if(!window.QRCode){ el.style.display='none'; return; }
  const t=totals(), adv=Math.round(t.grand*S.shop.advPct/100);
  const pa=String(S.shop.upi).replace(/[^a-zA-Z0-9.@_-]/g,'');
  const link=`upi://pay?pa=${pa}&pn=${encodeURIComponent(S.shop.name)}&am=${adv}&cu=INR&tn=${encodeURIComponent(qno())}`;
  el.innerHTML=''; new QRCode(el,{text:link,width:96,height:96,colorDark:'#000000',colorLight:'#ffffff'});
}