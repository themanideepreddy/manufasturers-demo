/* ===== Drawings: DXF reader (v7) =====
   Reads a 2D DXF in the browser: size, cut length, pierces, holes, bend lines, net area.
   Supports LINE, ARC, CIRCLE, LWPOLYLINE, POLYLINE, ELLIPSE, SPLINE.
   No AI, no internet: pure geometry. Thickness and material are NOT in a DXF.
   Order in this file: read text → geometry → join shapes → readDXF (measure) → readDXFFile (fill the part) → preview card. */

const DXF_UNITS = {0:1, 1:25.4, 2:304.8, 4:1, 5:10, 6:1000, 8:0.0000254, 9:0.0254, 10:914.4};   // $INSUNITS → mm
const DXF_SKIP_LAYER = /dim|text|title|border|frame|note|anno|defpoints|center|centre|hidden|etch|mark/i;
const DXF_BEND_LAYER = /bend/i;
const DXF_BEND_LTYPE = /dash|hidden|phantom/i;

/* ----- read the file into entities ----- */
function dxfParse(text){
  const L = text.split(/\r\n|\r|\n/), P = [];
  for(let i=0; i+1<L.length; i+=2) P.push([parseInt(L[i].trim(),10), L[i+1].trim()]);
  let units = 0, inEnt = false; const ents = [];
  for(let i=0; i<P.length; i++){
    const [c,v] = P[i];
    if(c===9 && v==='$INSUNITS' && P[i+1]) units = parseInt(P[i+1][1],10) || 0;
    if(c===0 && v==='SECTION' && P[i+1] && P[i+1][1]==='ENTITIES'){ inEnt = true; i++; continue; }
    if(!inEnt) continue;
    if(c===0 && v==='ENDSEC') break;
    if(c===0){ ents.push({type:v, g:[]}); continue; }
    if(ents.length) ents[ents.length-1].g.push([c,v]);
  }
  return {units, ents};
}
const dxfNum = (g,c) => { const p=g.find(x=>x[0]===c); return p ? parseFloat(p[1]) : 0; };
const dxfStr = (g,c) => { const p=g.find(x=>x[0]===c); return p ? p[1] : ''; };

/* ----- geometry helpers ----- */
const dxfNear = (a,b,t) => Math.abs(a.x-b.x)<=t && Math.abs(a.y-b.y)<=t;
const dxfPlen = pts => { let s=0; for(let k=1;k<pts.length;k++) s+=Math.hypot(pts[k].x-pts[k-1].x, pts[k].y-pts[k-1].y); return s; };
function dxfBox(pts){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const q of pts){ if(q.x<x0)x0=q.x; if(q.x>x1)x1=q.x; if(q.y<y0)y0=q.y; if(q.y>y1)y1=q.y; }
  return {x0,y0,x1,y1,w:x1-x0,h:y1-y0};
}
function dxfArea(pts){ let a=0; for(let k=0,n=pts.length;k<n;k++){ const p=pts[k], q=pts[(k+1)%n]; a+=p.x*q.y-q.x*p.y; } return Math.abs(a)/2; }
function dxfArcPts(cx,cy,r,a0,sweep){
  const n=Math.max(8, Math.ceil(Math.abs(sweep)/(Math.PI/36))), out=[];
  for(let k=0;k<=n;k++){ const a=a0+sweep*k/n; out.push({x:cx+r*Math.cos(a), y:cy+r*Math.sin(a)}); }
  return out;
}
function dxfBulgePts(p1,p2,b){
  if(Math.abs(b)<1e-9) return [{x:p1.x,y:p1.y},{x:p2.x,y:p2.y}];
  const th=4*Math.atan(b), dx=p2.x-p1.x, dy=p2.y-p1.y, d=Math.hypot(dx,dy);
  if(d<1e-12) return [{x:p1.x,y:p1.y}];
  const r=d/(2*Math.sin(th/2)), a=Math.atan2(dy,dx)+Math.PI/2-th/2;
  const cx=p1.x+r*Math.cos(a), cy=p1.y+r*Math.sin(a);
  return dxfArcPts(cx,cy,Math.abs(r),Math.atan2(p1.y-cy,p1.x-cx),th);
}
function dxfPoly(verts, closed){
  const pts=[], n=verts.length; let len=0;
  const segs = closed ? n : n-1;
  for(let k=0;k<segs;k++){
    const a=verts[k], b=verts[(k+1)%n], bb=a.b||0, s=dxfBulgePts(a,b,bb);
    if(pts.length) s.shift();
    pts.push(...s);
    const d=Math.hypot(b.x-a.x,b.y-a.y);
    len += Math.abs(bb)<1e-9 ? d : Math.abs(4*Math.atan(bb)) * d/(2*Math.abs(Math.sin(2*Math.atan(bb))));
  }
  if(n===1) pts.push({x:verts[0].x, y:verts[0].y});
  return {pts, len, closed};
}
function dxfSplinePts(deg, k, P, w, fit){
  if(P.length<2 || k.length!==P.length+deg+1) return fit.length>1 ? fit : P;
  if(w.length!==P.length) w=P.map(()=>1);
  const t0=k[deg], t1=k[k.length-deg-1], N=Math.max(32,P.length*8), out=[];
  for(let s=0;s<=N;s++){
    let t=t0+(t1-t0)*s/N; if(s===N) t=t1-1e-9*(t1-t0||1);
    let span=deg; while(span<P.length-1 && t>=k[span+1]) span++;
    const d=[]; for(let j=0;j<=deg;j++){ const i=span-deg+j; d.push([P[i].x*w[i], P[i].y*w[i], w[i]]); }
    for(let r=1;r<=deg;r++) for(let j=deg;j>=r;j--){
      const i=span-deg+j, den=(k[i+deg-r+1]-k[i])||1, a=(t-k[i])/den;
      d[j]=[(1-a)*d[j-1][0]+a*d[j][0], (1-a)*d[j-1][1]+a*d[j][1], (1-a)*d[j-1][2]+a*d[j][2]];
    }
    out.push({x:d[deg][0]/d[deg][2], y:d[deg][1]/d[deg][2]});
  }
  return out;
}

/* ----- entities → paths ----- */
function dxfPaths(ents){
  const paths=[], info={bends:0, skipped:0, inserts:0};
  for(let i=0;i<ents.length;i++){
    const e=ents[i], g=e.g, layer=dxfStr(g,8), lt=dxfStr(g,6);
    let verts=null;
    if(e.type==='POLYLINE'){                      // old style: VERTEX ... SEQEND
      verts=[]; let j=i+1;
      for(; j<ents.length && ents[j].type!=='SEQEND'; j++){
        if(ents[j].type==='VERTEX'){ const vg=ents[j].g; verts.push({x:dxfNum(vg,10), y:dxfNum(vg,20), b:dxfNum(vg,42)}); }
      }
      i=j;
    }
    const bendLayer=DXF_BEND_LAYER.test(layer);
    if(!bendLayer && DXF_SKIP_LAYER.test(layer)){ info.skipped++; continue; }
    if(bendLayer || DXF_BEND_LTYPE.test(lt)){
      if(['LINE','LWPOLYLINE','POLYLINE'].includes(e.type)) info.bends++;
      continue;
    }
    if(e.type==='LINE'){
      const a={x:dxfNum(g,10),y:dxfNum(g,20)}, b={x:dxfNum(g,11),y:dxfNum(g,21)};
      paths.push({pts:[a,b], len:Math.hypot(b.x-a.x,b.y-a.y), closed:false});
    } else if(e.type==='CIRCLE'){
      const r=dxfNum(g,40);
      if(r>0) paths.push({pts:dxfArcPts(dxfNum(g,10),dxfNum(g,20),r,0,2*Math.PI), len:2*Math.PI*r, closed:true, circle:r});
    } else if(e.type==='ARC'){
      const r=dxfNum(g,40), a0=dxfNum(g,50), a1=dxfNum(g,51);
      const sw=((((a1-a0)%360)+360)%360 || 360)*Math.PI/180;
      if(r>0) paths.push({pts:dxfArcPts(dxfNum(g,10),dxfNum(g,20),r,a0*Math.PI/180,sw), len:r*sw, closed:false});
    } else if(e.type==='LWPOLYLINE'){
      const v=[];
      for(const [c,val] of g){
        if(c===10) v.push({x:parseFloat(val), y:0, b:0});
        else if(c===20 && v.length) v[v.length-1].y=parseFloat(val);
        else if(c===42 && v.length) v[v.length-1].b=parseFloat(val);
      }
      if(v.length>1) paths.push(dxfPoly(v, (dxfNum(g,70)&1)===1));
    } else if(e.type==='POLYLINE'){
      if(verts && verts.length>1) paths.push(dxfPoly(verts, (dxfNum(g,70)&1)===1));
    } else if(e.type==='ELLIPSE'){
      const cx=dxfNum(g,10), cy=dxfNum(g,20), mx=dxfNum(g,11), my=dxfNum(g,21), ratio=dxfNum(g,40)||1;
      let t0=dxfNum(g,41), t1=g.some(x=>x[0]===42)?dxfNum(g,42):2*Math.PI, sw=t1-t0; if(sw<=0) sw+=2*Math.PI;
      const pts=[]; const n=Math.max(16,Math.ceil(sw/(Math.PI/36)));
      for(let k=0;k<=n;k++){ const t=t0+sw*k/n; pts.push({x:cx+mx*Math.cos(t)-my*ratio*Math.sin(t), y:cy+my*Math.cos(t)+mx*ratio*Math.sin(t)}); }
      paths.push({pts, len:dxfPlen(pts), closed:Math.abs(sw-2*Math.PI)<1e-6});
    } else if(e.type==='SPLINE'){
      const ctrl=[], fit=[], knots=[], w=[];
      for(const [c,val] of g){
        const f=parseFloat(val);
        if(c===10) ctrl.push({x:f,y:0}); else if(c===20 && ctrl.length) ctrl[ctrl.length-1].y=f;
        else if(c===11) fit.push({x:f,y:0}); else if(c===21 && fit.length) fit[fit.length-1].y=f;
        else if(c===40) knots.push(f); else if(c===41) w.push(f);
      }
      const pts=dxfSplinePts(dxfNum(g,71)||3, knots, ctrl, w, fit);
      if(pts.length>1) paths.push({pts, len:dxfPlen(pts), closed:(dxfNum(g,70)&1)===1});
    } else if(e.type==='INSERT'){
      info.inserts++;
    }
  }
  return {paths, info};
}

/* ----- join loose lines and arcs into closed shapes ----- */
function dxfLoops(paths, tol){
  const loops=[], open=[], rest=[];
  for(const p of paths){
    if(p.closed || (p.pts.length>2 && dxfNear(p.pts[0],p.pts[p.pts.length-1],tol))) loops.push({pts:p.pts, len:p.len, circle:p.circle});
    else rest.push(p);
  }
  const used=new Array(rest.length).fill(false);
  for(let s=0;s<rest.length;s++){
    if(used[s]) continue; used[s]=true;
    let pts=rest[s].pts.slice(), len=rest[s].len;
    const closedNow=()=>pts.length>2 && dxfNear(pts[0],pts[pts.length-1],tol);
    let grew=true;
    while(grew && !closedNow()){                 // extend at the end
      grew=false; const end=pts[pts.length-1];
      for(let k=0;k<rest.length;k++){
        if(used[k]) continue; const q=rest[k].pts;
        if(dxfNear(q[0],end,tol)) pts.push(...q.slice(1));
        else if(dxfNear(q[q.length-1],end,tol)) pts.push(...q.slice(0,-1).reverse());
        else continue;
        used[k]=true; len+=rest[k].len; grew=true; break;
      }
    }
    grew=true;
    while(grew && !closedNow()){                 // extend at the start
      grew=false; const st=pts[0];
      for(let k=0;k<rest.length;k++){
        if(used[k]) continue; const q=rest[k].pts;
        if(dxfNear(q[q.length-1],st,tol)) pts=q.slice(0,-1).concat(pts);
        else if(dxfNear(q[0],st,tol)) pts=q.slice(1).reverse().concat(pts);
        else continue;
        used[k]=true; len+=rest[k].len; grew=true; break;
      }
    }
    (closedNow()?loops:open).push({pts,len});
  }
  return {loops, open};
}

/* ----- main: text of a .dxf → measurements ----- */
function readDXF(text){
  if(text.startsWith('AutoCAD Binary DXF')) throw new Error('This is a binary DXF. Save it again as ASCII (text) DXF.');
  const {units, ents}=dxfParse(text);
  if(!ents.length) throw new Error('No drawing found. Is this a DXF file saved as text (ASCII)?');
  const sc=DXF_UNITS[units] ?? 1;
  const {paths, info}=dxfPaths(ents);
  if(!paths.length) throw new Error(info.inserts ? 'The part is saved as a block. Explode it in your CAD software and save the DXF again.' : 'No cut lines found in this DXF.');
  paths.forEach(p=>{ p.pts=p.pts.map(q=>({x:q.x*sc, y:q.y*sc})); p.len*=sc; if(p.circle) p.circle*=sc; });

  const all=dxfBox(paths.flatMap(p=>p.pts));
  const tol=Math.max(0.05, Math.max(all.w,all.h)*2e-5);
  const {loops, open}=dxfLoops(paths, tol);
  loops.forEach(l=>{ l.area=dxfArea(l.pts); l.box=dxfBox(l.pts); l.boxA=l.box.w*l.box.h; });
  loops.sort((a,b)=>b.boxA-a.boxA);

  const outer=loops[0]||null;
  const inside=(l,o)=>l.box.x0>=o.box.x0-tol && l.box.x1<=o.box.x1+tol && l.box.y0>=o.box.y0-tol && l.box.y1<=o.box.y1+tol;
  const holes=outer ? loops.slice(1).filter(l=>inside(l,outer)) : [];
  const separate=outer ? loops.slice(1).filter(l=>!inside(l,outer)) : [];
  const parts=1+separate.filter(l=>!separate.some(o=>o!==l && o.boxA>l.boxA && inside(l,o))).length;

  const box=outer ? outer.box : all;
  const cutMm=paths.reduce((a,p)=>a+p.len,0);
  const outlineMm=outer ? outer.len : 0;
  const net=outer ? outer.area-holes.reduce((a,l)=>a+l.area,0) : 0;
  const dia={}; holes.forEach(l=>{ if(l.circle){ const d=(2*l.circle).toFixed(1); dia[d]=(dia[d]||0)+1; } });
  const diaTxt=Object.keys(dia).sort((a,b)=>a-b).map(d=>`${dia[d]} × Ø${d}`).join(', ');

  const warn=[];
  if(units===0) warn.push('No units set in the file. Assumed millimetres.');
  if(!outer) warn.push('No closed outline found. Size is from the drawing extents.');
  if(open.length) warn.push(`${open.length} open contour${open.length>1?'s':''} (gaps in the drawing). Each counted as one pierce.`);
  if(parts>1) warn.push(`${parts} separate parts in one file. Numbers are for the whole file. Use one part per DXF for accurate quotes.`);
  if(info.inserts) warn.push(`${info.inserts} block(s) ignored. If something is missing, explode blocks in CAD and save again.`);
  if(info.skipped) warn.push(`${info.skipped} item(s) on dimension, text or centre-line layers ignored.`);

  /* preview (orange outline), max ~3000 points */
  const polys=loops.concat(open).map(l=>l.pts);
  const total=polys.reduce((a,p)=>a+p.length,0), step=Math.max(1,Math.ceil(total/3000));
  const f=v=>Math.round(v*10)/10;
  const d=polys.map(pts=>'M'+pts.filter((_,k)=>k%step===0||k===pts.length-1).map(q=>f(q.x)+' '+f(-q.y)).join('L')).join('');
  const pad=Math.max(all.w,all.h)*0.04||1;

  return {
    L:f(Math.max(box.w,box.h)), W:f(Math.min(box.w,box.h)),
    cutM:cutMm/1000, outlineM:outlineMm/1000, holeM:(cutMm-outlineMm)/1000,
    contours:loops.length+open.length, holes:holes.length, dia:diaTxt,
    bends:info.bends, areaM2:net/1e6, warn,
    d, vb:`${f(all.x0-pad)} ${f(-all.y1-pad)} ${f(all.w+2*pad)} ${f(all.h+2*pad)}`
  };
}

/* ----- upload handler (called from aiRead in upload.js): measure, then fill the part being edited ----- */
function readDXFFile(f){
  S.reading=f.name; render();
  const fr=new FileReader();
  fr.onerror=()=>{ S.reading=null; render(); toast('Could not open this file.'); };
  fr.onload=()=>{
    let r;
    try{ r=readDXF(String(fr.result)); }
    catch(e){ S.reading=null; render(); toast(e.message||'Could not read this DXF.'); return; }
    const p=curPart();
    const {LASER, BEND, DRILL, PC}=stdOps();
    const PIERCE=opNames().find(n=>/pierc/i.test(n));
    if(!p.part) p.part=fileBaseName(f.name);
    p.shape='Sheet/Plate'; p.L=r.L; p.W=r.W;
    removeOp(p,DRILL);                                      // holes are laser cut
    setOp(p,LASER,+r.cutM.toFixed(2));
    if(PIERCE) setOp(p,PIERCE,r.contours);
    if(r.bends>0) setOp(p,BEND,r.bends);
    const pi=opIndex(p,PC); if(pi>=0) p.ops[pi].q=+(2*r.areaM2).toFixed(2);
    p.file=f.name; p.dxf=r;
    const idx=n=>opIndex(p,n);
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

/* ----- the "Read from DXF" card shown under the drawing upload ----- */
function dxfPreviewHTML(p){
  if(!p.dxf) return '';
  const x=p.dxf;
  return `<div class="g2" style="margin-top:12px;align-items:start;gap:0 16px">
    <div style="background:var(--field);border:1px solid var(--line);border-radius:10px;padding:10px">
      <svg viewBox="${x.vb}" style="width:100%;height:220px;display:block" preserveAspectRatio="xMidYMid meet">
        <path d="${x.d}" fill="none" stroke="#FF5000" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg></div>
    <div><div class="b" style="margin-bottom:4px">Measured from DXF</div>
      <div class="li"><span>Size</span><span>${x.L} × ${x.W} mm</span></div>
      <div class="li"><span>Cut length</span><span>${x.cutM.toFixed(2)} m</span></div>
      <div class="li"><span>Outline / inside cuts</span><span>${x.outlineM.toFixed(2)} / ${x.holeM.toFixed(2)} m</span></div>
      <div class="li"><span>Pierces</span><span>${x.contours}</span></div>
      <div class="li"><span>Holes and cut-outs</span><span>${x.holes}</span></div>
      ${x.dia?`<div class="li"><span>Round holes</span><span>${esc(x.dia)}</span></div>`:''}
      <div class="li"><span>Bend lines</span><span>${x.bends}</span></div>
      <div class="li" style="border:0"><span>Net area (one side)</span><span>${x.areaM2.toFixed(3)} m²</span></div>
      ${x.warn.map(w=>`<div class="muted" style="margin-top:6px">⚠ ${esc(w)}</div>`).join('')}</div></div>`;
}