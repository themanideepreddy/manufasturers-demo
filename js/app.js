/* ===== Manufasturers demo: actions =====
   Everything that happens on a click: navigation, parts, operations, Rate card tables,
   RFQ, DXF/voice, save, WhatsApp, CSV. Loaded last. The final line starts the app. */

/* ----- navigation ----- */
function go(s){ S.screen=s; render(); window.scrollTo(0,0); }
function startNew(){ S.draft=blankDraft(); S.step=1; S.lastSpec=''; go('new'); }
function next(){ if(S.step===1&&S.draft.cust===null){toast('Pick or add a customer');return;} S.step++; render(); window.scrollTo(0,0); }
function back(){ S.step--; render(); window.scrollTo(0,0); }
function jump(n){ if(n>1&&S.draft.cust===null){toast('Pick or add a customer first');return;} S.step=n; render(); }
function setFilter(f){ S.filter=f; render(); }
function setStatus(i,v){ S.quotes[i].status=v; render(); }
function filterCust(q){ q=q.toLowerCase(); document.querySelectorAll('.cust').forEach(e=>e.style.display=e.dataset.name.includes(q)?'':'none'); }

/* customer markup override, else default (Quote!B40) */
function custMarkup(i){
  const c=S.customers[i];
  return (c && c.markup!=='' && c.markup!=null && !isNaN(+c.markup)) ? +c.markup : S.rates.markup;
}
function pickCust(i){ S.draft.cust=i; S.draft.markup=custMarkup(i); render(); }
function newFor(i){ S.draft=blankDraft(); S.draft.cust=i; S.draft.markup=custMarkup(i); S.step=2; go('new'); }

/* ----- parts ----- */
function selPart(i){ S.draft.active=i; S.lastSpec=''; render(); }
function addPart(){
  const d=S.draft; d.parts.push(blankPart()); d.active=d.parts.length-1; S.lastSpec='';
  if(S.step!==2 && S.step!==3) S.step=2;
  render(); window.scrollTo(0,0); toast(`Part ${d.parts.length} added. Fill in its details.`);
}
function dupPart(){
  const d=S.draft, c=makePart(curPart());
  c.part=(c.part||'Part')+' (copy)'; c.flags=[]; c.assume=[]; delete c.price;
  d.parts.push(c); d.active=d.parts.length-1; render(); toast('Part copied. Change what is different.');
}
function delPart(){
  const d=S.draft; if(d.parts.length<=1) return;
  const p=curPart();
  if(!confirm(`Remove part ${d.active+1} (${p.part||'unnamed'}) from this quote?`)) return;
  d.parts.splice(d.active,1); d.active=Math.min(d.active, d.parts.length-1); render(); toast('Part removed');
}

/* ----- operations on a part (Quote rows 21–28) ----- */
function setOp(p,name,q){ const i=p.ops.findIndex(o=>o.op===name); if(i>=0){ p.ops[i].q=q; return i; } p.ops.push({op:name,q}); return p.ops.length-1; }
function removeOp(p,name){ p.ops=p.ops.filter(o=>o.op!==name); }
function addOp(){ const p=curPart(); p.ops.push({op:opNames()[0]||'', q:0}); render(); }
function delOp(i){ const p=curPart(); p.ops.splice(i,1); p.flags=p.flags.filter(f=>!f.startsWith('ops.')); render(); }

/* ----- Rate card tables ----- */
function addMat(){ S.rates.materials.push({name:'New material', density:7.85, rate:0, date:isoToday(), scrap:10, supplier:''}); render(); }
function delMat(i){
  const R=S.rates; if(R.materials.length<=1){ toast('Keep at least one material'); return; }
  if(!confirm(`Delete material ${R.materials[i].name}?`)) return;
  R.materials.splice(i,1); render();
}
function addRate(){ S.rates.ops.push({op:'', mat:'Any', from:0, to:999, unit:'per piece', rate:0, setup:0, min:0}); render(); }
function delRate(i){ if(!confirm(`Delete rate row ${i+1} (${S.rates.ops[i].op||'empty'})?`)) return; S.rates.ops.splice(i,1); render(); }
function moveRate(i,dir){
  const a=S.rates.ops, j=i+dir; if(j<0||j>=a.length) return;
  [a[i],a[j]]=[a[j],a[i]]; render();
}
function runTest(){
  const res=selfTest(), ok=res.every(r=>r.ok), el=$('#testOut');
  if(el) el.innerHTML=`<table style="margin-top:10px"><tr><th>Check</th><th class="r">Your Sheet</th><th class="r">App</th><th></th></tr>
    ${res.map(r=>`<tr><td>${r.name}</td><td class="r">${r.want}</td><td class="r">${r.got}</td><td>${r.ok?'✓':'<b style="color:var(--brand-ink)">✗</b>'}</td></tr>`).join('')}</table>`;
  toast(ok?'All checks match your Google Sheet.':'Some checks do not match. See the table.');
  console.table(res);
}

/* ----- RFQ inbox, repeat quote ----- */
function openRFQ(i){
  const r=S.inbox[i], d=blankDraft();
  d.parts=r.parts.map(makePart); d.active=0;
  d.cust=r.cust; d.markup=custMarkup(r.cust); d.from=r.src; d.rfq=i;
  S.draft=d; S.step=2; S.lastSpec=''; go('new');
  if(d.parts.length>1) toast(`${d.parts.length} parts found in this enquiry. Check each one.`);
}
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

/* ----- drawing upload: real DXF reading, demo AI for everything else ----- */
function matByRe(re,fb){ const m=S.rates.materials.find(x=>re.test(x.name)); return m?m.name:fb; }
function aiRead(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const ext=(f.name.split('.').pop()||'').toLowerCase();
  if(ext==='dwg'){ toast('DWG cannot be read in the browser. In your CAD software use Save As → DXF, then upload that.'); inp.value=''; return; }
    if(ext==='dxf'){ readDXFFile(f); return; }
  if(ext==='step'||ext==='stp'){ readSTEPFile(f); return; }
  S.reading=f.name; render();
  setTimeout(()=>{
    Object.assign(curPart(),{
      part:f.name.replace(/\.[^.]+$/,'').slice(0,40), mat:matByRe(/^ms/i,'MS'), shape:'Sheet/Plate', t:2, L:600, W:400, file:f.name, dxf:null,
      ops:[{op:opName(/laser/i,'Laser cutting'),q:2.0},{op:opName(/bend/i,'Bending'),q:2},{op:opName(/drill/i,'Drilling'),q:6},{op:opName(/powder|coat/i,'Powder coating'),q:0.48}],
      flags:['t','ops.0.q','ops.1.q'],
      assume:[['Material: MS','Drawing title block'],['Thickness: 2 mm','Title block. Please confirm'],['Cut length: 2.0 m','Outline on drawing. Please confirm'],['2 bends','Bend lines on drawing. Please confirm'],['6 holes','Hole table'],['Powder coat','Note on drawing']]
    });
    S.draft.from='drawing'; S.reading=null; render();
    toast('AI filled the part details (demo). Check the orange-outlined fields.');
  },1800);
}
function readDXFFile(f){
  S.reading=f.name; render();
  const fr=new FileReader();
  fr.onerror=()=>{ S.reading=null; render(); toast('Could not open this file.'); };
  fr.onload=()=>{
    let r;
    try{ r=readDXF(String(fr.result)); }
    catch(e){ S.reading=null; render(); toast(e.message||'Could not read this DXF.'); return; }
    const p=curPart();
    const LASER=opName(/laser/i,'Laser cutting'), BEND=opName(/bend/i,'Bending'), DRILL=opName(/drill/i,'Drilling'), PC=opName(/powder|coat/i,'Powder coating');
    const PIERCE=opNames().find(n=>/pierc/i.test(n));
    if(!p.part) p.part=f.name.replace(/\.[^.]+$/,'').slice(0,40);
    p.shape='Sheet/Plate'; p.L=r.L; p.W=r.W;
    removeOp(p,DRILL);                                      // holes are laser cut
    setOp(p,LASER,+r.cutM.toFixed(2));
    if(PIERCE) setOp(p,PIERCE,r.contours);
    if(r.bends>0) setOp(p,BEND,r.bends);
    const pi=p.ops.findIndex(o=>o.op===PC); if(pi>=0) p.ops[pi].q=+(2*r.areaM2).toFixed(2);
    p.file=f.name; p.dxf=r;
    const idx=n=>p.ops.findIndex(o=>o.op===n);
    p.flags=['t','mat','ops.'+idx(LASER)+'.q'].concat(r.bends>0||idx(BEND)<0?[]:['ops.'+idx(BEND)+'.q']);
    p.assume=[
      [`Size: ${r.L} × ${r.W} mm`,'DXF outline'],
      [`Laser cut length: ${r.cutM.toFixed(2)} m`,`DXF: outline ${r.outlineM.toFixed(2)} m + holes and cut-outs ${r.holeM.toFixed(2)} m (all laser cut)`],
      [`${r.holes} holes / cut-outs${r.dia?': '+r.dia:''}`,`If you drill them instead: set laser to ${r.outlineM.toFixed(2)} m and add ${DRILL} × ${r.holes}`],
      r.bends ? [`${r.bends} bends`,'Bend lines in DXF. Please confirm'] : ['Bends: not found','No bend lines in DXF. Please check'],
      ['Thickness and material','Not stored in a DXF. Please enter']
    ].concat(pi>=0?[[`Coating area: ${p.ops[pi].q} m²`,'DXF net area, both sides']]:[]);
    S.draft.from='dxf'; S.reading=null; render();
    toast(r.warn.length?'DXF measured. Check the notes next to the drawing.':'DXF measured. Now enter thickness and material.');
  };
  fr.readAsText(f);
}

/* ----- voice / typed part description (fills the part being edited) ----- */
function parseSpec(s){
  const t=' '+s.toLowerCase().replace(/,/g,' ')+' ', r={};
  if(/\b(ss|stainless)\b|एसएस/.test(t)) r.mat=matByRe(/^ss/i,'SS304');
  else if(/alu|एल्युमिनियम/.test(t)) r.mat=matByRe(/^al/i,'Al5052');
  else if(/\bgi\b|galvan|जीआई/.test(t)) r.mat=matByRe(/^gi/i,'GI');
  else if(/\b(ms|mild)\b|एमएस/.test(t)) r.mat=matByRe(/^ms/i,'MS');
  const mms=[...t.matchAll(/(\d+(?:\.\d+)?)\s*(?:mm|एमएम|मिमी)/g)].map(x=>+x[1]).filter(v=>v>0&&v<=25);
  if(mms.length) r.t=Math.min(...mms);
  let m;
  if((m=t.match(/(\d+(?:\.\d+)?)\s*(?:mm)?\s*(?:by|x|×|\*|into|बाय)\s*(\d+(?:\.\d+)?)/))){ r.L=+m[1]; r.W=+m[2]; }
  if((m=t.match(/(\d+)\s*(?:bends?|बेंड)/))) r.bend=+m[1];
  if((m=t.match(/(\d+)\s*(?:holes?|होल)/))) r.holes=+m[1];
  if((m=t.match(/(\d+(?:\.\d+)?)\s*(?:m|meters?|metres?|मीटर)\s*(?:cut|cutting|कटिंग)/))) r.cut=+m[1];
  if((m=t.match(/(\d+)\s*(?:pcs|pieces?|nos|numbers|पीस|नग)/)) || (m=t.match(/(?:qty|quantity)\s*(\d+)/))) r.qty=+m[1];
  if(/powder|coat|पाउडर/.test(t)) r.powder=true;
  return r;
}
function applySpec(){
  const inp=$('#vtext'); const text=inp?inp.value:''; S.lastSpec=text;
  if(!text.trim()){ toast('Type or speak the part first'); return; }
  const r=parseSpec(text), p=curPart(), flags=[], assume=[], touched=[];
  const LASER=opName(/laser/i,'Laser cutting'), BEND=opName(/bend/i,'Bending'), DRILL=opName(/drill/i,'Drilling'), PC=opName(/powder|coat/i,'Powder coating');
  if(r.mat){ p.mat=r.mat; flags.push('mat'); assume.push(['Material: '+r.mat,'Your description']); }
  if(r.t){ p.t=r.t; flags.push('t'); assume.push(['Thickness: '+r.t+' mm','Your description']); }
  if(r.L){ p.L=r.L; p.W=r.W; p.shape='Sheet/Plate'; flags.push('L','W'); assume.push([`Size: ${r.L} × ${r.W} mm`,'Your description']); }
  if(r.cut){ setOp(p,LASER,r.cut); touched.push(LASER); }
  else if(r.L){ const c=+((2*(r.L+r.W))/1000).toFixed(2); setOp(p,LASER,c); touched.push(LASER); assume.push([`Laser cut length: ${c} m`,'Outline only. Holes are a separate drilling operation']); }
  if(r.bend!=null){ if(r.bend>0){ setOp(p,BEND,r.bend); touched.push(BEND); } else removeOp(p,BEND); }
  if(r.holes!=null){ if(r.holes>0){ setOp(p,DRILL,r.holes); touched.push(DRILL); } else removeOp(p,DRILL); }
  if(r.qty){ p.qty=r.qty; flags.push('qty'); }
  if(r.powder && p.shape==='Sheet/Plate'){ const a=+((2*p.L*p.W)/1e6).toFixed(2); setOp(p,PC,a); touched.push(PC); assume.push([`Coating area: ${a} m²`,'Both sides of the blank']); }
  touched.forEach(n=>{ const i=p.ops.findIndex(o=>o.op===n); if(i>=0) flags.push('ops.'+i+'.q'); });
  if(!flags.length){ toast('Could not understand. Try: MS 3 mm 500 by 300 4 bends 4 holes 50 pieces'); return; }
  p.flags=flags; p.assume=assume; S.draft.from='voice'; render();
  toast(`Filled ${flags.length} fields. Check them before sending.`);
}
function startVoice(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){ toast('Voice input works in Google Chrome. You can type instead.'); return; }
  const rec=new SR(); rec.lang=$('#vlang').value; rec.interimResults=false; rec.maxAlternatives=1;
  const b=$('#micBtn'); b.textContent='Listening…';
  rec.onresult=e=>{ const v=$('#vtext'); if(v) v.value=e.results[0][0].transcript; applySpec(); };
  rec.onerror=()=>toast('Could not hear clearly. Try again or type it.');
  rec.onend=()=>{ const bb=$('#micBtn'); if(bb) bb.textContent='● Speak'; };
  try{ rec.start(); }catch(e){ toast('Microphone not available here.'); b.textContent='● Speak'; }
}

/* ----- customers, materials ----- */
function addCust(){
  const name=$('#nc_name').value.trim(); if(!name){toast('Enter a company name');return;}
  const mk=$('#nc_markup').value.trim();
  S.customers.push({name, phone:$('#nc_phone').value.replace(/\D/g,'').slice(-10), city:$('#nc_city').value.trim(),
    state:$('#nc_state').value.trim()||S.shop.state, gstin:$('#nc_gstin').value.trim(), markup:mk===''?'':parseFloat(mk)});
  if(S.screen==='new'){ S.draft.cust=S.customers.length-1; S.draft.markup=custMarkup(S.draft.cust); }
  render(); toast('Customer added');
}
function applyBulk(){
  const v=parseFloat($('#bulk').value); if(!v){toast('Enter an amount like +2 or -1.5');return;}
  const d=isoToday();
  S.rates.materials.forEach(m=>{ m.rate=Math.max(0,+((+m.rate||0)+v).toFixed(2)); m.date=d; });
  render(); toast(`All material rates changed by ₹${v}/kg and dated today`);
}

/* ----- WhatsApp, CSV ----- */
function shareWA(){
  const d=S.draft, c=S.customers[d.cust], t=totals(), adv=Math.round(t.grand*S.shop.advPct/100);
  if(!c||!c.phone){toast('Customer has no WhatsApp number');return;}
  const single=t.lines.length===1;
  const what=single?(d.parts[0].part||'your part'):`${t.lines.length} parts`;
  const items=single
    ? `Qty ${t.lines[0].p.qty} nos: Rs ${t.lines[0].c.price} per piece + GST ${d.gst}%\n`
    : t.lines.map((l,i)=>`${i+1}. ${l.p.part||'Part '+(i+1)}: ${l.p.qty} × ${inr(l.c.price)} = ${inr(l.amt)}`).join('\n')+`\nSubtotal ${inr(t.sub)} + GST ${d.gst}%\n`;
  const msg=`Quotation ${qno()} from ${S.shop.name}\nFor: ${c.name}, ${what}\n`+items+
    `Total: ${inr(t.grand)} incl. GST\n`+
    `Delivery: ${deliveryText()}. Valid for ${d.validity} days.\n`+
    (S.shop.upi?`Advance ${S.shop.advPct}%: ${inr(adv)} via UPI to ${S.shop.upi}\n`:'')+
    `PDF attached.\n– ${S.shop.name}, ${S.shop.phone}`;
  window.open('https://wa.me/91'+c.phone.slice(-10)+'?text='+encodeURIComponent(msg),'_blank');
}
function remind(i){
  const q=S.quotes[i], c=S.customers.find(x=>x.name===q.cust);
  if(!c||!c.phone){toast('No WhatsApp number for this customer');return;}
  const msg=`Dear ${q.cust},\nFollowing up on our quotation ${q.no} for ${q.part}${q.pc?` at ${inr(q.pc)}/pc`:''}.\n`+
    `Shall we go ahead? We can start as soon as you confirm.\n\n– ${S.shop.name}, ${S.shop.phone}`;
  window.open('https://wa.me/91'+c.phone.slice(-10)+'?text='+encodeURIComponent(msg),'_blank');
  q.status='Follow-up'; q.days=0; render(); toast('Reminder opened in WhatsApp');
}
function exportCSV(){
  const rows=[['Quote no','Date','Customer','Part','Qty','Rate per pc','Total incl GST','Margin %','Status','PO']]
    .concat(S.quotes.map(q=>[q.no,q.date,q.cust,q.part,q.qty||'',q.pc||'',Math.round(q.amt),q.margin!=null?(q.margin*100).toFixed(1):'',q.status,q.po||'']));
  const cell=v=>{let s=String(v); if(/^[=+\-@]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"';};
  const csv=rows.map(r=>r.map(cell).join(',')).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));
  a.download='quotes.csv'; a.click(); toast('Exported quotes.csv. It opens in Excel.');
}

/* ----- customer page + saving (Register tab) ----- */
function openBuyer(){ if(S.draft.cust===null){toast('Pick a customer first');return;} S.buyQty=S.draft.parts[0].qty; go('buyer'); }
function buyerAccept(){
  const po=(($('#po')||{}).value||'').trim();
  if(S.draft.parts.length===1) S.draft.parts[0].qty=S.buyQty;
  saveQuote('Won',po);
}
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

/* ----- start ----- */
render();