/* ===== Drawings: file upload on step 2 =====
   DXF → real measuring (dxf.js) · STEP/STP → real 3D measuring (step.js) · DWG → message ·
   PDF / photo → demo "AI reading" with sample values (real AI reading is a paid feature, later). */

function aiRead(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const ext=(f.name.split('.').pop()||'').toLowerCase();
  if(ext==='dwg'){ toast('DWG cannot be read in the browser. In your CAD software use Save As → DXF, then upload that.'); inp.value=''; return; }
  if(ext==='dxf'){ readDXFFile(f); return; }
  if(ext==='step'||ext==='stp'){ readSTEPFile(f); return; }
  demoAIRead(f);
}

/* demo only: pretends to read a PDF or photo and fills sample values */
function demoAIRead(f){
  S.reading=f.name; render();
  setTimeout(()=>{
    const {LASER, BEND, DRILL, PC}=stdOps();
    Object.assign(curPart(),{
      part:fileBaseName(f.name), mat:matByRe(/^ms/i,'MS'), shape:'Sheet/Plate', t:2, L:600, W:400, file:f.name, dxf:null,
      ops:[{op:LASER,q:2.0},{op:BEND,q:2},{op:DRILL,q:6},{op:PC,q:0.48}],
      flags:['t','ops.0.q','ops.1.q'],
      assume:[['Material: MS','Drawing title block'],['Thickness: 2 mm','Title block. Please confirm'],['Cut length: 2.0 m','Outline on drawing. Please confirm'],['2 bends','Bend lines on drawing. Please confirm'],['6 holes','Hole table'],['Powder coat','Note on drawing']]
    });
    S.draft.from='drawing'; S.reading=null; render();
    toast('AI filled the part details (demo). Check the orange-outlined fields.');
  },1800);
}
