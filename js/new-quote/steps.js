/* ===== New quote: steps 1–5 =====
   1 Customer · 2 Parts & material · 3 Operations · 4 Quantities & terms · 5 Review price.
   Step 6 (the quotation itself) is in quote-document.js. The step list is in wizard.js. */

/* ----- 1. Customer ----- */
function stepCustomer(){
  return `<div class="card"><input type="search" placeholder="Search customers" onkeyup="filterCust(this.value)" style="margin-bottom:12px">
       <div class="custgrid">${custCards(true)}</div></div>${custForm()}`;
}

/* ----- 2. Parts & material ----- */
function stepPart(){
  const p=curPart();
       return `${partTabs()}
       <div class="card"><div class="b">Type the part</div>
         <div class="muted">Example: MS 3 mm, 500 by 300, 4 bends, 4 holes, 50 pieces, powder coat</div>
         <div class="row" style="margin-top:10px;flex-wrap:wrap">
           <input id="vtext" type="text" value="${esc(S.lastSpec)}" placeholder="MS 3 mm 500 by 300 4 bends 4 holes 50 pieces powder coat" style="flex:1;min-width:240px">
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
         <table><tr><th>Value</th><th>Source</th></tr>${p.assume.map(a=>`<tr><td>${esc(a[0])}</td><td class="muted">${esc(a[1])}</td></tr>`).join('')}</table></div>`:''}`;
}

/* ----- 3. Operations ----- */
function stepOperations(){
  const p=curPart(), c=calc(p,p.qty), names=opNames();
       return `${partTabs()}<div class="card"><div class="b">Operations for this part</div>
         <div class="muted">Pick an operation and enter the quantity per piece (metres, bends, holes, m² …). Rates come from your Rate card.</div>
         ${p.ops.map((o,i)=>`<div class="g3" style="align-items:end;border-bottom:1px solid var(--line);padding-bottom:10px">
           ${sel('Operation','ops.'+i+'.op','part',names)}${fld('Qty per piece','ops.'+i+'.q')}
           <div class="row" style="padding-bottom:6px"><div class="muted grow" id="opr-${i}">${opInfo(c.ops[i],p.qty)}</div>
             <button class="btn btn-s btn-sm" onclick="delOp(${i})">✕</button></div></div>`).join('')}
         <button class="btn btn-s" style="margin-top:14px" onclick="addOp()">+ Add operation</button></div>`;
}

/* ----- 4. Quantities & terms ----- */
function stepTerms(){
  const d=S.draft, cu=S.customers[d.cust], ov=cu&&cu.markup!==''&&cu.markup!=null;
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
         <div class="g3">${fld('Payment terms','terms','draft',true)}${fld('Delivery','delivery','draft',true)}${fld('Validity (days)','validity','draft')}</div></div>`;
}

/* ----- 5. Review price ----- */
function stepReview(){
  const d=S.draft, R=S.rates, t=totals(), p=curPart(), c=calc(p,p.qty), q=p.qty, w=guards(t), adv=advanceAmount(t), multi=d.parts.length>1;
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
       </div>`;
}
