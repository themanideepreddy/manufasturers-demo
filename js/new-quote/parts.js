/* ===== New quote: parts and their operations =====
   Part tabs (add / duplicate / remove / pick), operations on a part (Quote rows 21–28),
   and the short text used to describe a part on screens and on the quote. */

/* ----- part tabs at the top of steps 2 and 3 ----- */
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

/* ----- operations on a part ----- */
function setOp(p,name,q){ const i=p.ops.findIndex(o=>o.op===name); if(i>=0){ p.ops[i].q=q; return i; } p.ops.push({op:name,q}); return p.ops.length-1; }
function removeOp(p,name){ p.ops=p.ops.filter(o=>o.op!==name); }
const opIndex = (p,name) => p.ops.findIndex(o=>o.op===name);
function addOp(){ const p=curPart(); p.ops.push({op:opNames()[0]||'', q:0}); render(); }
function delOp(i){ const p=curPart(); p.ops.splice(i,1); p.flags=p.flags.filter(f=>!f.startsWith('ops.')); render(); }

/* ----- describing a part ----- */
function sizeText(p){
  if(p.shape==='Round bar') return `Ø${p.W} × ${p.L} mm round bar`;
  if(p.shape==='Pipe') return `Ø${p.W} × ${p.t} wall × ${p.L} mm pipe`;
  return `${p.L} × ${p.W} × ${p.t} mm`;
}
function partSpec(p){
  const ops=p.ops.filter(o=>o.op&&(+o.q||0)>0).map(o=>o.op.toLowerCase()).join(', ');
  return `${esc(p.mat)}, ${sizeText(p)}${ops?' · '+esc(ops):''}`;
}
/* how one operation's ₹/pc is worked out (o = one row of calc().ops) */
function opBasis(o,q){
  if(!o.found) return '⚠ No rate in Rate card for this operation, material and thickness';
  let s=`${o.q} × ₹${o.rate} ${esc(o.unit)} = ${inr2(o.run)}/pc`;
  if(o.setupJob) s+=` + setup ${inr(o.setupJob)}${o.sharers>1?` ÷ ${o.sharers} parts`:''} ÷ ${q} pcs`;
  if(o.minApplied) s+=` · minimum ${inr(o.min)}/job applied`;
  return s;
}
function opInfo(o,q){ if(!o.op) return 'Pick an operation'; return opBasis(o,q)+(o.found?` → <b>${inr2(o.pc)} / pc</b>`:''); }
