/* ===== Manufasturers: STEP reader, level 1 =====
   Reads a STEP 3D model in the browser with OpenCascade (occt-import-js, LGPL-2.1, loaded from CDN on first use).
   Measures: overall size, volume, surface area, sheet thickness, laser cut length estimate. Shows a rotatable 3D view.
   Not detected (level 2): bends, holes, exact flat pattern. */

const OCCT_URL = 'https://cdn.jsdelivr.net/npm/occt-import-js@0.0.23/dist/';
let occtPromise = null;
let STEP_VIEW = null;                       // last model in memory (not saved to the browser)
const STEP_ROT = {rx:-0.55, ry:0.75};       // 3D view rotation
const STEP_MAX_TRIS = 60000;                // keeps the 3D view smooth on phones

/* load the 3D engine only when a STEP file is uploaded */
function loadOcct(){
  if(occtPromise) return occtPromise;
  occtPromise = new Promise((resolve, reject)=>{
    const s=document.createElement('script');
    s.src=OCCT_URL+'occt-import-js.js';
    s.onload=()=>{ occtimportjs({locateFile:n=>OCCT_URL+n}).then(resolve, reject); };
    s.onerror=()=>reject(new Error('Could not load the 3D engine. Check your internet connection and try again.'));
    document.head.appendChild(s);
  });
  occtPromise.catch(()=>{ occtPromise=null; });
  return occtPromise;
}

/* ----- measure the meshes ----- */
function analyzeStep(meshes){
  let V=0, A=0, nTri=0;
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  const faces=[], view=[];
  for(const m of meshes){
    const P=m.attributes&&m.attributes.position&&m.attributes.position.array, I=m.index&&m.index.array;
    if(!P||!I||!I.length) continue;
    for(let k=0;k<P.length;k+=3){
      const x=P[k],y=P[k+1],z=P[k+2];
      if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; if(z<z0)z0=z; if(z>z1)z1=z;
    }
    const nT=I.length/3, tA=new Float64Array(nT), tN=new Float64Array(nT*3), tC=new Float64Array(nT*3);
    let mv=0;
    for(let t=0;t<nT;t++){
      const a=I[3*t]*3, b=I[3*t+1]*3, c=I[3*t+2]*3;
      const ax=P[a],ay=P[a+1],az=P[a+2], bx=P[b],by=P[b+1],bz=P[b+2], cx=P[c],cy=P[c+1],cz=P[c+2];
      const ux=bx-ax,uy=by-ay,uz=bz-az, vx=cx-ax,vy=cy-ay,vz=cz-az;
      const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
      const ar=Math.hypot(nx,ny,nz)/2;
      tA[t]=ar; tN[3*t]=nx/2; tN[3*t+1]=ny/2; tN[3*t+2]=nz/2;
      tC[3*t]=(ax+bx+cx)/3; tC[3*t+1]=(ay+by+cy)/3; tC[3*t+2]=(az+bz+cz)/3;
      A+=ar;
      mv+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6;    // signed volume (closed solid)
    }
    V+=Math.abs(mv); nTri+=nT;
    const bf=(m.brep_faces&&m.brep_faces.length)?m.brep_faces:[{first:0,last:nT-1}];
    for(const f of bf){
      let ar=0,sx=0,sy=0,sz=0,cx=0,cy=0,cz=0;
      for(let t=f.first;t<=f.last&&t<nT;t++){
        ar+=tA[t]; sx+=tN[3*t]; sy+=tN[3*t+1]; sz+=tN[3*t+2];
        cx+=tC[3*t]*tA[t]; cy+=tC[3*t+1]*tA[t]; cz+=tC[3*t+2]*tA[t];
      }
      if(ar<=0) continue;
      const len=Math.hypot(sx,sy,sz);
      const n=len>0?[sx/len,sy/len,sz/len]:[0,0,1];
      faces.push({area:ar, n, d:(n[0]*cx+n[1]*cy+n[2]*cz)/ar, planar:len/ar>0.999});
    }
    view.push({P:Float32Array.from(P), I:Uint32Array.from(I)});
  }
  if(!nTri) throw new Error('No solid geometry found in this STEP file.');

  const dims=[x1-x0,y1-y0,z1-z0].sort((a,b)=>b-a);
  /* sheet thickness = distance between the biggest flat face and the biggest flat face facing the other way */
  const planar=faces.filter(f=>f.planar).sort((a,b)=>b.area-a.area);
  let t=null;
  if(planar.length){
    const F=planar[0];
    const opp=planar.filter(g=>g!==F && (g.n[0]*F.n[0]+g.n[1]*F.n[1]+g.n[2]*F.n[2])<-0.999).sort((a,b)=>b.area-a.area)[0];
    if(opp) t=Math.abs(F.d+opp.d);
  }
  const ratio=t?2*V/(A*t):0;
  const sheet=!!t && t>0.2 && t<=25 && ratio>0.85;

  let L, W, cutM=0, flatM2=0, flat=false;
  if(sheet){
    flatM2=V/t/1e6;                                   // one side, includes bends
    cutM=Math.max(0,(A-2*V/t)/t)/1000;                // edge area ÷ thickness = outline + holes
    flat=dims[2]<=t*1.15;
    L=dims[0]; W=flat?dims[1]:(V/t)/dims[0];          // bent: equivalent rectangle with the same area
  } else {
    t=dims[2]; L=dims[0]; W=dims[1];                  // solid: priced as a stock block
  }

  const warn=[];
  if(view.length>1) warn.push(`${view.length} bodies in this file. Numbers are for all of them together.`);
  if(V<1e-3*A) warn.push('The model may be surfaces only, not a solid. Volume and weight may be wrong.');
  if(sheet && !flat) warn.push('Bent part: the blank is an equivalent rectangle with the same area. The exact flat size needs unfolding.');
  if(!sheet) warn.push('Not a sheet part: material is priced as a stock block of the overall size.');

  return {sheet, flat, t, L, W, dims, V, A, areaM2:A/1e6, cutM, flatM2, bodies:view.length, tris:nTri, warn,
          view, center:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2], size:Math.hypot(dims[0],dims[1],dims[2])};
}

/* ----- upload handler (called from aiRead in app.js) ----- */
async function readSTEPFile(f){
  FROMTXT.step='Measured from your STEP 3D model.';
  const first=!window.occtimportjs;
  S.reading=f.name; render();
  if(first) toast('Loading the 3D engine (about 8 MB, first time only)…');
  let a;
  try{
    const occt=await loadOcct();
    const buf=new Uint8Array(await f.arrayBuffer());
    await new Promise(r=>setTimeout(r,30));          // let the screen update before the heavy work
    const res=occt.ReadStepFile(buf,{linearUnit:'millimeter', linearDeflectionType:'bounding_box_ratio', linearDeflection:0.002, angularDeflection:0.35});
    if(!res||!res.success||!res.meshes||!res.meshes.length) throw new Error('Could not read this STEP file. Export it again as STEP (AP214) and retry.');
    a=analyzeStep(res.meshes);
  }catch(e){ S.reading=null; render(); toast(e.message||'Could not read this STEP file.'); return; }

  STEP_VIEW={file:f.name, meshes:a.view, center:a.center, size:a.size};
  const {view, ...sum}=a; sum.file=f.name;
  const p=curPart(), r1=v=>Math.round(v*10)/10, r2=v=>Math.round(v*100)/100;
  const LASER=opName(/laser/i,'Laser cutting'), BEND=opName(/bend/i,'Bending'), DRILL=opName(/drill/i,'Drilling'), PC=opName(/powder|coat/i,'Powder coating');

  if(!p.part) p.part=f.name.replace(/\.[^.]+$/,'').slice(0,40);
  p.shape='Sheet/Plate'; p.L=r1(a.L); p.W=r1(a.W); p.t=r2(a.t);
  if(a.sheet){ removeOp(p,DRILL); setOp(p,LASER,r2(a.cutM)); if(a.flat) removeOp(p,BEND); }
  const pi=p.ops.findIndex(o=>o.op===PC); if(pi>=0) p.ops[pi].q=r2(a.areaM2);
  p.file=f.name; p.dxf=null; p.step=sum;

  const idx=n=>p.ops.findIndex(o=>o.op===n), fl=['mat'];
  if(a.sheet){ fl.push('ops.'+idx(LASER)+'.q'); if(!a.flat){ fl.push('W'); if(idx(BEND)>=0) fl.push('ops.'+idx(BEND)+'.q'); } }
  else fl.push('L','W','t');
  p.flags=fl;

  const d=a.dims.map(v=>r1(v)).join(' × ')+' mm';
  p.assume = a.sheet ? [
    [`Overall size: ${d}`,'3D model'],
    [`Thickness: ${r2(a.t)} mm`,'Distance between the two biggest flat faces'],
    [`Laser cut length: ${r2(a.cutM)} m (estimate)`,'Edge area ÷ thickness, holes included. Please confirm'],
    a.flat ? [`Blank: ${r1(a.L)} × ${r1(a.W)} mm`,'Flat part, from the model'] : [`Blank: ${r1(a.L)} × ${r1(a.W)} mm (equivalent)`,'Same area as the unfolded part. Please confirm'],
    a.flat ? ['Bends: none','Flat part'] : ['Bends: not detected','Count the bends and enter them'],
    ['Holes and pierces: not counted','Their cutting is included in the cut length'],
    ['Material','Not stored in a STEP file. Please choose']
  ].concat(pi>=0?[[`Coating area: ${r2(a.areaM2)} m²`,'Total surface of the model']]:[]) : [
    [`Stock block: ${d}`,'3D model. Material is priced on this block'],
    [`Finished volume: ${r1(a.V/1000)} cm³`,'Measured from the solid'],
    ['Machining operations','Not detected. Add them on the Operations step'],
    ['Material','Not stored in a STEP file. Please choose']
  ];
  S.draft.from='step'; S.reading=null; render();
  toast(a.sheet?'3D model measured. Check material, bends and cut length.':'Measured as a solid block. Check stock size and material.');
}

/* ----- the "Measured from 3D model" card on Step 2 ----- */
function stepPreviewHTML(p){
  const s=p.step; if(!s || s.file!==p.file) return '';
  const m=matOf(p.mat), kg=s.V*(m.density||0)/1e6, r1=v=>(Math.round(v*10)/10), live=STEP_VIEW&&STEP_VIEW.file===p.file;
  if(live) requestAnimationFrame(drawStepCanvas);
  const row=(a,b)=>`<div class="li"><span>${a}</span><span>${b}</span></div>`;
  return `<div class="g2" style="margin-top:12px;align-items:start;gap:0 16px">
    <div style="background:var(--field);border:1px solid var(--line);border-radius:10px;padding:6px;position:relative">
      ${live?`<canvas id="stepcv" style="width:100%;height:240px;display:block;touch-action:none;cursor:grab"></canvas>
        <div class="muted" style="position:absolute;left:14px;bottom:10px">Drag to rotate</div>`
      :`<div class="muted" style="height:240px;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px">The 3D view is not saved. Upload the file again to see it.</div>`}</div>
    <div><div class="b" style="margin-bottom:4px">Measured from 3D model</div>
      ${row('Type', s.sheet?(s.flat?'Flat sheet part':'Bent sheet part'):'Solid part (stock block)')}
      ${row('Overall size', s.dims.map(r1).join(' × ')+' mm')}
      ${s.sheet?row('Thickness', (Math.round(s.t*100)/100)+' mm'):''}
      ${row('Volume', r1(s.V/1000)+' cm³')}
      ${row('Finished weight ('+esc(m.name)+')', kg.toFixed(2)+' kg')}
      ${row('Surface area', s.areaM2.toFixed(3)+' m²')}
      ${s.sheet?row('Flat area (one side)', s.flatM2.toFixed(3)+' m²'):''}
      ${s.sheet?row('Laser cut length (estimate)', s.cutM.toFixed(2)+' m'):''}
      ${s.warn.map(w=>`<div class="muted" style="margin-top:6px">⚠ ${esc(w)}</div>`).join('')}</div></div>`;
}

/* ----- simple 3D view on a canvas (no extra library) ----- */
function drawStepCanvas(){
  const cv=document.getElementById('stepcv'); if(!cv||!STEP_VIEW) return;
  const dpr=window.devicePixelRatio||1, Wd=cv.clientWidth, Hd=cv.clientHeight; if(!Wd) return;
  if(cv.width!==Math.round(Wd*dpr)){ cv.width=Math.round(Wd*dpr); cv.height=Math.round(Hd*dpr); }
  if(!cv._bound){
    cv._bound=true; let drag=false, lx=0, ly=0, queued=false;
    cv.onpointerdown=e=>{ drag=true; lx=e.clientX; ly=e.clientY; cv.setPointerCapture(e.pointerId); cv.style.cursor='grabbing'; };
    cv.onpointermove=e=>{ if(!drag) return; STEP_ROT.ry+=(e.clientX-lx)*0.01; STEP_ROT.rx+=(e.clientY-ly)*0.01; lx=e.clientX; ly=e.clientY;
      if(!queued){ queued=true; requestAnimationFrame(()=>{ queued=false; drawStepCanvas(); }); } };
    cv.onpointerup=cv.onpointercancel=()=>{ drag=false; cv.style.cursor='grab'; };
  }
  const g=cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,Wd,Hd);
  const {meshes,center,size}=STEP_VIEW, sc=0.8*Math.min(Wd,Hd)/(size||1);
  const cyR=Math.cos(STEP_ROT.ry), syR=Math.sin(STEP_ROT.ry), cxR=Math.cos(STEP_ROT.rx), sxR=Math.sin(STEP_ROT.rx);
  const total=meshes.reduce((a,m)=>a+m.I.length/3,0), step=Math.max(1,Math.ceil(total/STEP_MAX_TRIS));
  const pts=[], depth=[], shade=[];
  for(const m of meshes){
    const P=m.P, I=m.I, n=P.length/3, R=new Float32Array(P.length);
    for(let k=0;k<n;k++){
      const x=P[3*k]-center[0], y=P[3*k+1]-center[1], z=P[3*k+2]-center[2];
      const xa=x*cyR+z*syR, za=-x*syR+z*cyR, yb=y*cxR-za*sxR, zb=y*sxR+za*cxR;
      R[3*k]=Wd/2+xa*sc; R[3*k+1]=Hd/2-yb*sc; R[3*k+2]=zb*sc;
    }
    for(let t=0;t<I.length;t+=3*step){
      const a=I[t]*3, b=I[t+1]*3, c=I[t+2]*3;
      const ux=R[b]-R[a], uy=R[b+1]-R[a+1], uz=R[b+2]-R[a+2], vx=R[c]-R[a], vy=R[c+1]-R[a+1], vz=R[c+2]-R[a+2];
      const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, len=Math.hypot(nx,ny,nz)||1;
      pts.push(R[a],R[a+1],R[b],R[b+1],R[c],R[c+1]);
      depth.push(R[a+2]+R[b+2]+R[c+2]);
      shade.push(0.28+0.72*Math.abs(nz)/len);
    }
  }
  const order=depth.map((_,i)=>i).sort((i,j)=>depth[i]-depth[j]);
  g.lineWidth=0.6; g.lineJoin='round';
  for(const i of order){
    const s=shade[i], col=`rgb(${Math.round(255*s)},${Math.round(80*s)},0)`, o=i*6;
    g.beginPath(); g.moveTo(pts[o],pts[o+1]); g.lineTo(pts[o+2],pts[o+3]); g.lineTo(pts[o+4],pts[o+5]); g.closePath();
    g.fillStyle=col; g.strokeStyle=col; g.fill(); g.stroke();
  }
}