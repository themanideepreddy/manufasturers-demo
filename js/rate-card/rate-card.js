/* ===== Feature: Rate card =====
   Shop details, pricing rules, materials table, operation rates table, formula check, reset demo.
   = Settings + Materials + Rates tabs of the Google Sheet. The prices themselves are used in pricing.js. */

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

/* ----- materials ----- */
function addMat(){ S.rates.materials.push({name:'New material', density:7.85, rate:0, date:isoToday(), scrap:10, supplier:''}); render(); }
function delMat(i){
  const R=S.rates; if(R.materials.length<=1){ toast('Keep at least one material'); return; }
  if(!confirm(`Delete material ${R.materials[i].name}?`)) return;
  R.materials.splice(i,1); render();
}
function applyBulk(){
  const v=parseFloat($('#bulk').value); if(!v){toast('Enter an amount like +2 or -1.5');return;}
  const d=isoToday();
  S.rates.materials.forEach(m=>{ m.rate=Math.max(0,+((+m.rate||0)+v).toFixed(2)); m.date=d; });
  render(); toast(`All material rates changed by ₹${v}/kg and dated today`);
}

/* ----- operation rates ----- */
function addRate(){ S.rates.ops.push({op:'', mat:'Any', from:0, to:999, unit:'per piece', rate:0, setup:0, min:0}); render(); }
function delRate(i){ if(!confirm(`Delete rate row ${i+1} (${S.rates.ops[i].op||'empty'})?`)) return; S.rates.ops.splice(i,1); render(); }
function moveRate(i,dir){
  const a=S.rates.ops, j=i+dir; if(j<0||j>=a.length) return;
  [a[i],a[j]]=[a[j],a[i]]; render();
}

/* ----- formula check (selfTest is in pricing/self-test.js) ----- */
function runTest(){
  const res=selfTest(), ok=res.every(r=>r.ok), el=$('#testOut');
  if(el) el.innerHTML=`<table style="margin-top:10px"><tr><th>Check</th><th class="r">Your Sheet</th><th class="r">App</th><th></th></tr>
    ${res.map(r=>`<tr><td>${r.name}</td><td class="r">${r.want}</td><td class="r">${r.got}</td><td>${r.ok?'✓':'<b style="color:var(--brand-ink)">✗</b>'}</td></tr>`).join('')}</table>`;
  toast(ok?'All checks match your Google Sheet.':'Some checks do not match. See the table.');
  console.table(res);
}
