/* ===== Manufasturers demo: actions =====
   Everything that happens on a click: navigation, parts, RFQ, DXF/voice, save, WhatsApp, CSV.
   Loaded last. The final line starts the app. */

/* ----- navigation ----- */
function go(s){ S.screen=s; render(); window.scrollTo(0,0); }
function startNew(){ S.draft=blankDraft(); S.step=1; S.lastSpec=''; go('new'); }
function next(){ if(S.step===1&&S.draft.cust===null){toast('Pick or add a customer');return;} S.step++; render(); window.scrollTo(0,0); }
function back(){ S.step--; render(); window.scrollTo(0,0); }
function jump(n){ if(n>1&&S.draft.cust===null){toast('Pick or add a customer first');return;} S.step=n; render(); }
function setFilter(f){ S.filter=f; render(); }
function setStatus(i,v){ S.quotes[i].status=v; render(); }
function setMode(m){ S.mode=m; render(); toast(m==='time'?'Costing by machine time':'Costing by simple ₹ rates'); }
function toggleOp(k){ const p=curPart(); p[k].on=!p[k].on; render(); }
function pickCust(i){ S.draft.cust=i; render(); }
function filterCust(q){ q=q.toLowerCase(); document.querySelectorAll('.cust').forEach(e=>e.style.display=e.dataset.name.includes(q)?'':'none'); }
function newFor(i){ S.draft=blankDraft(); S.draft.cust=i; S.step=2; go('new'); }

/* ----- parts (v6) ----- */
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

/* ----- RFQ inbox, repeat quote ----- */
function openRFQ(i){
  const r=S.inbox[i], d=blankDraft();
  d.parts=r.parts.map(makePart); d.active=0;
  d.cust=r.cust; d.from=r.src; d.rfq=i;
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
  S.draft=d; S.step=2; S.lastSpec=''; go('new'); toast(`Copied ${q.no}. Change the quantity and send.`);
}

/* ----- drawing upload: real DXF reading (v7), demo AI for everything else ----- */
function aiRead(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const ext=(f.name.split('.').pop()||'').toLowerCase();
  if(ext==='dwg'){ toast('DWG cannot be read in the browser. In your CAD software use Save As → DXF, then upload that.'); inp.value=''; return; }
  if(ext==='dxf'){ readDXFFile(f); return; }
  S.reading=f.name; render();
  setTimeout(()=>{
    Object.assign(curPart(),{
      part:f.name.replace(/\.[^.]+$/,'').slice(0,40), mat:0, t:2, L:600, W:400,
      laser:{on:true,cut:2.4,holes:6}, bend:{on:true,n:2}, powder:{on:true,area:0.48},
      flags:['t','laser.cut','bend.n'], file:f.name, dxf:null,
      assume:[['Material: MS','Drawing title block'],['Thickness: 2 mm','Title block. Please confirm'],['Cut length: 2.4 m','Outline plus 6 holes'],['2 bends','Bend lines on drawing. Please confirm'],['Powder coat','Note on drawing']]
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
    if(!p.part) p.part=f.name.replace(/\.[^.]+$/,'').slice(0,40);
    p.L=r.L; p.W=r.W;
    p.laser.on=true; p.laser.cut=+r.cutM.toFixed(2); p.laser.holes=Math.max(0,r.contours-1);
    if(r.bends>0){ p.bend.on=true; p.bend.n=r.bends; }
    if(p.powder.on) p.powder.area=+(2*r.areaM2).toFixed(2);
    p.file=f.name; p.dxf=r;
    p.flags=['t','mat'].concat(r.bends>0?[]:['bend.n']);
    p.assume=[
      [`Size: ${r.L} × ${r.W} mm`,'DXF outline'],
      [`Cut length: ${r.cutM.toFixed(2)} m`,`DXF: outline ${r.outlineM.toFixed(2)} m + inside cuts ${r.holeM.toFixed(2)} m`],
      [`${r.contours} pierces (${r.holes} holes / cut-outs${r.dia?': '+r.dia:''})`,'DXF closed shapes'],
      r.bends ? [`${r.bends} bends`,'Bend lines in DXF. Please confirm'] : ['Bends: not found','No bend lines in DXF. Please enter'],
      ['Thickness and material','Not stored in a DXF. Please enter']
    ].concat(p.powder.on?[[`Coating area: ${p.powder.area} m²`,'DXF net area, both sides']]:[]);
    S.draft.from='dxf'; S.reading=null; render();
    toast(r.warn.length?'DXF measured. Check the notes next to the drawing.':'DXF measured. Now enter thickness and material.');
  };
  fr.readAsText(f);
}

/* ----- voice / typed part description (fills the part being edited) ----- */
function parseSpec(s){
  const t=' '+s.toLowerCase().replace(/,/g,' ')+' ', r={};
  if(/\b(ss|stainless)\b|एसएस/.test(t)) r.mat=1;
  else if(/alu|एल्युमिनियम/.test(t)) r.mat=2;
  else if(/\bgi\b|galvan|जीआई/.test(t)) r.mat=3;
  else if(/\b(ms|mild)\b|एमएस/.test(t)) r.mat=0;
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
  const r=parseSpec(text), d=curPart(), flags=[], assume=[];
  if('mat' in r){ d.mat=r.mat; flags.push('mat'); assume.push(['Material: '+S.rates.materials[r.mat].name,'Your description']); }
  if(r.t){ d.t=r.t; flags.push('t'); assume.push(['Thickness: '+r.t+' mm','Your description']); }
  if(r.L){ d.L=r.L; d.W=r.W; flags.push('L','W'); assume.push([`Size: ${r.L} × ${r.W} mm`,'Your description']); }
  if(r.holes!=null){ d.laser.on=true; d.laser.holes=r.holes; flags.push('laser.holes'); }
  if(r.cut){ d.laser.on=true; d.laser.cut=r.cut; flags.push('laser.cut'); }
  else if(r.L){ d.laser.on=true; d.laser.cut=+((2*(r.L+r.W))/1000).toFixed(2); flags.push('laser.cut'); assume.push([`Cut length: ${d.laser.cut} m`,'Estimated from outline. Holes and cut-outs not included']); }
  if(r.bend!=null){ d.bend={on:r.bend>0,n:r.bend}; flags.push('bend.n'); }
  if(r.qty){ d.qty=r.qty; flags.push('qty'); }
  if(r.powder){ d.powder.on=true; if(d.L&&d.W){ d.powder.area=+((2*d.L*d.W)/1e6).toFixed(2); assume.push([`Coating area: ${d.powder.area} m²`,'Both sides of the blank']); } flags.push('powder.area'); }
  if(!flags.length){ toast('Could not understand. Try: MS 3 mm 500 by 300 4 bends 50 pieces'); return; }
  d.flags=flags; d.assume=assume; S.draft.from='voice'; render();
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

/* ----- customers, rates, machines ----- */
function addCust(){
  const name=$('#nc_name').value.trim(); if(!name){toast('Enter a company name');return;}
  S.customers.push({name, city:$('#nc_city').value.trim()||'—', phone:$('#nc_phone').value.replace(/\D/g,'')});
  if(S.screen==='new') S.draft.cust=S.customers.length-1;
  render(); toast('Customer added');
}
function applyBulk(){
  const v=parseFloat($('#bulk').value); if(!v){toast('Enter an amount like +2 or -1.5');return;}
  S.rates.materials.forEach(m=>m.rate=Math.max(0,+(m.rate+v).toFixed(2)));
  render(); toast(`All material rates changed by ₹${v}/kg`);
}
function applyMHR(){
  const tg=$('#mhrTarget').value; S.wc[tg].rate=Math.round(mhrTotal().total);
  render(); toast(`${S.wc[tg].name}: rate set to ${inr(S.wc[tg].rate)}/hr`);
}

/* ----- WhatsApp, CSV ----- */
function shareWA(){
  const d=S.draft, c=S.customers[d.cust], t=totals(), adv=Math.round(t.grand*S.shop.advPct/100);
  if(!c||!c.phone){toast('Customer has no WhatsApp number');return;}
  const single=t.lines.length===1;
  const what=single?(d.parts[0].part||'your part'):`${t.lines.length} parts`;
  const items=single
    ? `Qty ${t.lines[0].p.qty}: ${inr(t.lines[0].c.price)}/pc + GST ${d.gst}%\n`
    : t.lines.map((l,i)=>`${i+1}. ${l.p.part||'Part '+(i+1)}: ${l.p.qty} × ${inr(l.c.price)} = ${inr(l.amt)}`).join('\n')+`\nSubtotal ${inr(t.sub)} + GST ${d.gst}%\n`;
  const msg=`Dear ${c.name},\nPlease find our quotation ${qno()} for ${what}.\n`+items+
    `Total: ${inr(t.grand)} incl. GST\n`+
    `Delivery: ${deliveryText()}. Valid ${d.validity} days.\n`+
    (S.shop.upi?`Advance ${S.shop.advPct}%: ${inr(adv)} via UPI to ${S.shop.upi}\n`:'')+
    `\n– ${S.shop.name}, ${S.shop.phone}`;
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
  const rows=[['Quote no','Date','Customer','Part','Qty','Rate per pc','Amount incl GST','Status','PO']]
    .concat(S.quotes.map(q=>[q.no,q.date,q.cust,q.part,q.qty||'',q.pc||'',q.amt,q.status,q.po||'']));
  const cell=v=>{let s=String(v); if(/^[=+\-@]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"';};
  const csv=rows.map(r=>r.map(cell).join(',')).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));
  a.download='quotes.csv'; a.click(); toast('Exported quotes.csv. It opens in Excel.');
}

/* ----- customer page + saving ----- */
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
    breaks:d.breaks, transport:d.transport, markup:d.markup, gst:d.gst, terms:d.terms, delivery:d.delivery, validity:d.validity});
  S.quotes.unshift({no:qno(), date:new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short'}), days:0,
    cust:S.customers[d.cust].name,
    part: single ? (d.parts[0].part||'Part') : `${d.parts[0].part||'Part 1'} + ${d.parts.length-1} more`,
    qty: single ? d.parts[0].qty : '', pc: single ? t.lines[0].c.price : '',
    amt:t.grand, status, po:po||'', d:snap});
  if(d.rfq!==null) S.inbox.splice(d.rfq,1);
  S.seq++; S.draft=blankDraft(); S.step=1; S.filter='All'; S.lastSpec='';
  go('quotes');
  toast(status==='Won'?'Customer accepted. Order created.':status==='Sent'?'Quote saved as sent':'Draft saved');
}

/* ----- start ----- */
render();