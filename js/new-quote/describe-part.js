/* ===== New quote: typed part description =====
   "MS 3 mm 500 by 300 4 bends 4 holes 50 pieces powder coat" → fills the part being edited.
   Understands English and a few Hindi words. Filled fields get the orange "Please confirm" outline. */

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
  if(!text.trim()){ toast('Type the part first'); return; }
  const r=parseSpec(text), p=curPart(), flags=[], assume=[], touched=[];
  const {LASER, BEND, DRILL, PC}=stdOps();
  if(r.mat){ p.mat=r.mat; flags.push('mat'); assume.push(['Material: '+r.mat,'Your description']); }
  if(r.t){ p.t=r.t; flags.push('t'); assume.push(['Thickness: '+r.t+' mm','Your description']); }
  if(r.L){ p.L=r.L; p.W=r.W; p.shape='Sheet/Plate'; flags.push('L','W'); assume.push([`Size: ${r.L} × ${r.W} mm`,'Your description']); }
  if(r.cut){ setOp(p,LASER,r.cut); touched.push(LASER); }
  else if(r.L){ const c=+((2*(r.L+r.W))/1000).toFixed(2); setOp(p,LASER,c); touched.push(LASER); assume.push([`Laser cut length: ${c} m`,'Outline only. Holes are a separate drilling operation']); }
  if(r.bend!=null){ if(r.bend>0){ setOp(p,BEND,r.bend); touched.push(BEND); } else removeOp(p,BEND); }
  if(r.holes!=null){ if(r.holes>0){ setOp(p,DRILL,r.holes); touched.push(DRILL); } else removeOp(p,DRILL); }
  if(r.qty){ p.qty=r.qty; flags.push('qty'); }
  if(r.powder && p.shape==='Sheet/Plate'){ const a=+((2*p.L*p.W)/1e6).toFixed(2); setOp(p,PC,a); touched.push(PC); assume.push([`Coating area: ${a} m²`,'Both sides of the blank']); }
  touched.forEach(n=>{ const i=opIndex(p,n); if(i>=0) flags.push('ops.'+i+'.q'); });
  if(!flags.length){ toast('Could not understand. Try: MS 3 mm 500 by 300 4 bends 4 holes 50 pieces'); return; }
  p.flags=flags; p.assume=assume; S.draft.from='voice'; render();   // 'voice' kept as the name so saved quotes still show the right banner
  toast(`Filled ${flags.length} fields. Check them before sending.`);
}
